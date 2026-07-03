import type { Plugin } from 'vite';

/**
 * flow-studio 自己的 flow2api 代理 plugin（替代 codex server.mjs）
 * 直接 Bearer key 调 flow2api /v1/chat/completions，正确处理：
 *   - 认 images / startImage / endImage（字段对，图不丢）
 *   - 不限图片数量（无 slice 3）
 *   - 原始 prompt（不污染 camera/style/guardrails）
 *   - model 直接用（前端已映射，不静默 fallback）
 *   - 健壮视频 URL 提取（src= / url: / 纯 URL）
 */
export function flow2apiPlugin(baseUrl: string, apiKey: string): Plugin {
  return {
    name: 'flow2api-proxy',
    configureServer(server) {
      server.middlewares.use('/studio-api/generate', async (req: any, res: any) => {
        res.writeHead(200, {
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-cache, no-transform',
          Connection: 'keep-alive',
          'X-Accel-Buffering': 'no',
        });
        const send = (event: string, data: unknown) => {
          res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
        };

        if (!apiKey) {
          send('error', { message: 'FLOW2API_API_KEY 未配置' });
          res.end();
          return;
        }

        // 读 body
        let payload: any;
        try {
          payload = JSON.parse(await readBody(req));
        } catch {
          send('error', { message: 'Invalid JSON' });
          res.end();
          return;
        }

        const prompt = String(payload.prompt || '').trim();
        if (!prompt) {
          send('error', { message: 'Prompt is required' });
          res.end();
          return;
        }

        // 构建 OpenAI content：原始 prompt + 所有图片（不限制数量）
        const content: any[] = [{ type: 'text', text: prompt }];
        // 多图参考（r2v，最多 7，前端已限）
        if (Array.isArray(payload.images)) {
          for (const img of payload.images) {
            if (typeof img === 'string' && img) {
              content.push({ type: 'image_url', image_url: { url: img } });
            }
          }
        }
        // 首尾帧
        if (payload.startImage) {
          content.push({ type: 'image_url', image_url: { url: payload.startImage } });
        }
        if (payload.endImage) {
          content.push({ type: 'image_url', image_url: { url: payload.endImage } });
        }

        const upstreamBody = {
          model: payload.model,
          stream: true,
          messages: [{ role: 'user', content }],
        };

        send('status', { progress: 2, message: 'Preparing video task', model: payload.model });

        let gotResult = false;
        try {
          const upstream = await fetch(`${baseUrl}/v1/chat/completions`, {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${apiKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(upstreamBody),
          });

          if (!upstream.ok || !upstream.body) {
            const text = await upstream.text().catch(() => '');
            send('error', {
              message: text.slice(0, 300) || `Flow2API HTTP ${upstream.status}`,
              status: upstream.status,
            });
            res.end();
            return;
          }

          const reader = upstream.body.getReader();
          const decoder = new TextDecoder();
          let buffer = '';

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split(/\r?\n/);
            buffer = lines.pop() || '';
            for (const line of lines) {
              if (!line.startsWith('data:')) continue;
              const data = line.slice(5).trim();
              if (!data || data === '[DONE]') continue;
              handleUpstreamEvent(data, send, () => {
                gotResult = true;
              });
            }
          }

          send('done', { completed: gotResult });
          res.end();
        } catch (e: any) {
          send('error', { message: e?.message || 'Generation failed' });
          res.end();
        }
      });

      // /studio-api/health（兼容前端检查）
      server.middlewares.use('/studio-api/health', (_req: any, res: any) => {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true, baseUrl, hasApiKey: !!apiKey }));
      });
    },
  };
}

function readBody(req: any): Promise<string> {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk: Buffer) => {
      body += chunk.toString();
      if (body.length > 60 * 1024 * 1024) {
        // 60MB 上限（对齐 Google ~32MB + 余量）
        reject(new Error('Request body too large'));
        req.destroy();
      }
    });
    req.on('end', () => resolve(body));
    req.on('error', reject);
  });
}

function handleUpstreamEvent(data: string, send: (e: string, d: any) => void, markResult: () => void) {
  let json: any;
  try {
    json = JSON.parse(data);
  } catch {
    send('log', { message: data.slice(0, 200) });
    return;
  }

  if (json.error) {
    send('error', {
      message: json.error.message || json.error.code || 'Video generation failed.',
    });
    return;
  }

  const choice = json.choices?.[0];
  const delta = choice?.delta || {};
  const reasoning = delta.reasoning_content || '';
  const content = delta.content || '';
  const message = reasoning || stripHtml(content);
  const progress = extractProgress(message);

  if (message) {
    send('progress', { progress, message: message.slice(0, 220), raw: message });
  }

  // 健壮视频提取（多种格式）
  const video = extractVideo(content);
  if (video) {
    markResult();
    send('result', { videoUrl: video, progress: 100 });
  }

  if (choice?.finish_reason === 'stop') {
    send('progress', {
      progress: 100,
      message: video ? 'Video ready' : 'Task completed',
    });
  }
}

function extractProgress(msg: string): number | undefined {
  const m = String(msg).match(/(\d{1,3})\s*%/);
  return m ? Math.max(0, Math.min(100, Number(m[1]))) : undefined;
}

function stripHtml(s: string): string {
  return String(s).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

/** 健壮提取视频 URL：src= / url: / 纯 mp4/webm URL */
function extractVideo(content: string): string | null {
  const s = String(content);
  // 1. src="https://..."
  const m1 = s.match(/\bsrc=["']([^"']+)["']/i);
  if (m1 && /^https?:\/\//.test(m1[1])) return m1[1];
  // 2. url:"https://..." 或 url: https://...
  const m2 = s.match(/\burl["':\s]+["']?(https?:\/\/[^"'\s<>]+)/i);
  if (m2) return m2[1];
  // 3. 纯视频 URL
  const m3 = s.match(/\b(https?:\/\/[^\s"'<>]+\.(?:mp4|webm|mov))/i);
  if (m3) return m3[1];
  return null;
}

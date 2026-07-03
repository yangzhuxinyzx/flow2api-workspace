/**
 * flow-studio 生产服务（零依赖纯 Node http）
 *
 * 职责：
 *  1. serve dist/ 静态文件（含 SPA fallback）
 *  2. /studio-api/generate  —— SSE 代理到 flow2api /v1/chat/completions
 *     （复用 flow2apiPlugin 的优质逻辑：不限图数 / 不污染 prompt / model 直接用）
 *  3. /studio-api/health    —— 健康检查
 *  4. /studio-api/models    —— 透传 flow2api /v1/models
 *
 * 环境变量：PORT / FLOW2API_BASE_URL / FLOW2API_API_KEY
 */
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const distDir = join(root, 'dist');

const PORT = Number(process.env.PORT || 38001);
const FLOW_BASE = (process.env.FLOW2API_BASE_URL || 'http://flow2api:8000').replace(/\/+$/, '');
const FLOW_KEY = process.env.FLOW2API_API_KEY || '';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
};

/* ============ 上游 SSE 事件处理（移植自 flow2apiPlugin.ts） ============ */
function extractProgress(msg) {
  const m = String(msg).match(/(\d{1,3})\s*%/);
  return m ? Math.max(0, Math.min(100, Number(m[1]))) : undefined;
}
function stripHtml(s) {
  return String(s).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}
/** 提取视频/图片 URL；相对路径 rebase 到 FLOW_BASE */
function extractMedia(content) {
  const s = String(content);
  const tryMatch = (re) => {
    const m = s.match(re);
    if (!m) return null;
    let url = m[1];
    if (!/^https?:\/\//.test(url)) {
      url = `${FLOW_BASE}${url.startsWith('/') ? '' : '/'}${url}`;
    }
    return url;
  };
  // Markdown 图片/链接 ![](url) —— flow2api 图片结果用此格式
  let u = tryMatch(/!\[[^\]]*\]\(([^)]+)\)/i);
  if (u) return u;
  // src="..."
  u = tryMatch(/\bsrc=["']([^"']+)["']/i);
  if (u) return u;
  // url:"..." / url: https://...
  u = tryMatch(/\burl["':\s]+["']?(https?:\/\/[^"'\s<>]+|\/[^"'\s<>]+)/i);
  if (u) return u;
  // flow-content.google 等 CDN URL（无文件后缀，含 Signature/Expires）
  u = tryMatch(/\b(https?:\/\/[^\s"'<>]*flow-content\.[^\s"'<>]+)/i);
  if (u) return u;
  // 纯视频 URL
  u = tryMatch(/\b(https?:\/\/[^\s"'<>]+\.(?:mp4|webm|mov))/i);
  if (u) return u;
  // 纯图片 URL
  u = tryMatch(/\b(https?:\/\/[^\s"'<>]+\.(?:png|jpg|jpeg|webp))/i);
  return u;
}
function handleUpstreamEvent(data, send, markResult, isImage) {
  let json;
  try {
    json = JSON.parse(data);
  } catch {
    send('log', { message: String(data).slice(0, 200) });
    return;
  }
  if (json.error) {
    send('error', { message: json.error.message || json.error.code || '生成失败' });
    return;
  }
  const choice = json.choices?.[0];
  const delta = choice?.delta || {};
  const reasoning = delta.reasoning_content || '';
  const content = delta.content || '';
  const message = reasoning || stripHtml(content);
  const progress = extractProgress(message);

  if (message) {
    send('progress', { progress, message: message.slice(0, 220) });
  }
  // 视频/图片结果提取
  const media = extractMedia(content);
  if (media) {
    markResult();
    const patch = { progress: 100 };
    if (isImage) patch.imageUrl = media;
    else patch.videoUrl = media;
    send('result', patch);
  }
  if (choice?.finish_reason === 'stop') {
    send('progress', { progress: 100, message: media ? 'Ready' : 'Task completed' });
  }
}

/* ============ 读请求 body ============ */
function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk.toString();
      if (body.length > 60 * 1024 * 1024) {
        reject(new Error('Request body too large'));
        req.destroy();
      }
    });
    req.on('end', () => resolve(body));
    req.on('error', reject);
  });
}

/* ============ /studio-api/generate SSE 代理 ============ */
async function streamGeneration(req, res) {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  const send = (event, data) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  if (!FLOW_KEY) {
    send('error', { message: 'FLOW2API_API_KEY 未配置' });
    res.end();
    return;
  }

  let payload;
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

  const isImage = payload.mediaType === 'image';

  // 构建 OpenAI content：原始 prompt + 所有图片（不限数量）
  const content = [{ type: 'text', text: prompt }];
  if (Array.isArray(payload.images)) {
    for (const img of payload.images) {
      if (typeof img === 'string' && img) content.push({ type: 'image_url', image_url: { url: img } });
    }
  }
  if (payload.startImage) content.push({ type: 'image_url', image_url: { url: payload.startImage } });
  if (payload.endImage) content.push({ type: 'image_url', image_url: { url: payload.endImage } });

  const upstreamBody = {
    model: payload.model,
    stream: true,
    messages: [{ role: 'user', content }],
  };

  send('status', { progress: 2, message: 'Preparing task', model: payload.model });

  let gotResult = false;
  try {
    const upstream = await fetch(`${FLOW_BASE}/v1/chat/completions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${FLOW_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(upstreamBody),
    });

    if (!upstream.ok || !upstream.body) {
      const text = await upstream.text().catch(() => '');
      send('error', { message: text.slice(0, 300) || `Flow2API HTTP ${upstream.status}`, status: upstream.status });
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
        handleUpstreamEvent(data, send, () => { gotResult = true; }, isImage);
      }
    }
    send('done', { completed: gotResult });
    res.end();
  } catch (e) {
    send('error', { message: e?.message || 'Generation failed' });
    res.end();
  }
}

/* ============ /studio-api/models 透传 ============ */
async function proxyModels(res) {
  try {
    const r = await fetch(`${FLOW_BASE}/v1/models`, {
      headers: FLOW_KEY ? { Authorization: `Bearer ${FLOW_KEY}` } : {},
    });
    const body = await r.text();
    res.writeHead(r.status, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(body);
  } catch (e) {
    res.writeHead(502, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: e?.message || 'upstream unavailable' }));
  }
}

/* ============ /gstatic/* 代理（VPS 能访问 Google，前端通过此路由中转 landing 媒体） ============ */
const GSTATIC_UPSTREAM = 'https://www.gstatic.com/aitestkitchen/website/flow/landing_page/';
const gstaticCache = new Map();
const GSTATIC_MAX_CACHE = 30;

async function proxyGstatic(pathname, res, req) {
  const rel = pathname.replace(/^\/gstatic\//, '');
  if (!rel || rel.includes('..')) {
    res.writeHead(400);
    res.end('bad path');
    return;
  }
  const upstreamUrl = GSTATIC_UPSTREAM + rel;

  // 内存缓存（图片/小文件）
  const cached = gstaticCache.get(upstreamUrl);
  if (cached) {
    res.writeHead(200, {
      'Content-Type': cached.ct,
      'Content-Length': cached.buf.length,
      'Cache-Control': 'public, max-age=604800',
    });
    res.end(cached.buf);
    return;
  }

  try {
    // 转发 Range 请求（视频 seek）
    const headers = {};
    if (req.headers.range) headers.Range = req.headers.range;

    const r = await fetch(upstreamUrl, { headers });
    if (!r.ok) {
      res.writeHead(r.status);
      res.end();
      return;
    }
    const ct = r.headers.get('content-type') || 'application/octet-stream';
    const cl = r.headers.get('content-length');
    const cacheControl = r.headers.get('cache-control') || 'public, max-age=604800';

    // 小文件（<5MB）缓存；大文件（视频）流式
    if (cl && Number(cl) < 5 * 1024 * 1024) {
      const buf = Buffer.from(await r.arrayBuffer());
      if (gstaticCache.size >= GSTATIC_MAX_CACHE) {
        gstaticCache.delete(gstaticCache.keys().next().value);
      }
      gstaticCache.set(upstreamUrl, { buf, ct });
      res.writeHead(r.status, {
        'Content-Type': ct,
        'Content-Length': buf.length,
        'Cache-Control': cacheControl,
      });
      res.end(buf);
    } else {
      // 流式管道（视频等大文件）
      res.writeHead(r.status, {
        'Content-Type': ct,
        'Cache-Control': cacheControl,
        ...(cl ? { 'Content-Length': cl } : {}),
        ...(r.headers.get('content-range') ? { 'Content-Range': r.headers.get('content-range') } : {}),
        'Accept-Ranges': 'bytes',
      });
      Readable.fromWeb(r.body).pipe(res);
    }
  } catch (e) {
    res.writeHead(502, { 'Content-Type': 'text/plain' });
    res.end('gstatic proxy error');
  }
}

/* ============ 静态文件 serve + SPA fallback ============ */
function serveStatic(pathname, res, isHead) {
  // 安全：禁止路径穿越
  const safe = normalize(pathname).replace(/^(\.\.[/\\])+/, '');
  let filePath = join(distDir, safe);

  // 目录 → index.html；无扩展名且文件不存在 → SPA fallback
  if (!existsSync(filePath) || statSync(filePath).isDirectory()) {
    // 如果带扩展名但文件不存在 → 404
    if (extname(safe)) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not found');
      return;
    }
    filePath = join(distDir, 'index.html');
  } else if (!extname(filePath)) {
    filePath = join(distDir, 'index.html');
  }

  const ext = extname(filePath);
  const mime = MIME[ext] || 'application/octet-stream';
  const stat = statSync(filePath);

  res.writeHead(200, {
    'Content-Type': mime,
    'Content-Length': stat.size,
    'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=31536000, immutable',
  });

  if (isHead) {
    res.end();
    return;
  }
  createReadStream(filePath).pipe(res);
}

/* ============ 主服务 ============ */
const server = createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;

  try {
    if (pathname === '/studio-api/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, baseUrl: FLOW_BASE, hasApiKey: Boolean(FLOW_KEY) }));
      return;
    }
    if (pathname === '/studio-api/models' && req.method === 'GET') {
      await proxyModels(res);
      return;
    }
    if (pathname === '/studio-api/generate' && req.method === 'POST') {
      await streamGeneration(req, res);
      return;
    }
    // /gstatic/* 代理（landing 媒体资源中转）
    if (pathname.startsWith('/gstatic/')) {
      await proxyGstatic(pathname, res, req);
      return;
    }

    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Method not allowed' }));
      return;
    }

    serveStatic(pathname, res, req.method === 'HEAD');
  } catch (e) {
    if (!res.headersSent) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: e?.message || 'Internal error' }));
    }
  }
});

server.listen(PORT, () => {
  console.log(`[flow-studio] listening on :${PORT}  →  ${FLOW_BASE}`);
});

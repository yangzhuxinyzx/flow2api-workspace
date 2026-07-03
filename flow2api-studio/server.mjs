import { createReadStream, existsSync } from "node:fs";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL(".", import.meta.url)));

loadEnv(join(root, ".env.local"));
loadEnv(join(root, ".env"));

const port = Number(process.env.PORT || 5173);
const flowBaseUrl = stripTrailingSlash(
  process.env.FLOW2API_BASE_URL || "http://156.226.174.161:38000",
);
const flowApiKey = process.env.FLOW2API_API_KEY || "";

const mimeTypes = new Map([
  [".html", "text/html; charset=utf-8"],
  [".css", "text/css; charset=utf-8"],
  [".js", "text/javascript; charset=utf-8"],
  [".json", "application/json; charset=utf-8"],
  [".svg", "image/svg+xml"],
  [".png", "image/png"],
  [".jpg", "image/jpeg"],
  [".jpeg", "image/jpeg"],
  [".ico", "image/x-icon"],
  [".webp", "image/webp"],
  [".mp4", "video/mp4"],
]);

const server = createServer(async (request, response) => {
  const url = new URL(request.url || "/", `http://${request.headers.host || "localhost"}`);

  if (request.method === "GET" && url.pathname === "/studio-api/health") {
    sendJson(response, 200, {
      ok: true,
      baseUrl: flowBaseUrl,
      hasApiKey: Boolean(flowApiKey),
    });
    return;
  }

  if (request.method === "GET" && url.pathname === "/studio-api/models") {
    await proxyModels(response);
    return;
  }

  if (request.method === "POST" && url.pathname === "/studio-api/generate") {
    await streamGeneration(request, response);
    return;
  }

  if (request.method !== "GET" && request.method !== "HEAD") {
    sendJson(response, 405, { error: "Method not allowed" });
    return;
  }

  serveStatic(url, response, request.method === "HEAD");
});

server.listen(port, "0.0.0.0", () => {
  console.log(`Flow2API Studio running at http://127.0.0.1:${port}`);
  console.log(`Flow2API upstream: ${flowBaseUrl}`);
});

function loadEnv(filePath) {
  if (!existsSync(filePath)) return;
  const body = readFileSync(filePath, "utf8");
  for (const rawLine of body.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const equals = line.indexOf("=");
    if (equals === -1) continue;
    const key = line.slice(0, equals).trim();
    const value = line.slice(equals + 1).trim().replace(/^['"]|['"]$/g, "");
    if (key && process.env[key] == null) process.env[key] = value;
  }
}

function stripTrailingSlash(value) {
  return value.replace(/\/+$/, "");
}

async function proxyModels(response) {
  if (!flowApiKey) {
    sendJson(response, 500, { error: "FLOW2API_API_KEY is not configured" });
    return;
  }

  try {
    const upstream = await fetch(`${flowBaseUrl}/v1/models`, {
      headers: { Authorization: `Bearer ${flowApiKey}` },
    });
    const text = await upstream.text();
    response.writeHead(upstream.status, {
      "Content-Type": upstream.headers.get("content-type") || "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    });
    response.end(text);
  } catch (error) {
    sendJson(response, 502, { error: error.message || "Unable to reach Flow2API" });
  }
}

async function streamGeneration(request, response) {
  response.writeHead(200, {
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no",
  });

  const send = (event, data) => {
    response.write(`event: ${event}\n`);
    response.write(`data: ${JSON.stringify(data)}\n\n`);
  };

  if (!flowApiKey) {
    send("error", { message: "FLOW2API_API_KEY is not configured on the server." });
    response.end();
    return;
  }

  let payload;
  try {
    payload = await readJson(request);
  } catch {
    send("error", { message: "Invalid JSON request." });
    response.end();
    return;
  }

  const prompt = String(payload.prompt || "").trim();
  if (!prompt) {
    send("error", { message: "Prompt is required." });
    response.end();
    return;
  }

  const model = sanitizeModel(payload.model || "omni");
  const upstreamPayload = {
    model,
    stream: true,
    messages: [
      {
        role: "user",
        content: buildMessageContent(prompt, payload),
      },
    ],
  };

  send("status", {
    progress: 2,
    message: "Preparing video task",
    model,
  });

  let completed = false;

  try {
    const upstream = await fetch(`${flowBaseUrl}/v1/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${flowApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(upstreamPayload),
    });

    if (!upstream.ok || !upstream.body) {
      const text = await upstream.text();
      send("error", {
        message: compactError(text) || `Flow2API returned HTTP ${upstream.status}`,
        status: upstream.status,
      });
      response.end();
      return;
    }

    const decoder = new TextDecoder();
    const reader = upstream.body.getReader();
    let buffer = "";

    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() || "";
      for (const line of lines) {
        if (!line.startsWith("data:")) continue;
        const data = line.slice(5).trim();
        if (!data || data === "[DONE]") continue;
        handleUpstreamEvent(data, send, () => {
          completed = true;
        });
      }
    }

    if (buffer.trim().startsWith("data:")) {
      handleUpstreamEvent(buffer.trim().slice(5).trim(), send, () => {
        completed = true;
      });
    }

    send("done", { completed });
    response.end();
  } catch (error) {
    send("error", { message: error.message || "Generation failed." });
    response.end();
  }
}

function handleUpstreamEvent(data, send, markCompleted) {
  let json;
  try {
    json = JSON.parse(data);
  } catch {
    send("log", { message: data });
    return;
  }

  if (json.error) {
    const message = json.error.message || json.error.code || "Video generation failed.";
    send("error", {
      message,
      code: json.error.code,
      status: json.error.status_code,
    });
    return;
  }

  const choice = json.choices?.[0];
  const delta = choice?.delta || {};
  const reasoning = delta.reasoning_content || "";
  const content = delta.content || "";
  const message = reasoning || stripHtml(content);
  const progress = extractProgress(message);

  if (message) {
    send("progress", {
      progress,
      message: normalizeStageMessage(message),
      raw: message,
    });
  }

  const video = extractVideo(content);
  if (video.url) {
    markCompleted();
    send("result", {
      videoUrl: resolveMediaUrl(video.url),
      mediaId: video.mediaId,
      html: content,
      completedAt: new Date().toISOString(),
    });
  }

  if (choice?.finish_reason === "stop") {
    send("progress", {
      progress: 100,
      message: video.url ? "Video ready" : "Task completed",
    });
  }
}

function buildVideoPrompt(prompt, payload) {
  const aspectRatio = payload.aspectRatio || "16:9";
  const duration = payload.duration || "8s";
  const camera = payload.camera || "cinematic natural camera movement";
  const style = payload.style || "high detail, realistic lighting";
  const guardrails = "No watermarks, no subtitles, no UI text inside the video.";

  return [
    prompt,
    "",
    `Create a ${duration} AI video in ${aspectRatio} aspect ratio.`,
    `Camera: ${camera}.`,
    `Visual style: ${style}.`,
    guardrails,
  ].join("\n");
}

function buildMessageContent(prompt, payload) {
  const text = buildVideoPrompt(prompt, payload);
  const assets = Array.isArray(payload.assets) ? payload.assets : [];
  const images = assets
    .map((asset) => String(asset?.dataUrl || asset?.url || "").trim())
    .filter((url) => url.startsWith("data:image/") || /^https?:\/\//i.test(url))
    .slice(0, 3);

  if (!images.length) return text;

  return [
    { type: "text", text },
    ...images.map((url) => ({
      type: "image_url",
      image_url: { url },
    })),
  ];
}

function sanitizeModel(value) {
  const text = String(value || "omni").trim();
  if (/^[a-zA-Z0-9_.:-]+$/.test(text)) return text;
  return "omni";
}

function extractProgress(message) {
  const match = String(message || "").match(/(\d{1,3})\s*%/);
  if (!match) return undefined;
  return Math.max(0, Math.min(100, Number(match[1])));
}

function normalizeStageMessage(message) {
  return String(message || "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 220);
}

function extractVideo(html) {
  const source = String(html || "");
  const src = source.match(/\bsrc=["']([^"']+)["']/i)?.[1] || "";
  const mediaId = source.match(/\bdata-media-id=["']([^"']+)["']/i)?.[1] || "";
  return { url: src, mediaId };
}

function resolveMediaUrl(value) {
  const text = String(value || "").trim();
  if (!text) return "";
  try {
    return new URL(text, `${flowBaseUrl}/`).toString();
  } catch {
    return text;
  }
}

function stripHtml(value) {
  return String(value || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function compactError(value) {
  const text = String(value || "").trim();
  if (!text) return "";
  try {
    const json = JSON.parse(text);
    return json.error?.message || json.message || text.slice(0, 500);
  } catch {
    return stripHtml(text).slice(0, 500);
  }
}

function readJson(request) {
  return new Promise((resolveJson, rejectJson) => {
    let body = "";
    request.on("data", (chunk) => {
      body += chunk;
      if (body.length > 50 * 1024 * 1024) {
        rejectJson(new Error("Request body too large"));
        request.destroy();
      }
    });
    request.on("end", () => {
      try {
        resolveJson(JSON.parse(body || "{}"));
      } catch (error) {
        rejectJson(error);
      }
    });
    request.on("error", rejectJson);
  });
}

function sendJson(response, status, body) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  response.end(JSON.stringify(body));
}

function serveStatic(url, response, headOnly) {
  const assetPath = url.pathname.startsWith("/studio-assets/")
    ? url.pathname.replace("/studio-assets/", "/src/")
    : url.pathname;
  const requestedPath = assetPath === "/" ? "/index.html" : decodeURIComponent(assetPath);
  const safePath = normalize(requestedPath).replace(/^(\.\.[/\\])+/, "");
  const filePath = resolve(join(root, safePath));
  const insideRoot = relative(root, filePath);

  if (insideRoot.startsWith("..") || insideRoot === "") {
    response.writeHead(403);
    response.end("Forbidden");
    return;
  }

  if (!existsSync(filePath)) {
    const indexPath = join(root, "index.html");
    response.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    if (!headOnly) createReadStream(indexPath).pipe(response);
    else response.end();
    return;
  }

  const type = mimeTypes.get(extname(filePath).toLowerCase()) || "application/octet-stream";
  response.writeHead(200, { "Content-Type": type });
  if (headOnly) {
    response.end();
  } else {
    createReadStream(filePath).pipe(response);
  }
}

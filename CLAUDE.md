# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this repository is

This is a working/staging workspace (中转站 = "relay station"), not a single product. It holds several **independent** sub-projects, almost all orbiting one ecosystem: bridging Google Labs Flow / Grok video generation with OpenAI-compatible APIs ("Flow2API"). The root is a git repo with no remote and no commits yet; treat each sub-project as its own unit of work. There is no top-level build, no shared dependencies, no CI.

When asked to "build" or "run" something, first identify *which* sub-project from the list below — they do not share a toolchain.

## Sub-projects

### `flow2api-studio/` — video workbench UI + API proxy (Node)
A Flow-style video-generation workbench. **Not** a Vite dev app despite the `vite` devDep — `server.mjs` is a hand-written Node `http` server (Express is listed but `server.mjs` uses the raw `http` module).

- **Run:** `npm run dev` (= `node server.mjs`) → `http://127.0.0.1:5173`. Docker prod uses port `38001` (see `Dockerfile`).
- **Test:** `npm run test:ui` → `tests/flow-controls-static.test.mjs` (static HTML guard for the generation-controls UI).
- **Config:** `.env` / `.env.local`, loaded by a custom `loadEnv()` in `server.mjs` (it does *not* use dotenv). Keys: `PORT`, `FLOW2API_BASE_URL` (default `http://156.226.174.161:38000`), `FLOW2API_API_KEY`.
- **Architecture — read this before editing the server:**
  - `server.mjs` serves static files **and** proxies three endpoints under `/studio-api/`: `health`, `models` (GET → upstream `/v1/models`), and `generate` (POST → upstream `/v1/chat/completions`, streamed back as **SSE**).
  - **Static path mapping quirk:** URLs starting with `/studio-assets/` are rewritten to `/src/` before serving (see `serveStatic()`). So `index.html` loads `/studio-assets/main.js` and `/studio-assets/style.css`, which resolve to `src/main.js` / `src/style.css`. The frontend is **vanilla JS** (~6k lines in `src/main.js`), not the React the `package.json` implies.
  - The SSE handler (`handleUpstreamEvent`) parses upstream OpenAI-style `data:` chunks, extracts progress from `reasoning_content`/stripped HTML, and pulls the final video URL out of an HTML `src="..."` attribute in the delta content. `resolveMediaUrl()` rebases relative URLs against `FLOW2API_BASE_URL`.
  - **Cache busting:** `index.html` references `main.js`/`style.css` with a manual `?v=…` query (currently `20260702-flowfix18`). Bump it when deploying changed assets.
- **QA artifacts:** `*.png`, `qa-shots/`, `design-qa.md` are visual-fidelity QA captures against the reference Google Flow UI. `flow-reference-*.png` (at repo root) is the visual source of truth.

### `grok-video-proxy/` — OpenAI→Grok video compatibility proxy (Python)
A zero-dependency Python stdlib HTTP server (`http.server`) that re-exposes a Grok-style video API as OpenAI-shaped endpoints. Translates `/v1/videos` + `/v1/video/generations` (create/poll/content) against `UPSTREAM` (default `https://api.119337.xyz`), normalizing status/progress/video-URL extraction from many shapes.

- **Run:** `python3 grok_video_proxy.py`. Config via env: `GROK_VIDEO_UPSTREAM`, `GROK_VIDEO_LISTEN` (`0.0.0.0`), `GROK_VIDEO_PORT` (`18080`).
- **Deploy:** ships a systemd unit `grok-video-proxy.service` (installs to `/opt/grok-video-proxy`, port 18080). Accepts both JSON and `multipart/form-data` (uses `cgi.FieldStorage`).

### `Flow2API-Token-Updater/` — Chrome MV3 extension
**Has its own nested git repo** (`origin: github.com/TheSmallHanCat/Flow2API-Token-Updater`) — edit/push there, not the parent. Extracts Google Labs cookies on `labs.google` and POSTs them to Flow2API `/api/plugin/update-token` on an alarm interval. The packed `.crx` + `.pem` live at the repo root (`Flow2API-Token-Updater.crx`). Load unpacked via `chrome://extensions` dev mode; config (API URL, connection token, refresh minutes) is in the popup.

### `Flow2API-Captcha-Worker/` — Chrome MV3 extension
Generates reCAPTCHA Enterprise tokens for `labs.google` to feed Flow2API. Options page configures behavior; `background.js` orchestrates token minting.

### `flow2api-edit/generation_handler.py` — module extract, NOT runnable standalone
A 122 KB working copy of the `generation_handler` module pulled from a larger Flow2API Python backend (imports `..core.logger`, `..core.config`, `..core.account_tiers`, `.file_cache`). It's edited here in isolation; its `MODEL_CONFIG` dict (Gemini 3.0 Pro image variants, video models, aspect-ratio enums) is the central reference for what models the backend exposes. Do not expect `python flow2api-edit/generation_handler.py` to run.

### Root Python scripts
- `build_omini_doc.py` — generates `ZXYBridge-omini视频模型接入教程.docx` with `python-docx`. **Output path and color tokens are hardcoded absolute Windows paths** (`C:\Users\29350\Documents\中转站\…`). Update `OUT` before running elsewhere.
- `check_grok_image_prompt_limit_remote.py` — boundary test: spins up a temp token by `docker exec`-ing into a `new-api-postgres` container (SQL insert/delete), fires 4096-char image-to-video prompts at a `BASE` NewAPI instance, then deletes the token. Requires local Docker with that container name. Result is printed as JSON.

### Evidence / artifact folders (not code)
`flow2api-product-audit/`, `flow2api-audit-2026-07-01T15-58-44/`, `video-tests/`, `generated-videos/`, `*.zip` (studio deploy snapshots), `*.txt` (captured SSE samples), `flow-reference-*.png`, and the various `chrome-*.png` are captures and zips — reference material, safe to ignore unless a task names them.

## Conventions worth knowing
- Chinese is the working UI language (Flow2API Studio is `lang="zh-CN"`); keep user-facing strings Chinese unless told otherwise.
- The real Flow2API backend lives at `http://156.226.174.161:38000` (hardcoded as the studio default). `FLOW2API_API_KEY` is required for `/studio-api/*` to function; without it the proxy returns explicit "not configured" errors.
- Chrome extensions here target `manifest_version: 3` with `labs.google` host permissions.

#!/usr/bin/env python3
import base64
import cgi
import json
import mimetypes
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer


UPSTREAM = os.environ.get("GROK_VIDEO_UPSTREAM", "https://api.119337.xyz").rstrip("/")
LISTEN = os.environ.get("GROK_VIDEO_LISTEN", "0.0.0.0")
PORT = int(os.environ.get("GROK_VIDEO_PORT", "18080"))
USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
    "AppleWebKit/537.36 (KHTML, like Gecko) "
    "Chrome/126.0.0.0 Safari/537.36"
)
DATA_IMAGE_URL_RE = re.compile(r"data:image/[A-Za-z0-9.+-]+;base64,[A-Za-z0-9+/=_-]+")


def now_ts():
    return int(time.time())


def json_bytes(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(",", ":")).encode("utf-8")


def parse_int(value, default=0):
    if value is None:
        return default
    try:
        return int(float(str(value).strip().rstrip("%")))
    except (TypeError, ValueError):
        return default


def first_non_empty(*values):
    for value in values:
        if value is None:
            continue
        if isinstance(value, str) and not value.strip():
            continue
        return value
    return None


def is_valid_media_url(value):
    if not isinstance(value, str):
        return False
    text = value.strip()
    if not text:
        return False
    parsed = urllib.parse.urlparse(text)
    return parsed.scheme in {"http", "https", "data"}


def normalize_list(value):
    if value is None:
        return []
    if isinstance(value, list):
        return [v for v in value if v]
    if isinstance(value, tuple):
        return [v for v in value if v]
    if isinstance(value, str) and value.strip():
        return [value.strip()]
    return []


def split_inline_image_urls(text):
    if not isinstance(text, str):
        return "", []
    images = DATA_IMAGE_URL_RE.findall(text)
    cleaned = DATA_IMAGE_URL_RE.sub(" ", text)
    return " ".join(cleaned.split()), images


def collect_prompt_text_and_images(value):
    texts = []
    images = []

    def visit(item):
        if isinstance(item, str):
            text, inline_images = split_inline_image_urls(item)
            if text:
                texts.append(text)
            images.extend(inline_images)
            return
        if isinstance(item, list):
            for child in item:
                visit(child)
            return
        if not isinstance(item, dict):
            return

        item_type = item.get("type")
        if item_type in {"text", "input_text"} or "text" in item:
            visit(item.get("text", ""))

        image_url = item.get("image_url")
        if isinstance(image_url, dict):
            images.extend(normalize_list(image_url.get("url")))
        else:
            images.extend(normalize_list(image_url))

    visit(value)
    return "\n".join(texts).strip(), images


def dedupe_preserve_order(values):
    seen = set()
    result = []
    for value in values:
        if not isinstance(value, str):
            continue
        text = value.strip()
        if not text or text in seen:
            continue
        seen.add(text)
        result.append(text)
    return result


def size_to_aspect_and_resolution(size):
    if not size:
        return "9:16", "720p"
    text = str(size).strip().lower()
    if re.fullmatch(r"\d+:\d+", text):
        return text, "720p"
    match = re.fullmatch(r"(\d+)\s*x\s*(\d+)", text)
    if not match:
        return "9:16", "720p"
    width = int(match.group(1))
    height = int(match.group(2))
    if width <= 0 or height <= 0:
        return "9:16", "720p"
    ratio = width / height
    candidates = {
        "16:9": 16 / 9,
        "9:16": 9 / 16,
        "4:3": 4 / 3,
        "3:4": 3 / 4,
        "2:3": 2 / 3,
        "3:2": 3 / 2,
        "1:1": 1,
    }
    aspect = min(candidates, key=lambda key: abs(candidates[key] - ratio))
    resolution = "480p" if max(width, height) <= 854 and min(width, height) <= 480 else "720p"
    return aspect, resolution


def extract_images(body):
    images = []
    for key in ("image_urls", "images", "input_reference", "image"):
        images.extend(normalize_list(body.get(key)))

    content = body.get("content")
    if isinstance(content, list):
        for item in content:
            if not isinstance(item, dict):
                continue
            image_url = item.get("image_url")
            if isinstance(image_url, dict):
                images.extend(normalize_list(image_url.get("url")))
            else:
                images.extend(normalize_list(image_url))
    return [img for img in images if isinstance(img, str) and img.strip()]


def extract_prompt_and_images(body):
    prompt, inline_images = collect_prompt_text_and_images(body.get("prompt"))
    if not prompt:
        prompt, content_images = collect_prompt_text_and_images(body.get("content"))
        inline_images.extend(content_images)
    if not prompt:
        prompt, input_images = collect_prompt_text_and_images(body.get("input"))
        inline_images.extend(input_images)
    return prompt, inline_images


def parse_progress(value):
    if isinstance(value, str):
        return parse_int(value, 0)
    return parse_int(value, 0)


def extract_video_url(payload):
    url = first_non_empty(
        payload.get("result_url"),
        payload.get("video_url"),
        payload.get("url"),
    )
    if url:
        return url if is_valid_media_url(url) else None
    output = payload.get("output")
    if isinstance(output, list) and output:
        return output[0] if is_valid_media_url(output[0]) else None
    data = payload.get("data")
    if isinstance(data, dict):
        video = data.get("video")
        if isinstance(video, dict):
            url = first_non_empty(video.get("url"), video.get("video_url"))
            if url:
                return url if is_valid_media_url(url) else None
        output = data.get("output")
        if isinstance(output, list) and output:
            return output[0] if is_valid_media_url(output[0]) else None
        url = first_non_empty(data.get("result_url"), data.get("video_url"), data.get("url"))
        return url if is_valid_media_url(url) else None
    return None


def extract_error_message(payload):
    for key in ("fail_reason", "message", "error"):
        value = payload.get(key)
        if isinstance(value, str) and value.strip():
            return value.strip()
        if isinstance(value, dict):
            nested = first_non_empty(value.get("message"), value.get("code"))
            if nested:
                return str(nested)
    data = payload.get("data")
    if isinstance(data, dict):
        for key in ("fail_reason", "message", "error"):
            value = data.get(key)
            if isinstance(value, str) and value.strip():
                return value.strip()
            if isinstance(value, dict):
                nested = first_non_empty(value.get("message"), value.get("code"))
                if nested:
                    return str(nested)
        video = data.get("video")
        if isinstance(video, dict):
            raw_url = first_non_empty(video.get("url"), video.get("video_url"))
            if isinstance(raw_url, str) and raw_url.strip() and not is_valid_media_url(raw_url):
                return raw_url.strip()
    return None


def upstream_status_to_openai(payload):
    status = str(first_non_empty(payload.get("status"), "")).strip().lower()
    data = payload.get("data")
    if isinstance(data, dict):
        status = str(first_non_empty(status, data.get("status"), "")).strip().lower()
    progress = parse_progress(first_non_empty(payload.get("progress"), data.get("progress") if isinstance(data, dict) else None))
    video_url = extract_video_url(payload)
    error_message = extract_error_message(payload)
    if error_message and not video_url:
        return "failed"
    if video_url and (status in {"success", "done", "completed", "succeeded"} or progress >= 100):
        return "completed"
    if status in {"success", "done", "completed", "succeeded"}:
        return "processing"
    if status in {"fail", "failed", "failure", "error", "cancelled", "canceled"}:
        return "failed"
    if status in {"queued", "pending", "submitted", "not_start", "waiting"}:
        return "queued"
    return "processing"


def build_openai_task(payload, task_id=None):
    data = payload.get("data") if isinstance(payload.get("data"), dict) else {}
    video = data.get("video") if isinstance(data.get("video"), dict) else {}
    resolved_task_id = first_non_empty(task_id, payload.get("id"), payload.get("task_id"), data.get("id"))
    model = first_non_empty(payload.get("model"), data.get("model"), video.get("model"), "grok-image-video")
    created = parse_int(first_non_empty(payload.get("created_at"), payload.get("submit_time"), data.get("created_at")), now_ts())
    completed = parse_int(first_non_empty(payload.get("completed_at"), payload.get("finish_time"), payload.get("updated_at")), 0)
    progress = parse_progress(first_non_empty(payload.get("progress"), data.get("progress")))
    status = upstream_status_to_openai(payload)
    result = {
        "id": resolved_task_id,
        "task_id": resolved_task_id,
        "object": "video",
        "model": model,
        "status": status,
        "progress": 100 if status == "completed" else progress,
        "created_at": created,
        "seconds": str(first_non_empty(video.get("duration"), payload.get("seconds"), "4")),
        "size": first_non_empty(payload.get("size"), "720x1280"),
    }
    if completed:
        result["completed_at"] = completed
    if status == "failed":
        message = first_non_empty(extract_error_message(payload), "task failed")
        if isinstance(message, dict):
            message = first_non_empty(message.get("message"), json.dumps(message, ensure_ascii=False))
        result["error"] = {"message": str(message), "code": "upstream_failed"}
    return result


def upstream_request(method, path, auth, body=None, timeout=120):
    headers = {
        "Accept": "application/json",
        "User-Agent": USER_AGENT,
    }
    if auth:
        headers["Authorization"] = auth
    data = None
    if body is not None:
        data = json_bytes(body)
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(UPSTREAM + path, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            raw = resp.read()
            content_type = resp.headers.get("Content-Type", "application/json")
            return resp.status, content_type, raw
    except urllib.error.HTTPError as exc:
        return exc.code, exc.headers.get("Content-Type", "application/json"), exc.read()


def read_json(handler):
    length = int(handler.headers.get("Content-Length", "0") or "0")
    raw = handler.rfile.read(length) if length else b"{}"
    if not raw:
        return {}
    return json.loads(raw.decode("utf-8"))


def data_url_from_upload(field):
    content = field.file.read()
    content_type = field.type or mimetypes.guess_type(field.filename or "")[0] or "application/octet-stream"
    encoded = base64.b64encode(content).decode("ascii")
    return f"data:{content_type};base64,{encoded}"


def read_multipart(handler):
    form = cgi.FieldStorage(
        fp=handler.rfile,
        headers=handler.headers,
        environ={
            "REQUEST_METHOD": "POST",
            "CONTENT_TYPE": handler.headers.get("Content-Type", ""),
        },
    )
    body = {}
    images = []
    for key in form.keys():
        values = form[key]
        if not isinstance(values, list):
            values = [values]
        for field in values:
            if getattr(field, "filename", None):
                if key in {"image", "images", "image_urls", "input_reference"}:
                    images.append(data_url_from_upload(field))
                continue
            value = field.value
            if key in body:
                if not isinstance(body[key], list):
                    body[key] = [body[key]]
                body[key].append(value)
            else:
                body[key] = value
    if images:
        body["image_urls"] = normalize_list(body.get("image_urls")) + images
    return body


def grok_body_from_request(body):
    size_aspect, size_resolution = size_to_aspect_and_resolution(body.get("size"))
    seconds = first_non_empty(body.get("seconds"), body.get("duration"), 4)
    prompt, inline_images = extract_prompt_and_images(body)
    grok = {
        "model": body.get("model"),
        "prompt": prompt,
        "seconds": parse_int(seconds, 4),
        "aspect_ratio": first_non_empty(body.get("aspect_ratio"), body.get("ratio"), size_aspect),
        "resolution": first_non_empty(body.get("resolution"), size_resolution),
    }
    images = dedupe_preserve_order(inline_images + extract_images(body))
    if images:
        grok["image_urls"] = images
    for key in ("seed", "watermark"):
        if key in body:
            grok[key] = body[key]
    return grok


class Handler(BaseHTTPRequestHandler):
    server_version = "grok-video-proxy/1.0"

    def log_message(self, fmt, *args):
        sys.stderr.write("%s - - [%s] %s\n" % (self.client_address[0], self.log_date_time_string(), fmt % args))

    def send_json(self, status, obj):
        data = json_bytes(obj)
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def send_raw(self, status, content_type, raw):
        self.send_response(status)
        self.send_header("Content-Type", content_type or "application/json")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path.rstrip("/")
        if path == "/health":
            self.send_json(200, {"ok": True, "upstream": UPSTREAM})
            return
        match_content = re.fullmatch(r"/v1/videos/([^/]+)/content", path)
        if match_content:
            self.handle_content(match_content.group(1))
            return
        match_task = re.fullmatch(r"/v1/videos/([^/]+)", path)
        if match_task:
            self.handle_poll(match_task.group(1))
            return
        match_generation = re.fullmatch(r"/v1/video/generations/([^/]+)", path)
        if match_generation:
            self.handle_poll(match_generation.group(1))
            return
        self.send_json(404, {"error": {"message": "not found", "type": "invalid_request_error"}})

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path.rstrip("/")
        if path not in {"/v1/videos", "/v1/video/generations"}:
            self.send_json(404, {"error": {"message": "not found", "type": "invalid_request_error"}})
            return
        try:
            content_type = self.headers.get("Content-Type", "")
            body = read_multipart(self) if content_type.startswith("multipart/form-data") else read_json(self)
            grok = grok_body_from_request(body)
            if not grok.get("model"):
                self.send_json(400, {"error": {"message": "model is required", "type": "invalid_request_error"}})
                return
            if not grok.get("prompt"):
                self.send_json(400, {"error": {"message": "prompt is required", "type": "invalid_request_error"}})
                return
            status, content_type, raw = upstream_request(
                "POST",
                "/v1/video/generations",
                self.headers.get("Authorization", ""),
                grok,
            )
            if status >= 400:
                self.send_raw(status, content_type, raw)
                return
            payload = json.loads(raw.decode("utf-8"))
            self.send_json(200, build_openai_task(payload))
        except Exception as exc:
            self.send_json(500, {"error": {"message": str(exc), "type": "server_error"}})

    def handle_poll(self, task_id):
        status, content_type, raw = upstream_request(
            "GET",
            "/v1/video/generations/" + urllib.parse.quote(task_id),
            self.headers.get("Authorization", ""),
        )
        if status >= 400:
            self.send_raw(status, content_type, raw)
            return
        try:
            payload = json.loads(raw.decode("utf-8"))
            self.send_json(200, build_openai_task(payload, task_id))
        except Exception:
            self.send_raw(status, content_type, raw)

    def handle_content(self, task_id):
        status, content_type, raw = upstream_request(
            "GET",
            "/v1/video/generations/" + urllib.parse.quote(task_id),
            self.headers.get("Authorization", ""),
        )
        if status >= 400:
            self.send_raw(status, content_type, raw)
            return
        payload = json.loads(raw.decode("utf-8"))
        video_url = extract_video_url(payload)
        if not video_url:
            self.send_json(409, {"error": {"message": "video is not ready", "type": "invalid_request_error"}})
            return
        req = urllib.request.Request(video_url, headers={"User-Agent": USER_AGENT}, method="GET")
        try:
            with urllib.request.urlopen(req, timeout=120) as resp:
                content = resp.read()
                self.send_response(200)
                self.send_header("Content-Type", resp.headers.get("Content-Type", "video/mp4"))
                self.send_header("Content-Length", str(len(content)))
                self.send_header("Cache-Control", "public, max-age=86400")
                self.end_headers()
                self.wfile.write(content)
        except urllib.error.HTTPError as exc:
            self.send_raw(exc.code, exc.headers.get("Content-Type", "text/plain"), exc.read())


def main():
    server = ThreadingHTTPServer((LISTEN, PORT), Handler)
    print(f"grok-video-proxy listening on {LISTEN}:{PORT}, upstream={UPSTREAM}", flush=True)
    server.serve_forever()


if __name__ == "__main__":
    main()

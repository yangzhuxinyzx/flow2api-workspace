#!/usr/bin/env python3
import http.client
import json
import os
import sys
import time
from dataclasses import dataclass
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qsl, urlencode, urlparse


FABLE_MODELS = {
    "claude-fable-5",
}

GLM_MODELS = {
    "glm-5.2",
}

KIRO_MODELS = {
    "claude-sonnet-5",
}

PUBLIC_MODELS = [
    "claude-fable-5",
    "glm-5.2",
    "claude-sonnet-5",
]

FABLE_REQUIRED_BETA = "claude-code-20250219"
FABLE_USER_AGENT = os.environ.get("FABLE_USER_AGENT", "claude-cli/2.1.195")


@dataclass(frozen=True)
class Route:
    name: str
    base_url_env: str
    api_key_env: str
    default_base_url: str

    @property
    def base_url(self) -> str:
        return os.environ.get(self.base_url_env, self.default_base_url).rstrip("/")

    @property
    def api_key(self) -> str:
        return os.environ.get(self.api_key_env, "")


FABLE_ROUTE = Route("fable", "FABLE_BASE_URL", "FABLE_API_KEY", "https://walkcoding.top")
GLM_ROUTE = Route("glm", "GLM_BASE_URL", "GLM_API_KEY", "https://xixiapi.cc")
KIRO_ROUTE = Route("kiro", "KIRO_BASE_URL", "KIRO_API_KEY", "https://wahaapi.top")


class RouteError(ValueError):
    pass


def normalize_model(model):
    cleaned = str(model or "").strip()
    if cleaned.endswith("[1m]"):
        cleaned = cleaned[:-4]
    return cleaned


def select_route(model):
    normalized = normalize_model(model)
    lookup = normalized.lower()

    if lookup in FABLE_MODELS:
        return FABLE_ROUTE, normalized
    if lookup in GLM_MODELS or lookup.startswith("glm-"):
        return GLM_ROUTE, normalized
    if lookup in KIRO_MODELS:
        return KIRO_ROUTE, normalized

    raise RouteError(f"unsupported model: {model}")


def merge_anthropic_beta(existing, required):
    values = [item.strip() for item in str(existing or "").split(",") if item.strip()]
    if required not in values:
        values.append(required)
    return ",".join(values)


def upstream_messages_path(route, incoming_path):
    parsed = urlparse(incoming_path)
    query_items = parse_qsl(parsed.query, keep_blank_values=True)
    if route.name == "fable" and not any(key == "beta" for key, _ in query_items):
        query_items.append(("beta", "true"))
    query = urlencode(query_items)
    return "/v1/messages" + (f"?{query}" if query else "")


def json_bytes(payload):
    return json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode("utf-8")


def make_error(status, message, error_type="invalid_request_error"):
    return {
        "type": "error",
        "error": {
            "type": error_type,
            "message": message,
        },
    }, status


class MixProxyHandler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    server_version = "claude-code-mix-proxy/1.0"

    def do_GET(self):
        path = urlparse(self.path).path
        if path == "/health":
            self.send_json(
                {
                    "ok": True,
                    "service": "claude-code-mix-proxy",
                    "routes": {
                        "fable": bool(FABLE_ROUTE.api_key),
                        "glm": bool(GLM_ROUTE.api_key),
                        "kiro": bool(KIRO_ROUTE.api_key),
                    },
                }
            )
            return

        if path in {"/v1/models", "/models"}:
            self.send_json(
                {
                    "data": [
                        {
                            "id": model,
                            "type": "model",
                            "display_name": model,
                            "created_at": "2026-07-02T00:00:00Z",
                        }
                        for model in PUBLIC_MODELS
                    ],
                    "has_more": False,
                    "first_id": PUBLIC_MODELS[0],
                    "last_id": PUBLIC_MODELS[-1],
                }
            )
            return

        self.send_json(*make_error(404, f"unknown path: {path}", "not_found_error"))

    def do_POST(self):
        path = urlparse(self.path).path
        if path not in {"/v1/messages", "/messages"}:
            self.send_json(*make_error(404, f"unknown path: {path}", "not_found_error"))
            return

        length = int(self.headers.get("content-length") or "0")
        raw_body = self.rfile.read(length)
        try:
            payload = json.loads(raw_body.decode("utf-8"))
        except json.JSONDecodeError as exc:
            self.send_json(*make_error(400, f"invalid JSON body: {exc}", "invalid_request_error"))
            return

        try:
            route, upstream_model = select_route(payload.get("model"))
        except RouteError as exc:
            self.send_json(*make_error(400, str(exc), "invalid_request_error"))
            return

        if not route.api_key:
            self.send_json(*make_error(502, f"route {route.name} is missing API key", "upstream_error"))
            return

        payload["model"] = upstream_model
        body = json_bytes(payload)
        started = time.time()
        try:
            self.forward_to_upstream(route, body, stream=bool(payload.get("stream")))
        except Exception as exc:
            self.log_error("route=%s model=%s failed: %s", route.name, upstream_model, exc)
            self.send_json(*make_error(502, f"upstream request failed through {route.name}: {exc}", "upstream_error"))
        finally:
            elapsed_ms = int((time.time() - started) * 1000)
            self.log_message("route=%s model=%s elapsed_ms=%s", route.name, upstream_model, elapsed_ms)

    def forward_to_upstream(self, route, body, stream=False):
        parsed = urlparse(route.base_url)
        if parsed.scheme not in {"http", "https"} or not parsed.netloc:
            raise ValueError(f"invalid base URL for {route.name}: {route.base_url}")

        upstream_path = parsed.path.rstrip("/") + upstream_messages_path(route, self.path)

        conn_cls = http.client.HTTPSConnection if parsed.scheme == "https" else http.client.HTTPConnection
        conn = conn_cls(parsed.netloc, timeout=int(os.environ.get("UPSTREAM_TIMEOUT_SECONDS", "600")))
        headers = self.build_upstream_headers(route, len(body))
        conn.request("POST", upstream_path, body=body, headers=headers)
        response = conn.getresponse()

        if stream:
            self.send_response(response.status, response.reason)
            self.copy_response_headers(response, streaming=True)
            self.end_headers()
            while True:
                chunk = response.read(8192)
                if not chunk:
                    break
                self.wfile.write(b"%X\r\n" % len(chunk))
                self.wfile.write(chunk)
                self.wfile.write(b"\r\n")
                self.wfile.flush()
            self.wfile.write(b"0\r\n\r\n")
            self.wfile.flush()
            conn.close()
            return

        response_body = response.read()
        self.send_response(response.status, response.reason)
        self.copy_response_headers(response, streaming=False, body_len=len(response_body))
        self.end_headers()
        self.wfile.write(response_body)
        conn.close()

    def build_upstream_headers(self, route, content_length):
        headers = {
            "authorization": f"Bearer {route.api_key}",
            "x-api-key": route.api_key,
            "anthropic-version": self.headers.get("anthropic-version", "2023-06-01"),
            "content-type": "application/json",
            "content-length": str(content_length),
            "accept": self.headers.get("accept", "application/json"),
            "user-agent": self.headers.get("user-agent", "claude-code-mix-proxy"),
        }
        beta = self.headers.get("anthropic-beta")
        if route.name == "fable":
            beta = merge_anthropic_beta(beta, FABLE_REQUIRED_BETA)
            headers["user-agent"] = FABLE_USER_AGENT
        if beta:
            headers["anthropic-beta"] = beta
        return headers

    def copy_response_headers(self, response, streaming=False, body_len=None):
        blocked = {
            "connection",
            "content-length",
            "transfer-encoding",
            "content-encoding",
            "keep-alive",
            "proxy-authenticate",
            "proxy-authorization",
            "te",
            "trailer",
            "upgrade",
        }
        for name, value in response.getheaders():
            if name.lower() not in blocked:
                self.send_header(name, value)
        if streaming:
            self.send_header("transfer-encoding", "chunked")
        else:
            self.send_header("content-length", str(body_len or 0))
        self.send_header("connection", "close")
        self.close_connection = True

    def send_json(self, payload, status=200):
        body = json_bytes(payload)
        self.send_response(status)
        self.send_header("content-type", "application/json; charset=utf-8")
        self.send_header("content-length", str(len(body)))
        self.send_header("connection", "close")
        self.end_headers()
        self.wfile.write(body)
        self.close_connection = True

    def log_message(self, fmt, *args):
        sys.stdout.write("%s - %s\n" % (self.log_date_time_string(), fmt % args))
        sys.stdout.flush()


def run():
    host = os.environ.get("MIX_PROXY_LISTEN", "0.0.0.0")
    port = int(os.environ.get("MIX_PROXY_PORT", "80"))
    server = ThreadingHTTPServer((host, port), MixProxyHandler)
    print(f"claude-code-mix-proxy listening on {host}:{port}", flush=True)
    server.serve_forever()


if __name__ == "__main__":
    run()

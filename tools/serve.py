"""Serve the atlas locally and reload open previews when public files change."""
from functools import partial
from hashlib import sha256
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

PUBLIC = Path(__file__).resolve().parents[1] / "public"
VERSION_PATH = "/__atlas_version"


def version():
    digest = sha256()
    for path in sorted(PUBLIC.rglob("*")):
        try:
            stat = path.stat()
        except FileNotFoundError:
            continue  # An editor may rename its temporary file during the scan.
        if path.is_file():
            digest.update(f"{path.relative_to(PUBLIC)}:{stat.st_mtime_ns}:{stat.st_size}\n".encode())
    return digest.hexdigest()


class PreviewHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def send_bytes(self, body, content_type):
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def preview(self):
        route = urlsplit(self.path).path
        if route == VERSION_PATH:
            self.send_bytes(version().encode(), "text/plain")
            return

        path = Path(self.translate_path(route))
        if route.endswith("/"):
            path = path / "index.html"
        if path.suffix == ".html" and path.is_file():
            revision = version()
            script = f"""<script>
  async function checkPreview() {{
    try {{
      const response = await fetch('{VERSION_PATH}');
      if (response.ok && await response.text() !== '{revision}') {{
        location.reload();
        return;
      }}
    }} catch {{ /* Retry when the local server comes back. */ }}
    setTimeout(checkPreview, 600);
  }}
  setTimeout(checkPreview, 600);
</script>"""
            html = path.read_text().replace("</body>", script + "\n</body>")
            self.send_bytes(html.encode(), "text/html; charset=utf-8")
            return

        # Rapid saves can share an HTTP Last-Modified timestamp.
        if "If-Modified-Since" in self.headers:
            del self.headers["If-Modified-Since"]
        if self.command == "HEAD":
            super().do_HEAD()
        else:
            super().do_GET()

    do_GET = preview
    do_HEAD = preview

    def log_request(self, code="-", size="-"):
        if self.path != VERSION_PATH:
            super().log_request(code, size)


if __name__ == "__main__":
    handler = partial(PreviewHandler, directory=str(PUBLIC))
    with ThreadingHTTPServer(("127.0.0.1", 8736), handler) as server:
        print("Atlas preview at http://127.0.0.1:8736/", flush=True)
        server.serve_forever()

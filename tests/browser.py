"""Run dashboard regression checks against the packaged browser component."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, HTTPServer
from pathlib import Path
import subprocess
import tempfile
import time


class DashboardHandler(SimpleHTTPRequestHandler):
    def do_POST(self):
        if self.path != "/test-result":
            self.send_error(404)
            return
        self.server.result = self.rfile.read(int(self.headers["Content-Length"])).decode()
        self.send_response(204)
        self.end_headers()


root = Path(__file__).resolve().parents[1]
with HTTPServer(("127.0.0.1", 0), partial(DashboardHandler, directory=root)) as server, tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as profile:
    server.timeout = 1
    server.result = ""
    url = f"http://127.0.0.1:{server.server_port}/tests/dashboard.html?report"
    chrome = subprocess.Popen(["google-chrome", "--headless", "--no-sandbox",
                               "--disable-dev-shm-usage", f"--user-data-dir={profile}", url])
    try:
        deadline = time.monotonic() + 60
        while not server.result and chrome.poll() is None and time.monotonic() < deadline:
            server.handle_request()
    finally:
        chrome.terminate()
        chrome.wait(timeout=10)
    print(server.result or "Browser did not report results", flush=True)
    if not server.result.startswith("PASS "):
        raise SystemExit(1)

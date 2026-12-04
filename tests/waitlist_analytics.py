"""Local-only waitlist event assertions; no live API or analytics traffic."""
import json
import shutil
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def log_message(self, *args):
        pass


server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
threading.Thread(target=server.serve_forever, daemon=True).start()
base = f"http://127.0.0.1:{server.server_port}"
checks = []
try:
    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path=shutil.which("chromium"), args=["--no-sandbox"]
        )
        for mode in [204, 400, 429, 500, "network", "absent", "throws"]:
            context = browser.new_context()
            context.route("https://**/*", lambda route: route.abort())
            context.route("**/analytics.js", lambda route: route.fulfill(
                content_type="application/javascript", body=""
            ))
            page = context.new_page()
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.goto(base + "/waitlist/")
            page.evaluate("window.captures = []")
            if mode != "absent":
                page.evaluate("""(throws) => {
                    window.posthog = {capture: (...args) => {
                        if (throws) throw Error('SDK failed');
                        window.captures.push(args);
                    }};
                }""", mode == "throws")
            def endpoint(route):
                if mode == "network":
                    route.abort()
                else:
                    route.fulfill(status=mode if isinstance(mode, int) else 204)
            page.route("**/api/waitlist", endpoint)
            # Invalid local fields must never emit the success event.
            page.locator("#apply-form").evaluate("form => form.dispatchEvent(new Event('submit', {cancelable:true}))")
            assert page.evaluate("captures.length") == 0
            page.locator('[name="email"]').fill("analytics-test@example.invalid")
            page.locator('[name="team_name"]').fill("Synthetic test")
            page.locator('[name="first_job"]').fill("Test locally")
            page.locator('[name="team_size"]').select_option("2-5")
            page.locator("#submit").click()
            success = mode in [204, "absent", "throws"]
            if success:
                page.locator("#received").wait_for(state="visible")
            else:
                page.locator("#form-error").wait_for(state="visible")
            assert page.evaluate("captures") == ([["waitlist_submitted"]] if mode == 204 else [])
            assert not errors, errors
            assert page.evaluate("localStorage.length + sessionStorage.length") == 0
            assert not context.cookies()
            checks.append(str(mode))
            context.close()
        browser.close()
    print(json.dumps({"passed": checks, "network": "all synthetic/intercepted"}))
finally:
    server.shutdown()

# Brief #36: the iPhone app build, checked in a browser with the phone side faked.
# Needs the app build:  npm run build:app   (writes out/). This suite serves out/ itself, the way Capacitor's iPhone
# file server does (an address with no file extension gets /index.html; a missing file fails), on NATIVE_PORT
# (default 8796). It does NOT use BASE and does not touch the web build.
# The phone is faked under @capacitor/core: window.CapacitorCustomPlatform = ios, and every plugin call
# (Preferences, LocalNotifications, App, Browser) goes to Python, which keeps the "phone's" state across page loads
# and browser contexts (a new context = iOS wiped the web view's storage; Preferences survives).
# Fix round (QA #36): the Writer's app words show only inside the app (sections 3, 8, 9), the card fits a 390 px
# phone (3), and changing the age answer cancels reminders (10).
# What it can't check (needs a real iPhone): Apple's real prompt, notifications actually arriving, Safari opening,
# safe areas, UserDefaults. See claude/build/36-ios-app-build.md.
import os as _os
REPO = _os.environ.get("REPO", _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))))
SHOTS_DIR = _os.environ.get("QA_SHOTS", "/tmp/qa-shots")
_os.makedirs(SHOTS_DIR, exist_ok=True)
CHROME = _os.environ.get("CHROME", "/usr/bin/google-chrome")
import json, re, sys, threading, datetime, mimetypes
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from urllib.parse import urlsplit, unquote
from playwright.sync_api import sync_playwright, expect

OUT = _os.path.join(REPO, "out")
PORT = int(_os.environ.get("NATIVE_PORT", "8796"))
B = f"http://localhost:{PORT}"
L = {l["order"]: l for l in json.load(open(REPO + "/lib/lessons.generated.json"))}
BY = {l["label"]: l for l in L.values() if not l["draft"]}
AGE, DONE, REM = "ai-academy:age-range:v1", "ai-academy:lessons-done:v1", "ai-academy:reminders:v1"
IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148"
res = []
def check(n, c): res.append(bool(c)); print(("PASS " if c else "FAIL ") + n); sys.stdout.flush()

if not _os.path.exists(_os.path.join(OUT, "index.html")):
    print("out/index.html missing: run `npm run build:app` first"); print("0/1 passed"); sys.exit(1)

# ---------- A file server that acts like Capacitor's on iPhone (ios/.../Router.swift + WebViewAssetHandler.swift)
missing = []
class Cap(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        path = unquote(urlsplit(self.path).path)
        if ".." in path.split("/"): self.send_error(400); return
        # Router.swift: no path extension -> /index.html, whatever the path.
        f = "/index.html" if _os.path.splitext(path)[1] == "" else path
        full = _os.path.join(OUT, f.lstrip("/"))
        if not _os.path.isfile(full):
            missing.append(path); self.send_error(404); return  # Capacitor fails the request
        data = open(full, "rb").read()
        self.send_response(200); self.send_header("Content-Type", mimetypes.guess_type(full)[0] or "application/octet-stream")
        self.send_header("Cache-Control", "no-cache"); self.send_header("Content-Length", str(len(data))); self.end_headers()
        try: self.wfile.write(data)
        except (BrokenPipeError, ConnectionResetError): pass  # the browser moved on (a prefetch was cancelled)
    def do_HEAD(self):
        path = unquote(urlsplit(self.path).path)
        f = "/index.html" if _os.path.splitext(path)[1] == "" else path
        full = _os.path.join(OUT, f.lstrip("/"))
        if not _os.path.isfile(full): self.send_error(404); return
        self.send_response(200); self.send_header("Content-Type", mimetypes.guess_type(full)[0] or "application/octet-stream"); self.send_header("Content-Length", str(_os.path.getsize(full))); self.end_headers()
srv = ThreadingHTTPServer(("127.0.0.1", PORT), Cap)
threading.Thread(target=srv.serve_forever, daemon=True).start()

# ---------- The fake phone (lives in Python, so it survives reloads and new contexts)
class Phone:
    def __init__(self): self.reset()
    def reset(self, perm="prompt", answer="granted"):
        self.prefs = {}; self.scheduled = {}; self.calls = []; self.perm = perm; self.answer = answer; self.opened = []; self.prompts = 0
    def call(self, plugin, method, opts):
        opts = opts or {}; self.calls.append((plugin, method))
        if plugin == "Preferences":
            if method == "get": return {"value": self.prefs.get(opts["key"])}
            if method == "set": self.prefs[opts["key"]] = opts["value"]; return {}
            if method == "remove": self.prefs.pop(opts["key"], None); return {}
            if method == "keys": return {"keys": list(self.prefs)}
            if method == "clear": self.prefs.clear(); return {}
        if plugin == "LocalNotifications":
            if method == "checkPermissions": return {"display": self.perm}
            if method == "requestPermissions":
                if self.perm == "prompt": self.prompts += 1; self.perm = self.answer
                return {"display": self.perm}
            if method == "schedule":
                for n in opts["notifications"]: self.scheduled[n["id"]] = n
                return {"notifications": [{"id": n["id"]} for n in opts["notifications"]]}
            if method == "cancel":
                for n in opts["notifications"]: self.scheduled.pop(n["id"], None)
                return {}
            if method == "getPending": return {"notifications": list(self.scheduled.values())}
        if plugin == "Browser" and method == "open": self.opened.append(opts["url"]); return {}
        return {}
phone = Phone()

MOCK = """
(() => {
  window.CapacitorCustomPlatform = { name: 'ios', plugins: {} };
  const p = (name, ...ms) => ({ name, methods: ms.map(m => ({ name: m, rtype: 'promise' })).concat([{ name: 'addListener', rtype: 'callback' }, { name: 'removeListener', rtype: 'promise' }, { name: 'removeAllListeners', rtype: 'promise' }]) });
  const listeners = {}; let n = 0;
  window.__fire = (plugin, ev, data) => (listeners[plugin + ':' + ev] || []).forEach(cb => cb(data));
  window.__listening = (plugin, ev) => (listeners[plugin + ':' + ev] || []).length;
  window.Capacitor = {
    PluginHeaders: [p('Preferences', 'get', 'set', 'remove', 'keys', 'clear'), p('LocalNotifications', 'schedule', 'cancel', 'checkPermissions', 'requestPermissions', 'getPending'), p('App', 'getInfo', 'exitApp'), p('Browser', 'open', 'close')],
    nativePromise: (plugin, method, opts) => method === 'removeListener' || method === 'removeAllListeners' ? Promise.resolve() : window.__phone(plugin, method, opts ? JSON.parse(JSON.stringify(opts)) : {}),
    nativeCallback: (plugin, method, opts, cb) => { const k = plugin + ':' + opts.eventName; (listeners[k] = listeners[k] || []).push(cb); return String(++n); },
  };
})();
"""

def app_ctx(b, seed=None, **kw):
    ctx = b.new_context(viewport={"width": 390, "height": 844}, user_agent=IPHONE, is_mobile=True, has_touch=True, device_scale_factor=2, **kw)
    ctx.set_default_timeout(60000)
    ctx.expose_function("__phone", phone.call)
    ctx.add_init_script(MOCK)
    if seed is not None:  # before any app code runs, first load only
        ctx.add_init_script("(s => { if (!sessionStorage.getItem('qa-seeded')) { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); sessionStorage.setItem('qa-seeded', '1'); } })(" + json.dumps(seed) + ")")
    return ctx
def settle(pg, ms=700):
    pg.wait_for_load_state("networkidle"); pg.wait_for_timeout(ms)
def ls(pg): return pg.evaluate("() => Object.fromEntries(Object.keys(localStorage).filter(k => k.startsWith('ai-academy:')).map(k => [k, localStorage.getItem(k)]))")
def finish(pg, l):
    pg.goto(B + "/"); settle(pg)
    pg.evaluate("h => { window.next ? window.next.router.push(h) : location.assign(h) }", f"/lessons/{l['slug']}")
    pg.wait_for_url(re.compile(re.escape(l["slug"]))); settle(pg)
    q = pg.locator("section[aria-labelledby=quiz-title]"); items = q.locator("ol > li")
    for i, x in enumerate(l["quiz"]):
        li = items.nth(i)
        if x["type"] == "choice": li.get_by_role("button", name=next(o["text"] for o in x["options"] if o["correct"]), exact=True).click()
        else: li.get_by_label("Your answer").fill(x["answers"][0]); li.get_by_role("button", name="Check").click()
    d = pg.locator("dialog[open]"); expect(d).to_be_visible(); pg.wait_for_timeout(600)
    return d
card = lambda pg: pg.locator("[data-nudge-card]")
def wait_card(pg):
    try: card(pg).wait_for(state="visible", timeout=8000)
    except Exception: pass
def hours_from_now(n): return (n["schedule"]["at"] if isinstance(n["schedule"]["at"], (int, float)) else None)
def at_of(n):
    v = n["schedule"]["at"]
    return datetime.datetime.fromisoformat(v.replace("Z", "+00:00")) if isinstance(v, str) else None
def quiet_rule(dt):
    return dt.replace(hour=17, minute=0, second=0, microsecond=0) if (dt.hour >= 21 or dt.hour < 8) else dt.replace(second=0, microsecond=0)

# Fix round (QA #36 M3 / L9): words shown inside the app vs the website's words, and line counts at 390 px.
def lines(loc):
    return loc.evaluate("e => { const r = document.createRange(); r.selectNodeContents(e); return new Set([...r.getClientRects()].filter(x => x.width > 0).map(x => Math.round(x.top))).size }")
def shows(pg, text): return pg.get_by_text(text, exact=False).first.is_visible() if pg.get_by_text(text, exact=False).count() else False
def answer_age(pg, label):
    pg.get_by_label(label, exact=True).check(); pg.get_by_role("button", name="Continue").click(); pg.wait_for_timeout(900)

ADULT = {AGE: "25+"}
L11 = BY["1.1"]

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])

    # 1. Cold load of a deep address (the risk from the plan): Capacitor sends Home's file; the app must still open the page.
    phone.reset(); ctx = app_ctx(b, seed=ADULT); pg = ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    raw = __import__("urllib.request").request.urlopen(B + f"/lessons/{BY['1.2']['slug']}").read().decode()
    check("server acts like Capacitor: a deep address gets Home's file", "Understand AI by" in raw)
    pg.goto(B + f"/lessons/{BY['1.2']['slug']}"); pg.wait_for_url(re.compile(re.escape(BY["1.2"]["slug"]) + "$")); settle(pg, 1200)
    h1 = pg.locator("main h1").first.inner_text()
    check(f"cold load /lessons/{BY['1.2']['slug']}: ends on that lesson, not Home ({h1!r})", BY["1.2"]["title"] in h1)
    pg.goto(B + "/course#unit-1-title"); pg.wait_for_url(re.compile(r"/course")); settle(pg, 1200)
    check("cold load /course#…: ends on the Course page", pg.locator("main h1").first.inner_text().strip() != "" and "Understand AI by" not in pg.locator("main").inner_text())
    pg.goto(B + "/me"); pg.wait_for_url(re.compile(r"/me$")); settle(pg, 1200)
    check("cold load /me: ends on Me (Reminders section there)", pg.locator("[data-me-reminders]").count() == 1)
    check("cold route is used once, then forgotten", pg.evaluate("sessionStorage.getItem('glimzu-app:cold-route')") is None)
    # Moving around with the router: every page's data files exist in out/
    missing.clear()
    pg.goto(B + "/"); settle(pg)
    for href in ["/course", f"/lessons/{L11['slug']}", "/units/how-ai-learns", "/lab/build-with-chatgpt", "/vault", "/badges", "/builds", "/about", "/privacy", "/me", "/"]:
        pg.evaluate("h => window.next.router.push(h)", href); pg.wait_for_url(re.compile(re.escape(href) + r"$")); settle(pg, 300)
    check(f"router moves between 11 pages with no missing file {missing[:3]}", not missing)
    check(f"no page errors {errs[:2]}", not errs)
    ctx.close()

    # 2. Web-only bits hidden in the app; calendar → "Remind me tomorrow"
    phone.reset(); ctx = app_ctx(b, seed={**ADULT, DONE: json.dumps([L11["order"]])}); pg = ctx.new_page()
    pg.goto(B + "/"); settle(pg, 1500)
    check("app: no calendar button", pg.get_by_role("button", name=re.compile("calendar", re.I)).count() == 0)
    check("app: 'Remind me tomorrow' + helper line", pg.get_by_role("button", name="Remind me tomorrow").count() == 1 and "One reminder tomorrow, set on this phone. Nothing is sent to us." in pg.locator("[data-remind-tomorrow]").inner_text())
    check("app: no home-screen tip after 1.1 on an iPhone", pg.locator("[data-home-tip]").count() == 0)
    ctx.close()

    # 3. The nudge card: after lesson 1.1's sheet, our card first; Apple's prompt only after "Yes"
    phone.reset(); ctx = app_ctx(b, seed=ADULT); pg = ctx.new_page()
    pg.goto(B + "/"); settle(pg)
    check("card: not before lesson 1.1", card(pg).count() == 0)
    d = finish(pg, L11)
    check("card: not while the end sheet is open", card(pg).count() == 0)
    check("no permission asked yet (no prompt on launch or lesson end)", phone.prompts == 0 and ("LocalNotifications", "requestPermissions") not in phone.calls)
    pg.keyboard.press("Escape"); wait_card(pg)
    c = card(pg)
    check("card: shows after the sheet closes, Writer's text", c.count() == 1 and "Want a nudge?" in c.inner_text() and "Get up to 2 reminders for a short lesson." in c.inner_text())
    check("card: says 'Turn them off on the Me page.' (Writer §1), not 'Settings'", "Turn them off on the Me page." in c.inner_text() and "Settings" not in c.inner_text())
    nb, ny, nn = lines(c.locator("p").first), lines(c.get_by_role("button", name="Yes, remind me")), lines(c.get_by_role("button", name="No thanks"))
    check(f"card at 390 px: body {nb} lines (max 3), 'Yes, remind me' {ny} line, 'No thanks' {nn} line (L9)", nb <= 3 and ny == 1 and nn == 1)
    c.screenshot(path=f"{SHOTS_DIR}/native-nudge-card.png")
    check("card: 'Yes, remind me' and 'No thanks'", c.get_by_role("button", name="Yes, remind me").count() == 1 and c.get_by_role("button", name="No thanks").count() == 1)
    before = datetime.datetime.now()
    c.get_by_role("button", name="Yes, remind me").click(); pg.wait_for_timeout(1200)
    check("Yes → Apple's prompt once → allowed", phone.prompts == 1 and phone.perm == "granted")
    check("Yes → card closes", card(pg).count() == 0)
    st = json.loads(ls(pg).get(REM, "{}"))
    check("Yes → saved: asked yes, on", st.get("asked") == "yes" and st.get("on") is True)
    check(f"Yes → day 2 and day 5 set (ids {sorted(phone.scheduled)})", sorted(phone.scheduled) == [2, 5])
    n2, n5 = phone.scheduled.get(2, {}), phone.scheduled.get(5, {})
    a2, a5 = at_of(n2) if n2 else None, at_of(n5) if n5 else None
    if a2 and a5:
        loc = lambda d: d.astimezone().replace(tzinfo=None)
        want2 = quiet_rule(before.replace(second=0, microsecond=0) + datetime.timedelta(days=1)); want5 = quiet_rule(before.replace(second=0, microsecond=0) + datetime.timedelta(days=4))
        check(f"day 2 time: next day same time, quiet hours → 17:00 ({loc(a2)} vs {want2})", abs((loc(a2) - want2).total_seconds()) <= 60)
        check(f"day 5 time: 4 days later ({loc(a5)} vs {want5})", abs((loc(a5) - want5).total_seconds()) <= 60)
    else: check("reminder times readable", False)
    check("day 2 / day 5 text = Writer's 2A / 5A", n2.get("title") == "How's Glimzu going?" and n5.get("title") == "One thing you'd change?" and "end of the Course page" in n2.get("body", ""))
    check("both open the Course page when tapped", n2.get("extra", {}).get("route") == "/course" and n5.get("extra", {}).get("route") == "/course")
    # Lesson finished → set again; app back to the front → set again
    k = len(phone.calls); pg.evaluate("window.dispatchEvent(new CustomEvent('ai-academy:lesson-done', { detail: { lesson: 99, done: [] } }))"); pg.wait_for_timeout(800)
    check("lesson finished → cancel + set again", ("LocalNotifications", "cancel") in phone.calls[k:] and ("LocalNotifications", "schedule") in phone.calls[k:])
    k = len(phone.calls); pg.evaluate("window.__fire('App', 'resume', {})"); pg.wait_for_timeout(800)
    check("back to the app (resume) → cancel + set again", ("LocalNotifications", "cancel") in phone.calls[k:] and ("LocalNotifications", "schedule") in phone.calls[k:])
    pg.reload(); settle(pg, 1200)
    check("card: never again after 'Yes'", card(pg).count() == 0)
    # Tap → Course page; an odd route → Home
    pg.evaluate("window.__fire('LocalNotifications', 'localNotificationActionPerformed', { actionId: 'tap', notification: { id: 2, extra: { route: '/course' } } })")
    pg.wait_for_url(re.compile(r"/course$")); check("tap a reminder → Course page", pg.url.endswith("/course"))
    pg.evaluate("window.__fire('LocalNotifications', 'localNotificationActionPerformed', { actionId: 'tap', notification: { id: 5, extra: { route: 'https://evil.example' } } })")
    pg.wait_for_url(re.compile(r"/$")); check("tap with an odd route → Home", urlsplit(pg.url).path == "/")
    # "Remind me tomorrow": one message, not two (that day's day 2 is skipped; day 5 stays)
    pg.get_by_role("button", name="Remind me tomorrow").click(); pg.wait_for_timeout(1000)
    check(f"Remind me tomorrow → ids 1 and 5, no day 2 ({sorted(phone.scheduled)})", sorted(phone.scheduled) == [1, 5])
    check("Remind me tomorrow → 'Done. We'll remind you tomorrow.'", "Done. We'll remind you tomorrow." in pg.locator("[data-remind-tomorrow]").inner_text())
    check("tomorrow's text is the Writer's", phone.scheduled.get(1, {}).get("title") == "Time for a short lesson?")
    pg.reload(); settle(pg, 1200)
    check("opened again the same day: still ids 1 and 5", sorted(phone.scheduled) == [1, 5])
    # Me: the switch; off cancels everything
    pg.evaluate("window.next.router.push('/me')"); pg.wait_for_url(re.compile("/me$")); settle(pg)
    sw = pg.get_by_role("switch", name="Lesson reminders")
    check("Me: 'Lesson reminders' switch, on", sw.count() == 1 and sw.get_attribute("aria-checked") == "true")
    check("Me: helper line", "Up to 2 reminders, 1 and 4 days after your last visit." in pg.locator("[data-me-reminders]").inner_text())
    pg.locator("[data-me-reminders]").screenshot(path=f"{SHOTS_DIR}/native-me-reminders.png")
    sw.click(); pg.wait_for_timeout(1000)
    check("switch off → nothing scheduled", phone.scheduled == {})
    check("switch off → 'Reminders are off. You can turn them back on here any time.'", "Reminders are off. You can turn them back on here any time." in pg.locator("[data-me-reminders]").inner_text() and sw.get_attribute("aria-checked") == "false")
    pg.reload(); settle(pg, 1200)
    check("switch off stays off after reopening (no reminders set on open)", phone.scheduled == {} and pg.get_by_role("switch", name="Lesson reminders").get_attribute("aria-checked") == "false")
    pg.get_by_role("switch", name="Lesson reminders").click(); pg.wait_for_timeout(1000)
    check("switch on again → day 2 and day 5", sorted(phone.scheduled) == [2, 5])
    # Test mode (testers' builds): 7 taps on the heading
    for _ in range(7): pg.locator("#me-reminders").click()
    pg.wait_for_timeout(800)
    a2 = at_of(phone.scheduled.get(2, {"schedule": {"at": "2000-01-01T00:00:00Z"}}))
    check("test mode: day 2 is ~1 minute away", a2 and abs((a2 - datetime.datetime.now(datetime.timezone.utc)).total_seconds() - 60) < 30 and pg.locator("[data-reminders-test]").count() == 1)
    check("test mode line = Writer §5", pg.locator("[data-reminders-test]").inner_text().strip() == "Test mode is on. With reminders on, they come 1 and 2 minutes from now. Opening the app starts the clock again. Tap Reminders 7 times to turn it off.")
    for _ in range(7): pg.locator("#me-reminders").click()
    pg.wait_for_timeout(500)
    # Clear my progress → every reminder cancelled, Preferences emptied of app keys
    check("Preferences holds the progress (write-through)", phone.prefs.get(AGE) == "25+" and L11["order"] in json.loads(phone.prefs.get(DONE, "[]")))
    pg.get_by_role("button", name=re.compile("Clear my progress")).click(); pg.get_by_role("button", name="Yes, clear it").click(); pg.wait_for_timeout(1200)
    check("Clear → no reminder left", phone.scheduled == {})
    check(f"Clear → no app key left in Preferences {list(phone.prefs)[:3]}", not [k for k in phone.prefs if k.startswith("ai-academy:")])
    ctx.close()

    # 4. "No thanks", and "Don't Allow"
    phone.reset(); ctx = app_ctx(b, seed={**ADULT, DONE: json.dumps([L11["order"]])}); pg = ctx.new_page()
    pg.goto(B + "/"); wait_card(pg)
    card(pg).get_by_role("button", name="No thanks").click(); pg.wait_for_timeout(400)
    check("No thanks → 'No problem. Glimzu is here whenever you want it.' + 'Got it'", "No problem. Glimzu is here whenever you want it." in card(pg).inner_text() and card(pg).get_by_role("button", name="Got it").count() == 1)
    check("No thanks → no prompt, nothing set", phone.prompts == 0 and phone.scheduled == {})
    card(pg).get_by_role("button", name="Got it").click(); pg.wait_for_timeout(300)
    check("'Got it' closes it; never again", card(pg).count() == 0 and json.loads(ls(pg)[REM])["asked"] == "no")
    ctx.close()
    phone.reset(answer="denied"); ctx = app_ctx(b, seed={**ADULT, DONE: json.dumps([L11["order"]])}); pg = ctx.new_page()
    pg.goto(B + "/"); wait_card(pg)
    card(pg).get_by_role("button", name="Yes, remind me").click(); pg.wait_for_timeout(800)
    check("Yes → Don't Allow → 'No problem…' line, nothing set", "No problem. Glimzu is here whenever you want it." in card(pg).inner_text() and phone.scheduled == {})
    card(pg).get_by_role("button", name="Got it").click()
    pg.evaluate("window.next.router.push('/me')"); pg.wait_for_url(re.compile("/me$")); settle(pg)
    check("Me after Don't Allow: switch off + 'Notifications for Glimzu are off in iPhone Settings.'", pg.get_by_role("switch", name="Lesson reminders").get_attribute("aria-checked") == "false" and "Notifications for Glimzu are off in iPhone Settings." in pg.locator("[data-me-reminders]").inner_text())
    pg.get_by_role("switch", name="Lesson reminders").click(); pg.wait_for_timeout(800)
    check("turn on after Don't Allow → 'To get reminders later, turn on notifications for Glimzu in your iPhone Settings.'", "To get reminders later, turn on notifications for Glimzu in your iPhone Settings." in pg.locator("[data-me-reminders]").inner_text() and phone.prompts == 1)
    pg.evaluate("window.next.router.push('/')"); pg.wait_for_url(re.compile(r"/$")); settle(pg)
    pg.get_by_role("button", name="Remind me tomorrow").click(); pg.wait_for_timeout(800)
    check("Remind me tomorrow after Don't Allow → iPhone Settings line, nothing set", "turn on notifications for Glimzu in your iPhone Settings" in pg.locator("[data-remind-tomorrow]").inner_text() and phone.scheduled == {})
    ctx.close()

    # 5. Under 13 / no age: nothing ever scheduled, no card
    phone.reset(perm="granted"); ctx = app_ctx(b, seed={DONE: json.dumps([L11["order"]]), REM: json.dumps({"asked": "yes", "on": True})}); pg = ctx.new_page()
    pg.goto(B + "/"); settle(pg, 1500)
    check("no saved age: no reminder set on open, no card", phone.scheduled == {} and card(pg).count() == 0)
    ctx.close()

    # 6. Storage: Preferences is the main copy; iOS wiping the web view's storage loses nothing
    phone.reset(); ctx = app_ctx(b, seed={**ADULT, DONE: json.dumps([1, 2]), "ai-academy:profile:v1": json.dumps({"nickname": "Nova"})}); pg = ctx.new_page()
    pg.goto(B + "/"); settle(pg, 1500)
    check(f"first launch: localStorage copied up to Preferences {phone.prefs.get(DONE)} {phone.prefs.get(AGE)}", phone.prefs.get(DONE) == json.dumps([1, 2]) and phone.prefs.get(AGE) == "25+")
    pg.evaluate("localStorage.setItem('ai-academy:lessons-done:v1', '[1,2,3]')"); pg.wait_for_timeout(400)
    check("a change is written through at once", phone.prefs.get(DONE) == "[1,2,3]")
    pg.evaluate("localStorage.removeItem('ai-academy:profile:v1')"); pg.wait_for_timeout(400)
    check("a removal is written through", "ai-academy:profile:v1" not in phone.prefs)
    pg.evaluate("localStorage.setItem('not-ours', 'x')"); pg.wait_for_timeout(300)
    check("other keys are not copied", "not-ours" not in phone.prefs)
    phone.prefs.pop(AGE)  # drift: the pause flush must repair it
    pg.evaluate("window.__fire('App', 'pause', {})"); pg.wait_for_timeout(800)
    check("going to the background: Preferences made an exact copy", phone.prefs.get(AGE) == "25+" and phone.prefs.get(DONE) == "[1,2,3]")
    ctx.close()
    ctx = app_ctx(b); pg = ctx.new_page(); loads = []
    pg.on("load", lambda: loads.append(pg.url))
    pg.goto(B + "/"); settle(pg, 2000)
    got = ls(pg)
    check(f"iOS wiped storage → restored from Preferences ({got.get(DONE)}, {got.get(AGE)})", got.get(DONE) == "[1,2,3]" and got.get(AGE) == "25+")
    check(f"restored → page reloaded once ({len(loads)} loads)", len(loads) == 2)
    check("restored → no age question (the learner is known again)", pg.evaluate("document.documentElement.dataset.age") != "ask")
    pg.reload(); settle(pg, 1200); loads.clear(); pg.reload(); settle(pg, 1200)
    check("next launch: in step, no extra reload", len(loads) == 1)
    ctx.close()

    # 7. Links to other sites open in Safari (Browser plugin), the app stays where it is
    phone.reset(); ctx = app_ctx(b, seed={**ADULT, DONE: json.dumps(list(range(1, 21))), REM: json.dumps({"asked": "no"})}); pg = ctx.new_page(); pages = []
    ctx.on("page", lambda x: pages.append(x))
    pg.goto(B + "/course"); pg.wait_for_url(re.compile("/course$")); settle(pg, 1200)
    fb = pg.get_by_role("link", name=re.compile("Open the feedback form"))
    if fb.count():
        fb.click(); pg.wait_for_timeout(600)
        check("feedback form → Safari, app stays on /course", phone.opened[-1:] == [fb.get_attribute("href")] and pg.url.endswith("/course") and len(pages) == 0)
    else: check("feedback card has no link in this build (no form URL set): skipped", True)
    pg.evaluate("window.next.router.push('/about')"); pg.wait_for_url(re.compile("/about$")); settle(pg)
    pg.locator("main details > summary").first.click()  # the photo credits are folded
    src = pg.locator("main details a[href^='https://'][target=_blank]").first
    want = src.get_attribute("href"); src.click(); pg.wait_for_timeout(600)
    check(f"About: photo credit link → Safari ({want})", phone.opened[-1:] == [want] and pg.url.endswith("/about") and len(pages) == 0)
    pg.evaluate("window.next.router.push('/lab/build-with-chatgpt')"); pg.wait_for_url(re.compile("/lab/build-with-chatgpt$")); settle(pg)
    gpt = pg.get_by_role("link", name=re.compile("Open ChatGPT")).first
    if gpt.count():
        gpt.click(); pg.wait_for_timeout(600)
        check("Project Lab: Open ChatGPT → Safari", phone.opened[-1:] == ["https://chatgpt.com/"] and "/lab/" in pg.url and len(pages) == 0)
    else: check("Project Lab: Open ChatGPT link found", False)
    k = len(phone.opened); pg.evaluate("window.next.router.push('/course')"); pg.wait_for_url(re.compile("/course$")); settle(pg)
    check("in-app links are not sent to Safari", len(phone.opened) == k)
    ctx.close()

    # 8. The same app build in a normal browser (not the app): website behaviour
    ctx = b.new_context(viewport={"width": 390, "height": 844}, user_agent=IPHONE, is_mobile=True, has_touch=True)
    ctx.add_init_script("(s => { if (!sessionStorage.getItem('qa-seeded')) { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); sessionStorage.setItem('qa-seeded', '1'); } })(" + json.dumps({**ADULT, DONE: json.dumps([L11["order"]])}) + ")")
    pg = ctx.new_page(); pg.goto(B + "/"); settle(pg, 1500)
    check("not in the app: calendar button, no 'Remind me tomorrow', no card", pg.get_by_role("button", name=re.compile("calendar", re.I)).count() == 1 and pg.get_by_role("button", name="Remind me tomorrow").count() == 0 and card(pg).count() == 0)
    check("not in the app: Capacitor says web", pg.evaluate("window.Capacitor.isNativePlatform()") is False)
    check("not in the app: Home shows the website's 'saved in this browser' line, not the app's", shows(pg, "Your progress is saved in this browser.") and not shows(pg, "Your progress is saved in the app, on this phone."))
    pg.evaluate("window.next.router.push('/privacy')"); pg.wait_for_url(re.compile("/privacy$")); settle(pg)
    check("not in the app: Privacy has the website's words, no reminder lines", shows(pg, "All of this is saved only in this browser, on this device.") and not shows(pg, "Your reminder choices") and not shows(pg, "Reminders are set by your iPhone itself") and shows(pg, "Clearing your browser's data for this website does the same."))
    ctx.close()

    # 9. Fix round (QA #36 M3): the Writer's app words, shown only inside the app; the website's words hidden there
    phone.reset(); ctx = app_ctx(b, seed={**ADULT, DONE: json.dumps(list(range(1, 21))), REM: json.dumps({"asked": "no"})}); pg = ctx.new_page()
    pg.goto(B + "/"); settle(pg, 1200)
    check("app: <html data-native> is set", pg.evaluate("document.documentElement.hasAttribute('data-native')"))
    check("app Home: 'Your progress is saved in the app, on this phone. Deleting the app deletes it.' (browser line hidden)", shows(pg, "Your progress is saved in the app, on this phone. Deleting the app deletes it.") and not shows(pg, "Your progress is saved in this browser."))
    def go(h):
        pg.evaluate("h => window.next.router.push(h)", h); pg.wait_for_url(re.compile(re.escape(h) + "$")); settle(pg, 500)
    go("/privacy")
    m = pg.locator("main")
    check("app Privacy: new last list item 'Your reminder choices, only if you answer the reminder card…'", m.locator("ul li", has_text="Your reminder choices").first.is_visible() and "only if you answer the reminder card, use the Lesson reminders switch or tap Remind me tomorrow." in m.inner_text())
    check("app Privacy: 'saved only in the app, on this phone' (browser line hidden)", shows(pg, "All of this is saved only in the app, on this phone.") and not shows(pg, "All of this is saved only in this browser"))
    check("app Privacy: reminders paragraph", shows(pg, "Reminders are set by your iPhone itself, on this phone."))
    check("app Privacy: clear paragraph names reminder choices and cancelling; 'Deleting the app does the same.'", shows(pg, "It also cancels any reminders.") and shows(pg, "Deleting the app does the same.") and not shows(pg, "Clearing your browser's data"))
    go("/me")
    check("app Me: 'Your reminder choices' in 'Saved on this device only'", m.locator("ul li", has_text="Your reminder choices").first.is_visible())
    check("app Me: 'reminders are set by this phone. Another phone, or the website, starts fresh.'", shows(pg, "Nothing is sent to us, and reminders are set by this phone. Another phone, or the website, starts fresh.") and not shows(pg, "Another device starts fresh."))
    check("app Me: 'from this phone and cancels any reminders.'", shows(pg, "It removes everything in the list above from this phone and cancels any reminders.") and not shows(pg, "from this device."))
    pg.get_by_role("button", name=re.compile("Clear my progress")).click(); pg.wait_for_timeout(300)
    check("app Clear confirm: 'Clear everything on this phone? … reminder choices … any reminders are cancelled.'", shows(pg, "Clear everything on this phone?") and shows(pg, "any reminders are cancelled") and not shows(pg, "Clear everything on this device?"))
    pg.get_by_role("button", name="Cancel").click(); pg.wait_for_timeout(200)
    go("/badges")
    check("app Badges: 'Rewards live on this phone only.'", shows(pg, "Rewards live on this phone only.") and not shows(pg, "Rewards live in this browser only."))
    go("/projects/p1-scam-message-detector")
    check("app Project: checklist 'Saved on this phone.' and tester 'saved on this phone only'", shows(pg, "Tick each one when you've done it. Saved on this phone.") and shows(pg, "Your work is saved on this phone only.") and not shows(pg, "Saved in this browser.") and not shows(pg, "saved in this browser only"))
    msgs = []
    def on_dialog(d): msgs.append(d.message); d.dismiss()
    pg.on("dialog", on_dialog)
    pg.get_by_role("button", name="Start over").first.click(); pg.wait_for_timeout(300)
    pg.remove_listener("dialog", on_dialog)
    check(f"app Scam Tester: 'Start over?' says 'on this phone' ({msgs[:1]})", msgs[:1] == ["Start over? This clears your rules, examples, checklist and final-test runs on this phone."])
    meta = lambda: pg.evaluate("document.querySelector('meta[name=description]')?.content")
    go("/badges"); bm = meta(); go("/builds"); um = meta()
    check(f"app Badges / My builds descriptions: 'Saved on this phone only.' ({bm!r}, {um!r})", bm == "Your XP, badges and day streak. Saved on this phone only." and um == "What you've built, your XP, streak and badges. Saved on this phone only.")
    go("/about")
    check("app About: 'Your progress stays in the app, on your phone.'", shows(pg, "Your progress stays in the app, on your phone.") and not shows(pg, "Your progress stays in your browser"))
    pg.locator("main details > summary").first.click(); pg.wait_for_timeout(200)
    a1 = pg.locator("main details a[target=_blank]").first
    check(f"app About: photo credit link is read as '… (opens in Safari)' ({a1.evaluate('e => e.innerText')!r})", a1.evaluate("e => e.innerText").endswith("(opens in Safari)"))
    les = BY["5.2"]
    go(f"/lessons/{les['slug']}")
    check("app lesson 5.2: 'Open your AI assistant in Safari or its own app.'", pg.locator("main").get_by_text("Open your AI assistant in Safari or its own app.").count() >= 1 and not shows(pg, "Open your AI assistant in another browser tab."))
    go("/lab/build-with-chatgpt")
    gpt = pg.get_by_role("link", name=re.compile("Open ChatGPT")).first
    check(f"app Project Lab: link reads 'Open ChatGPT in Safari' only ({gpt.evaluate('e => e.innerText').strip()!r})", gpt.evaluate("e => e.innerText").strip() == "Open ChatGPT in Safari")
    go("/course")
    fb = pg.get_by_role("link", name=re.compile("Open the feedback form"))
    if fb.count(): check(f"app Course: feedback link read as '… (opens in Safari)' ({fb.evaluate('e => e.innerText').strip()!r})", fb.evaluate("e => e.innerText").strip().endswith("(opens in Safari)"))
    else: check("feedback card has no link in this build (no form URL set): skipped", True)
    ctx.close()

    # 10. Fix round (QA #36 L6): changing the age answer cancels reminders; a new 13+ answer sets them again
    phone.reset(perm="granted"); ctx = app_ctx(b, seed={**ADULT, DONE: json.dumps([L11["order"]]), REM: json.dumps({"asked": "yes", "on": True})}); pg = ctx.new_page()
    pg.goto(B + "/me"); pg.wait_for_url(re.compile("/me$")); settle(pg, 1200)
    check(f"set up: day 2 and day 5 set ({sorted(phone.scheduled)})", sorted(phone.scheduled) == [2, 5])
    pg.get_by_role("button", name=re.compile("Change")).first.click(); pg.wait_for_timeout(900)
    check(f"'Change' on the age answer → every reminder cancelled ({sorted(phone.scheduled)})", phone.scheduled == {})
    answer_age(pg, "25 or older")
    check(f"new 13+ answer → day 2 and day 5 set again ({sorted(phone.scheduled)})", sorted(phone.scheduled) == [2, 5])
    pg.evaluate("window.next.router.push('/me')"); pg.wait_for_url(re.compile("/me$")); settle(pg)
    pg.get_by_role("button", name=re.compile("Change")).first.click(); pg.wait_for_timeout(600)
    answer_age(pg, "Under 13")
    check(f"Under 13 → nothing scheduled, nothing saved ({sorted(phone.scheduled)}, {list(ls(pg))[:3]})", phone.scheduled == {} and not ls(pg))
    pg.reload(); settle(pg, 1200)
    check("Under 13 → still nothing scheduled after reopening", phone.scheduled == {})
    ctx.close()
    b.close()
srv.shutdown()
print(f"{sum(res)}/{len(res)} passed")

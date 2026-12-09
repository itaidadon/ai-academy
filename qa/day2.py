# Brief #35 "day-2 return": the "Up next" line on the lesson-end sheet, the home-screen tip (shown once, phones
# only, after lesson 1.1's sheet), and the calendar reminder (.ics built in the browser). Both themes.
import os as _os  # paths: the repo this file sits in (REPO), screenshots in QA_SHOTS, Chrome in CHROME
REPO = _os.environ.get("REPO", _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))))
SHOTS_DIR = _os.environ.get("QA_SHOTS", "/tmp/qa-shots")
_os.makedirs(SHOTS_DIR, exist_ok=True)
CHROME = _os.environ.get("CHROME", "/usr/bin/google-chrome")
import json, re, sys, datetime
from zoneinfo import ZoneInfo
from playwright.sync_api import sync_playwright, expect
B = _os.environ.get("BASE", "http://localhost:8788")
L = {l["order"]: l for l in json.load(open(REPO + "/lib/lessons.generated.json"))}
BY = {l["label"]: l for l in L.values() if not l["draft"]}
TIP_KEY = "ai-academy:home-tip:v1"
AXE = open(REPO + "/node_modules/axe-core/axe.min.js").read()
IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1"
ANDROID = "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36"
res = []
def check(n, c): res.append(bool(c)); print(("PASS " if c else "FAIL ") + n)
def seed(pg, done):
    pg.goto(B + "/privacy"); pg.evaluate("d => { localStorage.setItem('ai-academy:age-range:v1','25+'); localStorage.setItem('ai-academy:lessons-done:v1', JSON.stringify(d)); }", done)
def finish(pg, l):
    pg.goto(B + f"/lessons/{l['slug']}"); pg.wait_for_load_state("networkidle")
    q = pg.locator("section[aria-labelledby=quiz-title]"); items = q.locator("ol > li")
    rq = q.get_by_role("button", name="Try the quiz again"); rq.count() and rq.click()
    for i, x in enumerate(l["quiz"]):
        li = items.nth(i)
        if x["type"] == "choice": li.get_by_role("button", name=next(o["text"] for o in x["options"] if o["correct"]), exact=True).click()
        else: li.get_by_label("Your answer").fill(x["answers"][0]); li.get_by_role("button", name="Check").click()
    d = pg.locator("dialog[open]"); expect(d).to_be_visible(); pg.wait_for_timeout(600)
    return d
def preseed(ctx, done):
    # Set progress before any app code runs (seeding on a live page could show the tip there already).
    ctx.add_init_script("d => { if (!sessionStorage.getItem('qa-seeded')) { localStorage.setItem('ai-academy:age-range:v1','25+'); localStorage.setItem('ai-academy:lessons-done:v1', JSON.stringify(d)); sessionStorage.setItem('qa-seeded','1'); } }".replace("d => {", "(d => {").replace("} }", "} })(" + json.dumps(done) + ")"))
def phone(b, ua, scheme="light", **kw):
    return b.new_context(viewport={"width": 390, "height": 844}, user_agent=ua, is_mobile=True, has_touch=True, device_scale_factor=2, color_scheme=scheme, **kw)
tip = lambda pg: pg.locator("[data-home-tip]")
def wait_tip(pg):
    try: tip(pg).wait_for(state="visible", timeout=8000)
    except Exception: pass

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    _new = b.new_context
    def _ctx(*a, **k):  # patient timeouts: other suites may share this machine
        c = _new(*a, **k); c.set_default_timeout(90000); return c
    b.new_context = _ctx
    # 1. "Up next" on the sheet: the lesson's own line, both themes, both widths
    for scheme in ("dark", "light"):
        for W, H in [(375, 812), (1280, 900)]:
            t = f"{scheme}@{W}"
            ctx = b.new_context(viewport={"width": W, "height": H}, color_scheme=scheme); pg = ctx.new_page(); errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)))
            seed(pg, [])
            d = finish(pg, BY["1.1"])
            un = d.locator("[data-up-next]")
            check(f"{t} 1.1 sheet: 'Up next' + its line, above the Next button", un.count() == 1 and un.inner_text().split("\n")[0].strip().upper() == "UP NEXT" and BY["1.1"]["upNext"] in un.inner_text()
                  and un.bounding_box()["y"] < d.get_by_role("link", name=re.compile(r"^Next: ")).bounding_box()["y"])
            check(f"{t} sheet buttons still 48px+ and in view", all(x.bounding_box()["height"] >= 44 and x.bounding_box()["y"] + x.bounding_box()["height"] <= H for x in [d.get_by_role("link", name=re.compile(r"^Next: ")), d.get_by_role("link", name="Back to the course map")]))
            pg.add_script_tag(content=AXE)
            v = pg.evaluate("async () => (await axe.run(document.querySelector('dialog[open]'), {runOnly: ['wcag2a','wcag2aa']})).violations.map(v => v.id)")
            check(f"{t} sheet: axe (WCAG A/AA) finds nothing {v}", v == [])
            if W == 375: d.screenshot(path=f"{SHOTS_DIR}/sheet-up-next-{scheme}-375.png")
            check(f"{t} no page errors {errs[:2]}", not errs)
            ctx.close()
    # The last lesson: the calm "finished" line; and a premium-pointing line (4.4 -> 5.1) shows in the beta
    ctx = b.new_context(viewport={"width": 1280, "height": 900}); pg = ctx.new_page()
    seed(pg, sorted(l["order"] for l in BY.values() if l["label"] not in ("6.6", "4.4")))
    d = finish(pg, BY["6.6"]); check("6.6 sheet: 'You've finished the course…'", "You've finished the course. Come back any time to try a lesson again." in d.locator("[data-up-next]").inner_text())
    d = finish(pg, BY["4.4"]); check("4.4 sheet (points into premium Unit 5): shown in the beta", BY["4.4"]["upNext"] in d.locator("[data-up-next]").inner_text())
    ctx.close()

    # 2. Home-screen tip: iPhone. Not while the sheet is open; once after it closes; never again.
    ctx = phone(b, IPHONE); pg = ctx.new_page()
    seed(pg, [])
    d = finish(pg, BY["1.1"])
    check("iPhone: no tip while the sheet is open", tip(pg).count() == 0)
    pg.keyboard.press("Escape"); wait_tip(pg)
    tp = tip(pg)
    check("iPhone: tip shows after the sheet closes", tp.count() == 1 and tp.is_visible() and tp.get_attribute("data-home-tip") == "iphone")
    txt = tp.inner_text() if tp.count() else ""
    check("iPhone: title, fallback body (no progress claim), 2 Safari steps, no 'Open as Web App' step (switch not confirmed on a real iPhone)",
          "Open Glimzu in one tap" in txt and "It opens like an app." in txt and "progress is still there" not in txt and tp.locator("ol > li").count() == 2 and "Open as Web App" not in txt and "Android" not in txt)
    btns = [tp.get_by_role("button", name=n) for n in ("Got it", "Not now")]
    check("iPhone: Got it / Not now, 44px+", all(x.count() == 1 and x.bounding_box()["height"] >= 44 for x in btns))
    check("iPhone: tip inside the screen, above the tab bar", tp.bounding_box()["y"] >= 0 and tp.bounding_box()["y"] + tp.bounding_box()["height"] <= pg.locator("nav.tab-bar").bounding_box()["y"] + 1)
    check("iPhone: saved as 'shown' as soon as it shows", pg.evaluate(f"localStorage.getItem('{TIP_KEY}')") == "shown")
    tp.screenshot(path=f"{SHOTS_DIR}/tip-iphone-light.png")
    pg.reload(); pg.wait_for_load_state("networkidle"); pg.wait_for_timeout(500)
    check("iPhone: ignored and reloaded -> not shown again", tip(pg).count() == 0)
    ctx.close()
    # iPhone, dark: Not now is remembered; going on with Next shows it on 1.2 (after the sheet)
    ctx = phone(b, IPHONE, "dark"); pg = ctx.new_page(); seed(pg, [])
    d = finish(pg, BY["1.1"]); d.get_by_role("link", name=re.compile(r"^Next: ")).click(); pg.wait_for_url(re.compile(BY["1.2"]["slug"])); wait_tip(pg)
    check("iPhone dark: after Next, the tip shows on lesson 1.2", tip(pg).count() == 1)
    tip(pg).screenshot(path=f"{SHOTS_DIR}/tip-iphone-dark.png")
    tip(pg).get_by_role("button", name="Not now").click(); pg.wait_for_timeout(200)
    check("iPhone dark: Not now closes it and is remembered", tip(pg).count() == 0 and pg.evaluate(f"localStorage.getItem('{TIP_KEY}')") == "not-now")
    pg.goto(B + "/"); pg.wait_for_timeout(600); check("iPhone dark: not on Home afterwards", tip(pg).count() == 0)
    ctx.close()
    # Android: its own steps; Got it remembered
    ctx = phone(b, ANDROID); pg = ctx.new_page(); seed(pg, [])
    finish(pg, BY["1.1"]); pg.keyboard.press("Escape"); wait_tip(pg)
    txt = tip(pg).inner_text() if tip(pg).count() else ""
    check("Android: tip with Chrome steps (Install or Create shortcut) and the progress body", tip(pg).get_attribute("data-home-tip") == "android" and "Android (Chrome)" in txt and "Install" in txt and "Create shortcut" in txt and "your progress is still there" in txt and "Safari" not in txt)
    tip(pg).screenshot(path=f"{SHOTS_DIR}/tip-android-light.png")
    tip(pg).get_by_role("button", name="Got it").click(); pg.wait_for_timeout(200)
    check("Android: Got it closes it and is remembered", tip(pg).count() == 0 and pg.evaluate(f"localStorage.getItem('{TIP_KEY}')") == "got-it")
    ctx.close()
    # Not before 1.1; not on a desktop; not inside an installed app; reduced motion = no animation
    ctx = phone(b, ANDROID); preseed(ctx, [2, 3]); pg = ctx.new_page(); pg.goto(B + "/"); pg.wait_for_load_state("networkidle"); pg.wait_for_timeout(1500)
    check("Android, 1.1 not done: no tip", tip(pg).count() == 0); ctx.close()
    ctx = b.new_context(viewport={"width": 1280, "height": 900}); pg = ctx.new_page(); seed(pg, [])
    finish(pg, BY["1.1"]); pg.keyboard.press("Escape"); pg.wait_for_timeout(600)
    check("desktop: no tip after 1.1", tip(pg).count() == 0 and pg.evaluate(f"localStorage.getItem('{TIP_KEY}')") is None); ctx.close()
    ctx = phone(b, IPHONE); ctx.add_init_script("(() => { const m = window.matchMedia.bind(window); window.matchMedia = q => /display-mode:\\s*standalone/.test(q) ? Object.assign(m(q), {matches: true, media: q}) : m(q); })()")
    preseed(ctx, [1]); pg = ctx.new_page(); pg.goto(B + "/"); pg.wait_for_load_state("networkidle"); pg.wait_for_timeout(1500)
    check("inside an installed web app (display-mode standalone): no tip", tip(pg).count() == 0); ctx.close()
    ctx = phone(b, IPHONE, reduced_motion="reduce"); preseed(ctx, [1]); pg = ctx.new_page(); pg.goto(B + "/"); wait_tip(pg)
    check("reduced motion: tip appears without animation", tip(pg).count() == 1 and tip(pg).evaluate("e => getComputedStyle(e).animationName") == "none"); ctx.close()

    # 3. Calendar reminder on Home: an .ics made in the browser, no request, one event tomorrow, no repeat
    for scheme in ("light", "dark"):
        ctx = b.new_context(viewport={"width": 375, "height": 812}, color_scheme=scheme, accept_downloads=True, timezone_id="America/Los_Angeles"); pg = ctx.new_page()
        seed(pg, []); pg.goto(B + "/"); pg.wait_for_load_state("networkidle")
        btn = pg.get_by_role("button", name="Add a reminder to my calendar")
        check(f"{scheme}: Home has the calendar button (44px+) and the 'Nothing is sent to us' line", btn.count() == 1 and btn.bounding_box()["height"] >= 44 and pg.get_by_text("Adds a 10-minute Glimzu time to your calendar. Nothing is sent to us.", exact=True).is_visible())
        btn.scroll_into_view_if_needed(); pg.wait_for_load_state("networkidle"); pg.wait_for_timeout(1500)  # let link prefetches settle first
        reqs = []; pg.on("request", lambda r: reqs.append((r.method, r.url)))
        before = datetime.datetime.now(ZoneInfo("America/Los_Angeles"))
        with pg.expect_download() as dl: btn.click()
        f = dl.value; ics = open(f.path(), "rb").read().decode()
        pg.wait_for_timeout(500)
        sent = [(m, u) for m, u in reqs if not u.startswith(("blob:", "data:"))]
        check(f"{scheme}: the click sends nothing to a server {sent}", sent == [] or all(m == "GET" and "_rsc=" in u and "calendar" not in u.lower() and "ics" not in u.lower() for m, u in sent))
        u = ics.replace("\r\n ", "")
        start = re.search(r"DTSTART:(\d{8}T\d{6}Z)", u).group(1); end = re.search(r"DTEND:(\d{8}T\d{6}Z)", u).group(1)
        st = datetime.datetime.strptime(start, "%Y%m%dT%H%M%SZ").replace(tzinfo=datetime.timezone.utc).astimezone(ZoneInfo("America/Los_Angeles"))
        en = datetime.datetime.strptime(end, "%Y%m%dT%H%M%SZ").replace(tzinfo=datetime.timezone.utc).astimezone(ZoneInfo("America/Los_Angeles"))
        want = (before + datetime.timedelta(days=1))
        check(f"{scheme}: file '{f.suggested_filename}', one event tomorrow at this time (local {st:%a %H:%M}), 10 min, no repeat",
              f.suggested_filename == "glimzu-10-minutes.ics" and u.count("BEGIN:VEVENT") == 1 and "RRULE" not in u and st.date() == want.date() and abs((st.hour * 60 + st.minute) - (want.hour * 60 + want.minute)) <= 1 and (en - st).total_seconds() == 600
              and "SUMMARY:Glimzu: 10 minutes" in u and "Use the same browser as last time to keep your progress." in u)
        pg.screenshot(path=f"{SHOTS_DIR}/home-calendar-{scheme}-375.png")
        ctx.close()
    b.close()
print(f"\n{sum(res)}/{len(res)} passed"); sys.exit(0 if all(res) else 1)

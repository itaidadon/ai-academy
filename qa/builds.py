# Brief #17 step 8: My builds (/builds). Both themes, 375 and 1280.
import os as _os  # paths: the repo this file sits in (REPO), screenshots in QA_SHOTS, Chrome in CHROME
REPO = _os.environ.get("REPO", _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))))
SHOTS_DIR = _os.environ.get("QA_SHOTS", "/tmp/qa-shots")
for _d in ("", "units", "locks", "polish", "vault"): _os.makedirs(_os.path.join(SHOTS_DIR, _d), exist_ok=True)
CHROME = _os.environ.get("CHROME", "/usr/bin/google-chrome")
import json, re
from playwright.sync_api import sync_playwright
B = __import__("os").environ.get("BASE", "http://localhost:8788")
L = {l["order"]: l for l in json.load(open(REPO + "/lib/lessons.generated.json"))}
U = {u["unit"]: u for u in json.load(open(REPO + "/lib/units.generated.json"))}
G = json.load(open(REPO + "/lib/glossary.generated.json"))
NW = sum(1 for w in G if w["unit"] in U)  # vault words on the site
NW26 = sum(1 for w in G if w["unit"] in U and w["lesson"] <= 26)  # unlocked by lessons 1-26
NB = 4 + len(U) + (4 if 3 in U else 0)
res = []
def check(n, c): res.append((n, bool(c))); print(("PASS " if c else "FAIL ") + n)
def seed_done(pg, ns): pg.evaluate(f"localStorage.setItem('ai-academy:lessons-done:v1', {json.dumps(json.dumps(ns))})")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    for scheme in ["dark", "light"]:
        for W, H in [(375, 812), (1280, 900)]:
            t = f"@{W} {scheme}"
            ctx = b.new_context(viewport={"width": W, "height": H}, color_scheme=scheme); pg = ctx.new_page(); errs = []
            pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None); pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.goto(B + "/privacy"); pg.evaluate("localStorage.setItem('ai-academy:age-range:v1','25+')")
            pg.goto(B + "/builds"); pg.wait_for_timeout(400)
            check(f"{t} h1 My builds, noindex", pg.get_by_role("heading", level=1).inner_text() == "My builds" and "noindex" in (pg.locator("meta[name=robots]").get_attribute("content") or ""))
            stats = pg.locator("#main ul").first.inner_text()
            check(f"{t} fresh stats: 0 XP, 0 day streak, 0 of {NW} words", re.search(r"0\s*XP", stats) and re.search(r"0\s*day streak", stats) and re.search(rf"0\s*of {NW} words", stats))
            s3 = pg.locator("section[aria-labelledby=build-3-title]"); s4 = pg.locator("section[aria-labelledby=build-4-title]")
            check(f"{t} unit 3 fresh: not built yet, 'Open the tester'", "after you run the final test" in s3.inner_text() and "Built" not in s3.inner_text() and s3.get_by_role("link", name=re.compile("Open the tester")).count() == 1)
            check(f"{t} unit 4: '0 of 6 lessons done', Next: 6.1 -> lab", "0 of 6 lessons done" in s4.inner_text() and s4.get_by_role("link", name=re.compile(r"^Next: 6\.1 ")).get_attribute("href") == "/lab/build-with-chatgpt")
            tr = pg.locator("section[aria-labelledby=trophy-title]")
            check(f"{t} trophy shelf: 0 of {NB} earned, {NB} medallions, link to badges", f"0 of {NB} earned" in tr.inner_text() and tr.locator("li").count() == NB and tr.get_by_role("link", name=re.compile("See all badges")).get_attribute("href") == "/badges")
            check(f"{t} tab 'My builds' current", pg.locator("nav[aria-label=Main] a[aria-current=page]").filter(has_text="My builds").count() >= 1)
            # Make a detector: catch up in 5.7 (runs the final test with the stated starting point), then compare with the unit summary
            seed_done(pg, list(range(1, 19)))
            pg.goto(B + f"/lessons/{L[19]['slug']}"); pg.wait_for_timeout(500)
            pg.get_by_role("button", name="Catch me up").click(); pg.wait_for_timeout(300)
            if pg.get_by_role("button", name="Yes, replace my work").count(): pg.get_by_role("button", name="Yes, replace my work").click()
            pg.goto(B + "/units/scam"); pg.wait_for_timeout(500)
            want = {k: pg.locator(f"[data-built={k}]").first.inner_text() for k in ["rulesRight", "rulesTotal", "rulesMissed", "rulesBlocked"] if pg.locator(f"[data-built={k}]").count()}
            pg.goto(B + "/builds"); pg.wait_for_timeout(500)
            txt = s3.inner_text()
            got = re.search(r"Right\s*(\d+) of (\d+)\s*Scams missed\s*(\d+)\s*False alarms\s*(\d+)", txt)
            check(f"{t} unit 3 built: same numbers as the unit summary {want}", "Built" in txt and got and want and [got.group(1), got.group(2), got.group(3), got.group(4)] == [want.get("rulesRight"), want.get("rulesTotal"), want.get("rulesMissed"), want.get("rulesBlocked")])
            seed_done(pg, list(range(1, 24))); pg.goto(B + "/builds"); pg.wait_for_timeout(400)
            check(f"{t} unit 4: '3 of 6 lessons done', Next: 6.4", "3 of 6 lessons done" in s4.inner_text() and s4.get_by_role("link", name=re.compile(r"^Next: 6\.4 ")).count() == 1)
            seed_done(pg, list(range(1, 27))); pg.goto(B + "/builds"); pg.wait_for_timeout(600)
            check(f"{t} all done (1-26): 'All 6 lessons done', XP shown, words {NW26} of {NW}", "All 6 lessons done" in s4.inner_text() and re.search(rf"{NW26}\s*of {NW} words", pg.locator("#main ul").first.inner_text()))
            small = pg.evaluate("""() => [...document.querySelectorAll('#main a, #main button, nav a')].filter(e => e.offsetParent).map(e => [e.innerText.trim().slice(0,30), Math.round(e.getBoundingClientRect().height)]).filter(([_, h]) => h < 44)""")
            check(f"{t} 44px targets {small[:4]}", small == [])
            check(f"{t} no sideways scroll", pg.evaluate("document.documentElement.scrollWidth <= window.innerWidth"))
            keys = pg.evaluate("Object.keys(localStorage).sort()")
            check(f"{t} nothing new saved by the page {keys}", all(k in ("ai-academy:age-range:v1", "ai-academy:lessons-done:v1", "ai-academy:p1-scam-tester:v1", "ai-academy:rewards:v1") for k in keys))
            if W == 375: pg.screenshot(path=f"{SHOTS_DIR}/builds-{scheme}-375.png", full_page=True)
            check(f"{t} no console errors {errs}", not errs)
            ctx.close()
    print(f"{sum(c for _, c in res)}/{len(res)} passed")

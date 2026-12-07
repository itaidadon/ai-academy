# Brief #17 step 3: the focused home page. Both themes, 375 and 1280.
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
TOTAL = sum(len(u["lessons"]) for u in U.values())
res = []
def check(n, c): res.append((n, bool(c))); print(("PASS " if c else "FAIL ") + n)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    for scheme in ["dark", "light"]:
        for W, H in [(375, 812), (1280, 900)]:
            t = f"@{W} {scheme}"
            ctx = b.new_context(viewport={"width": W, "height": H}, color_scheme=scheme, timezone_id="America/Los_Angeles"); pg = ctx.new_page(); errs = []
            pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None); pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.clock.set_fixed_time("2026-12-02T18:00:00Z")
            pg.goto(B + "/privacy"); pg.evaluate("localStorage.setItem('ai-academy:age-range:v1','25+')")
            pg.goto(B + "/"); pg.wait_for_timeout(400)
            up = pg.locator("section[aria-labelledby=up-next-title]")
            check(f"{t} h1 'Understand AI by trying it.'", pg.get_by_role("heading", level=1).inner_text().replace("\n", " ").strip() == "Understand AI by trying it.")
            check(f"{t} fresh: Up next · Unit 1, 'Start: 1.1 {L[1]['title']}', 7 min-ish + '+10 XP'", "UP NEXT · UNIT 1" in up.inner_text().upper() and up.get_by_role("link", name=f"Start: 1.1 {L[1]['title']}").count() == 1 and "+10 XP" in up.inner_text())
            check(f"{t} fresh: '0 of {TOTAL} lessons done' + map link", up.get_by_text(f"0 of {TOTAL} lessons done").is_visible() and up.get_by_role("link", name="See the course map").count() == 1)
            sc = pg.locator("section[aria-label='Day streak']")
            check(f"{t} fresh streak line", "Start a day streak." in sc.inner_text() and "one free skip each week" in sc.inner_text())
            lab = pg.locator("section[aria-labelledby=lab-title]")
            last_prem = [n for n in U if U[n]["premium"]][-1]  # last premium unit in course (position) order
            first = next(L[n] for n in U[last_prem]["lessons"])
            check(f"{t} lab card: unit {last_prem}, premium tag, new learner previews the lab (or {first['label']})", lab.get_by_text(f"Unit {U[last_prem]['position']}: {U[last_prem]['title']}").is_visible() and lab.get_by_text("Premium · free in beta").is_visible() and lab.get_by_role("link", name=re.compile("^Preview the lab")).get_attribute("href") == (f"/lab/{U[last_prem]['slug']}" if any(L[n]["labSteps"] for n in U[last_prem]["lessons"]) else f"/lessons/{first['slug']}"))
            check(f"{t} tiles: 0 of N words, 0 of N earned", re.search(r"0 of \d+ words", pg.locator("#main").get_by_role("link", name=re.compile("^Word vault")).inner_text()) and re.search(r"0 of \d+ earned", pg.locator("#main").get_by_role("link", name=re.compile("^Badges")).inner_text()))
            # Progress + streak today
            pg.evaluate("""localStorage.setItem('ai-academy:lessons-done:v1','[1,2,3,4]');
              localStorage.setItem('ai-academy:rewards:v1', JSON.stringify({earned:{'lesson:1':'2026-11-30','badge:first-step':'2026-11-30'}, streak:{count:3,best:3,lastDay:'2026-12-01',lastAt:Date.parse('2026-12-01T20:00:00Z'),freezes:1,freezeWeek:'2026-11-30'}}))""")
            pg.goto(B + "/"); pg.wait_for_timeout(400)
            check(f"{t} 4 done: 'Continue: 1.5 {L[5]['title']}', '4 of {TOTAL} lessons done'", up.get_by_role("link", name=f"Continue: 1.5 {L[5]['title']}").count() == 1 and up.get_by_text(f"4 of {TOTAL} lessons done").is_visible())
            check(f"{t} summary shown ({L[5]['summary'][:30]}...)", up.get_by_text(L[5]["summary"]).is_visible())
            check(f"{t} streak: '3 day streak. Finish a lesson today to make it 4.'", "3 day streak. Finish a lesson today to make it 4." in sc.inner_text())
            check(f"{t} header chips: 3 day streak, 10 XP", pg.locator("header").get_by_role("link", name=re.compile(r"^3 day streak")).count() == 1 and pg.locator("header").get_by_role("link", name=re.compile(r"^10 XP\.")).count() == 1)
            check(f"{t} badges tile: 1 of N earned", re.search(r"1 of \d+ earned", pg.locator("#main").get_by_role("link", name=re.compile("^Badges")).inner_text()))
            # Touch targets on home's own links and buttons (inline text links in prose excluded)
            small = pg.evaluate("""() => [...document.querySelectorAll('#main a, #main button, header a, nav a')].filter(e => e.offsetParent).map(e => [e.innerText.trim().slice(0,30), e.getBoundingClientRect().height]).filter(([_, h]) => h < 44)""")
            check(f"{t} 44px targets {small[:4]}", small == [])
            check(f"{t} no sideways scroll", pg.evaluate("document.documentElement.scrollWidth <= window.innerWidth"))
            check(f"{t} tab bar only on phones", pg.locator("nav.tab-bar").is_visible() == (W < 640))
            if W == 375: pg.screenshot(path=f"{SHOTS_DIR}/home-step3-{scheme}.png", full_page=True)
            check(f"{t} no console errors {errs}", not errs)
            ctx.close()
    print(f"{sum(c for _, c in res)}/{len(res)} passed")

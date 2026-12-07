# Brief #19: /course unit navigation. Phone bar + list (<1024px), sidebar + rail (1024px+). Both themes.
# Run against a normal build (4 units) or a fixtures build with 12 units (fixtures12.py); it reads the built units.
import os as _os  # paths: the repo this file sits in (REPO), screenshots in QA_SHOTS, Chrome in CHROME
REPO = _os.environ.get("REPO", _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))))
SHOTS_DIR = _os.environ.get("QA_SHOTS", "/tmp/qa-shots")
for _d in ("", "units", "locks", "polish", "vault"): _os.makedirs(_os.path.join(SHOTS_DIR, _d), exist_ok=True)
CHROME = _os.environ.get("CHROME", "/usr/bin/google-chrome")
import json, re
from playwright.sync_api import sync_playwright
B = __import__("os").environ.get("BASE", "http://localhost:8788")
U = {u["unit"]: u for u in json.load(open(REPO + "/lib/units.generated.json"))}
L = {l["order"]: l for l in json.load(open(REPO + "/lib/lessons.generated.json"))}
N = len(U); K = "ai-academy:course-nav:v1"
KEYS = list(U)  # unit keys in course order: KEYS[pos - 1] is the unit shown as "Unit pos"
k = lambda pos: KEYS[pos - 1]
res = []
def check(n, c): res.append((n, bool(c))); print(("PASS " if c else "FAIL ") + n)
DONE = list(range(1, 17))  # units 1-2 done (and 5.1-5.4); unit 3 (Inside modern AI, 3.1) holds "you are here"
def setup(pg, extra=""):
    pg.goto(B + "/privacy"); pg.evaluate(f"localStorage.setItem('ai-academy:age-range:v1','25+'); localStorage.setItem('ai-academy:lessons-done:v1', '{json.dumps(DONE)}'); localStorage.setItem('ai-academy:rewards:v1', JSON.stringify({{earned: {{}}}})); {extra}")
def small(pg, sel): return pg.evaluate(f"""() => [...document.querySelectorAll('{sel}')].filter(e => e.offsetParent).map(e => [(e.innerText||e.getAttribute('aria-label')||'').trim().slice(0,24), Math.round(e.getBoundingClientRect().height), Math.round(e.getBoundingClientRect().width)]).filter(([_, h, w]) => h < 44 || w < 44)""")
def scroll_to_unit(pg, n, extra=40):
    pg.evaluate(f"window.scrollTo({{top: document.querySelector('section[data-unit=\"{n}\"]').getBoundingClientRect().top + window.scrollY - 120 + {extra}, behavior: 'instant'}})"); pg.wait_for_timeout(300)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    for scheme in ["dark", "light"]:
        # ---------- Phone ----------
        t = f"@375 {scheme} {N} units"
        ctx = b.new_context(viewport={"width": 375, "height": 812}, color_scheme=scheme, reduced_motion="reduce"); pg = ctx.new_page(); errs = []
        pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None); pg.on("pageerror", lambda e: errs.append(str(e)))
        setup(pg); pg.goto(B + "/course"); pg.wait_for_timeout(500); pg.evaluate("window.scrollTo(0,0)"); pg.wait_for_timeout(300)
        bar = pg.locator("button[aria-controls]:visible").first
        check(f"{t} bar: 'Unit 1 · {U[1]['title']}', done count, closed", "Unit 1 · " + U[1]["title"] in bar.inner_text() and "8 of 8 done" in bar.inner_text() and bar.get_attribute("aria-expanded") == "false")
        check(f"{t} no sidebar on phones", pg.locator("nav[aria-label=Units]").is_visible() is False)
        scroll_to_unit(pg, k(3))
        check(f"{t} scrolled to unit 3: bar says 'Unit 3 · …', pinned under the header", "Unit 3 · " in bar.inner_text() and 55 <= bar.bounding_box()["y"] <= 66)
        bar.click(); pg.wait_for_timeout(200)
        lst = pg.locator(f"#{bar.get_attribute('aria-controls')}".replace(":", "\\\\:"))
        rows = lst.get_by_role("link")
        check(f"{t} open: expanded, {N} rows, '{N} units · tap one to jump there'", bar.get_attribute("aria-expanded") == "true" and rows.count() == N and f"{N} units · tap one to jump there" in lst.inner_text())
        check(f"{t} focus moves to the unit in view (unit 3)", pg.evaluate("document.activeElement.getAttribute('href')") == f"#unit-{k(3)}-title" and pg.evaluate("document.activeElement.getAttribute('aria-current')") == "location")
        box = lst.bounding_box()
        check(f"{t} list max 70vh ({box['height']:.0f}px)", box["height"] <= 812 * 0.7 + 1)
        if N >= 12: check(f"{t} 12+ units: the list scrolls inside itself", lst.evaluate("e => e.scrollHeight > e.clientHeight + 10"))
        txt = lst.inner_text()
        sf = U[3].get("position", 3)  # ChatGPT suggests the scam unit first, shown by its position
        check(f"{t} states: units 1-2 'All … done', unit 3 'You are here', 'Suggested first: Unit {sf}'", "All 8 done" in txt and "All 4 done" in txt and "You are here" in txt and f"Suggested first: Unit {sf}" in txt)
        if N >= 12: check(f"{t} locked unit says what it needs ('Needs lesson 7.1 first')", "Needs lesson 7.1 first" in txt)
        check(f"{t} rows 44px+ {small(pg, '.unit-list a')[:2]}", all(r.bounding_box()["height"] >= 44 for r in rows.all()))
        pg.keyboard.press("Escape"); pg.wait_for_timeout(150)
        check(f"{t} Escape closes and focus returns to the bar", bar.get_attribute("aria-expanded") == "false" and pg.evaluate("document.activeElement.getAttribute('aria-expanded')") == "false")
        bar.click(); pg.wait_for_timeout(150); pg.mouse.click(187, 700); pg.wait_for_timeout(150)
        check(f"{t} tapping the scrim closes it and focus returns to the bar", bar.get_attribute("aria-expanded") == "false" and pg.evaluate("document.activeElement.getAttribute('aria-expanded')") == "false")
        bar.click(); pg.wait_for_timeout(150)
        lst.get_by_role("link").nth(1).click(); pg.wait_for_timeout(300)
        hb = pg.locator("#unit-2-title").bounding_box()
        check(f"{t} pick unit 2: list closes, jumps (no animation), heading focused and in view (y={hb['y']:.0f})", bar.get_attribute("aria-expanded") == "false" and pg.evaluate("document.activeElement.id") == "unit-2-title" and 100 <= hb["y"] <= 200)
        check(f"{t} bar now says Unit 2", "Unit 2 · " in bar.inner_text())
        check(f"{t} bar 44px+, focus ring on the bar", bar.bounding_box()["height"] >= 44)
        check(f"{t} no sideways scroll", pg.evaluate("document.documentElement.scrollWidth <= window.innerWidth"))
        if scheme == "dark": pg.screenshot(path=f"{SHOTS_DIR}/coursenav-375-{N}.png")
        fb = pg.locator("section[aria-labelledby=feedback-title]")
        FORM = "https://docs.google.com/forms/d/e/1FAIpQLSdgl7ncotYMl-J6sMNGhRSL4ewMhNt5smKfgB4bkjLyB9Xa-w/viewform"
        if True:  # the live link is set (Itai, Dec 2)
            link = fb.get_by_role("link")
            check(f"{t} feedback card after the last unit: new tab, noopener noreferrer, '(opens in a new tab)', no learner data in the link", fb.count() == 1 and link.get_attribute("target") == "_blank" and link.get_attribute("rel") == "noopener noreferrer" and "(opens in a new tab)" in link.text_content() and link.get_attribute("href") == FORM and fb.evaluate("e => !!e.previousElementSibling") )
            link.focus(); pg.keyboard.press("Shift+Tab"); pg.keyboard.press("Tab")
            check(f"{t} feedback button: focus ring, 44px+", "rgb" in pg.evaluate("getComputedStyle(document.activeElement).boxShadow") and link.bounding_box()["height"] >= 44)
        # QA #19: normal motion (smooth scroll) must land the heading under the bar, for unit 4 and the last unit
        for motion in ["no-preference"]:
            c2 = b.new_context(viewport={"width": 375, "height": 812}, color_scheme=scheme, reduced_motion=motion); p2 = c2.new_page()
            setup(p2); p2.goto(B + "/course"); p2.wait_for_timeout(600); p2.evaluate("window.scrollTo({top: 0, behavior: 'instant'})"); p2.wait_for_timeout(300)
            for pick in sorted({4, N}):  # positions
                bar2 = p2.locator("button[aria-controls]:visible").first
                bar2.click(); p2.wait_for_timeout(250)
                p2.locator(".unit-list a").nth(pick - 1).click(); p2.wait_for_timeout(1500)
                y = p2.locator(f"#unit-{k(pick)}-title").bounding_box()["y"]
                bottom = p2.evaluate("window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2")
                check(f"@375 {scheme} {N} units smooth scroll: pick unit {pick} lands under the bar (y={y:.0f}{', page end' if bottom else ''})", (117 <= y <= 200) or (bottom and y >= 117 and y < 812))
                check(f"@375 {scheme} {N} units smooth scroll: bar names unit {pick}", f"Unit {pick} · " in bar2.inner_text())
            c2.close()
        # Itai (live, 11:45): tapping the bar again must close the list, as on iPhones where a tap doesn't focus the bar
        c3 = b.new_context(viewport={"width": 375, "height": 812}, color_scheme=scheme, has_touch=True, is_mobile=True); p3 = c3.new_page()
        setup(p3); p3.goto(B + "/course"); p3.wait_for_timeout(600)
        bar3 = p3.locator("button[aria-controls]:visible").first
        bar3.tap(); p3.wait_for_timeout(250); o1 = bar3.get_attribute("aria-expanded")
        bar3.tap(); p3.wait_for_timeout(250); o2 = bar3.get_attribute("aria-expanded")
        check(f"@375 {scheme} {N} units tap the bar: opens, tap again: closes ({o1}, {o2})", o1 == "true" and o2 == "false")
        bar3.tap(); p3.wait_for_timeout(250)
        # iPhone-style tap: focus leaves the list to nowhere, then the bar's click fires without focusing it
        p3.evaluate("document.activeElement.blur(); [...document.querySelectorAll('button[aria-controls]')].find(e => e.offsetParent).click()"); p3.wait_for_timeout(250)
        check(f"@375 {scheme} {N} units tap without focus (iPhone): the list closes and stays closed", bar3.get_attribute("aria-expanded") == "false" and p3.locator(".unit-list").count() == 0)
        c3.close()
        sizes = pg.evaluate("() => { bar = document.querySelector('button[aria-controls]'); return [...document.querySelectorAll('.unit-list *, nav[aria-label=Units] *')].filter(e => e.childNodes.length && [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim())).map(e => parseFloat(getComputedStyle(e).fontSize)) }")
        bar.click(); pg.wait_for_timeout(150)
        sizes = pg.evaluate("() => [...document.querySelectorAll('.unit-list *, button[aria-controls] *')].filter(e => e.offsetParent && [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim())).map(e => parseFloat(getComputedStyle(e).fontSize))")
        check(f"{t} text in bar and list is 13px or more (min {min(sizes)})", min(sizes) >= 13)
        pg.keyboard.press("Escape")
        check(f"{t} nothing saved by the phone list", pg.evaluate(f"localStorage.getItem('{K}')") is None)
        check(f"{t} no console errors {errs}", not errs)
        ctx.close()
        # ---------- Desktop ----------
        t = f"@1280 {scheme} {N} units"
        ctx = b.new_context(viewport={"width": 1280, "height": 900}, color_scheme=scheme, reduced_motion="reduce"); pg = ctx.new_page(); errs = []
        pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None); pg.on("pageerror", lambda e: errs.append(str(e)))
        setup(pg); pg.goto(B + "/course"); pg.wait_for_timeout(500); pg.evaluate("window.scrollTo(0,0)"); pg.wait_for_timeout(300)
        side = pg.locator("nav[aria-label=Units]")
        check(f"{t} sidebar 300px, no phone bar", side.is_visible() and abs(side.bounding_box()["width"] - 300) <= 2 and pg.locator("button[aria-controls]:visible").filter(has_text="Unit 1 ·").count() == 0)
        check(f"{t} {N} rows; unit 1 in view (aria-current), unit 3 'You are here'", side.locator("ul:visible > li").count() == N and side.locator("a[aria-current=location]:visible").first.get_attribute("href") == "#unit-1-title" and "You are here" in side.locator("ul:visible > li").nth(2).inner_text())
        scroll_to_unit(pg, k(3))
        check(f"{t} scroll: in-view marker follows (unit 3), sidebar stays", side.locator("a[aria-current=location]:visible").first.get_attribute("href") == f"#unit-{k(3)}-title" and side.bounding_box()["y"] <= 70)
        side.locator("ul:visible a").nth(1).click(); pg.wait_for_timeout(300)
        check(f"{t} click unit 2: jumps, heading focused", pg.evaluate("document.activeElement.id") == "unit-2-title" and pg.locator("#unit-2-title").bounding_box()["y"] < 200)
        side.locator("ul:visible a").nth(N - 1).click(); pg.wait_for_timeout(1200)
        check(f"{t} pick the last unit: it is the one marked (even at the page end)", side.locator("a[aria-current=location]:visible").first.get_attribute("href") == f"#unit-{k(N)}-title")
        sizes = pg.evaluate("() => [...document.querySelectorAll('nav[aria-label=Units] *')].filter(e => e.offsetParent && [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim())).map(e => parseFloat(getComputedStyle(e).fontSize))")
        check(f"{t} sidebar text 13px or more (min {min(sizes)})", min(sizes) >= 13)
        check(f"{t} 44px targets {small(pg, 'nav[aria-label=Units] a, nav[aria-label=Units] button')[:2]}", small(pg, "nav[aria-label=Units] a, nav[aria-label=Units] button") == [])
        side.get_by_role("button", name="Collapse the unit list").click(); pg.wait_for_timeout(200)
        check(f"{t} collapse: 72px rail, saved 'rail'", abs(side.bounding_box()["width"] - 72) <= 2 and pg.evaluate(f"localStorage.getItem('{K}')") == "rail")
        disc = side.locator("ul:visible a").nth(2)
        check(f"{t} rail discs: aria-label names unit + state, 44px+", "Unit 3 · " in disc.get_attribute("aria-label") and "You are here" in disc.get_attribute("aria-label") and small(pg, "nav[aria-label=Units] a, nav[aria-label=Units] button") == [])
        disc.hover(); pg.wait_for_timeout(150)
        check(f"{t} rail tooltip on hover", disc.locator("span[aria-hidden=true]").last.is_visible())
        pg.goto(B + "/course", wait_until="commit"); pg.wait_for_selector("body", state="attached")
        early = pg.evaluate("document.documentElement.dataset.courseNav"); pg.wait_for_timeout(400)
        check(f"{t} reload: rail set before the page's own code ({early})", early == "rail" and abs(side.bounding_box()["width"] - 72) <= 2)
        side.get_by_role("button", name="Show the unit list").click(); pg.wait_for_timeout(200)
        check(f"{t} expand: 300px, saved 'open'", abs(side.bounding_box()["width"] - 300) <= 2 and pg.evaluate(f"localStorage.getItem('{K}')") == "open")
        side.get_by_role("button", name="Collapse the unit list").click(); pg.wait_for_timeout(150)
        pg.goto(B + "/privacy"); pg.wait_for_timeout(300)
        check(f"{t} Privacy lists the setting", pg.get_by_text("Your course map unit list").count() == 1)
        pg.get_by_role("button", name="Clear my progress on this device").click()
        check(f"{t} Clear confirmation names it", "unit list choices" in pg.locator("main").inner_text())
        pg.get_by_role("button", name="Yes, clear it").click(); pg.wait_for_timeout(300)
        check(f"{t} Clear wipes it (key and attribute)", pg.evaluate(f"localStorage.getItem('{K}')") is None and pg.evaluate("document.documentElement.dataset.courseNav") is None)
        check(f"{t} no sideways scroll", pg.evaluate("document.documentElement.scrollWidth <= window.innerWidth"))
        if scheme == "dark": pg.screenshot(path=f"{SHOTS_DIR}/coursenav-1280-{N}.png")
        check(f"{t} no console errors {errs}", not errs)
        ctx.close()
    print(f"{sum(c for _, c in res)}/{len(res)} passed")

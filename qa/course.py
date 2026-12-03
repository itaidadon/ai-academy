# Brief #17 step 4: /course, the winding course map. Both themes, 375 and 1280.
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
def row(pg, n): return pg.locator("ol > li").filter(has=pg.locator(f"a[href='/lessons/{L[n]['slug']}']")).first
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    for scheme in ["dark", "light"]:
        for W, H in [(375, 812), (1280, 900)]:
            t = f"@{W} {scheme}"
            ctx = b.new_context(viewport={"width": W, "height": H}, color_scheme=scheme); pg = ctx.new_page(); errs = []
            pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None); pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.goto(B + "/privacy"); pg.evaluate("localStorage.setItem('ai-academy:age-range:v1','18+')")
            pg.goto(B + "/course"); pg.wait_for_timeout(500)
            check(f"{t} h1 Course map, '0 of {TOTAL} lessons done', noindex", pg.get_by_role("heading", level=1).inner_text() == "Course map" and pg.get_by_text(f"0 of {TOTAL} lessons done").is_visible() and "noindex" in (pg.locator("meta[name=robots]").get_attribute("content") or ""))
            check(f"{t} every visible lesson on the path, in order", [a.split("/")[-1] for a in pg.locator("ol > li > a:first-child").evaluate_all("as => as.map(a => a.getAttribute('href'))")] == [L[n]["slug"] for u in U for n in U[u]["lessons"]])
            check(f"{t} fresh: 1.1 is 'You are here' with a Start card", "You are here" in row(pg, 1).inner_text() and row(pg, 1).get_by_role("link", name=re.compile("^Start lesson")).count() == 1)
            check(f"{t} fresh: 1.2 open, 1.3 locked 'Needs lesson 1.2'", "Start lesson" in row(pg, 2).inner_text() and "Locked: Needs lesson 1.2" in row(pg, 3).inner_text())
            check(f"{t} decorative path hidden from screen readers", pg.locator("ol > li > svg[aria-hidden=true]").count() == TOTAL - len(U))
            # progress: 1-4 done, current 1.5
            pg.evaluate("localStorage.setItem('ai-academy:lessons-done:v1','[1,2,3,4]')"); pg.goto(B + "/course"); pg.wait_for_timeout(900)
            check(f"{t} 1.1-1.4 Done + Redo", all("Done" in row(pg, n).inner_text() and "Redo lesson" in row(pg, n).inner_text() for n in (1, 2, 3, 4)))
            check(f"{t} 1.5 you are here, card with summary, '+10 XP'", "You are here" in row(pg, 5).inner_text() and L[5]["summary"] in row(pg, 5).inner_text() and "+10 XP" in row(pg, 5).inner_text())
            check(f"{t} unit 1 header highlighted (holds 'you are here'), '4 of 8 done'", pg.locator("section[aria-labelledby=unit-1-title] > div").first.evaluate("e => e.className").count("bg-brand-soft") == 1 and pg.locator("section[aria-labelledby=unit-1-title]").get_by_text("4 of 8 done").is_visible())
            y = pg.evaluate("window.scrollY")
            check(f"{t} auto-scrolls to 'you are here' ({y})", y > 0)
            small = pg.evaluate("""() => [...document.querySelectorAll('#main a, #main button')].filter(e => e.offsetParent).map(e => [e.innerText.trim().slice(0,30), Math.round(e.getBoundingClientRect().height)]).filter(([_, h]) => h < 44)""")
            check(f"{t} 44px targets {small[:4]}", small == [])
            check(f"{t} no sideways scroll", pg.evaluate("document.documentElement.scrollWidth <= window.innerWidth"))
            # label never overlaps its node
            over = pg.evaluate("""() => [...document.querySelectorAll('ol > li > a:first-child')].filter(a => { const t = a.children[0].getBoundingClientRect(), n = a.children[1].getBoundingClientRect(); return t.right > n.left + 1 && t.left < n.right - 1; }).length""")
            check(f"{t} labels clear of their nodes ({over} overlaps)", over == 0)
            check(f"{t} Course tab/link is current", pg.locator("nav[aria-label=Main] a[aria-current=page]").filter(has_text="Course").count() >= 1)
            if W == 375: pg.screenshot(path=f"{SHOTS_DIR}/course-{scheme}-375.png", full_page=True)
            # Brief #19: the old jump-button row and pinned unit headers are gone (the unit nav replaces them)
            check(f"{t} no 'Jump to a unit' row", pg.get_by_role("navigation", name="Jump to a unit").count() == 0)
            check(f"{t} no console errors {errs}", not errs)
            ctx.close()
            # Reduced motion: no auto-scroll
            ctx = b.new_context(viewport={"width": W, "height": H}, color_scheme=scheme, reduced_motion="reduce"); pg = ctx.new_page()
            pg.goto(B + "/privacy"); pg.evaluate("localStorage.setItem('ai-academy:age-range:v1','18+'); localStorage.setItem('ai-academy:lessons-done:v1','[1,2,3,4,5,6,7,8,9,10]')")
            pg.goto(B + "/course"); pg.wait_for_timeout(900)
            check(f"{t} reduced motion: no auto-scroll", pg.evaluate("window.scrollY") == 0)
            # Home links into the map
            pg.goto(B + "/"); pg.wait_for_timeout(300)
            check(f"{t} home 'See the course map' -> /course; no course list on home", pg.get_by_role("link", name="See the course map").get_attribute("href") == "/course" and pg.locator("h2[id^=unit-]").count() == 0)
            ctx.close()
    print(f"{sum(c for _, c in res)}/{len(res)} passed")

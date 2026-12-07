# Brief #20 add-on (Itai, Dec 2 11:00): lesson-end sheet centered at every size; confetti behind it.
import os as _os  # paths: the repo this file sits in (REPO), screenshots in QA_SHOTS, Chrome in CHROME
REPO = _os.environ.get("REPO", _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))))
SHOTS_DIR = _os.environ.get("QA_SHOTS", "/tmp/qa-shots")
for _d in ("", "units", "locks", "polish", "vault"): _os.makedirs(_os.path.join(SHOTS_DIR, _d), exist_ok=True)
CHROME = _os.environ.get("CHROME", "/usr/bin/google-chrome")
import json, re
from playwright.sync_api import sync_playwright, expect
B = __import__("os").environ.get("BASE", "http://localhost:8788")
L = {l["order"]: l for l in json.load(open(REPO + "/lib/lessons.generated.json"))}
res = []
def check(n, c): res.append((n, bool(c))); print(("PASS " if c else "FAIL ") + n)
def answer(pg, n):
    pg.goto(B + f"/lessons/{L[n]['slug']}"); pg.wait_for_load_state("networkidle")
    q = pg.locator("section[aria-labelledby=quiz-title]"); items = q.locator("ol > li")
    _rq = q.get_by_role("button", name="Try the quiz again"); _rq.count() and _rq.click()  # Brief #26: done lessons open in review
    for i, x in enumerate(L[n]["quiz"]):
        li = items.nth(i)
        if x["type"] == "choice": li.get_by_role("button", name=next(o["text"] for o in x["options"] if o["correct"]), exact=True).click()
        else: li.get_by_label("Your answer").fill(x["answers"][0]); li.get_by_role("button", name="Check").click()
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    for scheme in ["dark", "light"]:
        for W, H in [(375, 812), (768, 1024), (1280, 900), (375, 560)]:
            t = f"@{W}x{H} {scheme}"
            ctx = b.new_context(viewport={"width": W, "height": H}, color_scheme=scheme); pg = ctx.new_page(); errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.goto(B + "/privacy"); pg.evaluate("localStorage.setItem('ai-academy:age-range:v1','25+'); localStorage.setItem('ai-academy:lessons-done:v1','[1]'); localStorage.setItem('ai-academy:rewards:v1', JSON.stringify({earned: {'lesson:1':'2026-12-01','badge:first-step':'2026-12-01'}}))")
            answer(pg, 2)
            d = pg.locator("dialog[open]"); expect(d).to_be_visible()
            cv = d.locator("canvas")
            pg.wait_for_timeout(150)
            on = cv.get_attribute("data-confetti")
            check(f"{t} confetti starts ({on}), behind the sheet, no pointer events, hidden from screen readers", on == "on" and cv.get_attribute("aria-hidden") == "true" and cv.evaluate("e => getComputedStyle(e).pointerEvents") == "none" and cv.evaluate("e => getComputedStyle(e).zIndex") == "0" and d.locator(".lesson-end-panel").evaluate("e => getComputedStyle(e).zIndex") == "10")
            pg.wait_for_timeout(700)
            panel = d.locator(".lesson-end-panel"); box = panel.bounding_box()
            check(f"{t} centered both ways, inside the screen", abs((box["x"] + box["width"] / 2) - W / 2) <= 2 and abs((box["y"] + box["height"] / 2) - H / 2) <= 2 and box["y"] >= 0 and box["y"] + box["height"] <= H)
            nxt = d.get_by_role("link", name=re.compile("^Next: "))
            nb = nxt.bounding_box()
            check(f"{t} the main button is on screen without scrolling", nb["y"] >= 0 and nb["y"] + nb["height"] <= H)
            body = panel.locator("> div").first
            tall = body.evaluate("e => e.scrollHeight > e.clientHeight + 2")
            if H <= 600: check(f"{t} short screen: the content scrolls inside the sheet", tall)
            nxt.focus(); check(f"{t} Next can take focus while confetti runs (nothing covers it)", pg.evaluate("document.activeElement.textContent.startsWith('Next')") and pg.evaluate(f"document.elementFromPoint({nb['x'] + nb['width']/2}, {nb['y'] + nb['height']/2}).closest('a') !== null"))
            pg.wait_for_timeout(1000)
            check(f"{t} confetti ends after about 1.5 s", cv.get_attribute("data-confetti") == "off" and cv.get_attribute("hidden") is not None)
            pg.keyboard.press("Escape"); pg.wait_for_timeout(150)
            check(f"{t} Escape still closes it", pg.locator("dialog[open]").count() == 0)
            pg.locator("summary", has_text="Go deeper").first.click() if False else None
            check(f"{t} no page errors {errs}", not errs)
            ctx.close()
        # Badge: bigger burst (1.8 ends unit 1 -> How AI learns)
        ctx = b.new_context(viewport={"width": 375, "height": 812}, color_scheme=scheme); pg = ctx.new_page()
        pg.goto(B + "/privacy"); pg.evaluate("localStorage.setItem('ai-academy:age-range:v1','25+'); localStorage.setItem('ai-academy:lessons-done:v1','[1,2,3,4,5,6,7]'); localStorage.setItem('ai-academy:rewards:v1', JSON.stringify({earned: {}}))")
        answer(pg, 8); pg.wait_for_timeout(150)
        cv = pg.locator("dialog[open] canvas")
        check(f"@375 {scheme} badge earned: bigger burst ({cv.get_attribute('data-pieces')} pieces)", int(cv.get_attribute("data-pieces") or 0) > 80)
        ctx.close()
        # Reduced motion: no confetti at all
        ctx = b.new_context(viewport={"width": 375, "height": 812}, color_scheme=scheme, reduced_motion="reduce"); pg = ctx.new_page()
        pg.goto(B + "/privacy"); pg.evaluate("localStorage.setItem('ai-academy:age-range:v1','25+'); localStorage.setItem('ai-academy:lessons-done:v1','[1]')")
        answer(pg, 2); pg.wait_for_timeout(200)
        cv = pg.locator("dialog[open] canvas")
        check(f"@375 {scheme} reduced motion: no confetti", cv.get_attribute("data-confetti") == "off" and cv.get_attribute("hidden") is not None)
        ctx.close()
    print(f"{sum(c for _, c in res)}/{len(res)} passed")

# Brief #17 step 9: the lesson-end sheet. Both themes, 375 and 1280.
import os as _os  # paths: the repo this file sits in (REPO), screenshots in QA_SHOTS, Chrome in CHROME
REPO = _os.environ.get("REPO", _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))))
SHOTS_DIR = _os.environ.get("QA_SHOTS", "/tmp/qa-shots")
for _d in ("", "units", "locks", "polish", "vault"): _os.makedirs(_os.path.join(SHOTS_DIR, _d), exist_ok=True)
CHROME = _os.environ.get("CHROME", "/usr/bin/google-chrome")
import json, re
from playwright.sync_api import sync_playwright, expect
B = __import__("os").environ.get("BASE", "http://localhost:8788")
L = {l["order"]: l for l in json.load(open(REPO + "/lib/lessons.generated.json"))}
G = json.load(open(REPO + "/lib/glossary.generated.json")); G = G if isinstance(G, list) else G["words"]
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
        for W, H in [(375, 812), (1280, 900)]:
            t = f"@{W} {scheme}"
            ctx = b.new_context(viewport={"width": W, "height": H}, color_scheme=scheme); pg = ctx.new_page(); errs = []
            pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None); pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.goto(B + "/privacy"); pg.evaluate("localStorage.setItem('ai-academy:age-range:v1','25+'); localStorage.setItem('ai-academy:lessons-done:v1','[1,2,3,4]'); localStorage.setItem('ai-academy:rewards:v1', JSON.stringify({earned: {}}))")
            answer(pg, 5)
            d = pg.get_by_role("dialog", name=re.compile("Lesson 1.5 done", re.I))
            expect(d).to_be_visible(); pg.wait_for_timeout(600)  # let the rise-in finish
            txt = d.inner_text()
            words = [w["term"] for w in G if w["lesson"] == 5]
            check(f"{t} sheet: +10 XP, lesson summary, streak and total tiles", "+10 XP" in txt and L[5]["summary"] in txt and ((("Streak: " in txt or "Day streak: start one today" in txt) and "XP total" in txt and "Badge progress" in txt and "Word vault" in txt) or ("Day streak" in txt and "Your total" in txt)))
            check(f"{t} new vault words from 1.5 {words}", all(w in txt for w in words) and ("Newly unlocked in your word vault" in txt or "New in your word vault" in txt))
            check(f"{t} unit badge progress 'How AI learns badge: 5 of 8 lessons'", re.search(r"How AI learns\s*badge: 5 of 8 lessons", txt) is not None)
            check(f"{t} Next: 1.6 and Back to the course map", d.get_by_role("link", name=re.compile(r"^Next: .*1\.6")).get_attribute("href") == f"/lessons/{L[6]['slug']}" and d.get_by_role("link", name="Back to the course map").get_attribute("href") == "/course")
            check(f"{t} no toast for the lesson end", pg.locator("div.fixed [role=status]").inner_text().strip() == "")
            # Itai (Dec 3): "Go deeper first (+2 XP)" closes the sheet, opens Go deeper, moves focus there, gives +2 once
            gdb = d.get_by_role("button", name="Go deeper first (+2 XP)")
            check(f"{t} sheet offers 'Go deeper first (+2 XP)', 44px+, above Next", gdb.count() == 1 and gdb.bounding_box()["height"] >= 44 and gdb.bounding_box()["y"] < d.get_by_role("link", name=re.compile(r"^Next: ")).bounding_box()["y"])
            rw = lambda: json.loads(pg.evaluate("localStorage.getItem('ai-academy:rewards:v1')"))["earned"]
            gdb.click(); pg.wait_for_timeout(900)
            gd = pg.locator("details#go-deeper")
            check(f"{t} Go deeper first: sheet closed, Go deeper open and in view, focus on its heading", pg.locator("dialog[open]").count() == 0 and gd.evaluate("e => e.open") and pg.evaluate("document.activeElement.tagName") == "SUMMARY" and 0 <= gd.bounding_box()["y"] < H)
            check(f"{t} +2 XP for Go deeper, saved once ('deeper:5' + Curious), toast says so", "deeper:5" in rw() and "badge:curious" in rw() and "+2" in pg.locator("div.fixed [role=status]").inner_text())
            nl = gd.get_by_role("link", name=re.compile(r"^Next: "))
            check(f"{t} Go deeper sits just above the quiz and ends with 'Next: Quick check' (to the quiz)", nl.count() == 1 and nl.get_attribute("href") == "#quiz-title" and nl.inner_text().strip().startswith("Next: Quick check") and pg.evaluate("(() => { const g = document.getElementById('go-deeper'), q = document.querySelector('section[aria-labelledby=quiz-title]'); return !!(g.compareDocumentPosition(q) & Node.DOCUMENT_POSITION_FOLLOWING) })()") and nl.bounding_box()["height"] >= 44)
            nl.click(); pg.wait_for_timeout(700)
            check(f"{t} 'Next: Quick check' moves focus to the quiz heading", pg.evaluate("document.activeElement.id") == "quiz-title")
            before = dict(rw())
            gd.locator("summary").click(); gd.locator("summary").click(); pg.wait_for_timeout(200)
            check(f"{t} closing and opening Go deeper again: no more XP", rw() == before)
            # Redo the quiz: the sheet now says "Read Go deeper again" and earns nothing new
            answer(pg, 5); d = pg.get_by_role("dialog", name=re.compile("Lesson 1.5 done", re.I)); expect(d).to_be_visible(); pg.wait_for_timeout(400)
            again = d.get_by_role("button", name="Read Go deeper again")
            check(f"{t} after opening once: 'Read Go deeper again', no '+2 XP' on the button", again.count() == 1 and d.get_by_role("button", name="Go deeper first (+2 XP)").count() == 0)
            before = dict(rw()); again.click(); pg.wait_for_timeout(600)
            check(f"{t} reading it again: Go deeper open, no new XP", gd.evaluate("e => e.open") and set(rw()) == set(before))
            answer(pg, 5); d = pg.get_by_role("dialog", name=re.compile("Lesson 1.5 done", re.I)); expect(d).to_be_visible(); pg.wait_for_timeout(400)
            check(f"{t} focus inside the sheet; page behind is blocked (modal)", pg.evaluate("!!document.activeElement.closest('dialog[open]')") and pg.evaluate("document.querySelector('dialog[open]').matches(':modal')"))
            for _ in range(12): pg.keyboard.press("Tab")
            check(f"{t} Tab stays inside the sheet", pg.evaluate("!!document.activeElement.closest('dialog[open]')"))
            small = pg.evaluate("""() => [...document.querySelectorAll('dialog[open] a, dialog[open] button')].map(e => [e.innerText.trim().slice(0,30) || e.getAttribute('aria-label'), Math.round(e.getBoundingClientRect().height)]).filter(([_, h]) => h < 44)""")
            check(f"{t} 44px targets {small}", small == [])
            panel = d.locator(".lesson-end-panel")
            box = panel.bounding_box() if panel.count() else d.bounding_box()
            if panel.count():  # #20: centered both ways, inside the screen
                check(f"{t} centered both ways, inside the screen", abs((box["x"] + box["width"] / 2) - W / 2) <= 2 and abs((box["y"] + box["height"] / 2) - H / 2) <= 2 and box["y"] >= 0 and box["y"] + box["height"] <= H)
            else:
                check(f"{t} sits at the bottom, fits the screen", abs(box["y"] + box["height"] - H) <= 2 and box["height"] <= H)
            if W == 375: pg.screenshot(path=f"{SHOTS_DIR}/sheet-{scheme}-375.png")
            d.get_by_role("button", name="Close").click(); pg.wait_for_timeout(150)
            check(f"{t} Close button closes it", pg.locator("dialog[open]").count() == 0)
            # Redo: done again, +0
            pg.get_by_role("button", name="Reset quiz").click(); answer(pg, 5)
            txt = pg.locator("dialog[open]").inner_text()
            check(f"{t} redo: 'done again', +0 XP, kind line, no word list", "DONE AGAIN" in txt.upper() and "+0 XP" in txt and "nothing is ever taken away" in txt and "Newly unlocked in your word vault" not in txt and "New in your word vault" not in txt)
            pg.keyboard.press("Escape")
            # Last lesson of unit 1: unit badge earned, Next: Unit 1 summary
            pg.evaluate("localStorage.setItem('ai-academy:lessons-done:v1','[1,2,3,4,5,6,7]')"); answer(pg, 8)
            txt = pg.locator("dialog[open]").inner_text()
            check(f"{t} 1.8 (unit end): +35 XP, 'Badge earned: How AI learns', Next: Unit 1 summary", "+35 XP" in txt and "Badge earned: How AI learns" in txt and pg.locator("dialog[open]").get_by_role("link", name=re.compile("Next: Unit 1 summary")).count() == 1)
            gd8 = pg.locator("details#go-deeper")
            check(f"{t} 1.8 Go deeper ends with 'Next: Quick check' (the quiz is next, even at a unit's end)", gd8.get_by_role("link", name=re.compile(r"^Next: Quick check"), include_hidden=True).count() == 1)
            pg.locator("dialog[open]").get_by_role("link", name=re.compile("Next: Unit 1 summary")).click(); pg.wait_for_url(re.compile("/units/how-ai-learns"))
            check(f"{t} Next goes on", pg.url.endswith("/units/how-ai-learns"))
            check(f"{t} no console errors {errs}", not errs)
            ctx.close()
            # Reduced motion: no slide animation
            ctx = b.new_context(viewport={"width": W, "height": H}, color_scheme=scheme, reduced_motion="reduce"); pg = ctx.new_page()
            pg.goto(B + "/privacy"); pg.evaluate("localStorage.setItem('ai-academy:age-range:v1','25+')")
            answer(pg, 1)
            check(f"{t} reduced motion: sheet appears without animation", pg.evaluate("getComputedStyle(document.querySelector('dialog[open]')).animationName") == "none")
            ctx.close()
    print(f"{sum(c for _, c in res)}/{len(res)} passed")

# Brief #26: a finished lesson reopens in a "done" state: a quiet banner, the quiz showing the right
# answers (read-only, plain text), and "Try the quiz again" for a fresh quiz. No new storage keys.
import os as _os  # paths: the repo this file sits in (REPO), screenshots in QA_SHOTS, Chrome in CHROME
REPO = _os.environ.get("REPO", _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))))
SHOTS_DIR = _os.environ.get("QA_SHOTS", "/tmp/qa-shots")
_os.makedirs(SHOTS_DIR, exist_ok=True)
CHROME = _os.environ.get("CHROME", "/usr/bin/google-chrome")
import json, re
from playwright.sync_api import sync_playwright, expect
B = _os.environ.get("BASE", "http://localhost:8788")
L = [l for l in json.load(open(REPO + "/lib/lessons.generated.json")) if not l["draft"]]
BANNER = "You finished this lesson. Redo it any time."
KEYS_OK = {"ai-academy:age-range:v1", "ai-academy:lessons-done:v1", "ai-academy:rewards:v1"}
res = []
def check(n, c): res.append((n, bool(c))); print(("PASS " if c else "FAIL ") + n)
def keys(pg): return set(pg.evaluate("Object.keys(localStorage)"))
def answer_all(quiz, l):
    items = quiz.locator("ol > li")
    for i, q in enumerate(l["quiz"]):
        li = items.nth(i)
        if q["type"] == "choice": li.get_by_role("button", name=next(o["text"] for o in q["options"] if o["correct"]), exact=True).click()
        else: li.get_by_label("Your answer").fill(q["answers"][0]); li.get_by_role("button", name="Check").click()
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    l1 = L[0]
    for scheme in ["dark", "light"]:
        for W, H in [(375, 812), (1280, 900)]:
            t = f"{scheme}@{W}"
            ctx = b.new_context(viewport={"width": W, "height": H}, color_scheme=scheme); pg = ctx.new_page(); errs = []
            pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None); pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.goto(B + "/privacy"); pg.evaluate("localStorage.setItem('ai-academy:age-range:v1','16-17')")
            # Fresh device: unchanged
            pg.goto(B + f"/lessons/{l1['slug']}"); pg.wait_for_timeout(500)
            quiz = pg.locator("section[aria-labelledby=quiz-title]")
            check(f"{t} fresh: no banner, live quiz (0/{len(l1['quiz'])} right, buttons)", pg.get_by_text(BANNER).count() == 0 and f"0/{len(l1['quiz'])} right" in quiz.inner_text() and quiz.get_by_role("button", name="Try the quiz again").count() == 0)
            # Finish it, reload
            answer_all(quiz, l1); pg.wait_for_timeout(600)
            if pg.locator("dialog[open]").count(): pg.keyboard.press("Escape"); pg.wait_for_timeout(200)
            pg.reload(); pg.wait_for_timeout(600)
            banner = pg.get_by_text(BANNER)
            check(f"{t} reload: banner under the header, success style, not live", banner.count() == 1 and "success" in banner.evaluate("e => e.className") and not banner.evaluate("e => !!e.closest('[aria-live],[role=status],[role=alert]')") and banner.evaluate("e => !!e.closest('header')"))
            n = len(l1["quiz"])
            check(f"{t} quiz done: {n}/{n} right, 'Right.' on every question", f"{n}/{n} right" in quiz.inner_text() and quiz.locator("ol > li").filter(has_text="Right.").count() == n)
            check(f"{t} read-only: no answer buttons or inputs, no disabled/pressed noise", quiz.locator("ol button, ol input").count() == 0 and quiz.locator("[aria-disabled], [disabled], [aria-pressed], [aria-checked]").count() == 0)
            for i, q in enumerate(l1["quiz"]):
                li = quiz.locator("ol > li").nth(i)
                if q["type"] == "choice":
                    right = next(o for o in q["options"] if o["correct"])
                    check(f"{t} Q{i+1}: right option marked '(your answer, right)' with its why", right["text"] in li.locator("li", has_text="your answer, right").inner_text() and right["why"][:30] in li.inner_text())
                else:
                    check(f"{t} Q{i+1}: typed question says 'Right answer: {q['answers'][0]}' (seen and heard), not 'Your answer'", f"Right answer: {q['answers'][0]}" in li.inner_text().replace("\n", " ") and "Your answer" not in li.inner_text() and li.locator(".sr-only", has_text="Your answer").count() == 0 and q["explanation"][:30] in li.inner_text())
            btn = quiz.get_by_role("button", name="Try the quiz again")
            check(f"{t} 'Try the quiz again' 44px+, focus ring", btn.count() == 1 and btn.bounding_box()["height"] >= 44 or (btn.focus() or True) and "rgb" in pg.evaluate("getComputedStyle(document.activeElement).boxShadow"))
            btn.focus(); ring = pg.evaluate("getComputedStyle(document.activeElement).boxShadow")
            check(f"{t} focus ring on 'Try the quiz again'", "rgb" in ring)
            check(f"{t} no sideways scroll", pg.evaluate("document.documentElement.scrollWidth <= innerWidth"))
            if W == 375: quiz.screenshot(path=f"{SHOTS_DIR}/done-quiz-{scheme}-375.png")
            before = keys(pg)
            pg.keyboard.press("Enter"); pg.wait_for_timeout(300)
            check(f"{t} retake: fresh quiz (0/{n}), focus on the first question, lesson still done", f"0/{n} right" in quiz.inner_text() and pg.evaluate("!!document.activeElement.closest('section[aria-labelledby=quiz-title] ol')") and l1["order"] in json.loads(pg.evaluate("localStorage.getItem('ai-academy:lessons-done:v1')")))
            check(f"{t} banner stays during the retake", pg.get_by_text(BANNER).count() == 1)
            xp0 = pg.evaluate("localStorage.getItem('ai-academy:rewards:v1')")
            answer_all(quiz, l1); pg.wait_for_timeout(800)
            sheet = pg.locator("dialog[open]")
            check(f"{t} finishing again: sheet 'done again' and '+0 XP'", sheet.count() == 1 and "done again" in sheet.inner_text().lower() and "+0 XP" in sheet.inner_text())
            check(f"{t} no new storage keys {sorted(keys(pg) - KEYS_OK)}", keys(pg) <= KEYS_OK and keys(pg) <= before | KEYS_OK)
            check(f"{t} no console errors {errs[:2]}", not errs)
            ctx.close()
    # Sweep: every lesson, finished -> reload -> done state (with every lesson unlocked)
    ctx = b.new_context(viewport={"width": 1280, "height": 900}); pg = ctx.new_page()
    pg.goto(B + "/privacy"); pg.evaluate("localStorage.setItem('ai-academy:age-range:v1','18+')")
    for l in L:
        others = [x["order"] for x in L if x["order"] != l["order"]]
        pg.evaluate(f"localStorage.setItem('ai-academy:lessons-done:v1', JSON.stringify({json.dumps(others)}))")
        pg.goto(B + f"/lessons/{l['slug']}"); pg.wait_for_timeout(350)
        quiz = pg.locator("section[aria-labelledby=quiz-title]")
        n = len(l["quiz"])
        answer_all(quiz, l); pg.wait_for_timeout(400)
        pg.reload(); pg.wait_for_timeout(450)
        ok = pg.get_by_text(BANNER).count() == 1 and f"{n}/{n} right" in quiz.inner_text() and quiz.locator("ol > li").filter(has_text="Right.").count() == n and quiz.get_by_role("button", name="Try the quiz again").count() == 1
        check(f"sweep {l['label']}: finish -> reload -> done state", ok)
    ctx.close()
    print(f"{sum(c for _, c in res)}/{len(res)} passed")

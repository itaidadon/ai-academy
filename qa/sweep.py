# Bug #24 (Itai, Dec 2): the lesson-end sheet must appear on the first completion of EVERY lesson, with its XP.
# Plus lesson 1.4's exact path: use the Try-it slider, answer Q3 wrong, Try again, answer right -> sheet with +10 XP.
import os as _os  # paths: the repo this file sits in (REPO), screenshots in QA_SHOTS, Chrome in CHROME
REPO = _os.environ.get("REPO", _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))))
SHOTS_DIR = _os.environ.get("QA_SHOTS", "/tmp/qa-shots")
for _d in ("", "units", "locks", "polish", "vault"): _os.makedirs(_os.path.join(SHOTS_DIR, _d), exist_ok=True)
CHROME = _os.environ.get("CHROME", "/usr/bin/google-chrome")
import json, re
from playwright.sync_api import sync_playwright
B = __import__("os").environ.get("BASE", "http://localhost:8788")
L = {l["order"]: l for l in json.load(open(REPO + "/lib/lessons.generated.json"))}
U = json.load(open(REPO + "/lib/units.generated.json"))
COURSE = [n for u in U for n in u["lessons"]]
LAST = {u["lessons"][-1] for u in U}
res = []
def check(n, c): res.append((n, bool(c))); print(("PASS " if c else "FAIL ") + n)
def answer(pg, n, wrong_text=False):
    q = pg.locator("section[aria-labelledby=quiz-title]"); items = q.locator("ol > li")
    _rq = q.get_by_role("button", name="Try the quiz again"); _rq.count() and _rq.click()  # Brief #26: done lessons open in review
    for i, x in enumerate(L[n]["quiz"]):
        li = items.nth(i)
        if x["type"] == "choice":
            li.get_by_role("button", name=next(o["text"] for o in x["options"] if o["correct"]), exact=True).click()
        else:
            if wrong_text:
                li.get_by_label("Your answer").fill("training"); li.get_by_role("button", name="Check").click(); pg.wait_for_timeout(150)
                check(f"L{L[n]['label']} wrong typed answer: 'Not quite.' and 'Try again'", li.get_by_text("Not quite.").count() == 1 and li.get_by_role("button", name="Try again").count() == 1)
                li.get_by_role("button", name="Try again").click()
            li.get_by_label("Your answer").fill(x["answers"][0]); li.get_by_role("button", name="Check").click()
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    for W, scheme in [(375, "dark"), (1280, "light")]:
        for n in COURSE:
            ctx = b.new_context(viewport={"width": W, "height": 900}, color_scheme=scheme); pg = ctx.new_page(); errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)))
            earlier = [x for x in COURSE if x < n]
            pg.goto(B + "/privacy"); pg.evaluate(f"localStorage.setItem('ai-academy:age-range:v1','25+'); localStorage.setItem('ai-academy:lessons-done:v1', '{json.dumps(earlier)}'); localStorage.setItem('ai-academy:rewards:v1', JSON.stringify({{earned: Object.fromEntries({json.dumps(earlier)}.map(x => ['lesson:' + x, '2026-12-01']).concat([['badge:first-step','2026-12-01']]))}}))")
            pg.goto(B + f"/lessons/{L[n]['slug']}"); pg.wait_for_load_state("networkidle")
            if n == 4:
                sl = pg.locator("input[type=range]").first; sl.focus()
                for _ in range(4): pg.keyboard.press("ArrowLeft")
            answer(pg, n, wrong_text=(n == 4))
            pg.wait_for_timeout(500)
            d = pg.locator("dialog[open]")
            want = "+35 XP" if n in LAST else "+10 XP"
            txt = d.inner_text() if d.count() else ""
            check(f"@{W} {scheme} L{L[n]['label']} first completion: sheet opens with '{want}'", d.count() == 1 and want in txt and f"LESSON {L[n]['label']} DONE" in txt.upper())
            check(f"@{W} {scheme} L{L[n]['label']} saved as done, XP added", n in json.loads(pg.evaluate("localStorage.getItem('ai-academy:lessons-done:v1')")) and f"lesson:{n}" in pg.evaluate("Object.keys(JSON.parse(localStorage.getItem('ai-academy:rewards:v1')).earned)"))
            check(f"@{W} {scheme} L{L[n]['label']} no page errors {errs[:1]}", not errs)
            ctx.close()
    # Itai's live state (12:14): 1.1-1.3 and 1.5 done, 1.4 not. Answer Q3 "training" (wrong), Try again, then "The test data."
    for W in (375, 1280):
        ctx = b.new_context(viewport={"width": W, "height": 900}); pg = ctx.new_page()
        pg.goto(B + "/privacy"); pg.evaluate("localStorage.setItem('ai-academy:age-range:v1','25+'); localStorage.setItem('ai-academy:lessons-done:v1','[1,2,3,5]'); localStorage.setItem('ai-academy:rewards:v1', JSON.stringify({earned: {'lesson:1':'2026-12-02','lesson:2':'2026-12-02','lesson:3':'2026-12-02','lesson:5':'2026-12-02','badge:first-step':'2026-12-02'}}))")
        pg.goto(B + f"/lessons/{L[4]['slug']}"); pg.wait_for_load_state("networkidle")
        q = pg.locator("section[aria-labelledby=quiz-title]"); items = q.locator("ol > li")
        _rq = q.get_by_role("button", name="Try the quiz again"); _rq.count() and _rq.click()  # Brief #26: done lessons open in review
        for i, x in enumerate(L[4]["quiz"]):
            li = items.nth(i)
            if x["type"] == "choice": li.get_by_role("button", name=next(o["text"] for o in x["options"] if o["correct"]), exact=True).click()
            else:
                li.get_by_label("Your answer").fill("training"); li.get_by_role("button", name="Check").click(); li.get_by_role("button", name="Try again").click()
                li.get_by_label("Your answer").fill("The test data."); li.get_by_role("button", name="Check").click()
        pg.wait_for_timeout(500)
        earned = pg.evaluate("Object.keys(JSON.parse(localStorage.getItem('ai-academy:rewards:v1')).earned)")
        check(f"@{W} Itai's 1.4: 'The test data.' accepted, sheet +10 XP, saved done, XP once", pg.locator("dialog[open]").count() == 1 and "+10 XP" in pg.locator("dialog[open]").inner_text() and 4 in json.loads(pg.evaluate("localStorage.getItem('ai-academy:lessons-done:v1')")) and earned.count("lesson:4") == 1)
        pg.keyboard.press("Escape"); pg.get_by_role("button", name="Reset quiz").click()
        for i, x in enumerate(L[4]["quiz"]):
            li = items.nth(i)
            if x["type"] == "choice": li.get_by_role("button", name=next(o["text"] for o in x["options"] if o["correct"]), exact=True).click()
            else: li.get_by_label("Your answer").fill("test"); li.get_by_role("button", name="Check").click()
        pg.wait_for_timeout(400)
        check(f"@{W} redo 1.4: XP still once", pg.evaluate("Object.keys(JSON.parse(localStorage.getItem('ai-academy:rewards:v1')).earned).filter(k => k === 'lesson:4').length") == 1)
        pg.goto(B + "/course"); pg.wait_for_timeout(600)
        here = pg.locator("ol > li", has_text="You are here").first.inner_text()
        check(f"@{W} course map: you are here moves to 1.6, unit 3 no longer needs 1.4", "1.6" in here and "Needs lesson 1.4" not in pg.locator("section[data-unit='3']").inner_text())
        ctx.close()
    # If the sheet can't open (old browser), the toast still says what was earned.
    ctx = b.new_context(viewport={"width": 375, "height": 812}); pg = ctx.new_page()
    pg.add_init_script("HTMLDialogElement.prototype.showModal = function () { throw new Error('no modal'); }; Object.defineProperty(HTMLDialogElement.prototype, 'open', { get() { return false; }, set() {} });")
    pg.goto(B + "/privacy"); pg.evaluate("localStorage.setItem('ai-academy:age-range:v1','25+'); localStorage.setItem('ai-academy:lessons-done:v1','[1,2,3]'); localStorage.setItem('ai-academy:rewards:v1', JSON.stringify({earned: {}}))")
    pg.goto(B + f"/lessons/{L[4]['slug']}"); pg.wait_for_load_state("networkidle"); answer(pg, 4); pg.wait_for_timeout(800)
    check("no modal dialogs (old browser): the toast says 'Lesson done · +10 XP' instead", "Lesson done · +10 XP" in pg.locator("div.fixed [role=status]").inner_text())
    ctx.close()
    print(f"{sum(c for _, c in res)}/{len(res)} passed")

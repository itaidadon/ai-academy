# Brief #11: Continue button and Word vault. Runs against whatever is built (unit 4 hidden or visible).
import os as _os  # paths: the repo this file sits in (REPO), screenshots in QA_SHOTS, Chrome in CHROME
REPO = _os.environ.get("REPO", _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))))
SHOTS_DIR = _os.environ.get("QA_SHOTS", "/tmp/qa-shots")
for _d in ("", "units", "locks", "polish", "vault"): _os.makedirs(_os.path.join(SHOTS_DIR, _d), exist_ok=True)
CHROME = _os.environ.get("CHROME", "/usr/bin/google-chrome")
import json, re, sys
from playwright.sync_api import sync_playwright, expect
B = __import__("os").environ.get("BASE", "http://localhost:8788")
A = REPO + "/lib/"
L = {l["order"]: l for l in json.load(open(A + "lessons.generated.json"))}
U = {u["unit"]: u for u in json.load(open(A + "units.generated.json"))}
WORDS = json.load(open(A + "glossary.generated.json"))
COURSE = [n for u in sorted(U) for n in U[u]["lessons"]]
KEY = "ai-academy:lessons-done:v1"
SHOTS = SHOTS_DIR + "/vault"
import os; os.makedirs(SHOTS, exist_ok=True)
res = []
def check(n, c): res.append((n, bool(c))); print(("PASS " if c else "FAIL ") + n)
def go(pg, u): pg.goto(u); pg.wait_for_load_state("networkidle")
def seed(pg, nums): pg.evaluate(f"localStorage.setItem('{KEY}', JSON.stringify({json.dumps(nums)}))")
def no_side(pg, where):
    w = pg.evaluate("[document.documentElement.scrollWidth, window.innerWidth]"); check(f"no sideways scroll: {where} {w}", w[0] <= w[1])
def cont(pg): return pg.get_by_role("link", name=re.compile(r"^(Start|Continue): "))
def finish(pg, n):
    go(pg, f"{B}/lessons/{L[n]['slug']}"); quiz = pg.locator("section[aria-labelledby=quiz-title]"); items = quiz.locator("ol > li")
    _rq = quiz.get_by_role("button", name="Try the quiz again"); _rq.count() and _rq.click()  # Brief #26: done lessons open in review
    for i, q in enumerate(L[n]["quiz"]):
        li = items.nth(i)
        if q["type"] == "choice": li.get_by_role("button", name=next(o["text"] for o in q["options"] if o["correct"]), exact=True).click()
        else: li.get_by_label("Your answer").fill(q["answers"][0]); li.get_by_role("button", name="Check").click()
    expect(quiz.get_by_text("lesson complete")).to_be_visible()
def word(pg, term): return pg.locator("details").filter(has=pg.locator("summary", has_text=term)).first

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    for W, H in [(375, 812), (1280, 900)]:
        t = f"@{W}"
        ctx = b.new_context(viewport={"width": W, "height": H}); pg = ctx.new_page(); errs = []
        pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None); pg.on("pageerror", lambda e: errs.append(str(e)))
        go(pg, B + "/privacy"); pg.evaluate("localStorage.setItem('ai-academy:age-range:v1','13-17')"); go(pg, B + "/")  # Brief #27: a fresh device gets the intro
        # --- Continue: fresh device
        c = cont(pg)
        check(f"{t} fresh: 'Start: 1.1 {L[1]['title']}'", c.inner_text().strip() == f"Start: 1.1 {L[1]['title']}" and c.get_attribute("href") == f"/lessons/{L[1]['slug']}")
        check(f"{t} home links the Word vault", pg.get_by_role("link", name=re.compile("^Word vault")).get_attribute("href") == "/vault")
        no_side(pg, f"{t} home")
        if W == 375: pg.screenshot(path=f"{SHOTS}/home-fresh-375.png")
        # --- Vault, fresh: everything locked
        go(pg, B + "/vault")
        heads = pg.locator("h2[id^=vault-unit-]").all_inner_texts()
        check(f"{t} vault grouped by visible units {heads}", heads == [f"Unit {U[n]['position']} · {U[n]['title']}".upper() for n in U if any(w["unit"] == n for w in WORDS)])
        check(f"{t} vault: '0 of {len(WORDS)} words unlocked'", pg.get_by_text(f"0 of {len(WORDS)} words unlocked").is_visible())
        ml = word(pg, "Machine learning")
        check(f"{t} locked word: name + 'Learn it in 1.1'", "Machine learning" in ml.locator("summary").inner_text() and "Learn it in 1.1" in ml.locator("summary").inner_text())
        ml.locator("summary").click()
        short = next(w["short"] for w in WORDS if w["term"] == "Machine learning")
        check(f"{t} locked word opened: meaning hidden, says 'Finish lesson 1.1', links to it", short not in ml.inner_text() and "Finish lesson 1.1 to unlock this word." in ml.inner_text() and ml.get_by_role("link").get_attribute("href") == f"/lessons/{L[1]['slug']}")
        no_side(pg, f"{t} vault")
        if W == 375: pg.screenshot(path=f"{SHOTS}/vault-fresh-375.png", full_page=True)
        # --- Finish 1.1: Continue moves on, words unlock
        finish(pg, 1)
        go(pg, B + "/")
        check(f"{t} after 1.1: 'Continue: 1.2 ...'", cont(pg).inner_text().strip() == f"Continue: 1.2 {L[2]['title']}")
        go(pg, B + "/vault")
        n1 = sum(1 for w in WORDS if w["lesson"] == 1)
        check(f"{t} vault: '{n1} of {len(WORDS)} words unlocked'", pg.get_by_text(f"{n1} of {len(WORDS)} words unlocked").is_visible())
        ml = word(pg, "Machine learning")
        check(f"{t} unlocked word: 'Lesson 1.1' tag", "Lesson 1.1" in ml.locator("summary").inner_text() and "Learn it" not in ml.locator("summary").inner_text())
        # keyboard: Tab to the word, Enter opens it
        ml.locator("summary").focus(); pg.keyboard.press("Enter")
        check(f"{t} keyboard: Enter opens the refresher, meaning shown", ml.get_attribute("open") is not None and short in ml.inner_text())
        rl = ml.get_by_role("link", name=re.compile(r"^Review lesson 1\.1"))
        check(f"{t} refresher links back to the lesson", rl.get_attribute("href") == f"/lessons/{L[1]['slug']}")
        if W == 375: pg.screenshot(path=f"{SHOTS}/vault-one-done-375.png", full_page=True)
        # --- Search: names always, meanings only when unlocked
        box = pg.get_by_label("Find a word")
        box.fill("zzzz")
        check(f"{t} search: no match message", pg.get_by_text("0 words found").is_visible() and pg.get_by_text("No words match").is_visible())
        box.fill("model")
        names = [x.strip() for x in pg.locator("details summary .vault-term").all_inner_texts()]
        expect_names = [w["term"] for g in sorted(U) for w in WORDS if w["unit"] == g and ("model" in w["term"].lower() or (w["lesson"] == 1 and "model" in (w["short"] + " " + w["example"]).lower()))]
        check(f"{t} search 'model': names, plus meanings of unlocked words only ({len(names)})", names == expect_names and len(names) > 0)
        box.fill("")
        # deep link opens the word
        go(pg, B + "/vault#machine-learning")
        check(f"{t} /vault#machine-learning opens that word", word(pg, "Machine learning").get_attribute("open") is not None)
        # --- Continue never points at a locked lesson; course order across units
        seed(pg, [1, 4, 5, 6, 7, 8]); go(pg, B + "/")
        check(f"{t} continue skips nothing locked: 1.2 (1.3 needs it)", cont(pg).inner_text().startswith("Continue: 1.2 "))
        seed(pg, list(range(1, 13))); go(pg, B + "/")
        check(f"{t} units 1-2 done: 'Continue: 3.1 ...' (next by position)", cont(pg).inner_text().strip() == f"Continue: 3.1 {L[27]['title']}")
        seed(pg, COURSE); go(pg, B + "/")
        fin = pg.get_by_role("link", name=re.compile("You finished every lesson"))
        check(f"{t} everything done: no Continue, link to the vault", cont(pg).count() == 0 and fin.get_attribute("href") == "/vault")
        go(pg, B + "/vault")
        check(f"{t} everything done: all words unlocked", pg.get_by_text(f"{len(WORDS)} of {len(WORDS)} words unlocked").is_visible() and pg.locator("details summary", has_text="Learn it in").count() == 0)
        # --- Unit summary links the vault
        go(pg, B + "/units/how-ai-learns")
        check(f"{t} unit summary words section links the vault", pg.locator("section[aria-labelledby=words-title]").get_by_role("link", name=re.compile("Word vault")).get_attribute("href") == "/vault")
        check(f"{t} no console errors {errs[:2]}", not errs)
        ctx.close()
    b.close()
bad = [n for n, ok in res if not ok]
print(f"\n{len(res) - len(bad)}/{len(res)} passed"); sys.exit(1 if bad else 0)

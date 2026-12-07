# Units (Brief #9). Runs against whatever is built (unit 4 hidden or visible), wrangler dev on :8787.
import os as _os  # paths: the repo this file sits in (REPO), screenshots in QA_SHOTS, Chrome in CHROME
REPO = _os.environ.get("REPO", _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))))
SHOTS_DIR = _os.environ.get("QA_SHOTS", "/tmp/qa-shots")
for _d in ("", "units", "locks", "polish", "vault"): _os.makedirs(_os.path.join(SHOTS_DIR, _d), exist_ok=True)
CHROME = _os.environ.get("CHROME", "/usr/bin/google-chrome")
import json, re, sys
from playwright.sync_api import sync_playwright, expect
B = __import__("os").environ.get("BASE", "http://localhost:8788")
L = {l["order"]: l for l in json.load(open(REPO + "/lib/lessons.generated.json"))}
U = {u["unit"]: u for u in json.load(open(REPO + "/lib/units.generated.json"))}
ORD = list(U)  # keys in course order (by position)
SHOTS = SHOTS_DIR + "/units"
KEY_DONE = "ai-academy:lessons-done:v1"; KEY_P1 = "ai-academy:p1-scam-tester:v1"
res = []
def check(n, c): res.append((n, bool(c))); print(("PASS " if c else "FAIL ") + n)
def url(n): return f"{B}/lessons/{L[n]['slug']}"
def go(pg, u): pg.goto(u); pg.wait_for_load_state("networkidle")
def seed(pg, nums): pg.evaluate(f"localStorage.setItem('{KEY_DONE}', JSON.stringify({json.dumps(nums)}))")
def no_side(pg, where):
    w = pg.evaluate("[document.documentElement.scrollWidth, window.innerWidth]"); check(f"no sideways scroll: {where} {w}", w[0] <= w[1])
def finish(pg, n):
    go(pg, url(n)); quiz = pg.locator("section[aria-labelledby=quiz-title]"); items = quiz.locator("ol > li")
    _rq = quiz.get_by_role("button", name="Try the quiz again"); _rq.count() and _rq.click()  # Brief #26: done lessons open in review
    for i, q in enumerate(L[n]["quiz"]):
        li = items.nth(i)
        if q["type"] == "choice": li.get_by_role("button", name=next(o["text"] for o in q["options"] if o["correct"]), exact=True).click()
        else: li.get_by_label("Your answer").fill(q["answers"][0]); li.get_by_role("button", name="Check").click()
    expect(quiz.get_by_text("lesson complete")).to_be_visible()
def rules_box(pg): return pg.locator("#rules-box")

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    for W, H in [(375, 812), (1280, 900)]:
        t = f"@{W}"
        ctx = b.new_context(viewport={"width": W, "height": H}); pg = ctx.new_page(); errs = []
        pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None); pg.on("pageerror", lambda e: errs.append(str(e)))
        go(pg, B + "/privacy"); pg.evaluate("localStorage.setItem('ai-academy:age-range:v1','13-17')"); go(pg, B + "/")  # Brief #27: a fresh device gets the intro
        # --- Course map (/course, step 4 of the redesign) grouped by unit
        go(pg, B + "/course")
        heads = pg.locator("h2[id^=unit-]").all_inner_texts()
        check(f"{t} home: units in position order {heads}", heads == [U[n]["title"] for n in ORD])
        sec = lambda n: pg.locator(f"section[aria-labelledby=unit-{n}-title]")
        check(f"{t} home: premium badge on the scam and ChatGPT units only", [sec(n).get_by_text("Premium · free in beta").count() for n in ORD] == [1 if U[n]["premium"] else 0 for n in ORD] and U[3]["premium"] and not U[1]["premium"])
        if 4 in U: check(f"{t} home: unit 4 'Suggested first: Unit 3'", sec(4).get_by_text(re.compile("Suggested first:")).is_visible() and "Unit 5 · Scam message detector" in sec(4).inner_text())
        else: check(f"{t} home: hidden unit 4 not on the page", pg.locator("#unit-4-title").count() == 0 and pg.get_by_text("Build with ChatGPT").count() == 0)
        labels = sec(1).locator("ol > li a > span:first-child > span:first-child").all_inner_texts()
        check(f"{t} home: unit 1 card labels 1.1-1.8 {labels[:3]}", [x.replace("Lesson", "").strip() for x in labels] == [f"1.{i}" for i in range(1, 9)])
        check(f"{t} home: card label read as 'Lesson 1.1'", sec(1).locator("ol > li a").first.locator(".sr-only").first.inner_text().strip() == "Lesson")
        c31 = sec(3).locator("ol > li").nth(0).inner_text()
        check(f"{t} home: 5.1 locked 'Needs lessons 1.1 and 1.4'", "Locked: Needs lessons 1.1 and 1.4" in c31)
        check(f"{t} home: unit progress '0 of 8 done'", sec(1).get_by_text("0 of 8 done").is_visible())
        check(f"{t} home: unit summary links", [sec(n).get_by_role("link", name=f"Unit {U[n]['position']} summary").count() for n in ORD] == [1] * len(U))
        no_side(pg, f"{t} home")
        # --- Old project 1 address -> 5.1
        go(pg, B + "/projects/p1-scam-message-detector")
        check(f"{t} /projects/p1 redirects to lesson 5.1", pg.url.endswith(L[13]["slug"]) and "Lesson 5.1" in pg.locator("article > header").inner_text())
        # --- Labels in header, lock message, Next
        go(pg, url(3))
        check(f"{t} L1.3 header 'Lesson 1.3'", "Lesson 1.3" in pg.locator("article > header").inner_text())
        check(f"{t} L1.3 lock 'Finish lesson 1.2 first'", pg.get_by_role("heading", name="Finish lesson 1.2 first").is_visible())
        check(f"{t} lock link 'Lesson 1.2: ...'", pg.get_by_role("link", name=re.compile(r"^Start with\s*Lesson 1\.2:")).count() == 1 or pg.get_by_role("link", name=re.compile(r"Lesson 1\.2:")).count() == 1)
        go(pg, url(1))
        check(f"{t} L1.1 Next 'Next: Lesson 1.2 · ...'", pg.get_by_role("navigation", name="Next").get_by_role("link", name=f"Next: Lesson 1.2 · {L[2]['title']}").count() == 1)
        # --- Next chain across units
        seed(pg, list(range(1, 21)))
        go(pg, url(8)); nav = pg.get_by_role("navigation", name="Next")
        n18 = nav.get_by_role("link", name=re.compile("^Next: Unit 1 summary"))
        check(f"{t} L1.8 Next -> 'Next: Unit 1 summary · How AI learns'", n18.inner_text().strip() == "Next: Unit 1 summary · How AI learns")
        n18.click(); pg.wait_for_url(re.compile("/units/how-ai-learns$"))
        check(f"{t} unit 1 summary page", pg.get_by_role("heading", level=1).inner_text() == "How AI learns" and pg.get_by_text("You've reached the end of unit 1.").is_visible())
        check(f"{t} unit 1 summary Next -> 2.1", pg.get_by_role("navigation", name="Next").get_by_role("link", name=f"Next: Lesson 2.1 · {L[9]['title']}").count() == 1)
        no_side(pg, f"{t} unit 1 summary")
        go(pg, url(12)); check(f"{t} L2.4 Next -> Unit 2 summary", pg.get_by_role("link", name=re.compile("^Next: Unit 2 summary")).count() == 1)
        go(pg, B + "/units/using-ai-tools"); check(f"{t} unit 2 summary Next -> 3.1 (Inside modern AI)", pg.get_by_role("link", name=re.compile(r"^Next: Lesson 3\.1 · Inside a neural network")).count() == 1)
        go(pg, url(19)); check(f"{t} L5.7 Next -> 5.8", pg.get_by_role("link", name=re.compile(r"^Next: Lesson 5\.8")).count() == 1)
        go(pg, url(20)); check(f"{t} L5.8 Next -> Unit 5 summary", pg.get_by_role("link", name=re.compile("^Next: Unit 5 summary")).count() == 1)
        box = pg.locator("section[aria-labelledby=after-quiz-title]")
        check(f"{t} L5.8 capstone in the box after the quiz", box.count() == 1 and "Capstone: fool my detector" in box.inner_text() and pg.evaluate("!!(document.getElementById('quiz-title').compareDocumentPosition(document.getElementById('after-quiz-title')) & Node.DOCUMENT_POSITION_FOLLOWING)"))
        go(pg, B + "/units/scam")
        if 4 in U:
            check(f"{t} unit 3 summary Next -> 6.1", pg.get_by_role("link", name=re.compile(r"^Next: Lesson 6\.1")).count() == 1)
            go(pg, B + "/units/build-with-chatgpt"); check(f"{t} unit 4 summary (last): no Next, link home", pg.get_by_role("navigation", name="Next").count() == 0 and pg.get_by_role("link", name="Course map").count() >= 1)
        else:
            check(f"{t} unit 3 summary with unit 4 hidden: no Next, 'Course map' link (no dead end)", pg.get_by_role("navigation", name="Next").count() == 0 and pg.get_by_role("link", name="Course map").count() >= 1 and "6.1" not in pg.locator("main").inner_text())
            n_err = len(errs); r = pg.goto(B + "/units/build-with-chatgpt"); pg.wait_for_load_state("networkidle")
            check(f"{t} hidden unit 4 has no summary page (404)", r.status == 404)
            if all("404" in e for e in errs[n_err:]): del errs[n_err:]  # the expected 404 only
            go(pg, url(21)); check(f"{t} hidden unit 4 lesson address still works for QA, Draft badge, label 6.1", "Lesson 6.1" in pg.locator("article > header").inner_text() and pg.get_by_text("Draft: test page").is_visible())
        # --- Unit 4 not locked behind unit 3 (only its own requires: 1.6, 2.1, 2.4)
        if 4 in U:
            seed(pg, [6, 9, 12])
            go(pg, url(21))
            check(f"{t} 6.1 opens without unit 3", pg.locator("#quiz-title").count() == 1 and pg.locator("#locked-title").count() == 0)
            check(f"{t} 6.1 premium badge", pg.locator("article > header").get_by_text("Premium · free in beta").is_visible())
        # --- Unit 4 pictures (lessons 6.1-6.4), hidden or visible unit
        seed(pg, list(range(1, 27)))
        want = {21: ["poll-one-question.png", "poll-fun-app-guess.png"], 22: ["poll-before.png", "poll-after.png", "poll-broken.png"], 23: ["poll-laptop-12-votes.png", "poll-phone-0-votes.png"], 24: ["poll-three-bugs.png"]}
        for n, names in want.items():
            go(pg, url(n))
            for i in range(pg.locator(".lesson-image img").count()):
                pg.locator(".lesson-image img").nth(i).scroll_into_view_if_needed()
            pg.wait_for_function("[...document.querySelectorAll('.lesson-image img')].every(i => i.complete && i.naturalWidth > 0)", timeout=15000)
            info = pg.evaluate("""() => [...document.querySelectorAll('.lesson-image img')].map(i => ({ src: i.getAttribute('src').split('/').pop(), alt: i.alt, nat: i.naturalWidth, w: Math.round(i.getBoundingClientRect().width) }))""")
            check(f"{t} 4.{n - 20} pictures {[i['src'] for i in info]}", [i["src"] for i in info] == names)
            check(f"{t} 4.{n - 20} pictures load, have alt text, fit the screen", all(i["nat"] > 0 and len(i["alt"]) > 10 and i["w"] <= W for i in info))
            sizes = json.load(open(REPO + "/tools/poll-images/text-sizes.json"))
            shown = {i["src"]: round(sizes[i["src"]]["smallestText"] * min(1, i["w"] / sizes[i["src"]]["cssWidth"]), 1) for i in info}
            check(f"{t} 4.{n - 20} smallest picture text on screen >= 14 px {shown}", all(v >= 14 for v in shown.values()))
            no_side(pg, f"{t} 4.{n - 20} with pictures")
            if W == 375 and n == 22: pg.locator(".lesson-image").nth(2).screenshot(path=f"{SHOTS}/lesson-6.2-broken-picture-375.png")
        # --- Tester in lessons: shared work, panel, Catch me up
        seed(pg, list(range(1, 21))); pg.evaluate(f"localStorage.removeItem('{KEY_P1}')")
        go(pg, url(14))
        tab = pg.get_by_role("tab", name=re.compile("^Rules"))
        check(f"{t} 5.2 opens on Rules, marked 'This lesson'", tab.get_attribute("aria-selected") == "true" and "This lesson" in tab.inner_text())
        check(f"{t} 5.2 shows its prompt buttons", pg.get_by_role("button", name="Copy prompt starter").count() == 1)
        rules_box(pg).fill("gift card = 4\nmy own rule = 2")
        go(pg, url(15))
        check(f"{t} work carries over 5.2 -> 5.3", rules_box(pg).input_value() == "gift card = 4\nmy own rule = 2")
        # Catch me up asks first, Keep my work keeps it
        cm = pg.get_by_role("button", name="Catch me up")
        cm.focus(); pg.keyboard.press("Enter")
        confirm = pg.get_by_text(re.compile(r"^Replace your work with the starting point for lesson 5\.3\?"))
        check(f"{t} Catch me up asks before replacing (keyboard)", confirm.is_visible() and pg.evaluate("document.activeElement.innerText").startswith("Replace your work"))
        pg.get_by_role("button", name="Keep my work").click()
        check(f"{t} Keep my work: nothing changed", rules_box(pg).input_value() == "gift card = 4\nmy own rule = 2" and json.loads(pg.evaluate(f"localStorage.getItem('{KEY_P1}')"))["rulesText"] == "gift card = 4\nmy own rule = 2")
        check(f"{t} Keep my work: focus back on Catch me up", pg.evaluate("document.activeElement.innerText").strip() == "Catch me up")
        pg.get_by_role("button", name="Catch me up").click(); pg.get_by_role("button", name="Yes, replace my work").click()
        cu15 = [w for w in L[15]["widgets"] if w["kind"] == "scamTester"][0]["catchUp"]
        check(f"{t} Yes: 5.3 starting point loaded", rules_box(pg).input_value() == cu15["rulesText"] and pg.get_by_text("Loaded the starting point for lesson 5.3.").is_visible())
        check(f"{t} Yes: training run shown", pg.get_by_role("heading", name="Training results").is_visible())
        check(f"{t} saved under the old P1 key", json.loads(pg.evaluate(f"localStorage.getItem('{KEY_P1}')"))["rulesText"] == cu15["rulesText"])
        no_side(pg, f"{t} lesson 5.3 tester")
        if W == 375: pg.screenshot(path=f"{SHOTS}/lesson-5.3-375.png", full_page=True)
        # Empty device: no question, loads straight away
        pg.evaluate(f"localStorage.removeItem('{KEY_P1}')"); go(pg, url(19))
        pg.get_by_role("button", name="Catch me up").click()
        check(f"{t} no saved work: loads without asking", pg.get_by_role("button", name="Yes, replace my work").count() == 0 and pg.get_by_text("Loaded the starting point for lesson 5.7.").is_visible())
        check(f"{t} 5.7 opens on 'Try a message' tab", pg.get_by_role("tab", name=re.compile("^Try a message")).get_attribute("aria-selected") == "true")
        # Summary 'What you built' = the detector card on this device
        pg.get_by_role("tab", name=re.compile("^My detector card")).click()
        card = pg.locator("dl").first.inner_text()
        mr = re.search(r"AI rules \(final test\)\s*(\d+) of (\d+) right · missed (\d+) \w+ · (\d+)", card)
        ml = re.search(r"Learned model\s*(\d+) of (\d+) right · missed (\d+) \w+ · (\d+)", card)
        go(pg, B + "/units/scam")
        built = {k: pg.locator(f"[data-built={k}]").first.inner_text() for k in ["rulesRight", "rulesTotal", "rulesMissed", "rulesBlocked", "learnedRight", "learnedMissed", "learnedBlocked", "finalRuns"] if pg.locator(f"[data-built={k}]").count()}
        want = {"rulesRight": mr.group(1), "rulesTotal": mr.group(2), "rulesMissed": mr.group(3), "rulesBlocked": mr.group(4), "learnedRight": ml.group(1), "learnedMissed": ml.group(3), "learnedBlocked": ml.group(4), "finalRuns": "1"} if mr and ml else {}
        check(f"{t} What you built = detector card {built}", len(built) >= 5 and all(want.get(k) == v for k, v in built.items()))
        # 5.8: opens on Rules (Run final test is there); Catch me up gives the stated numbers on both tabs
        pg.evaluate(f"localStorage.removeItem('{KEY_P1}')"); go(pg, url(20))
        rt = pg.get_by_role("tab", name=re.compile("^Rules"))
        check(f"{t} 5.8 opens on Rules, marked 'This lesson'", rt.get_attribute("aria-selected") == "true" and "This lesson" in rt.inner_text())
        pg.get_by_role("button", name="Catch me up").click()
        check(f"{t} 5.8 Run final test is on the open tab", pg.get_by_role("button", name="Run final test").is_visible())
        pg.get_by_role("button", name="Run final test").click(); pg.get_by_role("button", name="Yes, run it").click()
        fin = pg.locator("h4", has_text="Your rules on 20 test messages").locator("xpath=..")
        check(f"{t} 5.8 Rules tab: rules 18 of 20, counter 2", "18/20" in fin.inner_text() and pg.get_by_text(re.compile(r"^Final test runs: 2\.")).is_visible())
        pg.get_by_role("tab", name=re.compile("^Learn from examples")).click()
        row = pg.locator("tr", has=pg.locator("th", has_text="Learned model")).inner_text()
        check(f"{t} 5.8 Learn tab: learned model 18 of 20, 1 missed, 1 blocked ({row.split()})", re.sub(r"\s+", " ", row).strip() == "Learned model 18 of 20 1 1")
        go(pg, B + "/units/scam")
        bt = pg.locator("section[aria-labelledby=built-title]").inner_text()
        check(f"{t} summary plurals: '1 scam missed, 1 real message blocked'", "1 scam missed, 1 real message blocked" in bt and "1 scams" not in bt and "1 real messages" not in bt)
        pg.evaluate(f"localStorage.removeItem('{KEY_P1}')"); go(pg, B + "/units/scam")
        bt = pg.locator("section[aria-labelledby=built-title]")
        check(f"{t} What you built, never used the tester: one plain line + link to 5.1", "You haven't run the tester yet. Open lesson 5.1 to start." in bt.inner_text() and "not yet" not in bt.inner_text() and bt.get_by_role("link", name="lesson 5.1").get_attribute("href") == f"/lessons/{L[13]['slug']}")
        # Recap check doesn't mark anything done
        before = pg.evaluate(f"localStorage.getItem('{KEY_DONE}')")
        quiz = pg.locator("section[aria-labelledby=quiz-title]"); items = quiz.locator("ol > li")
        _rq = quiz.get_by_role("button", name="Try the quiz again"); _rq.count() and _rq.click()  # Brief #26: done lessons open in review
        for i, q in enumerate(U[3]["recap"]):
            li = items.nth(i)
            if q["type"] == "choice": li.get_by_role("button", name=next(o["text"] for o in q["options"] if o["correct"]), exact=True).click()
            else: li.get_by_label("Your answer").fill(q["answers"][0]); li.get_by_role("button", name="Check").click()
        check(f"{t} recap: all right message, nothing marked done", quiz.get_by_text("Nice recap!").is_visible() and pg.evaluate(f"localStorage.getItem('{KEY_DONE}')") == before)
        no_side(pg, f"{t} unit 3 summary")
        if W == 375: pg.screenshot(path=f"{SHOTS}/unit-3-summary-375.png", full_page=True)
        # Quiz in a unit 3 lesson marks it done -> home check + Redo
        seed(pg, [1, 4]); finish(pg, 13)
        go(pg, B + "/course")
        c = sec(3).locator("ol > li").nth(0).inner_text()
        check(f"{t} 5.1 done: check + 'Redo lesson'; unit 3 '1 of 8 done'", "Done" in c and "Redo lesson" in c and sec(3).get_by_text("1 of 8 done").is_visible())
        if W == 375: pg.screenshot(path=f"{SHOTS}/home-375.png", full_page=True)
        else: pg.screenshot(path=f"{SHOTS}/home-1280.png", full_page=True)
        check(f"{t} no console errors {errs[:2]}", not errs)
        ctx.close()
    b.close()
bad = [n for n, ok in res if not ok]
print(f"\n{len(res) - len(bad)}/{len(res)} passed"); sys.exit(1 if bad else 0)

import os as _os  # paths: the repo this file sits in (REPO), screenshots in QA_SHOTS, Chrome in CHROME
REPO = _os.environ.get("REPO", _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))))
SHOTS_DIR = _os.environ.get("QA_SHOTS", "/tmp/qa-shots")
for _d in ("", "units", "locks", "polish", "vault"): _os.makedirs(_os.path.join(SHOTS_DIR, _d), exist_ok=True)
CHROME = _os.environ.get("CHROME", "/usr/bin/google-chrome")
import json, re, sys
from playwright.sync_api import sync_playwright, expect
BASE = __import__("os").environ.get("BASE", "http://localhost:8788")
L = {l["order"]: l for l in json.load(open(REPO + "/lib/lessons.generated.json"))}
TOTAL = sum(1 for l in L.values() if not l["draft"])  # lessons on the home page
SHOTS = SHOTS_DIR + "/locks"
results = []
def check(name, cond):
    results.append((name, bool(cond))); print(("PASS " if cond else "FAIL ") + name)

def no_sideways(page, where):
    w = page.evaluate("[document.documentElement.scrollWidth, window.innerWidth]")
    check(f"no sideways scroll: {where} {w}", w[0] <= w[1])

def finish_quiz(page, n):
    page.goto(f"{BASE}/lessons/{L[n]['slug']}"); page.wait_for_load_state("networkidle")
    quiz = page.locator("section[aria-labelledby=quiz-title]")
    _rq = quiz.get_by_role("button", name="Try the quiz again"); _rq.count() and _rq.click()  # Brief #26: done lessons open in review
    items = quiz.locator("ol > li")
    for i, q in enumerate(L[n]["quiz"]):
        li = items.nth(i)
        if q["type"] == "choice":
            txt = next(o["text"] for o in q["options"] if o["correct"])
            li.get_by_role("button", name=txt, exact=True).click()
        else:
            li.get_by_label("Your answer").fill(q["answers"][0]); li.get_by_role("button", name="Check").click()
    expect(quiz.get_by_text("lesson complete")).to_be_visible()

def card(page, n):
    # Units (Brief #9): cards are grouped by unit, so find the card by its link.
    return page.locator("ol > li").filter(has=page.locator(f"a[href='/lessons/{L[n]['slug']}']"))

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    for W, H in [(375, 812), (1280, 900)]:
        tag = f"@{W}"
        ctx = b.new_context(viewport={"width": W, "height": H})
        page = ctx.new_page()
        errors = []
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append(str(e)))
        # Fresh profile: answer the age question once
        page.goto(BASE + "/course"); page.wait_for_load_state("networkidle")
        page.get_by_label("16 to 17").check(); page.get_by_role("button", name=re.compile("Continue|Go|Start", re.I)).first.click()
        page.wait_for_timeout(300)
        # Home, fresh
        check(f"{tag} home: 0 of {TOTAL} lessons done", page.get_by_text(f"0 of {TOTAL} lessons done").is_visible())
        check(f"{tag} home: project 1 now lives in unit 3 (no project card or status)", page.get_by_text("Project 1:").count() == 0 and page.locator("#projects-title").count() == 0)
        check(f"{tag} home: lesson 3 says Needs lesson 2", "Locked: Needs lesson 1.2" in card(page, 3).inner_text())
        check(f"{tag} home: lesson 2 not locked", "Start lesson" in card(page, 2).inner_text())
        check(f"{tag} home: 5.2 says Needs lessons 1.1, 1.4, 1.6, 2.1 and 5.1 (indirect)", "Needs lessons 1.1, 1.4, 1.6, 2.1 and 5.1" in card(page, 14).inner_text())
        check(f"{tag} home: lock label is in the link's accessible name", "Needs lesson 1.2" in (card(page,3).get_by_role("link").inner_text()))
        no_sideways(page, f"{tag} home")
        if W == 375: page.screenshot(path=f"{SHOTS}/home-fresh-375.png", full_page=True)
        # Next button: L1 -> L2 (keyboard), locked-next note on L2, L12 -> project 1
        page.goto(f"{BASE}/lessons/{L[1]['slug']}"); page.wait_for_load_state("networkidle")
        nav = page.get_by_role("navigation", name="Next")
        nxt = nav.get_by_role("link", name=re.compile(r"^Next: Lesson 1\.2"))
        check(f"{tag} L1 Next label", nxt.inner_text().strip() == f"Next: Lesson 1.2 · {L[2]['title']}")
        check(f"{tag} L1 has Course map link", nav.get_by_role("link", name="Course map").is_visible())
        check(f"{tag} L1 next not locked: no note", nav.get_by_text("first").count() == 0)
        nxt.focus(); page.keyboard.press("Enter"); page.wait_for_url(re.compile(L[2]["slug"]))
        check(f"{tag} L1 Next (keyboard) opens lesson 2", L[2]["slug"] in page.url)
        nav = page.get_by_role("navigation", name="Next")
        check(f"{tag} L2 Next to lesson 3 with note 'Needs lesson 2 first'", nav.get_by_role("link", name=re.compile(r"^Next: Lesson 1\.3")).is_visible() and nav.get_by_text("Needs lesson 1.2 first").is_visible())
        check(f"{tag} L2 note tied to the button for screen readers", nav.get_by_role("link", name=re.compile(r"^Next: Lesson 1\.3")).get_attribute("aria-describedby") is not None)
        nav.scroll_into_view_if_needed(); no_sideways(page, f"{tag} L2 next nav")
        if W == 375: nav.screenshot(path=f"{SHOTS}/next-locked-375.png")
        page.goto(f"{BASE}/lessons/{L[12]['slug']}"); page.wait_for_load_state("networkidle")
        nav = page.get_by_role("navigation", name="Next")
        us = nav.get_by_role("link", name=re.compile("^Next: Unit 2 summary"))
        check(f"{tag} L12 (2.4) Next -> Unit 2 summary", us.get_attribute("href") == "/units/using-ai-tools")
        us.click(); page.wait_for_url(re.compile("/units/using-ai-tools$"))
        nav = page.get_by_role("navigation", name="Next")
        pl = nav.get_by_role("link", name=re.compile(r"^Next: Lesson 3\.1"))
        check(f"{tag} Unit 2 summary Next -> lesson 3.1 (Inside modern AI, by position)", pl.get_attribute("href") == f"/lessons/{L[27]['slug']}")
        check(f"{tag} note 'Needs lessons 1.4 and 1.8 first'", nav.get_by_text("Needs lessons 1.4 and 1.8 first").is_visible())
        if W == 375: nav.screenshot(path=f"{SHOTS}/next-l12-375.png")
        pl.click(); page.wait_for_url(re.compile(L[27]["slug"]))
        check(f"{tag} Next opens lesson 3.1 lock screen", page.locator("#locked-title").is_visible())
        page.goto(BASE + "/lessons/92-demo-next-word"); page.wait_for_load_state("networkidle")
        check(f"{tag} draft demo: no Next button", page.get_by_role("navigation", name="Next").count() == 0)
        # Direct link to locked lesson 3
        page.goto(f"{BASE}/lessons/{L[3]['slug']}"); page.wait_for_load_state("networkidle")
        check(f"{tag} L3 direct link: locked screen", page.get_by_role("heading", name="Finish lesson 1.2 first").is_visible())
        check(f"{tag} L3 locked: no quiz shown", page.locator("#quiz-title").count() == 0)
        check(f"{tag} L3 locked: link to lesson 2", page.get_by_role("link", name=re.compile(r"Lesson 1\.2:")).is_visible())
        check(f"{tag} L3 locked: link home", page.get_by_role("link", name="Back to all lessons").is_visible())
        no_sideways(page, f"{tag} L3 locked")
        if W == 375: page.screenshot(path=f"{SHOTS}/lesson3-locked-375.png", full_page=True)
        # Keyboard: Tab to the lesson-2 link and press Enter
        page.locator("body").focus()
        target = None
        for _ in range(30):
            page.keyboard.press("Tab")
            if page.evaluate("document.activeElement.innerText || ''").find("Lesson 1.2:") >= 0:
                target = True; break
        check(f"{tag} keyboard: reach lesson-2 link with Tab", target)
        page.keyboard.press("Enter"); page.wait_for_url(re.compile(L[2]["slug"]))
        check(f"{tag} keyboard: Enter opens lesson 2", L[2]["slug"] in page.url)
        # Finish lesson 2
        finish_quiz(page, 2)
        check(f"{tag} L2: done banner on lesson page", page.locator("header").get_by_text("You finished this lesson. Redo it any time.").is_visible())
        check(f"{tag} L2: Next note gone once lesson 2 is done", page.get_by_role("navigation", name="Next").get_by_text("Needs lesson").count() == 0)
        # Lesson 3 opens
        page.goto(f"{BASE}/lessons/{L[3]['slug']}"); page.wait_for_load_state("networkidle")
        check(f"{tag} L3 opens after lesson 2", page.locator("#quiz-title").count() == 1 and page.get_by_role("heading", name="Finish lesson 1.2 first").count() == 0)
        # Project 1 chain
        finish_quiz(page, 1)
        page.goto(BASE + "/course"); page.wait_for_load_state("networkidle")
        check(f"{tag} home: 2 of {TOTAL} lessons done", page.get_by_text(f"2 of {TOTAL} lessons done").is_visible())
        page.goto(BASE + "/"); page.wait_for_load_state("networkidle"); check(f"{tag} home: progress bar {round(200 / TOTAL)}%", page.get_by_role("progressbar").first.get_attribute("aria-valuenow") == str(round(200 / TOTAL)))
        page.goto(BASE + "/course"); page.wait_for_load_state("networkidle")
        c2 = card(page, 2).inner_text()
        check(f"{tag} home: lesson 2 card Done + Redo lesson", "Done" in c2 and "Redo lesson" in c2 and "Start lesson" not in c2)
        check(f"{tag} home: Done check visible", card(page, 2).get_by_text("Done", exact=True).is_visible())
        check(f"{tag} home: lesson 3 unlocked", "Start lesson" in card(page, 3).inner_text() and "Locked" not in card(page, 3).inner_text())
        check(f"{tag} home: lesson 4 not done keeps Start lesson", "Start lesson" in card(page, 4).inner_text())
        no_sideways(page, f"{tag} home 2 done")
        if W == 375: page.screenshot(path=f"{SHOTS}/home-2-done-375.png", full_page=True)
        else: page.screenshot(path=f"{SHOTS}/home-2-done-1280.png", full_page=True)
        finish_quiz(page, 4)
        page.goto(f"{BASE}/lessons/{L[14]['slug']}"); page.wait_for_load_state("networkidle")
        check(f"{tag} 5.2 direct link: 'Finish lesson 1.6, then lesson 2.1, then lesson 5.1 first'", page.get_by_role("heading", name="Finish lesson 1.6, then lesson 2.1, then lesson 5.1 first").is_visible())
        links = page.locator("section[aria-labelledby=locked-title] ol a").all_inner_texts()
        check(f"{tag} 5.2: links in order 1.6, 2.1, 5.1 {links}", len(links) == 3 and "Lesson 1.6" in links[0] and "Lesson 2.1" in links[1] and "Lesson 5.1" in links[2])
        check(f"{tag} 5.2 locked: no tester", page.locator("#scam-tester").count() == 0)
        no_sideways(page, f"{tag} 5.2 locked")
        if W == 375: page.screenshot(path=f"{SHOTS}/p1-locked-375.png", full_page=True)
        # Lesson 9 needs 6; tokens start hidden
        page.goto(f"{BASE}/lessons/{L[9]['slug']}"); page.wait_for_load_state("networkidle")
        check(f"{tag} L9 locked before lesson 6", page.get_by_role("heading", name="Finish lesson 1.6 first").is_visible())
        finish_quiz(page, 6)
        page.goto(f"{BASE}/lessons/{L[9]['slug']}"); page.wait_for_load_state("networkidle")
        btn = page.get_by_role("button", name=re.compile("tokens$"))
        NT = len(next(t for w in L[9]["widgets"] for t in w.get("tokens", []))["pieces"])  # first example's token count, from the lesson data
        check(f"{tag} L9 token view: starts with 'Show tokens'", btn.inner_text().strip() == "Show tokens" and btn.get_attribute("aria-pressed") == "false")
        check(f"{tag} L9 token view: no split/count before tap", page.get_by_text(f"{NT} tokens").count() == 0)
        btn.click()
        check(f"{tag} L9 token view: after tap 'Hide tokens' + count shown", btn.inner_text().strip() == "Hide tokens" and page.get_by_text(f"{NT} tokens", exact=True).first.is_visible())
        check(f"{tag} L9 token view: split read out for screen readers", page.get_by_text(re.compile(f"splits into {NT} tokens")).count() == 1)
        no_sideways(page, f"{tag} L9")
        finish_quiz(page, 9)
        page.goto(f"{BASE}/lessons/{L[14]['slug']}"); page.wait_for_load_state("networkidle")
        check(f"{tag} 5.2 still needs 5.1", page.get_by_role("heading", name="Finish lesson 5.1 first").is_visible())
        finish_quiz(page, 13)
        page.goto(f"{BASE}/lessons/{L[14]['slug']}"); page.wait_for_load_state("networkidle")
        check(f"{tag} 5.2 opens after 1.1, 1.4, 1.6, 2.1, 5.1", page.locator("#scam-tester").count() == 1 and page.locator("#locked-title").count() == 0)
        page.goto(BASE + "/projects/p1-scam-message-detector"); page.wait_for_load_state("networkidle")
        check(f"{tag} old project 1 address -> lesson 5.1", page.url.endswith(L[13]["slug"]))
        page.goto(BASE + "/course"); page.wait_for_load_state("networkidle")
        check(f"{tag} home: 6 of {TOTAL} lessons done", page.get_by_text(f"6 of {TOTAL} lessons done").is_visible())
        # Demo 92 still reads right with the new default
        page.goto(BASE + "/lessons/92-demo-next-word"); page.wait_for_load_state("networkidle")
        check(f"{tag} demo 92: 'Show tokens' first", page.get_by_role("button", name="Show tokens").count() == 1)
        # Clear progress re-locks
        page.goto(BASE + "/privacy"); page.wait_for_load_state("networkidle")
        page.get_by_role("button", name="Clear my progress on this device").click()
        page.get_by_role("button", name="Yes, clear it").click()
        check(f"{tag} clear: lessons-done key removed", page.evaluate("localStorage.getItem('ai-academy:lessons-done:v1')") is None)
        page.goto(f"{BASE}/lessons/{L[3]['slug']}"); page.wait_for_load_state("networkidle")
        page.get_by_label("18 or older").check(); page.get_by_role("button", name=re.compile("Continue|Go|Start", re.I)).first.click(); page.wait_for_timeout(300)
        check(f"{tag} clear: lesson 3 locked again", page.get_by_role("heading", name="Finish lesson 1.2 first").is_visible())
        page.goto(BASE + "/course"); page.wait_for_load_state("networkidle")
        check(f"{tag} clear: home back to 0", page.get_by_text(f"0 of {TOTAL} lessons done").is_visible() and "Needs lesson 1.2" in card(page, 3).inner_text())
        # Under 13 clears it too
        finish_quiz(page, 2)
        page.evaluate("localStorage.removeItem('ai-academy:age-range:v1')"); page.reload(); page.wait_for_load_state("networkidle")
        page.get_by_label("Under 13").check(); page.get_by_role("button", name=re.compile("Continue|Go|Start", re.I)).first.click(); page.wait_for_timeout(300)
        keys = page.evaluate("Object.keys(localStorage).filter(k => k.startsWith('ai-academy:'))")
        check(f"{tag} under 13: all ai-academy keys gone {keys}", keys == [])
        check(f"{tag} no console errors {errors[:3]}", not errors)
        ctx.close()
    b.close()
fails = [n for n, ok in results if not ok]
print(f"\n{len(results) - len(fails)}/{len(results)} passed")
sys.exit(1 if fails else 0)

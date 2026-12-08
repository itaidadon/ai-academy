import os as _os  # paths: the repo this file sits in (REPO), screenshots in QA_SHOTS, Chrome in CHROME
REPO = _os.environ.get("REPO", _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))))
SHOTS_DIR = _os.environ.get("QA_SHOTS", "/tmp/qa-shots")
for _d in ("", "units", "locks", "polish", "vault"): _os.makedirs(_os.path.join(SHOTS_DIR, _d), exist_ok=True)
CHROME = _os.environ.get("CHROME", "/usr/bin/google-chrome")
from homeline import home_summary
# Brief #13: points and badges, incl. anti-farming (Redo, Catch me up, /units/N visits, repeat presses).
import json, os, re, sys
from playwright.sync_api import sync_playwright, expect
B = os.environ.get("BASE", "http://localhost:8788")
A = REPO + "/lib/"
L = {l["order"]: l for l in json.load(open(A + "lessons.generated.json"))}
U = {u["unit"]: u for u in json.load(open(A + "units.generated.json"))}
NB = 4 + len(U) + (4 if 3 in U else 0)  # 4 general + 1 per unit (keys 5 and 6 too) + 4 tester  # badges on the site: 4 general (incl. Steady week), 1 per unit, 4 tester
DONE, RW = "ai-academy:lessons-done:v1", "ai-academy:rewards:v1"
res = []
def check(n, c): res.append((n, bool(c))); print(("PASS " if c else "FAIL ") + n)
def go(pg, u): pg.goto(B + u); pg.wait_for_load_state("networkidle")
def url(n): return f"/lessons/{L[n]['slug']}"
def pts(pg): return json.loads(pg.evaluate(f"localStorage.getItem('{RW}') || 'null'") or "null")
def total(pg):
    r = pts(pg) or {"earned": {}}
    return sum(10 if k.startswith("lesson:") else 25 if k.startswith("unit:") else 5 if k.startswith("first:") else 2 if k.startswith("deeper:") else 0 for k in r["earned"])
def toast(pg): return pg.locator("div.fixed [role=status]")
def answer(pg, n):
    quiz = pg.locator("section[aria-labelledby=quiz-title]"); items = quiz.locator("ol > li")
    _rq = quiz.get_by_role("button", name="Try the quiz again"); _rq.count() and _rq.click()  # Brief #26: done lessons open in review
    for i, q in enumerate(L[n]["quiz"]):
        li = items.nth(i)
        if q["type"] == "choice": li.get_by_role("button", name=next(o["text"] for o in q["options"] if o["correct"]), exact=True).click()
        else: li.get_by_label("Your answer").fill(q["answers"][0]); li.get_by_role("button", name="Check").click()
    expect(quiz.get_by_text("lesson complete")).to_be_visible()
def sheet(pg): return pg.locator("dialog[open]")
def close_sheet(pg):
    txt = sheet(pg).inner_text() if sheet(pg).count() else ""
    if txt: pg.keyboard.press("Escape"); pg.wait_for_timeout(150)
    return txt
def seed(pg, key, val): pg.evaluate(f"localStorage.setItem('{key}', {json.dumps(json.dumps(val))})")

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    for W, H in [(375, 812), (1280, 900)]:
        t = f"@{W}"
        ctx = b.new_context(viewport={"width": W, "height": H}); pg = ctx.new_page(); errs = []
        pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None); pg.on("pageerror", lambda e: errs.append(str(e)))
        go(pg, "/privacy"); pg.evaluate("localStorage.setItem('ai-academy:age-range:v1','13-17')"); go(pg, "/")  # Brief #27: a fresh device gets the intro
        class _L:
            def inner_text(self): return home_summary(pg)
        line = lambda: _L()
        check(f"{t} home line, fresh: '0 XP · 0 badges'", line().inner_text().strip() == "0 XP · 0 badges")
        check(f"{t} fresh device: nothing saved yet", pts(pg) is None)
        # Finish 1.1 -> +10, First step, calm toast that doesn't take focus
        go(pg, url(1)); answer(pg, 1)
        expect(sheet(pg)).to_be_visible()
        st = sheet(pg).inner_text()
        check(f"{t} lesson-end sheet: 'Lesson 1.1 done', +10 XP, Badge earned: First step; no toast", "LESSON 1.1 DONE" in st.upper() and "+10 XP" in st and "Badge earned: First step" in st and toast(pg).inner_text().strip() == "")
        check(f"{t} sheet takes focus (inside the dialog)", pg.evaluate("!!document.activeElement.closest('dialog[open]')"))
        if W == 375: pg.screenshot(path=SHOTS_DIR + "/lesson-end-sheet-375.png")
        pg.keyboard.press("Escape"); pg.wait_for_timeout(200)
        check(f"{t} Escape closes the sheet; still no toast", sheet(pg).count() == 0 and toast(pg).inner_text().strip() == "")
        check(f"{t} 10 points saved", total(pg) == 10)
        # Redo: 0
        pg.get_by_role("button", name="Reset quiz").click(); answer(pg, 1); pg.wait_for_timeout(400)
        st = close_sheet(pg)
        check(f"{t} Redo 1.1: still 10 points, no toast, sheet says 'done again' +0 XP", total(pg) == 10 and toast(pg).inner_text().strip() == "" and "DONE AGAIN" in st.upper() and "+0 XP" in st)
        # Go deeper: +2 once
        gd = pg.locator("details", has=pg.locator("summary", has_text="Go deeper")).first
        gd.locator("summary").click()
        expect(toast(pg)).to_contain_text("+2 XP · Badge: Curious")
        gd.locator("summary").click(); gd.locator("summary").click(); pg.wait_for_timeout(300)
        check(f"{t} Go deeper twice: +2 once (12)", total(pg) == 12)
        # Via the lesson-end sheet's "Go deeper first" button: the same +2, once (Itai, Dec 3)
        _gd_before = total(pg)
        pg.evaluate("window.dispatchEvent(new CustomEvent('ai-academy:go-deeper-open', { detail: { lesson: 1 } }))"); pg.wait_for_timeout(200)
        check(f"{t} sheet's Go deeper opener after a tap already counted: no extra XP ({_gd_before})", total(pg) == _gd_before)
        # Visiting a unit summary earns nothing
        go(pg, "/units/how-ai-learns"); go(pg, "/units/using-ai-tools")
        check(f"{t} visiting /units/1 and /units/2: still 12", total(pg) == 12)
        go(pg, "/")
        check(f"{t} home line: '12 XP · 2 badges · 1-day streak'", line().inner_text().strip() == "12 XP · 2 badges · 1-day streak")
        # Catch me up never earns; the learner's own press does, once
        seed(pg, DONE, list(range(1, 20)))
        go(pg, url(18))  # 5.6: Catch me up loads a training run AND a final-test run
        pg.get_by_role("button", name="Catch me up").click()
        if pg.get_by_role("button", name="Yes, replace my work").count(): pg.get_by_role("button", name="Yes, replace my work").click()
        pg.wait_for_timeout(400)
        r = pts(pg)["earned"]
        check(f"{t} Catch me up (training + final already run): no points, no tester badges", total(pg) == 12 and not any(k.startswith("first:") or k in ("badge:exam-day", "badge:first-catch", "badge:sharp-filter") for k in r))
        pg.get_by_role("tab", name=re.compile("^Rules")).click()
        pg.get_by_role("button", name="Run on training messages").click()
        expect(toast(pg)).to_contain_text("+5 XP")
        check(f"{t} own training run: +5 and catch/sharp badges (39/40)", total(pg) == 17 and "badge:first-catch" in pts(pg)["earned"] and "badge:sharp-filter" in pts(pg)["earned"])
        pg.get_by_role("button", name="Run on training messages").click(); pg.wait_for_timeout(300)
        check(f"{t} second training run: nothing more", total(pg) == 17)
        pg.get_by_role("button", name="Run final test").click(); pg.get_by_role("button", name="Yes, run it").click()
        expect(toast(pg)).to_contain_text("Badge: Exam day")
        check(f"{t} own final test: +5, Exam day", total(pg) == 22)
        # Unit points only when every lesson of the unit is done
        seed(pg, DONE, [1, 9, 10, 11])
        go(pg, url(12)); answer(pg, 12)
        expect(sheet(pg)).to_contain_text("Badge earned: Tool user"); expect(sheet(pg)).to_contain_text("+35 XP"); close_sheet(pg)
        check(f"{t} last unit 2 lesson: +10 +25, Tool user ({total(pg)})", total(pg) == 22 + 35 and "unit:2" in pts(pg)["earned"])
        seed(pg, DONE, [1, 2, 3, 4, 5, 6, 9, 10, 11, 12])
        before = total(pg)
        go(pg, url(8)); answer(pg, 8); pg.wait_for_timeout(400); close_sheet(pg)
        check(f"{t} finish 1.8 with 1.7 not done: +10 only, no unit points", total(pg) == before + 10 and "unit:1" not in pts(pg)["earned"])
        # Badges page
        go(pg, "/badges")
        earned = pg.locator("li", has=pg.locator(".sr-only", has_text="(earned)")).count()
        gray = pg.locator("li", has=pg.locator(".sr-only", has_text="(not earned yet)")).count()
        check(f"{t} badges page: earned in colour ({earned}), the rest gray with how ({gray})", earned == len([k for k in pts(pg)["earned"] if k.startswith("badge:")]) and earned + gray == NB and pg.get_by_text("Finish unit 1").is_visible())
        check(f"{t} badges page: invite note", pg.get_by_text("Rewards live in this browser only.").is_visible())
        w = pg.evaluate("[document.documentElement.scrollWidth, window.innerWidth]"); check(f"{t} badges page: no sideways scroll {w}", w[0] <= w[1])
        if W == 375: pg.screenshot(path=SHOTS_DIR + "/badges-375.png", full_page=True)
        # Clear my progress wipes rewards
        go(pg, "/privacy"); pg.get_by_role("button", name="Clear my progress on this device").click(); pg.get_by_role("button", name="Yes, clear it").click()
        check(f"{t} Clear my progress: rewards gone", pts(pg) is None)
        check(f"{t} no console errors {errs[:2]}", not errs)
        ctx.close()
        # First load with lessons finished before launch: full credit, once
        ctx = b.new_context(viewport={"width": W, "height": H}); pg = ctx.new_page()
        go(pg, "/privacy"); pg.evaluate(f"localStorage.setItem('ai-academy:age-range:v1','25+')"); seed(pg, DONE, list(range(1, 10)))
        go(pg, "/")
        # Brief #28: 115 XP also passes the 50 XP milestone, so its unlock line follows on its own line.
        expect(toast(pg).locator("p").first).to_have_text("Welcome back · +115 XP for lessons you finished")
        expect(toast(pg).locator("[data-unlock]")).to_have_text("Unlocked: Sky ring · Data sorter")
        lines = pg.evaluate("""() => { const e = document.querySelector('div.fixed [role=status] p'); const s = getComputedStyle(e);
          return Math.round(e.clientHeight / parseFloat(s.lineHeight)); }""")
        check(f"{t} first-load credit: one calm toast, {lines} line(s) (2 or fewer)", lines <= 2)
        if W == 375: pg.screenshot(path=SHOTS_DIR + "/welcome-toast-375.png")
        check(f"{t} first load with 1.1-1.8 + 2.1 done before launch: 115 XP, 2 badges, no streak", total(pg) == 115 and line().inner_text().strip() == "115 XP · 2 badges")
        go(pg, "/"); pg.wait_for_timeout(500)
        check(f"{t} reload: no second helping, no second toast", total(pg) == 115 and toast(pg).inner_text().strip() == "")
        # under-13 wipes rewards
        pg.evaluate("localStorage.removeItem('ai-academy:age-range:v1')"); go(pg, "/")
        pg.get_by_label("Under 13").check(); pg.get_by_role("button", name=re.compile("Continue", re.I)).click(); pg.wait_for_timeout(300)
        check(f"{t} under 13: rewards gone", pts(pg) is None)
        ctx.close()
        # Earned dates use the learner's own day: Dec 1, 7pm in California is still Dec 1
        import datetime as dt
        ctx = b.new_context(viewport={"width": W, "height": H}, timezone_id="America/Los_Angeles"); pg = ctx.new_page()
        pg.clock.set_fixed_time(dt.datetime(2026, 12, 2, 3, 0, tzinfo=dt.timezone.utc))
        go(pg, "/privacy"); pg.evaluate("localStorage.setItem('ai-academy:age-range:v1','25+')")
        go(pg, url(1)); answer(pg, 1); pg.wait_for_timeout(300)
        check(f"{t} Pacific evening (03:00 UTC Dec 2): saved as 2026-12-01", pts(pg)["earned"].get("badge:first-step") == "2026-12-01")
        go(pg, "/badges")
        check(f"{t} badges page shows 'Earned Dec 1'", pg.locator("li", has_text="First step").get_by_text("Earned Dec 1").is_visible())
        ctx.close()
    b.close()
bad = [n for n, ok in res if not ok]
print(f"\n{len(res) - len(bad)}/{len(res)} passed"); sys.exit(1 if bad else 0)

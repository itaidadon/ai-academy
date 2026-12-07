import os as _os  # paths: the repo this file sits in (REPO), screenshots in QA_SHOTS, Chrome in CHROME
REPO = _os.environ.get("REPO", _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))))
SHOTS_DIR = _os.environ.get("QA_SHOTS", "/tmp/qa-shots")
for _d in ("", "units", "locks", "polish", "vault"): _os.makedirs(_os.path.join(SHOTS_DIR, _d), exist_ok=True)
CHROME = _os.environ.get("CHROME", "/usr/bin/google-chrome")
from homeline import home_summary
# Brief #16: day streak with a fake clock (multi-day, skip, gentle reset, Steady week, time zones).
import json, os, re, sys, datetime as dt
from playwright.sync_api import sync_playwright, expect
B = os.environ.get("BASE", "http://localhost:8788")
L = {l["order"]: l for l in json.load(open(REPO + "/lib/lessons.generated.json"))}
RW, DONE = "ai-academy:rewards:v1", "ai-academy:lessons-done:v1"
res = []
def check(n, c): res.append((n, bool(c))); print(("PASS " if c else "FAIL ") + n)
def utc(s): return dt.datetime.fromisoformat(s.replace("Z", "+00:00"))
def noon(d): return utc(f"{d}T20:00:00Z")  # noon in California (UTC-8)
def go(pg, u): pg.goto(B + u); pg.wait_for_load_state("networkidle")
def quiz(pg, n):
    go(pg, f"/lessons/{L[n]['slug']}")
    q = pg.locator("section[aria-labelledby=quiz-title]"); items = q.locator("ol > li")
    _rq = q.get_by_role("button", name="Try the quiz again"); _rq.count() and _rq.click()  # Brief #26: done lessons open in review
    for i, x in enumerate(L[n]["quiz"]):
        li = items.nth(i)
        if x["type"] == "choice": li.get_by_role("button", name=next(o["text"] for o in x["options"] if o["correct"]), exact=True).click()
        else: li.get_by_label("Your answer").fill(x["answers"][0]); li.get_by_role("button", name="Check").click()
    expect(q.get_by_text("lesson complete")).to_be_visible(); pg.wait_for_timeout(250)
    # The lesson-end sheet (redesign step 9) holds what was earned; keep its text, then close it.
    d = pg.locator("dialog[open]")
    pg.sheet_text = d.inner_text() if d.count() else ""
    if pg.sheet_text: pg.keyboard.press("Escape"); pg.wait_for_timeout(100)
def streak(pg): return (json.loads(pg.evaluate(f"localStorage.getItem('{RW}') || 'null'")) or {}).get("streak") or {}
def xp(pg):
    e = (json.loads(pg.evaluate(f"localStorage.getItem('{RW}') || 'null'")) or {"earned": {}})["earned"]
    return sum(10 if k.startswith("lesson:") else 25 if k.startswith("unit:") else 5 if k.startswith("first:") else 2 if k.startswith("deeper:") else 0 for k in e)
def home_line(pg):
    go(pg, "/"); return home_summary(pg)
def at(pg, when): pg.clock.set_fixed_time(when)
def new(b, W, tz="America/Los_Angeles", state=None):
    ctx = b.new_context(viewport={"width": W, "height": 900}, timezone_id=tz, storage_state=state); pg = ctx.new_page(); return ctx, pg

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    for W in (375, 1280):
        t = f"@{W}"
        ctx, pg = new(b, W); errs = []
        pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        at(pg, noon("2026-12-01"))  # Tuesday
        go(pg, "/privacy"); pg.evaluate("localStorage.setItem('ai-academy:age-range:v1','13-17')")
        quiz(pg, 1)
        check(f"{t} Tue Dec 1, first lesson: '10 XP · 1 badge · 1-day streak'", home_line(pg) == "10 XP · 1 badge · 1-day streak")
        check(f"{t} skip shown gently", "Missed a day? You get one free skip each week." in pg.locator("section[aria-label='Day streak']").inner_text())
        quiz(pg, 1); check(f"{t} same day redo: no double count", streak(pg)["count"] == 1)
        at(pg, noon("2026-12-02")); quiz(pg, 1)
        check(f"{t} Wed: full quiz redo = a streak day, 0 XP ({home_line(pg)})", home_line(pg) == "10 XP · 1 badge · 2-day streak" and xp(pg) == 10)
        # Thu missed. Fri: before doing anything, the skip keeps the streak alive.
        at(pg, noon("2026-12-04"))
        check(f"{t} Fri, Thu missed: skip covers it ({home_line(pg)})", home_line(pg).endswith("3-day streak"))
        # Fri: a tester run after changing a rule counts; the same rules again don't.
        pg.evaluate(f"localStorage.setItem('{DONE}', JSON.stringify([1,2,3,4,5,6,7,8,9,10,11,12,13]))")
        go(pg, f"/lessons/{L[14]['slug']}"); pg.get_by_role("tab", name=re.compile("^Rules")).click()
        pg.locator("#rules-box").fill("gift card = 4"); pg.get_by_role("button", name="Run on training messages").click(); pg.wait_for_timeout(300)
        check(f"{t} Fri: tester run after a rule change = streak day (4, skip used)", streak(pg)["count"] == 4 and streak(pg)["freezes"] == 0)
        at(pg, noon("2026-12-05"))
        go(pg, f"/lessons/{L[14]['slug']}"); pg.get_by_role("tab", name=re.compile("^Rules")).click()
        pg.get_by_role("button", name="Run on training messages").click(); pg.wait_for_timeout(300)
        check(f"{t} Sat: same rules again = not a streak day", streak(pg)["lastDay"] == "2026-12-04")
        # Sun Dec 6: Sat missed and this week's skip is used -> streak gone; next real work restarts gently.
        at(pg, noon("2026-12-06"))
        check(f"{t} Sun: no streak shown, XP kept ({home_line(pg)})", re.fullmatch(r"15 XP · \d+ badges?", home_line(pg)) is not None and xp(pg) == 15)
        quiz(pg, 1); go(pg, "/")
        check(f"{t} gentle reset: 'New streak, day 1. Your best: 4 days.'", pg.get_by_text("New streak, day 1. Your best: 4 days.").is_visible() and home_line(pg).endswith("1-day streak"))
        if W == 375: pg.screenshot(path=SHOTS_DIR + "/streak-reset-375.png")
        # Steady week: 7 days, one of them skipped (Mon Dec 7 .. Sun Dec 13, Thu skipped)
        toasts = []
        for d in ["2026-12-07", "2026-12-08", "2026-12-09", "2026-12-11", "2026-12-12", "2026-12-13"]:
            at(pg, noon(d)); quiz(pg, 1)
            if pg.sheet_text: toasts.append(pg.sheet_text)
        check(f"{t} Dec 6-13 with Thu skipped: 8 days, 'Badge earned: Steady week' in the lesson-end sheet", streak(pg)["count"] == 8 and any("Badge earned: Steady week" in x for x in toasts))
        go(pg, "/badges")
        check(f"{t} badges page: Steady week earned, streak and best shown", pg.locator("li", has_text="Steady week").locator(".sr-only", has_text="(earned)").count() == 1 and pg.get_by_text("Day streak: 8 days · best 8 days").is_visible())
        # Gap long after: reset never removes the badge or XP
        before = xp(pg); at(pg, noon("2026-12-20")); quiz(pg, 1)
        rw = json.loads(pg.evaluate(f"localStorage.getItem('{RW}')"))
        # Mon Dec 14 starts a new week, so its skip covers that day (9), then Dec 15 breaks it.
        check(f"{t} much later: new streak, badge and XP kept, best 9", streak(pg)["count"] == 1 and "badge:steady-week" in rw["earned"] and xp(pg) == before and streak(pg)["best"] == 9)
        # Clear progress wipes it
        go(pg, "/privacy"); pg.get_by_role("button", name="Clear my progress on this device").click(); pg.get_by_role("button", name="Yes, clear it").click()
        check(f"{t} Clear my progress: streak gone", pg.evaluate(f"localStorage.getItem('{RW}')") is None)
        check(f"{t} no console errors {errs[:2]}", not errs)
        ctx.close()

        # --- Time zones: Dec 1 23:00 California, then 8 hours later in Tokyo (already Dec 3 there)
        ctx, pg = new(b, W, "America/Los_Angeles")
        at(pg, utc("2026-12-02T07:00:00Z")); go(pg, "/privacy"); pg.evaluate("localStorage.setItem('ai-academy:age-range:v1','25+')")
        quiz(pg, 1); state = ctx.storage_state(); ctx.close()
        ctx, pg = new(b, W, "Asia/Tokyo", state)
        at(pg, utc("2026-12-02T15:00:00Z")); quiz(pg, 1)
        s = streak(pg)
        check(f"{t} flew east (calendar jumped 2 days in 8 hours): 2-day streak, skip not used", s["count"] == 2 and s["freezes"] == 1 and s["lastDay"] == "2026-12-03")
        state = ctx.storage_state(); ctx.close()
        ctx, pg = new(b, W, "America/Los_Angeles", state)
        at(pg, utc("2026-12-02T18:00:00Z")); quiz(pg, 1)  # Dec 2 in California: an earlier date
        s = streak(pg)
        check(f"{t} back west (date is earlier): no reset, no double count", s["count"] == 2 and s["lastDay"] == "2026-12-03")
        at(pg, noon("2026-12-04")); quiz(pg, 1)
        check(f"{t} next real day counts once: 3", streak(pg)["count"] == 3)
        ctx.close()
    b.close()
bad = [n for n, ok in res if not ok]
print(f"\n{len(res) - len(bad)}/{len(res)} passed"); sys.exit(1 if bad else 0)

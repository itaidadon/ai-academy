import os as _os  # Brief #34 "light adult pass": audience text and softer locks for adults, at 375 and 1280.
REPO = _os.environ.get("REPO", _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))))
SHOTS = _os.path.join(_os.environ.get("QA_SHOTS", "/tmp/qa-shots"), "adult")
_os.makedirs(SHOTS, exist_ok=True)
CHROME = _os.environ.get("CHROME", "/usr/bin/google-chrome")
import json
from playwright.sync_api import sync_playwright
BASE = _os.environ.get("BASE", "http://localhost:8788")
L = {l["order"]: l for l in json.load(open(REPO + "/lib/lessons.generated.json"))}
slug = lambda n: L[n]["slug"]
U2 = next(u["slug"] for u in json.load(open(REPO + "/lib/units.generated.json")) if u["position"] == 2)
ALL = sorted(n for n, l in L.items() if not l["draft"])
KEY, DONE = "ai-academy:age-range:v1", "ai-academy:lessons-done:v1"
results = []
def check(name, cond):
    results.append((name, bool(cond))); print(("PASS " if cond else "FAIL ") + name)

# Visible audience elements (display not none, has a box), per group.
COUNT = """() => { const c = (a) => [...document.querySelectorAll(`[data-audience="${a}"]`)].filter(e => getComputedStyle(e).display !== 'none' && e.getClientRects().length).length;
  return { teen: c('teen'), adult: c('adult'), reader: document.documentElement.dataset.reader || '' } }"""
# Same, ignoring whether the page around it is shown (no age: the age question hides the content).
CSS_ONLY = """() => { const c = (a) => [...document.querySelectorAll(`[data-audience="${a}"]`)].filter(e => getComputedStyle(e).display !== 'none').length;
  return { teen: c('teen'), adult: c('adult'), total: document.querySelectorAll('[data-audience]').length } }"""

GROUPS = [("13-17", "teen"), ("18-24", "adult"), ("25+", "adult"), ("18+", "adult")]
PAGES = [(9, "2.1"), (7, "1.7"), (19, "5.6"), (31, "4.2")]

def seed(ctx, age, done):
    ctx.add_init_script(f"""(() => {{ if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded','1');
      {"localStorage.removeItem('%s');" % KEY if age is None else "localStorage.setItem('%s','%s');" % (KEY, age)}
      localStorage.setItem('{DONE}', '{json.dumps(done)}'); }})()""")

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    for W, H in [(375, 812), (1280, 900)]:
        t = f"@{W}"
        def new(age, done):
            ctx = b.new_context(viewport={"width": W, "height": H})
            seed(ctx, age, done)
            pg = ctx.new_page()
            errs = []
            pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
            pg.on("pageerror", lambda e: errs.append(str(e)))
            return ctx, pg, errs

        # 1. Each group sees its own blocks and none of the other's (lessons, unit page).
        for age, who in GROUPS:
            ctx, pg, errs = new(age, ALL)
            for n, lab in PAGES:
                pg.goto(f"{BASE}/lessons/{slug(n)}"); pg.wait_for_load_state("networkidle")
                pg.wait_for_selector("section[aria-labelledby=quiz-title]")
                c = pg.evaluate(COUNT)
                mine, other = (c["adult"], c["teen"]) if who == "adult" else (c["teen"], c["adult"])
                check(f"{t} {age} lesson {lab}: sees {who} text ({mine}), none of the other ({other})", mine > 0 and other == 0)
                if age in ("13-17", "25+") and n in (9, 19):
                    pg.screenshot(path=f"{SHOTS}/{W}-{age.replace('+', 'plus')}-lesson-{lab}.png", full_page=True)
            pg.goto(f"{BASE}/units/scam"); pg.wait_for_load_state("networkidle")
            c = pg.evaluate(COUNT)
            mine, other = (c["adult"], c["teen"]) if who == "adult" else (c["teen"], c["adult"])
            check(f"{t} {age} scam unit page: {who} line only", mine == 1 and other == 0)
            check(f"{t} {age} reader attribute", c["reader"] == ("adult" if who == "adult" else ""))
            check(f"{t} {age} no console or hydration errors {errs[:2]}", not errs)
            ctx.close()

        # 2. No age, or an odd saved value: teen text is the one the CSS shows (the age question covers the page).
        for age in (None, "banana"):
            ctx, pg, errs = new(age, [])
            pg.goto(f"{BASE}/lessons/{slug(12)}"); pg.wait_for_load_state("networkidle")
            c = pg.evaluate(CSS_ONLY)
            check(f"{t} age {age}: teen blocks shown, adult hidden ({c})", c["teen"] > 0 and c["adult"] == 0)
            check(f"{t} age {age}: age question shows", pg.get_by_text("13 to 17").first.is_visible())
            check(f"{t} age {age}: no errors {errs[:2]}", not errs)
            if W == 375 and age is None: pg.screenshot(path=f"{SHOTS}/{W}-no-age-question.png")
            ctx.close()

        # 3. First paint: with the app's scripts blocked (no React), the <head> script alone picks the right text.
        # Lesson 2.4 needs no lessons, so its text is in the server HTML (locked lessons wait for the app).
        for age, who in [("13-17", "teen"), ("25+", "adult"), ("18+", "adult")]:
            ctx, pg, _ = new(age, ALL)
            pg.route("**/_next/static/**/*.js", lambda r: r.abort())
            pg.goto(f"{BASE}/lessons/{slug(12)}"); pg.wait_for_load_state("load")
            c = pg.evaluate(COUNT)
            mine, other = (c["adult"], c["teen"]) if who == "adult" else (c["teen"], c["adult"])
            check(f"{t} first paint, {age}: {who} text only, before any app code runs ({c})", mine > 0 and other == 0)
            ctx.close()
        # And no jump: the core idea heading sits at the same place before and after the app starts.
        ctx, pg, _ = new("25+", ALL)
        pg.route("**/_next/static/**/*.js", lambda r: r.abort())
        pg.goto(f"{BASE}/lessons/{slug(12)}"); pg.wait_for_load_state("load")
        ctx2, pg2, _ = new("25+", ALL)
        pg2.goto(f"{BASE}/lessons/{slug(12)}"); pg2.wait_for_load_state("networkidle")
        h = lambda q: q.evaluate("() => { const s = document.querySelector('#core-idea-title').closest('section'); return Math.round(s.getBoundingClientRect().height) }")
        a1, a2 = h(pg), h(pg2)
        check(f"{t} adult: the core idea box has the same height before and after the app starts ({a1}, {a2})", a1 == a2)
        ctx.close(); ctx2.close()

        # 4. Softer locks: lesson 4.2 needs 1.8, 2.1 and 2.4; nothing done.
        for age, who in [("13-17", "teen"), ("18-24", "adult"), ("25+", "adult"), ("18+", "adult"), (None, "none")]:
            if who == "none": continue  # covered by the age question above
            ctx, pg, errs = new(age, [])
            pg.goto(f"{BASE}/lessons/{slug(31)}"); pg.wait_for_load_state("networkidle")
            pg.wait_for_function("() => !document.body.innerText.includes('Checking your progress')")
            locked = pg.get_by_text("Locked for now").count() > 0
            note = pg.locator("[data-suggested-first]")
            if who == "adult":
                check(f"{t} {age} opens 4.2 with nothing done", not locked and pg.locator("section[aria-labelledby=quiz-title]").count() == 1)
                check(f"{t} {age} sees the suggested-first note", note.count() == 1 and note.inner_text().strip() == "Suggested first: lessons 1.8, 2.1 and 2.4.")
                box = note.bounding_box(); h1 = pg.locator("h1").bounding_box()
                check(f"{t} {age} note sits at the top, under the title", box and h1 and box["y"] > h1["y"] and box["y"] < h1["y"] + 200)
            else:
                check(f"{t} {age} 4.2 still locked", locked and pg.locator("section[aria-labelledby=quiz-title]").count() == 0)
                check(f"{t} {age} no suggested-first note", note.count() == 0)
            if age in ("13-17", "25+"): pg.screenshot(path=f"{SHOTS}/{W}-{age.replace('+', 'plus')}-lesson-4.2-nothing-done.png")
            # 3.1 too, and the note drops lessons that are done.
            pg.goto(f"{BASE}/lessons/{slug(27)}"); pg.wait_for_load_state("networkidle")
            pg.wait_for_function("() => !document.body.innerText.includes('Checking your progress')")
            check(f"{t} {age} 3.1: {'open' if who == 'adult' else 'locked'}", (pg.get_by_text("Locked for now").count() == 0) == (who == "adult"))
            # Premium unit 5 (Scam) keeps its locks for everyone.
            pg.goto(f"{BASE}/lessons/{slug(14)}"); pg.wait_for_load_state("networkidle")
            pg.wait_for_function("() => !document.body.innerText.includes('Checking your progress')")
            check(f"{t} {age} 5.2 (premium unit) stays locked", pg.get_by_text("Locked for now").count() == 1)
            # Next on the unit 2 summary points to 3.1: the "Needs ... first" note only for teens.
            pg.goto(f"{BASE}/units/{U2}"); pg.wait_for_load_state("networkidle")
            nxt = pg.locator("nav[aria-label=Next]")
            pg.wait_for_function("() => !document.body.innerText.includes('Checking your progress')")
            has_note = nxt.get_by_text("first").count() > 0 if nxt.count() else None
            check(f"{t} {age} Next to 3.1: lock note {'hidden' if who == 'adult' else 'shown'}", nxt.count() == 1 and "3.1" in nxt.inner_text() and has_note == (who == "teen"))
            # Unit page and course map agree.
            pg.goto(f"{BASE}/units/inside-modern-ai"); pg.wait_for_load_state("networkidle")
            sr_locked = pg.locator("#lessons-title ~ ol").get_by_text("(locked)").count()
            check(f"{t} {age} unit 3 page: {'no' if who == 'adult' else 'all'} lessons locked ({sr_locked})", sr_locked == (0 if who == "adult" else 3))
            pg.goto(f"{BASE}/course"); pg.wait_for_load_state("networkidle")
            sec = pg.locator("section[data-unit='6']")
            nlocked = sec.get_by_text("Locked:").count()
            check(f"{t} {age} course map unit 4: {'none' if who == 'adult' else 'all 4'} locked ({nlocked})", nlocked == (0 if who == "adult" else 4))
            sec5 = pg.locator("section[data-unit='3']")
            check(f"{t} {age} course map premium unit 5 still locked", sec5.get_by_text("Locked:").count() > 0)
            if age in ("13-17", "25+"):
                sec.scroll_into_view_if_needed(); pg.screenshot(path=f"{SHOTS}/{W}-{age.replace('+', 'plus')}-course-unit4.png")
            check(f"{t} {age} lock pages: no errors {errs[:2]}", not errs)
            ctx.close()

        # 5. "Change" on Me switches the text without a reload.
        ctx, pg, errs = new("25+", ALL)
        pg.goto(f"{BASE}/me"); pg.wait_for_load_state("networkidle")
        pg.get_by_role("button", name="Change my age range").click()
        pg.get_by_label("13 to 17").check(); pg.get_by_role("button", name="Continue").click()
        pg.wait_for_timeout(300)
        pg.goto(f"{BASE}/lessons/{slug(9)}"); pg.wait_for_load_state("networkidle")
        c = pg.evaluate(COUNT)
        check(f"{t} after Change to 13 to 17: teen text ({c})", c["teen"] > 0 and c["adult"] == 0 and c["reader"] == "")
        # Switch back while on the lesson (other tab / same page): the store event re-renders at once.
        pg.evaluate(f"localStorage.setItem('{KEY}','18-24'); window.dispatchEvent(new StorageEvent('storage', {{ key: '{KEY}' }}))")
        pg.wait_for_timeout(200)
        c = pg.evaluate(COUNT)
        check(f"{t} age changed in another tab to 18-24: adult text without reload ({c})", c["adult"] > 0 and c["teen"] == 0 and c["reader"] == "adult")
        check(f"{t} Change flow: no errors {errs[:2]}", not errs)
        ctx.close()
    b.close()

ok = sum(1 for _, r in results if r)
print(f"{ok}/{len(results)} passed")

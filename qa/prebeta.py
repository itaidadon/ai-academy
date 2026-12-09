# Brief #33 part 1 (audit Dec 8): unit summary wording, scroll after "Next", header links on one line,
# and a main landmark on the intro screens (axe). Both widths that matter for each.
import os as _os  # paths: the repo this file sits in (REPO), screenshots in QA_SHOTS, Chrome in CHROME
REPO = _os.environ.get("REPO", _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))))
SHOTS_DIR = _os.environ.get("QA_SHOTS", "/tmp/qa-shots")
_os.makedirs(SHOTS_DIR, exist_ok=True)
CHROME = _os.environ.get("CHROME", "/usr/bin/google-chrome")
import json, re, sys
from playwright.sync_api import sync_playwright, expect
B = _os.environ.get("BASE", "http://localhost:8788")
L = {l["order"]: l for l in json.load(open(REPO + "/lib/lessons.generated.json"))}
_U = json.load(open(REPO + "/lib/units.generated.json")); _U = _U if isinstance(_U, list) else _U["units"]
U1 = next(u for u in _U if u["position"] == 1); U4 = next(u for u in _U if u["position"] == 4)
AXE = open(REPO + "/node_modules/axe-core/axe.min.js").read()
res = []
def check(n, c): res.append(bool(c)); print(("PASS " if c else "FAIL ") + n)
def seed(pg, done, rewards=None):
    pg.goto(B + "/privacy")
    pg.evaluate("([d, r]) => { localStorage.setItem('ai-academy:age-range:v1','25+'); localStorage.setItem('ai-academy:lessons-done:v1', JSON.stringify(d)); if (r) localStorage.setItem('ai-academy:rewards:v1', JSON.stringify(r)); }", [done, rewards])
def axe(pg):
    pg.add_script_tag(content=AXE)
    return pg.evaluate("async () => (await axe.run(document, {resultTypes: ['violations']})).violations.map(v => v.id + ':' + v.impact)")

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    # 1. Unit summary: "end of unit" and "What you learned" only once every lesson of the unit is done
    for W in (375, 1280):
        ctx = b.new_context(viewport={"width": W, "height": 900}); pg = ctx.new_page()
        n1 = len(U1["lessons"])
        for label, done, want_intro, want_head, count in [
            ("0 done", [], "Here's what's in unit 1.", "What you'll learn in this unit", f"0 of {n1} done"),
            ("partial", U1["lessons"][:3], "Here's what's in unit 1.", "What you'll learn in this unit", f"3 of {n1} done"),
            ("all done", U1["lessons"], "You've reached the end of unit 1.", "What you learned", f"{n1} of {n1} done"),
        ]:
            seed(pg, done); pg.goto(B + f"/units/{U1['slug']}"); pg.wait_for_load_state("networkidle")
            hdr = pg.locator("article > header").inner_text(); head = pg.locator("#learned-title").inner_text().strip()
            other = "You've reached the end" if "end of" not in want_intro else "Here's what's in"
            check(f"@{W} unit 1 {label}: '{want_intro}', heading '{want_head}', '{count}'", want_intro in hdr and other not in hdr and head == want_head and count in hdr)
            if W == 375 and label == "0 done": pg.screenshot(path=f"{SHOTS_DIR}/unit1-0done-375.png")
        # A unit the learner can't even open yet (4: all locked)
        seed(pg, []); pg.goto(B + f"/units/{U4['slug']}"); pg.wait_for_load_state("networkidle")
        t = pg.locator("main").inner_text()
        check(f"@{W} unit 4 with nothing done: no 'end of unit', no 'What you learned'", "end of unit" not in t and "What you learned" not in t and "What you'll learn in this unit" in t)
        ctx.close()
    # 2. After "Next" on the lesson-end sheet (phone), the new lesson opens at its top, title below the header
    for W, H in [(375, 812), (1280, 900)]:
        ctx = b.new_context(viewport={"width": W, "height": H}); pg = ctx.new_page()
        seed(pg, [])
        pg.goto(B + f"/lessons/{L[1]['slug']}"); pg.wait_for_load_state("networkidle")
        q = pg.locator("section[aria-labelledby=quiz-title]"); items = q.locator("ol > li")
        for i, x in enumerate(L[1]["quiz"]):
            li = items.nth(i)
            if x["type"] == "choice": li.get_by_role("button", name=next(o["text"] for o in x["options"] if o["correct"]), exact=True).click()
            else: li.get_by_label("Your answer").fill(x["answers"][0]); li.get_by_role("button", name="Check").click()
        d = pg.locator("dialog[open]"); expect(d).to_be_visible(); pg.wait_for_timeout(600)
        before = pg.evaluate("scrollY")
        d.get_by_role("link", name=re.compile(r"^Next: ")).click(); pg.wait_for_url(re.compile(L[2]["slug"])); pg.wait_for_load_state("networkidle")
        pos = []
        for ms in (0, 400, 1200):
            pg.wait_for_timeout(ms)
            pos.append(pg.evaluate("() => { const h = document.querySelector('header').getBoundingClientRect().bottom, t = document.querySelector('h1').getBoundingClientRect(); return [Math.round(scrollY), Math.round(h), Math.round(t.top), Math.round(t.bottom)] }"))
        ok = all(s == 0 and top >= hb and bot <= H for s, hb, top, bot in pos)
        check(f"@{W} after Next from 1.1 (was at scrollY {before}): 1.2 opens at the top, title below the header and on screen [scrollY, header bottom, h1 top, h1 bottom] {pos}", ok)
        if W == 375: pg.screenshot(path=f"{SHOTS_DIR}/after-next-375.png")
        ctx.close()
    # 3. Header links on one line, nothing off-screen, 640 to 1280 (big streak + XP numbers to make it tight)
    big = {"earned": {f"lesson:{n}": "2026-12-01" for n in range(1, 34)}, "streak": {"count": 123, "best": 123, "lastDay": None, "lastAt": None, "freezes": 1, "freezeWeek": None}}
    for W in (640, 700, 768, 820, 1023, 1024, 1280):
        ctx = b.new_context(viewport={"width": W, "height": 800}); pg = ctx.new_page()
        seed(pg, list(range(1, 34)), big); pg.goto(B + "/course"); pg.wait_for_load_state("networkidle"); pg.wait_for_timeout(300)
        r = pg.evaluate("""() => {
          const lines = a => { const r = document.createRange(), tn = [...a.childNodes].filter(c => c.nodeType === 3 && c.textContent.trim()); r.setStart(tn[0], 0); r.setEnd(tn[tn.length - 1], tn[tn.length - 1].textContent.length); return new Set([...r.getClientRects()].filter(x => x.width > 1).map(x => Math.round(x.top))).size; };  // text only (not the icon)
          const links = [...document.querySelectorAll('header nav[aria-label=Main] a')].map(a => [a.innerText.trim(), lines(a), getComputedStyle(a).whiteSpace]);
          const off = [...document.querySelectorAll('header *')].filter(e => e.getClientRects().length && e.getBoundingClientRect().right > innerWidth + 0.5).length;
          return {links, off, sw: document.documentElement.scrollWidth, iw: innerWidth};
        }""")
        check(f"@{W} header: 4 links each on one line, none off-screen, no sideways scroll {r}", len(r["links"]) == 4 and all(n == 1 and ws == "nowrap" for _, n, ws in r["links"]) and r["off"] == 0 and r["sw"] <= r["iw"])
        if W == 768: pg.locator("header").first.screenshot(path=f"{SHOTS_DIR}/header-768.png")
        ctx.close()
    # 4. Intro screens: a main landmark, the right skip link, and axe finds nothing (fresh device)
    for W in (375, 1280):
        ctx = b.new_context(viewport={"width": W, "height": 900}); pg = ctx.new_page()
        pg.goto(B + "/"); pg.wait_for_load_state("networkidle"); pg.wait_for_timeout(300)
        def landmark(name):
            mains = pg.evaluate("[...document.querySelectorAll('main')].filter(m => m.getClientRects().length).map(m => m.id)")
            skips = pg.evaluate("[...document.querySelectorAll('a[href^=\"#\"]')].filter(a => a.textContent.trim() === 'Skip to content' && getComputedStyle(a).display !== 'none').map(a => a.getAttribute('href'))")
            v = axe(pg)
            check(f"@{W} {name}: one visible main ({mains}), skip link -> {skips}, axe violations {v}", mains == ["gate-main"] and skips == ["#gate-main"] and v == [])
        landmark("intro step 1")
        pg.get_by_role("button", name="Start", exact=True).click(); pg.wait_for_timeout(300)
        landmark("intro step 2 (age)")
        pg.get_by_label("Under 13").check(); pg.get_by_role("button", name=re.compile("Continue", re.I)).click(); pg.wait_for_timeout(300)
        landmark("under-13 stop screen")
        # After the age is answered, the page's own main is back, with its own skip link
        seed(pg, []); pg.goto(B + "/"); pg.wait_for_load_state("networkidle")
        mains = pg.evaluate("[...document.querySelectorAll('main')].filter(m => m.getClientRects().length).map(m => m.id)")
        skips = pg.evaluate("[...document.querySelectorAll('a[href^=\"#\"]')].filter(a => a.textContent.trim() === 'Skip to content' && getComputedStyle(a).display !== 'none').map(a => a.getAttribute('href'))")
        check(f"@{W} home after the age answer: main {mains}, skip link -> {skips}", mains == ["main"] and skips == ["#main"])
        ctx.close()
    b.close()
print(f"\n{sum(res)}/{len(res)} passed"); sys.exit(0 if all(res) else 1)

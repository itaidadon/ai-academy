# Brief #33 (audit Dec 8). Part 1: unit summary wording, scroll after "Next", header links on one line, and a main
# landmark on the intro screens (axe). Part 2: copy fixes (1.1 and 5.2 hook order, no promises in 1.8 / 4.2,
# Home line) and the 6.1 Codex line.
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
    # Part 2 (copy): hook order in 1.1 and 5.2, no promises of units that don't exist, Home line, 6.1 Codex line
    WORDS_BEFORE = """() => {
      const art = document.querySelector('main article') || document.querySelector('main');
      const ctl = [...art.querySelectorAll('button, input, textarea, select, [role=tab], [role=slider], [draggable=true]')].find(e => e.getClientRects().length);
      const w = document.createTreeWalker(art, NodeFilter.SHOW_TEXT); let words = 0, n;
      while ((n = w.nextNode())) {
        if (ctl && (ctl.compareDocumentPosition(n) & Node.DOCUMENT_POSITION_FOLLOWING || ctl.contains(n))) break;
        const el = n.parentElement; if (!el || !el.getClientRects().length || el.closest('.sr-only')) continue;
        words += n.textContent.split(/\\s+/).filter(Boolean).length;
      }
      return [words, ctl ? (ctl.innerText || ctl.getAttribute('aria-label') || ctl.tagName).trim().slice(0, 40) : null];
    }"""
    for W, H in [(375, 812), (1280, 900)]:
        ctx = b.new_context(viewport={"width": W, "height": H}); pg = ctx.new_page()
        seed(pg, list(range(1, 14)) + [27, 28, 29])
        pg.goto(B + f"/lessons/{L[1]['slug']}"); pg.wait_for_load_state("networkidle")
        order = pg.evaluate("""() => { const p = [...document.querySelectorAll('main p')], a = p.find(x => x.textContent.startsWith('Every card below has wings')), z = p.find(x => x.textContent.startsWith('Found the cards that broke it?'));
          const sort = [...document.querySelectorAll('main h2, main h3')].find(h => h.textContent.trim() === 'Test the rule');  // the sort's own heading
          if (!a || !z || !sort) return [!!a, !!z, !!sort];
          return [!!(a.compareDocumentPosition(sort) & Node.DOCUMENT_POSITION_FOLLOWING), !!(sort.compareDocumentPosition(z) & Node.DOCUMENT_POSITION_FOLLOWING)]; }""")
        check(f"@{W} 1.1: the wings sort sits between 'Every card below…' and 'Found the cards that broke it?' {order}", order == [True, True])
        sec = pg.get_by_text("Test the rule", exact=True).first
        if sec.count(): sec.scroll_into_view_if_needed(); pg.wait_for_timeout(300); pg.screenshot(path=f"{SHOTS_DIR}/lesson-1.1-breaks-{W}.png")
        pg.goto(B + f"/lessons/{L[14]['slug']}"); pg.wait_for_load_state("networkidle"); pg.wait_for_timeout(400)
        pos = pg.evaluate("""() => { const t = document.querySelector('main').innerText, safety = t.indexOf('Safety box: read this once'), copy = [...document.querySelectorAll('main button')].find(b => /Copy prompt starter/.test(b.textContent)), tester = document.getElementById('scam-tester') || document.querySelector('[aria-labelledby=tester-title]');
          const box = [...document.querySelectorAll('main blockquote')].find(b => /Safety box/.test(b.textContent));
          const after = el => !!(el && box && (box.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING));
          return [after(tester), after(copy), t.indexOf('How did the tester read those rules?') > t.indexOf('Run on training messages'), t.indexOf("Here's the prompt starter") > t.indexOf('How did the tester read those rules?')]; }""")
        wb = pg.evaluate(WORDS_BEFORE)
        print(f"INFO @{W} 5.2 words before the first control: {wb[0]} (first control: {wb[1]!r}; the audit counted 368 on a phone)")
        check(f"@{W} 5.2: safety box before the tester and its Copy button; format, then prompt starter, after the Do steps {pos}", pos == [True, True, True, True])
        check(f"@{W} 5.2: far fewer words before the first control ({wb[0]})", wb[0] < 150)
        pg.screenshot(path=f"{SHOTS_DIR}/lesson-5.2-top-{W}.png")
        ctx.close()
    ctx = b.new_context(viewport={"width": 1280, "height": 900}); pg = ctx.new_page(); seed(pg, list(range(1, 34)))
    txt = {}
    for n in (8, 31, 21):
        pg.goto(B + f"/lessons/{L[n]['slug']}"); pg.wait_for_load_state("networkidle")
        pg.locator("details").evaluate_all("ds => ds.forEach(d => d.open = true)"); txt[n] = pg.locator("main").inner_text()
    check("1.8: no promise of Unit 7 / Unit 8", "Unit 7" not in txt[8] and "Unit 8" not in txt[8] and "coming up" not in txt[8].lower() and "Same idea as the spam filter." in txt[8])
    check("4.2: no 'Coming up' homework-planner bullet", "homework-planner" not in txt[31] and "Coming up" not in txt[31])
    check("6.1: corrected Codex line", "The free plan includes it. It runs on a computer (Mac, Windows or Linux): as a desktop app, in a code editor, or in the terminal. You don't need it for this unit." in txt[21] and "Mac/Windows only" not in txt[21])
    pg.goto(B + "/"); pg.wait_for_load_state("networkidle")
    check("Home: progress-per-browser line", pg.get_by_text("Your progress is saved in this browser. Use the same browser on the same device to keep it.", exact=True).is_visible())
    ctx.close()
    b.close()
print(f"\n{sum(res)}/{len(res)} passed"); sys.exit(0 if all(res) else 1)

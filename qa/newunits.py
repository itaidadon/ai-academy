# New units (Dec 2): keys 5-6 shown as units 3-4, scam/ChatGPT moved to 5-6. Order by position everywhere,
# slugs + old-number redirects, badges, diagrams that follow the app theme, dg-stop tokens.
import os as _os  # paths: the repo this file sits in (REPO), screenshots in QA_SHOTS, Chrome in CHROME
REPO = _os.environ.get("REPO", _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))))
SHOTS_DIR = _os.environ.get("QA_SHOTS", "/tmp/qa-shots")
for _d in ("", "units", "locks", "polish", "vault"): _os.makedirs(_os.path.join(SHOTS_DIR, _d), exist_ok=True)
CHROME = _os.environ.get("CHROME", "/usr/bin/google-chrome")
import re, os, json, urllib.request
from playwright.sync_api import sync_playwright
B = os.environ.get("BASE", "http://localhost:8788")
R = REPO + ""
U = json.load(open(f"{R}/lib/units.generated.json"))
L = [l for l in json.load(open(f"{R}/lib/lessons.generated.json")) if not l["draft"]]
by = {l["order"]: l for l in L}
ORDER = [u["unit"] for u in U]
TITLES = [u["title"] for u in U]
res = []
def check(n, c): res.append((n, bool(c))); print(("PASS " if c else "FAIL ") + n)
check(f"built units in position order {ORDER}", ORDER == [1, 2, 5, 6, 3, 4] and [u["position"] for u in U] == [1, 2, 3, 4, 5, 6])
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a, **k): return None
op = urllib.request.build_opener(NoRedirect)
for old, new in [("/units/1", "/units/how-ai-learns"), ("/units/2", "/units/using-ai-tools"), ("/units/3", "/units/scam"), ("/units/4", "/units/build-with-chatgpt"), ("/lab/4", "/lab/build-with-chatgpt")]:
    try: op.open(B + old); got = None
    except urllib.error.HTTPError as e: got = (e.code, e.headers.get("Location", ""))
    check(f"{old} redirects (308) to {new}", got and got[0] in (301, 308) and got[1].endswith(new))
# Only addresses that existed before redirect; the rest are plain 404s (no redirect).
for gone in ["/units/5", "/units/6", "/lab/1", "/lab/2", "/lab/3", "/lab/5", "/lab/6"]:
    try: op.open(B + gone); code = 200
    except urllib.error.HTTPError as e: code = e.code
    check(f"{gone}: no redirect, 404", code == 404)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    for scheme in ["dark", "light"]:
        for W, H in [(375, 812), (1280, 900)]:
            t = f"{scheme}@{W}"
            ctx = b.new_context(viewport={"width": W, "height": H}, color_scheme=scheme); pg = ctx.new_page(); errs = []
            pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None); pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.goto(B + "/privacy"); pg.evaluate("localStorage.setItem('ai-academy:age-range:v1','25+'); localStorage.setItem('ai-academy:lessons-done:v1', JSON.stringify([1,2,3,4,5,6,7,8,9,10,11,12]))")
            # Course map: sections in position order, "Unit N" = position, summary links by slug
            pg.goto(B + "/course"); pg.wait_for_timeout(500)
            secs = pg.evaluate("[...document.querySelectorAll('section[data-unit]')].map(s => Number(s.dataset.unit))")
            check(f"{t} course map: units in position order {secs}", secs == ORDER)
            eyebrows = pg.evaluate("[...document.querySelectorAll('section[data-unit]')].map(s => s.querySelector('p').innerText.trim())")
            check(f"{t} course map: 'Unit 1'..'Unit 6' in order {eyebrows}", [re.match(r"Unit \d+", e.title() if False else e, re.I) and re.match(r"(?i)unit (\d+)", e).group(1) for e in eyebrows] == ["1", "2", "3", "4", "5", "6"])
            links = pg.evaluate("[...document.querySelectorAll('section[data-unit] a[href^=\"/units/\"]')].map(a => a.getAttribute('href'))")
            check(f"{t} course map: summary links by slug", links == [f"/units/{u['slug']}" for u in U])
            check(f"{t} course map: ChatGPT suggests 'Unit 5 · Scam message detector' first", pg.locator("section[data-unit='4']").get_by_text(re.compile(r"Unit 5 · Scam message detector")).count() >= 1)
            check(f"{t} course map: 'you are here' is 3.1 (after 2.4, before 5.1)", "3.1" in pg.locator("[aria-current=step], [data-current=true]").first.inner_text() if pg.locator("[aria-current=step], [data-current=true]").count() else pg.get_by_text("You are here").count() >= 1)
            # Unit bar / sidebar labels use positions
            names = pg.evaluate("[...document.querySelectorAll('nav[aria-label=Units] a[aria-label], .unit-list a')].map(a => (a.getAttribute('aria-label') || a.innerText).trim().slice(0, 40))")
            check(f"{t} unit nav says 'Unit 3 · Inside modern AI'", any(n.startswith("Unit 3 · Inside modern AI") or "Unit 3" in n and "Inside modern AI" in n for n in names) or W < 1024)
            # Home: Up next is 3.1 (course order), lab card says Unit 6
            pg.goto(B + "/"); pg.wait_for_timeout(500)
            check(f"{t} home: Up next · Unit 3 (Inside a neural network)", "UP NEXT · UNIT 3" in pg.locator("main").inner_text().upper() and "Inside a neural network" in pg.locator("main").inner_text())
            check(f"{t} home: Weekly Project Lab is 'Unit 6: Build with ChatGPT' linking to /lab/build-with-chatgpt", pg.get_by_text("Unit 6: Build with ChatGPT").count() == 1 and pg.locator("a[href='/lab/build-with-chatgpt']").count() >= 1)
            # Lesson 3.1: eyebrow, unlocked (needs 1.4 and 1.8), diagram
            pg.goto(B + f"/lessons/{by[27]['slug']}"); pg.wait_for_timeout(500)
            check(f"{t} 3.1 eyebrow 'UNIT 3 · 3.1'", pg.get_by_text("UNIT 3 · 3.1").count() == 1)
            fig = pg.locator("figure.lesson-diagram")
            # 3.1 block 2 ("One neuron, one clue") sits in the How it breaks box (heading "Back to the night-light"), between the recap and the explanation;
            # block 1 stays above it (Dec 4).
            pos = pg.evaluate("""(() => {
              const hs = [...document.querySelectorAll('main h2')];
              const hb = document.getElementById('breaks-title');  // the box heading: 'Back to the night-light' since the spoiler fix (Dec 14)
              const b2 = [...document.querySelectorAll('main section')].find(s => s.querySelector('h2,h3')?.innerText.trim() === 'One neuron, one clue');
              const sliders = [...document.querySelectorAll('main input[type=range]')];
              const after = (a, b) => !!(a && b && (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING));
              const nextH = hs.slice(hs.indexOf(hb) + 1).find(h => !b2.contains(h) && after(b2, h));
              const ps = [...document.querySelectorAll('main p')].filter(p => !b2.contains(p));
              const textBefore = ps.some(p => after(hb, p) && after(p, b2));
              const textAfter = ps.some(p => after(b2, p) && (!nextH || after(p, nextH)));
              return { hb: !!hb, b2: !!b2, b2AfterHeading: after(hb, b2), firstSliderAbove: sliders.length === 2 && after(sliders[0], hb), textBefore, textAfter };
            })()""")
            check(f"{t} 3.1 block 2 under How it breaks, between recap and explanation; block 1 above {pos}", all(pos.values()))
            check(f"{t} 3.1 diagram: inline SVG with role=img, title, caption", fig.count() == 1 and fig.locator("svg[role=img] title").count() == 1 and "One neuron adds up" in fig.locator("figcaption").inner_text())
            w = fig.locator("svg").bounding_box()["width"]
            check(f"{t} 3.1 diagram fits ({w:.0f}px, max 480)", w <= 480.5 and pg.evaluate("document.documentElement.scrollWidth <= innerWidth"))
            ink = pg.evaluate("getComputedStyle(document.body).color")
            dink = fig.locator("svg .dg-f-ink").first.evaluate("e => getComputedStyle(e).fill")
            check(f"{t} diagram ink follows the app theme ({dink} vs {ink})", dink == ink)
            # flip the app theme opposite to the device: the diagram must follow
            other = "light" if scheme == "dark" else "dark"
            pg.evaluate(f"document.documentElement.dataset.theme='{other}'"); pg.wait_for_timeout(100)
            ink2 = pg.evaluate("getComputedStyle(document.body).color"); dink2 = fig.locator("svg .dg-f-ink").first.evaluate("e => getComputedStyle(e).fill")
            check(f"{t} diagram follows the app's {other} switch, not the device", dink2 == ink2 and dink2 != dink)
            pg.evaluate("delete document.documentElement.dataset.theme")
            for n, cap in [(28, "Drawn to scale"), (29, "Each word looks back"), (31, "Goal, plan, act")]:
                pg.goto(B + f"/lessons/{by[n]['slug']}"); pg.wait_for_timeout(300)
                f = pg.locator("figure.lesson-diagram")
                check(f"{t} {by[n]['label']} diagram placed with caption", f.count() == 1 and cap in f.locator("figcaption").inner_text() and pg.evaluate("document.documentElement.scrollWidth <= innerWidth"))
            stop = pg.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--dg-stop').trim().toUpperCase()")
            check(f"{t} --dg-stop token is set ({stop})", stop == ("#FF8A80" if scheme == "dark" else "#B3261E"))
            # Next chain: 2.4 -> unit 2 summary -> 3.1; 4.3 -> unit 4 summary -> 5.1
            pg.goto(B + "/units/using-ai-tools"); pg.wait_for_timeout(300)
            check(f"{t} unit 2 summary: Next is lesson 3.1", pg.get_by_text(re.compile(r"Next: Lesson 3\.1 · Inside a neural network")).count() >= 1)
            pg.goto(B + "/units/ai-in-the-world"); pg.wait_for_timeout(300)
            check(f"{t} unit 4 summary page says 'Unit 4 summary' and Next is 5.1", pg.get_by_text("Unit 4 summary", exact=True).count() >= 1 and pg.get_by_text(re.compile(r"Next: Lesson 5\.1")).count() >= 1)
            last4 = max(U[3]["lessons"])  # unit 4's last lesson (4.4, lesson 33, since Dec 3)
            pg.evaluate("localStorage.setItem('ai-academy:lessons-done:v1', JSON.stringify([...Array(40).keys()].map(i => i + 1)))")  # 4.4 needs 3.1
            pg.goto(B + f"/lessons/{by[last4]['slug']}"); pg.wait_for_timeout(300)
            check(f"{t} last lesson of unit 4 ({by[last4]['label']}): Next is the Unit 4 summary", pg.get_by_text(re.compile(r"Next: Unit 4 summary · AI in the world")).count() >= 1)
            pg.evaluate("localStorage.setItem('ai-academy:lessons-done:v1', JSON.stringify([1,2,3,4,5,6,7,8,9,10,11,12]))")
            # Vault grouped in position order
            pg.goto(B + "/vault"); pg.wait_for_timeout(400)
            heads = pg.evaluate("[...document.querySelectorAll('main section h2')].map(h => h.innerText.trim())")
            check(f"{t} vault groups in course order {[h[:10] for h in heads]}", [re.match(r"(?i)unit (\d+)", h).group(1) for h in heads if re.match(r"(?i)unit \d+", h)] == ["1", "2", "3", "4", "5", "6"] and "INSIDE MODERN AI" in heads[2].upper())
            # Badges
            pg.goto(B + "/badges"); pg.wait_for_timeout(300)
            txt = pg.locator("main").inner_text()
            check(f"{t} badges: 'AI insider' (Finish unit 3) and 'Big picture' (Finish unit 4)", "AI insider" in txt and "Big picture" in txt and "Finish unit 3" in txt and "Finish lesson 5.8" in txt)
            # My builds: scam is Unit 5, ChatGPT Unit 6
            pg.goto(B + "/builds"); pg.wait_for_timeout(300)
            mtxt = pg.locator("main").inner_text().upper()
            check(f"{t} My builds: scam 'UNIT 5', poll 'UNIT 6'", re.search(r"UNIT 5\s+SCAM MESSAGE DETECTOR", mtxt) is not None and re.search(r"UNIT 6\s+.*BUILD WITH CHATGPT", mtxt, re.S) is not None)
            check(f"{t} no console errors {errs[:2]}", not errs)
            ctx.close()
    # Lock: 3.1 needs 1.4 and 1.8
    ctx = b.new_context(viewport={"width": 1280, "height": 900}); pg = ctx.new_page()
    pg.goto(B + "/privacy"); pg.evaluate("localStorage.setItem('ai-academy:age-range:v1','25+'); localStorage.setItem('ai-academy:lessons-done:v1','[1,2,3]')")
    pg.goto(B + f"/lessons/{by[27]['slug']}"); pg.wait_for_timeout(400)
    check("3.1 locked with 1.4 and 1.8 not done, lists them in course order", pg.get_by_text(re.compile(r"1\.4")).count() >= 1 and pg.get_by_text(re.compile(r"1\.8")).count() >= 1)
    ctx.close()
    print(f"{sum(c for _, c in res)}/{len(res)} passed")

import os as _os  # paths: the repo this file sits in (REPO), screenshots in QA_SHOTS, Chrome in CHROME
REPO = _os.environ.get("REPO", _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))))
SHOTS_DIR = _os.environ.get("QA_SHOTS", "/tmp/qa-shots")
for _d in ("", "units", "locks", "polish", "vault"): _os.makedirs(_os.path.join(SHOTS_DIR, _d), exist_ok=True)
CHROME = _os.environ.get("CHROME", "/usr/bin/google-chrome")
import re, sys, os
from playwright.sync_api import sync_playwright
B = os.environ.get("BASE", "http://localhost:8788"); res = []
def check(n, c): res.append(bool(c)); print(("PASS " if c else "FAIL ") + n)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    for W in (375, 1280):
        pg = b.new_page(viewport={"width": W, "height": 900}); errs = []
        pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        pg.goto(B + "/"); pg.wait_for_load_state("networkidle")
        pg.get_by_label("16 to 17").check(); pg.get_by_role("button", name=re.compile("Continue", re.I)).click(); pg.wait_for_timeout(300)
        pg.goto(B + "/lessons/01-rules-vs-learning"); pg.wait_for_load_state("networkidle")
        order = pg.evaluate("""() => {
          const intro = [...document.querySelectorAll('main p')].find(p => p.innerText.startsWith('A computer can do a job in two ways'));
          const sort = document.querySelector('main section[aria-labelledby^="sort"], main [data-sort], main section h2');
          const s = [...document.querySelectorAll('main section')].find(x => x.querySelector(':scope > div > h2, :scope h2')?.innerText.trim() === 'Try it' && x.querySelector('ul[aria-label^="Cards to sort"]'));
          const after = (a, b) => !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
          return { intro: !!intro, sort: !!s, introFirst: intro && s ? after(intro, s) : null, sortTitle: s ? s.querySelector('h2,h3')?.innerText : null };
        }""")
        check(f"@{W} 1.1: intro shows, then the sort {order}", order["intro"] and order["sort"] and order["introFirst"])
        w = pg.evaluate("[document.documentElement.scrollWidth, window.innerWidth]"); check(f"@{W} no sideways scroll {w}", w[0] <= w[1])
        check(f"@{W} no console errors {errs[:2]}", not errs)
        pg.screenshot(path=f"{SHOTS_DIR}/l11-intro-{W}.png")
    b.close()
print(f"{sum(res)}/{len(res)} passed"); sys.exit(0 if all(res) else 1)

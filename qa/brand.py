# Brief #14: the product name shows as PRODUCT_NAME everywhere; no "AI Academy" visible.
import os as _os  # paths: the repo this file sits in (REPO), screenshots in QA_SHOTS, Chrome in CHROME
REPO = _os.environ.get("REPO", _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))))
SHOTS_DIR = _os.environ.get("QA_SHOTS", "/tmp/qa-shots")
for _d in ("", "units", "locks", "polish", "vault"): _os.makedirs(_os.path.join(SHOTS_DIR, _d), exist_ok=True)
CHROME = _os.environ.get("CHROME", "/usr/bin/google-chrome")
import os, re, sys
from playwright.sync_api import sync_playwright
B = os.environ.get("BASE", "http://localhost:8788"); NAME = "LoomaStack"
res = []
def check(n, c): res.append(bool(c)); print(("PASS " if c else "FAIL ") + n)
PAGES = ["/", "/lessons/01-rules-vs-learning", "/units/1", "/vault", "/privacy", "/lessons/13-meet-the-data"] + (["/badges"] if __import__("os").path.exists(REPO + "/app/badges") else [])
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    for W in (375, 1280):
        ctx = b.new_context(viewport={"width": W, "height": 900}); pg = ctx.new_page(); errs = []
        pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        pg.goto(B + "/"); pg.wait_for_load_state("networkidle")
        # Brief #27: a fresh device gets the intro; its welcome, age and stop screens name the product.
        check(f"@{W} intro welcome names the product", f"{NAME} teaches how AI works" in pg.locator("body").inner_text())
        check(f"@{W} tab title", pg.title() == NAME)
        pg.get_by_role("button", name="Start", exact=True).click(); pg.wait_for_timeout(300)
        check(f"@{W} age question names the product", f"{NAME} is for people aged 13 and older" in pg.locator("body").inner_text())
        pg.get_by_label("Under 13").check(); pg.get_by_role("button", name=re.compile("Continue", re.I)).click(); pg.wait_for_timeout(300)
        check(f"@{W} under-13 screen names the product", f"{NAME} is for people 13 and older, so it's not open to you yet." in pg.locator("body").inner_text())
        pg.evaluate("localStorage.setItem('ai-academy:age-range:v1','13-17')")
        for path in PAGES:
            pg.goto(B + path); pg.wait_for_load_state("networkidle")
            txt = pg.locator("body").inner_text() + " " + pg.title()
            check(f"@{W} {path}: header + footer say '{NAME}', no 'AI Academy'", pg.locator("header").first.inner_text().strip().startswith(NAME) and f"{NAME} · beta preview" in pg.locator("footer").inner_text() and "AI Academy" not in txt and "AI ACADEMY" not in txt.upper().replace(NAME.upper(), ""))
        pg.goto(B + "/privacy"); pg.wait_for_load_state("networkidle")
        check(f"@{W} privacy: title '{'Privacy · ' + NAME}'", pg.title() == f"Privacy · {NAME}")
        w = pg.evaluate("[document.documentElement.scrollWidth, window.innerWidth]"); check(f"@{W} no sideways scroll (longer name) {w}", w[0] <= w[1])
        nm = pg.locator("header").first.get_by_text(NAME, exact=True)
        lh = nm.evaluate("e => [e.getBoundingClientRect().height, parseFloat(getComputedStyle(e).lineHeight) || 24, e.getBoundingClientRect().right]")
        check(f"@{W} header name on one line, inside the screen {lh}", lh[0] <= lh[1] * 1.3 and lh[2] <= W)
        if W == 375: pg.screenshot(path=SHOTS_DIR + "/brand-375.png")
        icon = pg.evaluate("[...document.querySelectorAll('link[rel~=icon]')].map(l => l.getAttribute('href'))")
        apple = pg.evaluate("[...document.querySelectorAll('link[rel=apple-touch-icon]')].map(l => l.getAttribute('href'))")
        check(f"@{W} site icon is the logo mark {icon}, apple-touch PNG {apple}", any(h.startswith("/brand/logo-mark.svg") for h in icon) and any(h.startswith("/brand/apple-touch-icon.png") for h in apple))
        for path in ["/brand/logo-mark.svg", "/brand/apple-touch-icon.png"]:
            r = pg.request.get(B + path); check(f"@{W} {path} is served ({r.status})", r.status == 200)
        img = pg.locator("header").first.locator("img")
        box = pg.locator("header").first.locator(".logo-tile").bounding_box()
        check(f"@{W} header mark: decorative (alt=''), loaded, 24-32 px tile (design: 32) ({round(box['width'])})", img.get_attribute("alt") == "" and img.evaluate("i => i.complete && i.naturalWidth > 0") and 24 <= box["width"] <= 32)
        check(f"@{W} saved keys still ai-academy:", pg.evaluate("Object.keys(localStorage)") == ["ai-academy:age-range:v1"])
        check(f"@{W} no console errors {errs[:2]}", not errs)
        ctx.close()
    b.close()
print(f"\n{sum(res)}/{len(res)} passed"); sys.exit(0 if all(res) else 1)

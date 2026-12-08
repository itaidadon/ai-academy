# Brief #14: the product name shows as PRODUCT_NAME everywhere; no "AI Academy" visible.
import os as _os  # paths: the repo this file sits in (REPO), screenshots in QA_SHOTS, Chrome in CHROME
REPO = _os.environ.get("REPO", _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))))
SHOTS_DIR = _os.environ.get("QA_SHOTS", "/tmp/qa-shots")
for _d in ("", "units", "locks", "polish", "vault"): _os.makedirs(_os.path.join(SHOTS_DIR, _d), exist_ok=True)
CHROME = _os.environ.get("CHROME", "/usr/bin/google-chrome")
import os, re, sys
from playwright.sync_api import sync_playwright
B = os.environ.get("BASE", "http://localhost:8788"); NAME = "Glimzu"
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
        # Brief #31: tab icon = Itai's fox on his light tile (SVG) + 32/16 PNG fallbacks; apple-touch PNG; a web manifest.
        check(f"@{W} site icon is favicon.svg + 32/16 PNGs {icon}, apple-touch PNG {apple}", any(h.startswith("/brand/favicon.svg") for h in icon) and any(h.startswith("/brand/favicon-32.png") for h in icon) and any(h.startswith("/brand/favicon-16.png") for h in icon) and any(h.startswith("/brand/apple-touch-icon.png") for h in apple))
        man = pg.evaluate("[...document.querySelectorAll('link[rel=manifest]')].map(l => l.getAttribute('href'))")
        check(f"@{W} page links the web manifest {man}", any(h.startswith("/manifest.webmanifest") for h in man))
        for path in ["/brand/logo-mark.svg", "/brand/favicon.svg", "/brand/favicon-32.png", "/brand/favicon-16.png", "/brand/apple-touch-icon.png", "/brand/icon-192.png", "/brand/icon-512.png", "/brand/maskable-512.png"]:
            r = pg.request.get(B + path); check(f"@{W} {path} is served ({r.status}, {r.headers.get('content-type')})", r.status == 200 and r.headers.get("content-type", "").startswith("image/svg+xml" if path.endswith(".svg") else "image/png"))
        img = pg.locator("header").first.locator("img")
        box = pg.locator("header").first.locator(".logo-tile").bounding_box(); ib = img.bounding_box()
        check(f"@{W} header mark: decorative (alt=''), loaded, 32 px tile ({round(box['width'])})", img.get_attribute("alt") == "" and img.evaluate("i => i.complete && i.naturalWidth > 0") and round(box["width"]) == 32 and round(box["height"]) == 32)
        check(f"@{W} header fox 28 px tall, about 23.5 wide, centred in the tile ({ib['width']:.1f}x{ib['height']:.1f})", abs(ib["height"] - 28) < 0.6 and abs(ib["width"] - 23.5) < 0.6 and abs((ib["x"] + ib["width"] / 2) - (box["x"] + 16)) < 0.6 and abs((ib["y"] + 14) - (box["y"] + 16)) < 0.6)
        check(f"@{W} header img has width/height attributes 24x28 (box right before load)", [img.get_attribute("width"), img.get_attribute("height")] == ["24", "28"])
        check(f"@{W} saved keys still ai-academy:", pg.evaluate("Object.keys(localStorage)") == ["ai-academy:age-range:v1"])
        check(f"@{W} no console errors {errs[:2]}", not errs)
        ctx.close()
    # Brief #31 (Itai, Dec 8): dark theme = his dark tile #080F24 + teal glow behind the fox; light = no tile, no glow.
    for scheme, tile, glow in [("dark", "rgb(8, 15, 36)", "drop-shadow"), ("light", "rgba(0, 0, 0, 0)", "none")]:
        ctx = b.new_context(viewport={"width": 1280, "height": 900}, color_scheme=scheme); pg = ctx.new_page()
        pg.goto(B + "/privacy"); pg.evaluate("localStorage.setItem('ai-academy:age-range:v1','13-17')"); pg.goto(B + "/"); pg.wait_for_load_state("networkidle")
        st = pg.locator("header .logo-tile").first.evaluate("t => [getComputedStyle(t).backgroundColor, getComputedStyle(t).borderTopLeftRadius, getComputedStyle(t.querySelector('img')).filter]")
        check(f"{scheme}: logo tile {st[0]}, radius {st[1]}, glow {st[2][:60]}", st[0] == tile and st[1] == "6px" and (st[2].startswith(glow) if glow == "drop-shadow" else st[2] == "none") and ("rgba(45, 212, 191, 0.45)" in st[2] or glow == "none"))
        ctx.close()
    # The web manifest: name from the app (PRODUCT_NAME), standalone, start "/", a maskable icon that is served.
    ctx = b.new_context(); pg = ctx.new_page()
    r = pg.request.get(B + "/manifest.webmanifest"); m = r.json() if r.status == 200 else {}
    check(f"/manifest.webmanifest served ({r.status}, {r.headers.get('content-type')})", r.status == 200 and "manifest" in r.headers.get("content-type", ""))
    check(f"manifest: name + short_name '{NAME}', start_url /, standalone, theme/background colours", m.get("name") == NAME and m.get("short_name") == NAME and m.get("start_url") == "/" and m.get("display") == "standalone" and m.get("theme_color") and m.get("background_color"))
    icons = m.get("icons", [])
    check(f"manifest: 192 + 512 icons and a maskable 512 {[(i['src'], i.get('purpose')) for i in icons]}", any(i["sizes"] == "192x192" for i in icons) and any(i["sizes"] == "512x512" and i.get("purpose") == "maskable" for i in icons))
    check("manifest icons are all served", all(pg.request.get(B + i["src"]).status == 200 for i in icons))
    ctx.close()
    b.close()
print(f"\n{sum(res)}/{len(res)} passed"); sys.exit(0 if all(res) else 1)

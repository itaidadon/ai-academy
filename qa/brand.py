# Brief #14 + #29: the product name is PRODUCT_NAME ("Glimzu") everywhere a learner can see it, and no
# old name (AI Academy, Model Makers Club, LoomaStack) shows anywhere: every page's HTML, title and meta
# tags, robots.txt and the sitemap. The header shows a text wordmark (no old mark). Saved progress under
# the old "ai-academy:" keys still loads after the rename. Both themes, 375 and 1280.
import os as _os  # paths: the repo this file sits in (REPO), screenshots in QA_SHOTS, Chrome in CHROME
REPO = _os.environ.get("REPO", _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))))
SHOTS_DIR = _os.environ.get("QA_SHOTS", "/tmp/qa-shots")
SHOT = _os.environ.get("RENAME_SHOTS", _os.path.join(SHOTS_DIR, "rename"))
for _d in ("", "units", "locks", "polish", "vault"): _os.makedirs(_os.path.join(SHOTS_DIR, _d), exist_ok=True)
_os.makedirs(SHOT, exist_ok=True)
CHROME = _os.environ.get("CHROME", "/usr/bin/google-chrome")
import json, os, re, sys
from playwright.sync_api import sync_playwright
B = os.environ.get("BASE", "http://localhost:8788"); NAME = "Glimzu"
OLD = re.compile(r"LoomaStack|Looma ?Stack|\bLooma\b|Model Makers Club|AI Academy", re.I)
AGE, DONE, RW, WEAR, PK = "ai-academy:age-range:v1", "ai-academy:lessons-done:v1", "ai-academy:rewards:v1", "ai-academy:wear:v1", "ai-academy:profile:v1"
res = []
def check(n, c): res.append(bool(c)); print(("PASS " if c else "FAIL ") + n)
def go(pg, u, wait=300): pg.goto(B + u); pg.wait_for_load_state("networkidle"); pg.wait_for_timeout(wait)
def lessons(): return json.load(open(REPO + "/lib/lessons.generated.json"))
def exists(p): return os.path.exists(REPO + p)

# Every page a learner can open (each lesson, unit, project, plus the app pages).
PAGES = ["/", "/about", "/privacy", "/course", "/vault", "/me"] + [p for p, d in [("/badges", "/app/badges"), ("/builds", "/app/builds"), ("/lab/build-with-chatgpt", "/app/lab")] if exists(d)]
PAGES += [f"/lessons/{l['slug']}" for l in lessons() if not l.get("draft")]
PAGES += [f"/units/{u['slug']}" for u in json.load(open(REPO + "/lib/units.generated.json"))]
try: PAGES += [f"/projects/{p['slug']}" for p in json.load(open(REPO + "/lib/projects.generated.json")) if not p.get("draft")]
except Exception: pass

# Old progress (as a tester saved it before the rename): 11 lessons, unit 1, badges, an extra and a title.
OLD_IDS = {**{f"lesson:{n}": "2026-12-03" for n in range(1, 12)}, "unit:1": "2026-12-04", "badge:first-step": "2026-12-03", "badge:unit-1": "2026-12-04", "milestone:sky": "2026-12-05", "title:data-sorter": "2026-12-05"}
OLD_XP = 11 * 10 + 25

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    # --- A. Every page, once (1280, default theme): no old name in the HTML, title or meta tags
    ctx = b.new_context(viewport={"width": 1280, "height": 900}); pg = ctx.new_page(); errs = []
    pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    go(pg, "/privacy", 100); pg.evaluate(f"localStorage.setItem('{AGE}','13-17')")
    bad = []
    for path in PAGES:
        go(pg, path, 150)
        html = pg.content(); m = OLD.search(html)
        metas = pg.evaluate("[...document.querySelectorAll('meta[content]')].map(m => m.content).join(' ')")
        if m or OLD.search(pg.title()) or OLD.search(metas): bad.append(f"{path}: {m.group(0) if m else 'title/meta'}")
        if not (pg.locator("header").first.inner_text().strip().startswith(NAME) and f"{NAME} · beta preview" in pg.locator("footer").inner_text()): bad.append(f"{path}: header/footer name")
    check(f"{len(PAGES)} pages: header + footer say '{NAME}', no old name in HTML, title or meta {bad[:4]}", not bad and len(PAGES) > 20)
    for path in ["/robots.txt", "/sitemap.xml", "/brand/logo-mark.svg"]:
        r = pg.request.get(B + path); t = r.text()
        check(f"{path}: served, no old name", r.status == 200 and not OLD.search(t))
    check(f"robots.txt names {NAME}", NAME in pg.request.get(B + "/robots.txt").text())
    sm = pg.request.get(B + "/sitemap.xml").text()
    check("sitemap still on the workers.dev address (domain not connected yet)", "https://ai-academy.itaidadon.workers.dev" in sm and "glimzu" not in sm.lower())
    check("no console errors on the page sweep", not errs)
    ctx.close()

    # --- B. Old progress keeps working after the rename (same keys, nothing lost)
    for W in (375, 1280):
        ctx = b.new_context(viewport={"width": W, "height": 900}); pg = ctx.new_page()
        go(pg, "/privacy", 100)
        pg.evaluate("([a,d,r,w,p,ids]) => { localStorage.clear(); localStorage.setItem(a,'13-17'); localStorage.setItem(d, JSON.stringify([1,2,3,4,5,6,7,8,9,10,11])); localStorage.setItem(r, JSON.stringify({earned: ids})); localStorage.setItem(w, JSON.stringify({ring:'sky', title:'data-sorter'})); localStorage.setItem(p, JSON.stringify({nickname:'Nova', avatar:'owl'})); }", [AGE, DONE, RW, WEAR, PK, OLD_IDS])
        before = pg.evaluate("Object.fromEntries(Object.keys(localStorage).map(k => [k, localStorage.getItem(k)]))")
        go(pg, "/", 500)
        chip = pg.locator("header").first.get_by_role("link", name=re.compile(r"^\d+ XP\."))
        check(f"@{W} old progress: header shows {OLD_XP} XP", chip.count() == 1 and chip.inner_text().strip() == f"{OLD_XP} XP")
        check(f"@{W} old progress: no intro (age answer kept)", pg.get_by_role("heading", name="Learn how AI works").count() == 0)
        go(pg, "/badges", 400)
        try: pg.get_by_text(re.compile(r"\(earned\)")).nth(1).wait_for(state="attached", timeout=15000)
        except Exception: pass
        shelf = pg.locator("body").inner_text()
        check(f"@{W} old progress: badges First step + Unit 1 still earned", "2 of" in shelf and pg.get_by_text(re.compile(r"\(earned\)")).count() >= 2)
        after_ids = json.loads(pg.evaluate(f"localStorage.getItem('{RW}')"))["earned"]
        check(f"@{W} old progress: every saved id kept with its date", all(after_ids.get(k) == v for k, v in OLD_IDS.items()))
        after = pg.evaluate("Object.fromEntries(Object.keys(localStorage).map(k => [k, localStorage.getItem(k)]))")
        check(f"@{W} old progress: lessons done, worn extras and profile unchanged", all(after.get(k) == before[k] for k in (DONE, WEAR, PK)))
        check(f"@{W} only ai-academy: keys used {sorted(after)}", all(k.startswith("ai-academy:") for k in after))
        go(pg, "/me", 400)
        try: pg.get_by_role("heading", level=1, name="Hi, Nova").wait_for(timeout=15000)
        except Exception: pass
        check(f"@{W} old progress: Me page greets Nova", pg.get_by_role("heading", level=1).inner_text() == "Hi, Nova")
        ctx.close()

    # --- C. Intro, header, under-13, privacy: both themes, both sizes (+ screenshots for the report)
    for scheme in ("dark", "light"):
        for W, H in ((375, 812), (1280, 900)):
            t = f"{scheme}@{W}"
            ctx = b.new_context(viewport={"width": W, "height": H}, color_scheme=scheme); pg = ctx.new_page(); errs = []
            pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
            go(pg, "/", 500)
            check(f"{t} tab title '{NAME}'", pg.title() == NAME)
            check(f"{t} intro welcome names the product", f"{NAME} teaches how AI works" in pg.locator("body").inner_text())
            pg.screenshot(path=f"{SHOT}/onboarding-screen1-{t}.png")
            pg.get_by_role("button", name="Start", exact=True).click(); pg.wait_for_timeout(300)
            check(f"{t} age question names the product", f"{NAME} is for people aged 13 and older" in pg.locator("body").inner_text())
            pg.get_by_label("Under 13").check(); pg.get_by_role("button", name=re.compile("Continue", re.I)).click(); pg.wait_for_timeout(400)
            check(f"{t} under-13 screen names the product", f"{NAME} is for people 13 and older, so it's not open to you yet." in pg.locator("body").inner_text())
            pg.screenshot(path=f"{SHOT}/under13-stop-{t}.png")
            check(f"{t} under-13: no old name", not OLD.search(pg.content()))
            go(pg, "/privacy", 300)
            check(f"{t} privacy: title 'Privacy · {NAME}', no old name", pg.title() == f"Privacy · {NAME}" and not OLD.search(pg.content()))
            pg.screenshot(path=f"{SHOT}/privacy-{t}.png", full_page=True)
            pg.evaluate(f"localStorage.setItem('{AGE}','13-17')"); go(pg, "/", 400)
            hd = pg.locator("header").first
            wm = hd.locator("[data-brand-mark]")
            box = wm.bounding_box() or {"width": 0, "height": 0, "x": 0}
            check(f"{t} header: text wordmark '{NAME}' shown ({round(box['width'])}px)", wm.count() == 1 and wm.inner_text() == NAME and box["width"] > 20)
            check(f"{t} header: no old mark image", hd.locator("img").count() == 0)
            check(f"{t} header: home link is named '{NAME}', 44px tall", hd.get_by_role("link", name=NAME, exact=True).count() == 1 and hd.get_by_role("link", name=NAME, exact=True).bounding_box()["height"] >= 44)
            lh = wm.evaluate("e => [e.getBoundingClientRect().height, parseFloat(getComputedStyle(e).fontSize), e.getBoundingClientRect().right]")
            check(f"{t} header: wordmark on one line, inside the screen {lh}", lh[0] <= lh[1] * 1.5 and lh[2] <= W)
            me = hd.get_by_role("link", name="Me", exact=True).bounding_box()
            check(f"{t} header: wordmark does not touch the chips or Me", box["x"] + box["width"] < min(me["x"], *[c["x"] for c in [l.bounding_box() for l in hd.get_by_role("link", name=re.compile(r"XP\.|streak", re.I)).all()] if c]))
            w = pg.evaluate("[document.documentElement.scrollWidth, window.innerWidth]"); check(f"{t} no sideways scroll {w}", w[0] <= w[1])
            pg.screenshot(path=f"{SHOT}/header-{t}.png", clip={"x": 0, "y": 0, "width": W, "height": 120})
            icon = pg.evaluate("[...document.querySelectorAll('link[rel~=icon]')].map(l => l.getAttribute('href'))")
            apple = pg.evaluate("[...document.querySelectorAll('link[rel=apple-touch-icon]')].map(l => l.getAttribute('href'))")
            check(f"{t} site icon is still the logo file {icon}, apple-touch PNG {apple}", any(h.startswith("/brand/logo-mark.svg") for h in icon) and any(h.startswith("/brand/apple-touch-icon.png") for h in apple))
            check(f"{t} saved keys still ai-academy:", pg.evaluate("Object.keys(localStorage).every(k => k.startsWith('ai-academy:'))"))
            check(f"{t} no console errors {errs[:2]}", not errs)
            ctx.close()
    b.close()
print(f"\n{sum(res)}/{len(res)} passed"); sys.exit(0 if all(res) else 1)

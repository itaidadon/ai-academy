# Brief #20: fidelity pass. Both themes, 375 and 1280.
import os as _os  # paths: the repo this file sits in (REPO), screenshots in QA_SHOTS, Chrome in CHROME
REPO = _os.environ.get("REPO", _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))))
SHOTS_DIR = _os.environ.get("QA_SHOTS", "/tmp/qa-shots")
for _d in ("", "units", "locks", "polish", "vault"): _os.makedirs(_os.path.join(SHOTS_DIR, _d), exist_ok=True)
CHROME = _os.environ.get("CHROME", "/usr/bin/google-chrome")
import json, re
from playwright.sync_api import sync_playwright
B = __import__("os").environ.get("BASE", "http://localhost:8788")
L = {l["order"]: l for l in json.load(open(REPO + "/lib/lessons.generated.json"))}
res = []
def check(n, c): res.append((n, bool(c))); print(("PASS " if c else "FAIL ") + n)
RATIO = """(el) => { const p = (c) => c.match(/[\\d.]+/g).slice(0,3).map(Number); const lum = (c) => { const v = p(c).map(x => x/255).map(x => x <= 0.03928 ? x/12.92 : ((x+0.055)/1.055)**2.4); return 0.2126*v[0]+0.7152*v[1]+0.0722*v[2]; };
  let bg = el; while (bg && getComputedStyle(bg).backgroundColor.match(/rgba\\(0, 0, 0, 0\\)|transparent/)) bg = bg.parentElement;
  const a = lum(getComputedStyle(el).color), b = lum(getComputedStyle(bg || document.body).backgroundColor); return (Math.max(a,b)+0.05)/(Math.min(a,b)+0.05); }"""
SEED = "localStorage.setItem('ai-academy:age-range:v1','25+');localStorage.setItem('ai-academy:lessons-done:v1','[1,2,3,4]');localStorage.setItem('ai-academy:rewards:v1', JSON.stringify({earned:{'lesson:1':'2026-11-30','badge:first-step':'2026-11-30'}, streak:{count:3,best:3,lastDay:'2026-12-01',lastAt:Date.parse('2026-12-01T20:00:00Z'),freezes:1,freezeWeek:'2026-11-30'}}))"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    for scheme in ["dark", "light"]:
        for W, H in [(375, 812), (1280, 900)]:
            for motion in ["no-preference", "reduce"]:
                t = f"@{W} {scheme} motion={motion}"
                ctx = b.new_context(viewport={"width": W, "height": H}, color_scheme=scheme, reduced_motion=motion); pg = ctx.new_page(); errs = []
                pg.on("pageerror", lambda e: errs.append(str(e)))
                pg.clock.set_fixed_time("2026-12-02T18:00:00Z")
                pg.goto(B + "/privacy"); pg.evaluate(SEED)
                pg.goto(B + "/"); pg.wait_for_timeout(500)
                hl = pg.locator(".ls-hl")
                check(f"{t} home: 'trying it.' on the gold pill, AA+ ({hl.evaluate(RATIO):.1f}:1)", hl.inner_text().strip() == "trying it." and hl.evaluate(RATIO) >= 4.5)
                prev = pg.locator("section[aria-labelledby=lab-title] figure")
                check(f"{t} lab card: poll preview, drawn buttons hidden from screen readers", "Would you rather: pizza or tacos?" in prev.inner_text() and prev.locator("[aria-hidden=true]").count() == 1 and prev.get_by_role("button").count() == 0)
                sc = pg.locator("header").get_by_role("link", name=re.compile(r"^\d+ day streak"))
                xs = pg.locator("header").get_by_role("link", name=re.compile(r"^\d+ XP\."))
                glow = sc.evaluate("e => getComputedStyle(e).boxShadow")
                check(f"{t} chips: glow/shadow on streak and XP, two-tone flame", "rgb" in glow and "rgb" in xs.evaluate("e => getComputedStyle(e).boxShadow") and sc.locator("svg path").count() == 2)
                pg.goto(B + "/badges"); pg.wait_for_timeout(700)
                rings = pg.locator("#main ul").first
                check(f"{t} badges: XP, Badge progress and 'Streak glow · 3 days' rings with words", all(x in rings.inner_text() for x in ["XP", "Badge progress", "Streak glow · 3 days", "1/"]) and rings.locator(".ring-fill").count() == 3)
                anim = pg.locator(".ring-fill").first.evaluate("e => getComputedStyle(e).animationName")
                check(f"{t} rings: fill animates once, none with reduced motion ({anim})", (anim == "none") == (motion == "reduce"))
                shelf = pg.locator("li", has=pg.locator(".sr-only", has_text="(earned)"))
                check(f"{t} earned medallion: flame + sparkle, gold glow; gray keeps the lock", shelf.first.locator("svg").count() == 2 and "rgb" in shelf.first.locator("span[aria-hidden=true]").first.evaluate("e => getComputedStyle(e).boxShadow") and pg.locator("li", has=pg.locator(".sr-only", has_text="(not earned yet)")).first.locator("svg.lucide-lock").count() == 1)
                pg.goto(B + "/course"); pg.wait_for_timeout(700)
                here = pg.get_by_text("YOU ARE HERE", exact=True)
                check(f"{t} map: YOU ARE HERE pill, grid background", here.count() == 1 and "linear-gradient" in pg.locator(".ls-mapgrid").evaluate("e => getComputedStyle(e).backgroundImage"))
                f = pg.locator("ol > li > svg path").first.evaluate("e => getComputedStyle(e).filter")
                check(f"{t} map: done path glows in dark only ({f[:40]})", ("0px" in f or f == "none") == (scheme == "light") or (scheme == "dark" and "6px" in f))
                check(f"{t} map: 'x of y done' pill on unit headers", pg.locator("section[data-unit] span.rounded-pill", has_text=re.compile(r"\d+ of \d+ done")).count() >= 1)
                pg.goto(B + f"/lessons/{L[5]['slug']}"); pg.wait_for_timeout(500)
                pill = pg.locator("article > header span.bg-highlight")
                check(f"{t} lesson: gold 'UNIT 1 · 1.5' pill (AA+) and '+10 XP' chip", "UNIT 1 · 1.5" in pill.inner_text() and pill.evaluate(RATIO) >= 4.5 and pg.locator("article > header").get_by_text("+10 XP").count() == 1)
                pg.goto(B + "/builds"); pg.wait_for_timeout(500)
                check(f"{t} My builds: poll preview in unit 4 card", "Would you rather: pizza or tacos?" in pg.locator("section[aria-labelledby=build-4-title]").inner_text())
                check(f"{t} no sideways scroll on My builds", pg.evaluate("document.documentElement.scrollWidth <= window.innerWidth"))
                check(f"{t} no page errors {errs}", not errs)
                ctx.close()
    print(f"{sum(c for _, c in res)}/{len(res)} passed")

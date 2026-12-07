# QA fixes on the redesign (Lead, after QA of 01708ea): contrast of widget numbers in light, 44px Go deeper,
# Train & Test "Not quite", honest home lab card, About minutes.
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
JS_RATIO = """(el) => { const p = (c) => c.match(/[\\d.]+/g).slice(0,3).map(Number); const lum = (c) => { const v = p(c).map(x => x/255).map(x => x <= 0.03928 ? x/12.92 : ((x+0.055)/1.055)**2.4); return 0.2126*v[0]+0.7152*v[1]+0.0722*v[2]; };
  let bg = el; while (bg && getComputedStyle(bg).backgroundColor.match(/rgba\\(0, 0, 0, 0\\)|transparent/)) bg = bg.parentElement;
  const a = lum(getComputedStyle(el).color), b = lum(getComputedStyle(bg || document.body).backgroundColor); return (Math.max(a,b)+0.05)/(Math.min(a,b)+0.05); }"""
def find_lesson(kind):
    return next(n for n in sorted(L) if any(w.get("kind") == kind for w in L[n]["widgets"]))
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    for scheme in ["light", "dark"]:
        for W, H in [(375, 812), (1280, 900)]:
            t = f"@{W} {scheme}"
            ctx = b.new_context(viewport={"width": W, "height": H}, color_scheme=scheme); pg = ctx.new_page(); errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.goto(B + "/privacy"); pg.evaluate("localStorage.setItem('ai-academy:age-range:v1','25+')")
            # 5. Home lab card, brand-new learner: honest
            pg.goto(B + "/"); pg.wait_for_timeout(400)
            lab = pg.locator("section[aria-labelledby=lab-title]")
            check(f"{t} new learner: 'Unlocks after 2.1 and 2.4', 'Preview the lab' -> /lab/build-with-chatgpt", "Unlocks after 2.1 and 2.4" in lab.inner_text() and lab.get_by_role("link", name=re.compile("^Preview the lab")).get_attribute("href") == "/lab/build-with-chatgpt")
            pg.evaluate("localStorage.setItem('ai-academy:lessons-done:v1', JSON.stringify([1,4,6,9,12]))"); pg.goto(B + "/"); pg.wait_for_timeout(400)
            check(f"{t} 6.1 open: 'Open the lab', no unlock line", lab.get_by_role("link", name=re.compile("^Open the lab")).count() == 1 and "Unlocks after" not in lab.inner_text())
            pg.evaluate("localStorage.setItem('ai-academy:lessons-done:v1', JSON.stringify([1,4,6,9]))"); pg.goto(B + "/"); pg.wait_for_timeout(400)
            check(f"{t} only 2.4 missing: 'Unlocks after 2.4'", re.search(r"Unlocks after 2\.4\b", lab.inner_text()) and "2.1" not in lab.inner_text().split("Unlocks after")[1].split("\n")[0])
            # 3. Go deeper header 44px+ (lesson 1.1)
            pg.goto(B + f"/lessons/{L[1]['slug']}"); pg.wait_for_timeout(400)
            h = pg.locator("summary", has_text="Go deeper").first.bounding_box()["height"]
            check(f"{t} Go deeper header 44px+ ({h:.0f})", h >= 44)
            # 2. Tester 'Block at' number and slider number: 4.5:1+
            pg.evaluate("localStorage.setItem('ai-academy:lessons-done:v1', JSON.stringify(Array.from({length: 20}, (_, i) => i + 1)))")
            pg.goto(B + f"/lessons/{L[14]['slug']}"); pg.wait_for_timeout(500)
            el = pg.locator("text=Block at:").first.locator("span.tabular-nums")
            r = el.evaluate(JS_RATIO)
            check(f"{t} tester 'Block at' number contrast {r:.2f}:1 >= 4.5", r >= 4.5)
            ts = find_lesson("thresholdSlider"); pg.goto(B + f"/lessons/{L[ts]['slug']}"); pg.wait_for_timeout(500)
            nums = pg.locator("[aria-labelledby] span.tabular-nums.text-brand-ink")
            rs = [x.evaluate(JS_RATIO) for x in nums.all()] or [0]
            check(f"{t} slider numbers contrast min {min(rs):.2f}:1 >= 4.5", min(rs) >= 4.5)
            # 4. Train & Test: 'Not quite: it's ...'
            pg.goto(B + f"/lessons/{L[2]['slug']}"); pg.wait_for_timeout(500)
            # Right labels (the answer key): the green apple is still a miss, and says "Not quite: it's …".
            # (#23: with wrong labels there is no grading at all, so this uses the answer key.)
            pg.get_by_role("button", name="Label the rest for me").first.click()
            pg.get_by_role("button", name=re.compile("^Train")).first.click(); pg.wait_for_timeout(300)
            body = pg.locator("main").inner_text()
            check(f"{t} Train & Test misses say 'Not quite: it's …', never 'Wrong:'", "Not quite: it's" in body and "Wrong:" not in body)
            # About minutes
            pg.goto(B + "/about"); pg.wait_for_timeout(300)
            check(f"{t} /about: 'about 6 to 8 minutes'", "about 6 to 8 minutes" in pg.locator("main").inner_text())
            check(f"{t} no page errors {errs}", not errs)
            ctx.close()
    print(f"{sum(c for _, c in res)}/{len(res)} passed")

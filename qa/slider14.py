# Itai, Dec 2 11:53: lesson 1.4 spam-score slider: legend, one colour per kind, column headers, prompt copy.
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
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    for scheme in ["dark", "light"]:
        for W, H in [(375, 812), (1280, 900)]:
            t = f"@{W} {scheme}"
            ctx = b.new_context(viewport={"width": W, "height": H}, color_scheme=scheme); pg = ctx.new_page(); errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.goto(B + "/privacy"); pg.evaluate("localStorage.setItem('ai-academy:age-range:v1','25+'); localStorage.setItem('ai-academy:lessons-done:v1','[1,2,3]')")
            pg.goto(B + f"/lessons/{L[4]['slug']}"); pg.wait_for_timeout(500)
            sec = pg.locator("section", has=pg.locator("input[type=range]")).first
            txt = sec.inner_text()
            check(f"{t} prompt names the two counters (draft 04 wording), no 'red counters'", 'Can you get both counters, "Real messages blocked" and "Scams that got through", to zero?' in txt and "red counters" not in pg.locator("main").inner_text())
            legend = sec.locator("p", has_text=re.compile(r"Real message\s*Scam")).first
            check(f"{t} legend: 'Real message' and 'Scam' with dots", legend.is_visible() and "Scam" in legend.inner_text() and legend.locator("span[aria-hidden=true]").count() == 2)
            dot_real = legend.locator("span[aria-hidden=true]").nth(0).evaluate("e => getComputedStyle(e).backgroundColor")
            dot_scam = legend.locator("span[aria-hidden=true]").nth(1).evaluate("e => getComputedStyle(e).backgroundColor")
            strip_real = sec.locator("div[aria-hidden=true] span.bg-success").first.evaluate("e => getComputedStyle(e).backgroundColor")
            tag_real = sec.locator("td span.rounded-pill").filter(has_text=re.compile(r"^Real$")).first
            tag_scam = sec.locator("td span.rounded-pill").filter(has_text=re.compile(r"^Scam$")).first
            check(f"{t} one colour per kind: real tag = real dot ({dot_real}), scam tag = scam dot", tag_real.evaluate("e => getComputedStyle(e).color") == dot_real == strip_real and tag_scam.evaluate("e => getComputedStyle(e).color") == dot_scam)
            fg = pg.evaluate("getComputedStyle(document.body).color")
            check(f"{t} 'Correct' counter is neutral (not green)", sec.get_by_text("Correct", exact=True).locator("xpath=..").locator("div").first.evaluate("e => getComputedStyle(e).color") == fg)
            # Make mistakes: slide to each end; the mistake marks must be gold with a warning icon, never purple or green.
            sl = sec.locator("input[type=range]").first
            gold = pg.evaluate("(() => {const d=document.createElement('div');d.className='text-gold';document.body.append(d);const c=getComputedStyle(d).color;d.remove();return c})()")
            for key in ["Home", "End"]:
                sl.focus(); pg.keyboard.press(key); pg.wait_for_timeout(150)
                tags = sec.locator("td span.rounded-pill").filter(has_text=re.compile(r"^(False alarm|Missed)$"))
                rows = sec.locator("tbody tr").filter(has=tags)
                ok = tags.count() > 0 and all(x.evaluate("e => getComputedStyle(e).color") == gold and x.locator("svg").count() == 1 for x in tags.all())
                ok_rows = all(r.locator("td").first.evaluate("e => getComputedStyle(e).borderTopColor") == gold for r in rows.all())
                check(f"{t} {key}: {tags.count()} mistake tags gold with an icon, their rows gold-bordered", ok and ok_rows)
                check(f"{t} {key}: mistake tag contrast AA ({tags.first.evaluate(RATIO):.1f})", tags.first.evaluate(RATIO) >= 4.5)
                purple = sec.evaluate("s => [...s.querySelectorAll('.bg-retry,.border-retry,.text-retry,.bg-retry-soft,.text-success,.border-success')].filter(e => !e.closest('div[aria-hidden=true]') && !/^(Real|Scam)$/.test(e.innerText.trim()) && !e.closest('p')?.innerText.match(/Real message/)).map(e => e.className.slice(0,60))")
                check(f"{t} {key}: green/purple only for real and scam {purple}", not purple)
            check(f"{t} tag contrast AA (real {tag_real.evaluate(RATIO):.1f}, scam {tag_scam.evaluate(RATIO):.1f})", tag_real.evaluate(RATIO) >= 4.5 and tag_scam.evaluate(RATIO) >= 4.5)
            tables = sec.locator("table")
            check(f"{t} Inbox and Blocked are tables with 'Message' and 'Spam score' column headers", tables.count() >= 1 and all([h.strip() for h in tb.locator("thead th").all_inner_texts()] == ["Message", "Spam score"] for tb in tables.all()) and all(tb.locator("th[scope=col]").count() == 2 for tb in tables.all()))
            check(f"{t} each row pairs a message with its score", all(r.locator("td").count() == 2 and re.fullmatch(r"\d+", r.locator("td").nth(1).inner_text().strip()) for r in tables.first.locator("tbody tr").all()))
            check(f"{t} no sideways scroll", pg.evaluate("document.documentElement.scrollWidth <= window.innerWidth"))
            check(f"{t} no page errors {errs}", not errs)
            ctx.close()
    print(f"{sum(c for _, c in res)}/{len(res)} passed")

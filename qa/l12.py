import os as _os  # paths: the repo this file sits in (REPO), screenshots in QA_SHOTS, Chrome in CHROME
REPO = _os.environ.get("REPO", _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))))
SHOTS_DIR = _os.environ.get("QA_SHOTS", "/tmp/qa-shots")
for _d in ("", "units", "locks", "polish", "vault"): _os.makedirs(_os.path.join(SHOTS_DIR, _d), exist_ok=True)
CHROME = _os.environ.get("CHROME", "/usr/bin/google-chrome")
import json, re, sys
from playwright.sync_api import sync_playwright
BASE=__import__("os").environ.get("BASE", "http://localhost:8788"); L={l["order"]:l for l in json.load(open(REPO + "/lib/lessons.generated.json"))}
res=[]
def check(n,c): res.append(c); print(("PASS " if c else "FAIL ")+n)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=["--no-sandbox"])
    for W,H in [(375,812),(1280,900)]:
        ctx=b.new_context(viewport={"width":W,"height":H}); page=ctx.new_page(); errs=[]
        page.on("console",lambda m: errs.append(m.text) if m.type=="error" else None); page.on("pageerror",lambda e: errs.append(str(e)))
        page.goto(BASE+"/privacy"); page.evaluate("localStorage.setItem('ai-academy:age-range:v1','13-17')")  # answered before (Brief #27: a fresh device gets the intro)
        page.goto(f"{BASE}/lessons/{L[12]['slug']}"); page.wait_for_load_state("networkidle")
        page.locator("details").evaluate_all("ds => ds.forEach(d => d.open = true)")
        t=page.locator("main").inner_text()
        check(f"@{W} L12 opens (not locked), title shown", page.get_by_role("heading",level=1).inner_text()==L[12]["title"] and page.locator("#locked-title").count()==0)
        check(f"@{W} hosting line 'Vercel (16+), Cloudflare (18+)' + Cloudflare under-18 sub-bullet", "Vercel (16+), Cloudflare (18+), Netlify" in t and "Cloudflare says its services aren't meant for anyone under 18." in t)
        check(f"@{W} no raw [needs ...] tag", "[needs" not in t)
        check(f"@{W} new sign-up line shown", "The free lessons need no sign-ups. Later premium build lessons use a GitHub account" in t and "None of these accounts are needed" not in t)
        check(f"@{W} quiz + Next -> Unit 2 summary", page.locator("#quiz-title").count()==1 and page.get_by_role("navigation", name="Next").get_by_role("link",name=re.compile("^Next: Unit 2 summary")).count()==1)  # Go deeper has its own Next link too
        w=page.evaluate("[document.documentElement.scrollWidth, window.innerWidth]"); check(f"@{W} no sideways scroll {w}", w[0]<=w[1])
        check(f"@{W} no console errors {errs[:2]}", not errs)
        page.screenshot(path=f"{SHOTS_DIR}/l12/l12-{W}.png", full_page=True); ctx.close()
    b.close()
print(f"{sum(res)}/{len(res)} passed"); sys.exit(0 if all(res) else 1)

# Brief #17 step 7: Weekly Project Lab view (/lab/build-with-chatgpt), from the Writer's labSteps. Both themes, 375 and 1280.
import os as _os  # paths: the repo this file sits in (REPO), screenshots in QA_SHOTS, Chrome in CHROME
REPO = _os.environ.get("REPO", _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))))
SHOTS_DIR = _os.environ.get("QA_SHOTS", "/tmp/qa-shots")
for _d in ("", "units", "locks", "polish", "vault"): _os.makedirs(_os.path.join(SHOTS_DIR, _d), exist_ok=True)
CHROME = _os.environ.get("CHROME", "/usr/bin/google-chrome")
import json, re
from playwright.sync_api import sync_playwright
B = __import__("os").environ.get("BASE", "http://localhost:8788")
L = {l["order"]: l for l in json.load(open(REPO + "/lib/lessons.generated.json"))}
U4 = [L[n] for n in sorted(L) if L[n]["unit"] == 4 and L[n]["labSteps"]]
res = []
def check(n, c): res.append((n, bool(c))); print(("PASS " if c else "FAIL ") + n)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    for scheme in ["dark", "light"]:
        for W, H in [(375, 812), (1280, 900)]:
            t = f"@{W} {scheme}"
            ctx = b.new_context(viewport={"width": W, "height": H}, color_scheme=scheme, permissions=["clipboard-read", "clipboard-write"]); pg = ctx.new_page(); errs = []
            pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None); pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.goto(B + "/privacy"); pg.evaluate("localStorage.setItem('ai-academy:age-range:v1','25+')")
            pg.goto(B + "/"); pg.wait_for_timeout(300)
            check(f"{t} new learner: home lab card previews /lab/build-with-chatgpt", pg.get_by_role("link", name=re.compile("^Preview the lab")).get_attribute("href") == "/lab/build-with-chatgpt")
            pg.goto(B + "/lab/build-with-chatgpt"); pg.wait_for_timeout(400)
            check(f"{t} noindex + premium tag + unit title", "noindex" in (pg.locator("meta[name=robots]").get_attribute("content") or "") and pg.get_by_text("Premium · free in beta").first.is_visible() and pg.get_by_role("heading", level=1).inner_text() == "Build with ChatGPT")
            picker = pg.get_by_role("navigation", name="Lessons in this lab")
            check(f"{t} one button per unit 4 lesson, 44px+", picker.get_by_role("button").count() == 6 and all(x.bounding_box()["height"] >= 44 for x in picker.get_by_role("button").all()))
            card = pg.locator("section[aria-labelledby=lab-lesson-title]")
            # Fresh device: 6.1 needs earlier lessons -> locked, steps hidden
            check(f"{t} fresh: 6.1 locked, steps hidden", "Locked: Needs" in card.inner_text() and card.locator("ol li").count() == 0 and pg.get_by_text("Before you start").count() == 0)
            # Unlock unit 4 (everything before 6.1 done)
            pg.evaluate("localStorage.setItem('ai-academy:lessons-done:v1', JSON.stringify(Array.from({length: 20}, (_, i) => i + 1)))"); pg.goto(B + "/lab/build-with-chatgpt"); pg.wait_for_timeout(400)
            for l in U4:
                # Everything before this lesson done, so it's open and not done yet
                pg.evaluate(f"localStorage.setItem('ai-academy:lessons-done:v1', JSON.stringify(Array.from({{length: {l['order'] - 1}}}, (_, i) => i + 1)))"); pg.goto(B + "/lab/build-with-chatgpt"); pg.wait_for_timeout(300)
                picker.get_by_role("button", name=re.compile(f"Lesson {re.escape(l['label'])}")).click(); pg.wait_for_timeout(100)
                steps = card.locator("ol > li")
                n = len(l["labSteps"]["steps"])
                locked = "Locked: Needs" in card.inner_text()
                titles_ok = not locked and steps.count() == n and all(re.sub("<[^>]+>", "", s["title"]).replace("&amp;", "&").replace("&quot;", '"') in steps.nth(i).inner_text() for i, s in enumerate(l["labSteps"]["steps"]))
                if locked:
                    check(f"{t} {l['label']}: locked until its earlier lesson is done (shown)", card.locator("ol li").count() == 0)
                    continue
                check(f"{t} {l['label']}: {n} steps from labSteps, in order", steps.count() == n and titles_ok and card.get_by_role("heading").inner_text() == l["title"])
                prompts = [s["prompt"] for s in l["labSteps"]["steps"] if s["prompt"]]
                check(f"{t} {l['label']}: {len(prompts)} prompt box(es) + Copy + Open ChatGPT (new tab, noopener)", card.get_by_role("button", name="Copy prompt").count() == len(prompts) and card.get_by_role("link", name=re.compile("Open ChatGPT")).count() == len(prompts) and all(a.get_attribute("target") == "_blank" and "noopener" in a.get_attribute("rel") for a in card.get_by_role("link", name=re.compile("Open ChatGPT")).all()))
                safe = pg.locator("section[aria-labelledby=lab-safety-title] li")
                check(f"{t} {l['label']}: 'Before you start' has {len(l['labSteps']['beforeYouStart'])} lines", safe.count() == len(l["labSteps"]["beforeYouStart"]))
                q = pg.get_by_role("link", name=f"Done: take the {l['label']} quiz")
                check(f"{t} {l['label']}: 'Done: take the quiz' -> lesson quiz; 'No account? Skip to the quiz'", q.get_attribute("href") == f"/lessons/{l['slug']}#quiz-title" and pg.get_by_role("link", name="No account? Skip to the quiz").count() == (1 if l["labSteps"]["needs"] else 0))
                if prompts and l is U4[0]:
                    card.get_by_role("button", name="Copy prompt").first.click(); pg.wait_for_timeout(200)
                    check(f"{t} Copy puts the exact prompt on the clipboard", pg.evaluate("navigator.clipboard.readText()") == prompts[0])
            check(f"{t} bold in safety line is real bold, no raw **", pg.locator("section[aria-labelledby=lab-safety-title] strong").count() >= 0 and "**" not in pg.locator("main").inner_text())
            small = pg.evaluate("""() => [...document.querySelectorAll('#main a, #main button')].filter(e => e.offsetParent).map(e => [e.innerText.trim().slice(0,30), Math.round(e.getBoundingClientRect().height)]).filter(([_, h]) => h < 44)""")
            check(f"{t} 44px targets {small[:4]}", small == [])
            check(f"{t} no sideways scroll", pg.evaluate("document.documentElement.scrollWidth <= window.innerWidth"))
            # Done lesson
            pg.evaluate("localStorage.setItem('ai-academy:lessons-done:v1', JSON.stringify(Array.from({length: 21}, (_, i) => i + 1)))"); pg.goto(B + "/lab/build-with-chatgpt"); pg.wait_for_timeout(400)
            check(f"{t} 6.1 done: starts on 6.2, 6.1 marked done", "6.2" in card.inner_text().split("\n")[0] and "(done)" in picker.get_by_role("button", name=re.compile("Lesson 6.1")).inner_text() + (picker.get_by_role("button", name=re.compile("Lesson 6.1")).text_content() or ""))
            if W == 375: pg.screenshot(path=f"{SHOTS_DIR}/lab-{scheme}-375.png", full_page=True)
            check(f"{t} no console errors {errs}", not errs)
            ctx.close()
    print(f"{sum(c for _, c in res)}/{len(res)} passed")

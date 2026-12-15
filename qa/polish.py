import os as _os  # paths: the repo this file sits in (REPO), screenshots in QA_SHOTS, Chrome in CHROME
REPO = _os.environ.get("REPO", _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))))
SHOTS_DIR = _os.environ.get("QA_SHOTS", "/tmp/qa-shots")
for _d in ("", "units", "locks", "polish", "vault"): _os.makedirs(_os.path.join(SHOTS_DIR, _d), exist_ok=True)
CHROME = _os.environ.get("CHROME", "/usr/bin/google-chrome")
import json, re, sys
from playwright.sync_api import sync_playwright, expect
BASE = __import__("os").environ.get("BASE", "http://localhost:8788")
L = {l["order"]: l for l in json.load(open(REPO + "/lib/lessons.generated.json"))}
SHOTS = SHOTS_DIR + "/polish"
results = []
def check(name, cond):
    results.append((name, bool(cond))); print(("PASS " if cond else "FAIL ") + name)

def options_order(page):
    qs = page.locator("section[aria-labelledby=quiz-title] [role=group][aria-label='Answer options']")
    return [qs.nth(i).get_by_role("button").all_inner_texts() for i in range(qs.count())]

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    for W, H in [(375, 812), (1280, 900)]:
        tag = f"@{W}"
        ctx = b.new_context(viewport={"width": W, "height": H})
        page = ctx.new_page()
        errors = []
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(BASE + "/privacy"); page.evaluate("localStorage.setItem('ai-academy:age-range:v1','13-17')")  # Brief #27: a fresh device gets the intro
        page.goto(BASE + "/"); page.wait_for_load_state("networkidle")
        # Footer age label on one line
        age = page.locator("footer span.whitespace-nowrap")
        bx = age.bounding_box(); lh = float(age.evaluate("e => parseFloat(getComputedStyle(e).lineHeight)"))
        check(f"{tag} footer: 'Age: 13 to 17' on one line (h={bx['height']:.0f}, lh={lh:.0f})", age.inner_text() == "Age: 13 to 17" and bx["height"] < lh * 1.5)
        if W == 375: page.locator("footer").screenshot(path=f"{SHOTS}/footer-375.png")
        # Shuffle: correct answer not always first, order changes across loads
        firsts_correct, total, orders = 0, 0, set()
        for n in [1, 2, 4, 5, 6, 8, 12]:
            for load in range(3):
                page.goto(f"{BASE}/lessons/{L[n]['slug']}"); page.wait_for_load_state("networkidle")
                shown = options_order(page)
                choice_qs = [q for q in L[n]["quiz"] if q["type"] == "choice"]
                for q, opts in zip(choice_qs, shown):
                    corr = next(o["text"] for o in q["options"] if o["correct"])
                    total += 1; firsts_correct += opts[0] == corr
                    check(f"{tag} L{n} same options shown", sorted(opts) == sorted(o["text"] for o in q["options"]))
                orders.add(json.dumps(shown) + str(n))
        check(f"{tag} shuffle: correct option first in {firsts_correct}/{total} (not always)", firsts_correct < total)
        check(f"{tag} shuffle: order differs between loads", len(orders) > 7)
        # Scoring still works, keyboard order = shown order, Reset reshuffles
        n = 2
        page.goto(f"{BASE}/lessons/{L[n]['slug']}"); page.wait_for_load_state("networkidle")
        quiz = page.locator("section[aria-labelledby=quiz-title]")
        _rq = quiz.get_by_role("button", name="Try the quiz again"); _rq.count() and _rq.click()  # Brief #26: done lessons open in review
        items = quiz.locator("ol > li")
        q0 = L[n]["quiz"][0]; li = items.nth(0)
        shown = li.get_by_role("button").all_inner_texts()
        li.get_by_role("button").first.focus()
        tabbed = [page.evaluate("document.activeElement.innerText")]
        for _ in range(len(shown) - 1):
            page.keyboard.press("Tab"); tabbed.append(page.evaluate("document.activeElement.innerText"))
        check(f"{tag} keyboard order follows shown order", tabbed == shown)
        wrong = next(o for o in q0["options"] if not o["correct"])
        li.get_by_role("button", name=wrong["text"], exact=True).click()
        check(f"{tag} wrong pick: 'Not quite' + its own why", li.get_by_text("Not quite.").is_visible() and li.get_by_text(wrong["why"]).is_visible())
        for i, q in enumerate(L[n]["quiz"]):
            li = items.nth(i)
            if q["type"] == "choice":
                o = next(o for o in q["options"] if o["correct"])
                li.get_by_role("button", name=o["text"], exact=True).click()
                check(f"{tag} Q{i+1} right pick: 'Right.' + its own why", li.get_by_text("Right.", exact=True).is_visible() and li.get_by_text(o["why"]).is_visible())
            else:
                li.get_by_label("Your answer").fill(q["answers"][0]); li.get_by_role("button", name="Check").click()
        check(f"{tag} scoring: 3/3 and lesson complete", quiz.get_by_text("3/3 right").is_visible() and quiz.get_by_text("lesson complete").is_visible())
        check(f"{tag} completion saved", 2 in json.loads(page.evaluate("localStorage.getItem('ai-academy:lessons-done:v1')") or "[]"))
        check(f"{tag} lesson-end sheet opened", page.locator("dialog[open]").count() == 1)
        page.keyboard.press("Escape"); page.wait_for_timeout(150)
        resets = set()
        for _ in range(4):
            quiz.get_by_role("button", name="Reset quiz").click() if quiz.get_by_role("button", name="Reset quiz").count() else None
            resets.add(json.dumps(options_order(page)))
            items.nth(0).get_by_role("button").first.click()
        check(f"{tag} Reset quiz gives fresh orders ({len(resets)} seen)", len(resets) > 1)
        # L8: widget at the marker only
        page.goto(f"{BASE}/lessons/{L[8]['slug']}"); page.wait_for_load_state("networkidle")
        sliders = page.locator("[role=slider], input[type=range]")
        check(f"{tag} L8: exactly one slider on the page", sliders.count() == 1)
        order = page.evaluate("""() => {
          const s = document.querySelector('[role=slider], input[type=range]');
          const all = [...document.querySelectorAll('p')];
          const a = all.find(p => p.innerText.startsWith('Time to test the night-light'));
          const b = all.find(p => p.innerText.startsWith('If you tried every line'));
          const pos = (x, y) => !!(x.compareDocumentPosition(y) & Node.DOCUMENT_POSITION_FOLLOWING);
          const box = document.querySelector('section[aria-labelledby=breaks-title]');
          return { found: !!(a && b && s), afterIntro: a && pos(a, s), beforeAnswer: b && pos(s, b), inBreaks: box?.contains(s) };
        }""")
        check(f"{tag} L8: slider right after 'Time to test the night-light' and before the answer {order}", order["found"] and order["afterIntro"] and order["beforeAnswer"] and order["inBreaks"])
        w = page.evaluate("[document.documentElement.scrollWidth, window.innerWidth]")
        check(f"{tag} L8: no sideways scroll {w}", w[0] <= w[1])
        if W == 375:
            page.locator("section[aria-labelledby=breaks-title]").screenshot(path=f"{SHOTS}/l8-breaks-375.png")
        else:
            page.locator("section[aria-labelledby=breaks-title]").screenshot(path=f"{SHOTS}/l8-breaks-1280.png")
        # Privacy wording
        page.goto(BASE + "/privacy"); page.wait_for_load_state("networkidle")
        txt = page.locator("main").inner_text()
        check(f"{tag} privacy: 'It is not sent to us, and we can't see it.'", "It is not sent to us, and we can\u2019t see it." in txt or "It is not sent to us, and we can't see it." in txt)
        check(f"{tag} privacy: no 'see them'", "see them" not in txt)
        # Footer: no line ends with a stray separator
        lines = page.evaluate("""() => { const f = document.querySelector('footer .footer-meta'); const r = document.createRange(); const out = {};
          const walk = (n) => { if (n.nodeType === 3) { for (let i = 0; i < n.length; i++) { r.setStart(n, i); r.setEnd(n, i + 1); const b = r.getBoundingClientRect(); if (!b.width) continue; const ch = n.data[i]; const st = getComputedStyle(n.parentElement); if (st.display === 'none' || n.parentElement.closest('.sr-only')) continue; const y = Math.round(b.top); (out[y] ??= []).push(ch); } } else n.childNodes.forEach(walk); };
          walk(f); return Object.keys(out).sort((a,b)=>a-b).map(k => out[k].join('').trim()); }""")
        check(f"{tag} footer lines don't end or start with '·' {lines}", all(l and not l.endswith("·") and not l.startswith("·") for l in lines))
        check(f"{tag} footer: {'2 lines' if W == 375 else '1 line'} {len(lines)}", len(lines) == (2 if W == 375 else 1))
        check(f"{tag} no console errors {errors[:3]}", not errors)
        ctx.close()
    # No JavaScript: quiz options visible in their normal order
    ctx = b.new_context(viewport={"width": 375, "height": 812}, java_script_enabled=False)
    page = ctx.new_page()
    page.goto(f"{BASE}/lessons/{L[1]['slug']}"); page.wait_for_load_state("load")
    groups = page.locator(".quiz-options")
    vis = [groups.nth(i).evaluate("e => getComputedStyle(e).visibility") for i in range(groups.count())]
    check(f"no-JS: quiz options visible {vis}", groups.count() > 0 and all(v == "visible" for v in vis))
    q0 = next(q for q in L[1]["quiz"] if q["type"] == "choice")
    check("no-JS: options in their normal order", groups.first.locator("button").all_inner_texts() == [o["text"] for o in q0["options"]])
    page.locator("section[aria-labelledby=quiz-title]").screenshot(path=f"{SHOTS}/quiz-nojs-375.png")
    ctx.close()
    b.close()
fails = [n for n, ok in results if not ok]
print(f"\n{len(results) - len(fails)}/{len(results)} passed")
sys.exit(1 if fails else 0)

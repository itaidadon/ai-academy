# Brief #22: illustrated drag-and-drop Try it (tap, keyboard, mouse drag, touch tap), icons, plus 1.4 fixes.
import os as _os  # paths: the repo this file sits in (REPO), screenshots in QA_SHOTS, Chrome in CHROME
REPO = _os.environ.get("REPO", _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))))
SHOTS_DIR = _os.environ.get("QA_SHOTS", "/tmp/qa-shots")
for _d in ("", "units", "locks", "polish", "vault"): _os.makedirs(_os.path.join(SHOTS_DIR, _d), exist_ok=True)
CHROME = _os.environ.get("CHROME", "/usr/bin/google-chrome")
import re, os, json
from playwright.sync_api import sync_playwright
B = os.environ.get("BASE", "http://localhost:8788")
L = json.load(open(REPO + "/lib/lessons.generated.json")); L = L if isinstance(L, list) else L["lessons"]
SORTS = [(l["slug"], k) for l in L if not l["slug"].startswith("9") for k in ("tryIt", "breaksSort") if l.get(k)]
res = []
def check(n, c): res.append((n, bool(c))); print(("PASS " if c else "FAIL ") + n)
EMOJI = re.compile("[\U0001F300-\U0001FAFF☀-➿]")
def sec(pg, title):
    return pg.locator("main section").filter(has=pg.get_by_role("heading", name=title, exact=True)).first
def pool(s): return s.locator("ul[aria-label^='Cards to sort'] > li > button")
def bins(s): return s.locator("[data-sort-bin] > button").filter(has_not=s.locator("xx"))
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    for scheme in ["dark", "light"]:
        for W, H in [(375, 812), (1280, 900)]:
            t = f"{scheme}@{W}"
            ctx = b.new_context(viewport={"width": W, "height": H}, color_scheme=scheme, has_touch=(W == 375)); pg = ctx.new_page(); errs = []
            pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None); pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.goto(B + "/privacy"); pg.evaluate("localStorage.setItem('ai-academy:age-range:v1','16-17')")
            pg.goto(B + "/lessons/01-rules-vs-learning"); pg.wait_for_timeout(500)
            lesson = next(l for l in L if l["slug"] == "01-rules-vs-learning")
            s = sec(pg, lesson["tryIt"]["title"] or "Try it")
            n = len(lesson["tryIt"]["items"])
            check(f"{t} 1.1 try it: {n} cards, each with a drawn icon", pool(s).count() == n and s.locator("ul[aria-label^='Cards to sort'] .sort-icon svg").count() == n)
            check(f"{t} icons are hidden from screen readers", s.locator(".sort-icon[aria-hidden=true]").count() == n)
            bk = s.locator("[data-sort-bin]")
            check(f"{t} 2 buckets", bk.count() == 2)
            # icon colours follow the theme (var(--brand) -> primary)
            brand = pg.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--primary').trim()")
            stroke = s.locator(".sort-icon [stroke*='--brand']").first
            if stroke.count():
                got = stroke.evaluate("e => getComputedStyle(e).stroke")
                check(f"{t} icon accent uses the theme's brand ({got})", got.replace(" ", "") != "" and pg.evaluate(f"(() => {{const d=document.createElement('div');d.style.color='{brand}';document.body.append(d);const c=getComputedStyle(d).color;d.remove();return c}})()") == got)
            # tap a card then a bucket
            first = pool(s).nth(0); text = first.inner_text().strip()
            # Cards show in a random order (Itai, Dec 4): find the card on screen by its text, not by its place.
            item = next(x for x in lesson["tryIt"]["items"] if " ".join(x["text"].split()) in " ".join(text.split()) or " ".join(text.split()) in " ".join(x["text"].split()))
            if W == 375: first.tap()
            else: first.click()
            check(f"{t} tap a card: picked, status says so", first.get_attribute("aria-pressed") == "true" and "Picked:" in s.locator("[role=status]").inner_text())
            right_bin = [i for i, x in enumerate(lesson["tryIt"]["bins"]) if x["key"] == item["answer"]][0]
            target = bk.nth(right_bin).locator("> button")
            check(f"{t} bucket says it can take the card", "Put the picked card here" in target.get_attribute("aria-label"))
            if W == 375: target.tap()
            else: target.click()
            pg.wait_for_timeout(150)
            check(f"{t} dropped: left the pool, chip in the bucket, 1/{n} sorted", pool(s).count() == n - 1 and bk.nth(right_bin).get_by_role("button", name=re.compile(re.escape(item["text"]) + ": right")).count() == 1 and f"1/{n} sorted" in s.inner_text())
            check(f"{t} feedback shows 'Right.' and the why", "Right." in s.inner_text() and item["why"][:30] in s.inner_text())
            st = s.locator("[role=status]")
            check(f"{t} status says 'Right.' once and carries the why for screen readers", st.inner_text().count("Right.") == 1 and item["why"][:30] in st.locator(".sr-only").inner_text())
            check(f"{t} focus moved to the next card", pg.evaluate("document.activeElement.closest('ul[aria-label^=\"Cards to sort\"]') !== null"))
            # keyboard: Space picks, Tab to a bucket, Enter drops, Esc cancels
            card = pool(s).nth(0); ktext = card.inner_text().strip(); card.focus(); pg.keyboard.press("Space"); pg.wait_for_timeout(100)
            check(f"{t} Space picks the card", card.get_attribute("aria-pressed") == "true")
            pg.keyboard.press("Escape"); pg.wait_for_timeout(100)
            check(f"{t} Esc puts it back, focus stays on it", card.get_attribute("aria-pressed") == "false" and pg.evaluate("document.activeElement.getAttribute('aria-pressed')") == "false" and ktext in pg.evaluate("document.activeElement.innerText"))
            pg.keyboard.press("Space"); pg.wait_for_timeout(100)
            for _ in range(20):
                pg.keyboard.press("Tab")
                if pg.evaluate("!!document.activeElement.parentElement.dataset.sortBin"): break
            check(f"{t} Tab reaches a bucket", pg.evaluate("!!document.activeElement.parentElement.dataset.sortBin"))
            check(f"{t} focus ring shows on the bucket", "rgb" in pg.evaluate("getComputedStyle(document.activeElement).boxShadow"))
            pg.keyboard.press("Enter"); pg.wait_for_timeout(150)
            check(f"{t} Enter drops it: 2/{n} sorted", f"2/{n} sorted" in s.inner_text() and pool(s).count() == n - 2)
            # mouse drag (desktop) onto the second bucket
            if W == 1280:
                c = pool(s).nth(0); ctext = c.inner_text().strip(); cb = c.bounding_box(); tb = bk.nth(1).bounding_box()
                pg.mouse.move(cb["x"] + cb["width"] / 2, cb["y"] + cb["height"] / 2); pg.mouse.down()
                for i in range(1, 11):
                    pg.mouse.move(cb["x"] + cb["width"] / 2 + (tb["x"] + tb["width"] / 2 - cb["x"] - cb["width"] / 2) * i / 10, cb["y"] + cb["height"] / 2 + (tb["y"] + tb["height"] / 2 - cb["y"] - cb["height"] / 2) * i / 10)
                    pg.wait_for_timeout(20)
                check(f"{t} dragging: a floating card follows, bucket lights up", pg.locator("div.fixed.z-50").count() == 1 and "ring-4" in bk.nth(1).get_attribute("class"))
                pg.mouse.up(); pg.wait_for_timeout(150)
                check(f"{t} mouse drag drops it in bucket 2", f"3/{n} sorted" in s.inner_text() and bk.nth(1).get_by_role("button", name=re.compile(re.escape(ctext))).count() == 1 and pg.locator("div.fixed.z-50").count() == 0)
                check(f"{t} no stray pick after the drag", s.locator("[aria-pressed=true]").count() == 0)
                # drag released outside: put back
                c = pool(s).nth(0); cb = c.bounding_box()
                pg.mouse.move(cb["x"] + 20, cb["y"] + 20); pg.mouse.down(); pg.mouse.move(cb["x"] + 60, cb["y"] - 200, steps=5); pg.mouse.up(); pg.wait_for_timeout(100)
                check(f"{t} drag dropped outside: card back in the pool", f"3/{n} sorted" in s.inner_text() and "Put back." in s.locator("[role=status]").inner_text())
            # move a chip to the other bucket
            chip = bk.nth(right_bin).get_by_role("button", name=re.compile(re.escape(item["text"])))
            chip.click(); other = bk.nth(1 - right_bin).locator("> button"); other.click(); pg.wait_for_timeout(150)
            check(f"{t} pick up a chip and move it: now 'not quite' with a hint", bk.nth(1 - right_bin).get_by_role("button", name=re.compile(re.escape(item["text"]) + ": not quite")).count() == 1 and "Hmm, it's more" in s.inner_text())
            # sizes, text, overflow
            small = s.evaluate("""s => [...s.querySelectorAll('button')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.height < 44 || r.width < 44) }).map(e => e.innerText.slice(0, 30))""")
            check(f"{t} every target 44px+ {small}", not small)
            tiny = s.evaluate("""s => [...s.querySelectorAll('*')].filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 13).map(e => e.textContent.slice(0, 30))""")
            check(f"{t} text 13px+ {tiny}", not tiny)
            check(f"{t} no sideways scroll", pg.evaluate("document.documentElement.scrollWidth <= innerWidth"))
            # sort all, then Start over
            while pool(s).count():
                pool(s).nth(0).click(); bk.nth(0).locator("> button").click(); pg.wait_for_timeout(60)
            check(f"{t} all sorted: summary shows", re.search(rf"You sorted all {n}: \d+ matched", s.inner_text()) is not None)
            pg.screenshot(path=f"/tmp/dnd-{t}.png", full_page=False)
            check(f"{t} one live region only (the status line)", s.locator("[aria-live]").count() == 0 and s.locator("[role=status]").count() == 1)
            check(f"{t} Start over isn't inside a live region", s.get_by_role("button", name="Start over").evaluate("e => !e.closest('[aria-live],[role=status]')"))
            s.get_by_role("button", name="Start over").click(); pg.wait_for_timeout(150)
            check(f"{t} Start over: all cards back", pool(s).count() == n and f"0/{n} sorted" in s.inner_text())
            check(f"{t} Start over: focus moves to the first card", pg.evaluate("document.activeElement === document.querySelector('ul[aria-label^=\"Cards to sort\"] button')") or pool(s).nth(0).evaluate("e => e === document.activeElement"))
            # break-it: icons, no emoji
            bs = lesson["breaksSort"]; s2 = sec(pg, bs["title"] or "Break it")
            texts = [x.inner_text() for x in pool(s2).all()]
            check(f"{t} 1.1 break it: {len(bs['items'])} cards with icons, no emoji", len(texts) == len(bs["items"]) and s2.locator(".sort-icon svg").count() == len(bs["items"]) and not any(EMOJI.search(x) for x in texts))
            # reduced motion: picked card doesn't lift
            pg.evaluate("document.documentElement.dataset.motion='reduce'")
            pool(s).nth(0).click(); pg.wait_for_timeout(50)
            check(f"{t} reduced motion: picked card doesn't lift or tilt", pool(s).nth(0).evaluate("e => { const c = getComputedStyle(e); return c.transform === 'none' && (c.translate === 'none' || c.translate === '') && (c.rotate === 'none' || c.rotate === '') }"))
            pg.evaluate("delete document.documentElement.dataset.motion")
            check(f"{t} no console errors {errs}", not errs)
            ctx.close()
    # Every sort block on the site: icons on every card, buckets render
    ctx = b.new_context(viewport={"width": 375, "height": 812}); pg = ctx.new_page()
    pg.goto(B + "/privacy"); pg.evaluate("localStorage.setItem('ai-academy:age-range:v1','18+'); localStorage.setItem('ai-academy:lessons-done:v1', JSON.stringify([...Array(40).keys()].map(i => i + 1)))")
    total = 0
    for slug, k in SORTS:
        l = next(x for x in L if x["slug"] == slug); blk = l[k]
        pg.goto(B + f"/lessons/{slug}"); pg.wait_for_timeout(250)
        s = sec(pg, blk["title"] or ("Try it" if k == "tryIt" else "Break it"))
        # Every sort card has an icon (batch 3 landed Dec 2), except lesson 29 (3.3): plain sentences on purpose,
        # an icon would give away which kind of bat it is.
        want_icons = 0 if l["order"] == 29 else len(blk["items"])
        ok = pool(s).count() == len(blk["items"]) and s.locator(".sort-icon svg").count() == want_icons and s.locator("[data-sort-bin]").count() == len(blk["bins"])
        total += len(blk["items"])
        if not ok: print("  debug", pool(s).count(), s.locator(".sort-icon svg").count(), s.locator("[data-sort-bin]").count(), pg.locator("main h1").inner_text()[:40])
        qa_items = [it for it in blk["items"] if re.match(r"^Q:.+\sA:", it["text"])]
        if qa_items:
            # Q/A cards (1.7): "Q:" and "A:" on their own lines, in the pool and as chips; readable at 375
            two = s.locator("ul[aria-label^='Cards to sort'] button").first.evaluate("e => { const sp = [...e.querySelectorAll('span.flex-col > span')]; return sp.length === 2 && sp[0].innerText.startsWith('Q:') && sp[1].innerText.startsWith('A:') && sp[1].getBoundingClientRect().top > sp[0].getBoundingClientRect().top }")
            pool(s).nth(0).click(); s.locator("[data-sort-bin] > button").first.click(); pg.wait_for_timeout(100)
            chip = s.locator("[data-sort-bin] li button").first
            check(f"{slug} {k}: Q/A chip's name has no '.:'", ".:" not in chip.get_attribute("aria-label"))
            chip_two = chip.evaluate("e => { const sp = [...e.querySelectorAll('span.flex-col > span')]; return sp.length === 2 && sp[1].getBoundingClientRect().top > sp[0].getBoundingClientRect().top }")
            fits = s.evaluate("s => [...s.querySelectorAll('button')].every(b => b.scrollWidth <= b.clientWidth + 1)")
            check(f"{slug} {k}: {len(qa_items)} Q/A cards show Q and A on two lines, as cards and chips, nothing cut off at 375", two and chip_two and fits)
            s.screenshot(path=f"{SHOTS_DIR}/qa-cards-{slug[:2]}-375.png")
            s.get_by_role("button", name="Start over").click(); pg.wait_for_timeout(100)
        check(f"{slug} {k}: {len(blk['items'])} cards ({want_icons} with icons), {len(blk['bins'])} buckets, fits 375", ok and pg.evaluate("document.documentElement.scrollWidth <= innerWidth"))
    check(f"sort cards in lessons 1-33 have icons, except 3.3 ({total} cards in all)", total >= 140)
    # 1.4: mistake counters gold with a warning icon; score dots never overlap at 375
    pg.goto(B + "/lessons/04-testing-how-right-is-right"); pg.wait_for_timeout(500)
    strips = pg.locator("[data-score-strip]")
    for i in range(strips.count()):
        boxes = strips.nth(i).evaluate("s => [...s.querySelectorAll('[data-dot]')].map(d => { const r = d.getBoundingClientRect(); return [r.x, r.y, r.width] })")
        overl = [(a, c) for ai, a in enumerate(boxes) for c in boxes[ai + 1:] if abs(a[0] - c[0]) < a[2] - 0.5 and abs(a[1] - c[1]) < a[2] - 0.5]
        check(f"1.4 strip {i + 1} @375: {len(boxes)} dots, none overlap", boxes and not overl)
    slider = pg.locator("input[type=range]").first
    for _ in range(3):
        slider.focus(); pg.keyboard.press("End"); pg.wait_for_timeout(100)
        warn = pg.locator(".border-gold.bg-progress-soft")
        if warn.count(): break
    check(f"1.4 a mistake counter shows gold with a warning icon", warn.count() >= 1 and warn.first.locator("svg").count() == 1)
    check(f"1.4 counters never purple or green", pg.locator("main .border-retry.text-center, main .text-center .text-retry, main .border-success.text-center, main .text-center .text-success").count() == 0)
    check(f"1.4 'Correct' counter neutral", pg.get_by_text("Correct", exact=True).first.locator("xpath=..").locator("div").first.evaluate("e => getComputedStyle(e).color") == pg.evaluate("getComputedStyle(document.body).color"))
    marks = pg.locator("main td span.rounded-pill").filter(has_text=re.compile(r"^(False alarm|Missed)$"))
    check(f"1.4 mistake tags gold with a warning icon ({marks.count()})", marks.count() >= 1 and all("border-gold" in m.get_attribute("class") and m.locator("svg").count() == 1 for m in marks.all()))
    ctx.close()
    print(f"{sum(c for _, c in res)}/{len(res)} passed")

# Brief #28: XP milestones. Avatar extras and titles: thresholds, title gating (in order and skipped
# 1.4/2.1/2.4), stored for good (load backfill, reload, a threshold change), toast and lesson-end sheet,
# Me page (Orbit frame, wearing, one ring, titles, non-gold selected avatar), Clear and under-13 wipes,
# the plain XP chip, no countdown words, 44px targets, both themes, 375 and 1280.
import os as _os  # paths: the repo this file sits in (REPO), screenshots in QA_SHOTS, Chrome in CHROME
REPO = _os.environ.get("REPO", _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))))
SHOTS_DIR = _os.environ.get("QA_SHOTS", "/tmp/qa-shots")
for _d in ("", "milestones"): _os.makedirs(_os.path.join(SHOTS_DIR, _d), exist_ok=True)
CHROME = _os.environ.get("CHROME", "/usr/bin/google-chrome")
import json, os, re
from playwright.sync_api import sync_playwright, expect
B = os.environ.get("BASE", "http://localhost:8788")
L = {l["order"]: l for l in json.load(open(REPO + "/lib/lessons.generated.json"))}
AGE, DONE, RW, WEAR, PK = "ai-academy:age-range:v1", "ai-academy:lessons-done:v1", "ai-academy:rewards:v1", "ai-academy:wear:v1", "ai-academy:profile:v1"
D = "2026-12-07"
SHOT = SHOTS_DIR + "/milestones"
BAD = re.compile(r"\bto go\b|\bleft\b|\blose\b|don.t lose|\bonly \d|\d+ more\b|premium|upgrade|subscribe|\d+ ?/ ?\d+ XP|\bhurry\b|countdown", re.I)
res = []
import time
def check(n, c, timeout=6.0):
    """c may be a value or a function. A function is retried until it is true or the timeout ends (QA L1:
    never judge the page from one read after a fixed pause)."""
    ok = False
    if callable(c):
        end = time.time() + timeout
        while True:
            try: ok = bool(c())
            except Exception: ok = False
            if ok or time.time() > end: break
            time.sleep(0.2)
    else: ok = bool(c)
    res.append((n, ok)); print(("PASS " if ok else "FAIL ") + n)
def ls(pg, k): return pg.evaluate(f"localStorage.getItem('{k}')")
def earned(pg): return set((json.loads(ls(pg, RW) or '{"earned":{}}'))["earned"].keys())
def xp_of(ids): return sum(10 if k.startswith("lesson:") else 25 if k.startswith("unit:") else 5 if k.startswith("first:") else 2 if k.startswith("deeper:") else 0 for k in ids)
def go(pg, u, wait=500): pg.goto(B + u); pg.wait_for_load_state("networkidle"); pg.wait_for_timeout(wait)
def seed(pg, done, ids, wear=None, profile=None):
    """Fresh device state: the age answer, lessons done, earned ids (and optionally what's worn)."""
    go(pg, "/privacy", 100)
    pg.evaluate("localStorage.clear()")
    pg.evaluate("([a,d,e,w,p]) => { localStorage.setItem(a[0],'13-17'); localStorage.setItem(a[1], JSON.stringify(d)); if (e) localStorage.setItem(a[2], JSON.stringify({earned: e})); if (w) localStorage.setItem(a[3], JSON.stringify(w)); if (p) localStorage.setItem(a[4], JSON.stringify(p)); }",
                [[AGE, DONE, RW, WEAR, PK], done, {i: D for i in ids} if ids is not None else None, wear, profile])
def toast(pg): return pg.locator("div.fixed [role=status]")
# Every toast line is recorded the moment it shows (kind x = XP/badge line, u = unlock line, s = merged
# unlock line), with its height and the live region's politeness. The toast lives 4 seconds, so under
# load a check could otherwise start after it has gone.
TOAST_LOG = """window.__toasts = [];
new MutationObserver(() => {
  const t = document.querySelector('div.fixed [role=status]'); if (!t) return;
  t.querySelectorAll('p').forEach(p => {
    const kind = p.dataset.unlock ? 'u:' + p.dataset.unlock : p.hasAttribute('data-unlock-summary') ? 's' : 'x';
    const text = p.innerText.trim(), h = p.getBoundingClientRect().height;
    if (!text || !h) return;
    const old = window.__toasts.find(e => e.kind === kind && e.text === text);
    if (old) old.h = Math.max(old.h, h); else window.__toasts.push({ kind, text, h, live: t.getAttribute('aria-live') });
  });
}).observe(document, { subtree: true, childList: true, characterData: true });"""
def toasts(pg): return pg.evaluate("window.__toasts || []")
def answer(pg, n):
    quiz = pg.locator("section[aria-labelledby=quiz-title]"); items = quiz.locator("ol > li")
    _rq = quiz.get_by_role("button", name="Try the quiz again"); _rq.count() and _rq.click()
    for i, q in enumerate(L[n]["quiz"]):
        li = items.nth(i)
        if q["type"] == "choice": li.get_by_role("button", name=next(o["text"] for o in q["options"] if o["correct"]), exact=True).click()
        else: li.get_by_label("Your answer").fill(q["answers"][0]); li.get_by_role("button", name="Check").click()
    expect(quiz.get_by_text("lesson complete")).to_be_visible()
def sheet(pg): return pg.locator("dialog[open]")
def chip(pg): return pg.locator("header").first.get_by_role("link", name=re.compile(r"^\d+ XP\."))
def rows(pg): return [pg.locator(f"[data-milestone={k}]").inner_text() for k in ["sky", "dots", "pin", "spark", "gold"]]
def words_ok(pg, where="main"):
    """Countdown, loss or premium words in the milestone parts (where) and the header chips, text and aria-labels."""
    txt = pg.evaluate("""(w) => { const t = []; document.querySelectorAll(w).forEach(e => { t.push(e.innerText); e.querySelectorAll('[aria-label]').forEach(x => t.push(x.getAttribute('aria-label'))); });
      document.querySelectorAll('header [aria-label]').forEach(e => t.push(e.getAttribute('aria-label'))); return t.join('\\n'); }""", where)
    return BAD.findall(txt)
XPCARD = "section[aria-labelledby=xp-title]"
YOU = "section[aria-labelledby=me-you], [data-me-avatar], [data-me-title]"
def small_targets(pg):
    return pg.evaluate("""[...document.querySelectorAll('main a, main button, main input:not([type=radio]), main fieldset label')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.height < 44 || r.width < 44) }).map(e => e.outerHTML.slice(0, 90))""")
def no_hscroll(pg): return pg.evaluate("document.documentElement.scrollWidth <= innerWidth")
def me_head(pg): return pg.locator("[data-me-avatar] svg").get_attribute("data-extras")
def me_btn(pg): return pg.locator("header a[href='/me'] svg").first.get_attribute("data-extras")

U1, U2 = list(range(1, 9)), [9, 10, 11, 12]
FREE34 = list(range(27, 34))
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    for scheme in ["dark", "light"]:
        for W, H in [(375, 812), (1280, 900)]:
            t = f"{scheme}@{W}"
            ctx = b.new_context(viewport={"width": W, "height": H}, color_scheme=scheme); ctx.add_init_script(TOAST_LOG); pg = ctx.new_page(); errs = []
            pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None); pg.on("pageerror", lambda e: errs.append(str(e)))
            # Pin the theme so both themes are really tested.
            def theme(): pg.evaluate(f"localStorage.setItem('ai-academy:theme:v1','{scheme}')")

            # --- A. Fresh device, 0 XP
            seed(pg, [], None); theme()
            go(pg, "/badges")
            check(f"{t} 0 XP: chip '0 XP', aria-label '0 XP. See badges and XP'", lambda: chip(pg).inner_text().strip() == "0 XP" and chip(pg).get_attribute("aria-label") == "0 XP. See badges and XP")
            check(f"{t} 0 XP: Next line", lambda: pg.locator("[data-next-line]").inner_text() == "Finish a lesson to start. Your first extra comes at 50 XP.")
            check(f"{t} 0 XP: rows Next / Reach 150 / 200 / 300 / 500", lambda: [r.split("\n")[-1] for r in rows(pg)] == ["Next", "Reach 150 XP", "Reach 200 XP", "Reach 300 XP", "Reach 500 XP"])
            check(f"{t} 0 XP: path bar label", lambda: pg.get_by_role("img", name="0 XP. Milestones from 0 to 500 XP: 0 of 5 reached.").count() == 1)
            check(f"{t} XP ring caption 'of 561, all lessons'", lambda: pg.get_by_text("of 561, all lessons").count() == 1)
            check(f"{t} milestones inside 'How you earn XP', one big XP figure", lambda: pg.locator("section[aria-labelledby=xp-title]").get_by_role("heading", name="Milestones").count() == 1 and pg.locator("section[aria-labelledby=xp-title] p.font-display").count() == 1)
            check(f"{t} 'Wear your extras on Me' links to /me", lambda: pg.get_by_role("link", name="Wear your extras on Me").get_attribute("href") == "/me")
            check(f"{t} 0 XP: nothing stored", lambda: not any(k.startswith(("milestone:", "title:")) for k in earned(pg)))
            # Path bar labels never overlap (150 right-aligned, 200 left-aligned).
            boxes = pg.evaluate("[...document.querySelectorAll('[role=img] span[aria-hidden=true]')].map(e => { const r = e.getBoundingClientRect(); return [r.left, r.right] })")
            gaps = [boxes[i + 1][0] - boxes[i][1] for i in range(len(boxes) - 1)]
            check(f"{t} path bar labels don't overlap (min gap {min(gaps):.1f}px)", lambda: len(boxes) == 5 and min(gaps) > 2)
            check(f"{t} 0 XP: no countdown/loss/premium words {words_ok(pg, XPCARD)}", lambda: not words_ok(pg, XPCARD))
            pg.screenshot(path=f"{SHOT}/badges-0xp-{t}.png", full_page=True)
            go(pg, "/me")
            check(f"{t} Me 0 XP: all 5 extras locked, say 'Reach N XP'", lambda: pg.locator("[data-extra-tile][aria-disabled=true]").count() == 5 and pg.locator("[data-extra-tile=pin]").get_attribute("aria-label") == "Check pin. Locked. Reach 200 XP.")
            check(f"{t} Me 0 XP: titles locked with both needs", lambda: pg.locator("[data-title-row=model-tester]").inner_text() == "Model tester\nReach 150 XP and finish lesson 1.4" and pg.locator("[data-title-row=data-sorter]").inner_text() == "Data sorter\nReach 50 XP" and pg.locator("input[name=me-title]:disabled").count() == 5)
            check(f"{t} Me header: Orbit frame + shadow (no ring worn), never gold", lambda: "orbit" in me_head(pg) and pg.locator("[data-me-avatar]").evaluate("e => getComputedStyle(e).boxShadow") != "none")
            check(f"{t} header Me button: no Orbit", lambda: "orbit" not in me_btn(pg))

            # --- B. 48 -> 50 XP by opening Go deeper in 1.5: the unlock toast
            ids = [f"lesson:{n}" for n in range(1, 5)] + [f"deeper:{n}" for n in range(1, 5)]
            seed(pg, [1, 2, 3, 4], ids + ["badge:first-step", "badge:curious"]); theme()
            go(pg, f"/lessons/{L[5]['slug']}")
            check(f"{t} 48 XP: nothing unlocked yet", lambda: not any(k.startswith("milestone:") for k in earned(pg)) and chip(pg).inner_text().strip() == "48 XP")
            pg.locator("details", has=pg.locator("summary", has_text="Go deeper")).first.locator("summary").click(); pg.wait_for_timeout(400)
            def tl(): return [(e["kind"], e["text"]) for e in toasts(pg)]
            check(f"{t} 50 XP: toast XP line first, then 'Unlocked: Sky ring · Data sorter'", lambda: [k for k, _ in tl()] == ["x", "u:sky"] and tl()[0][1].startswith("+2 XP") and tl()[1][1] == "Unlocked: Sky ring · Data sorter")
            check(f"{t} toast is polite and one line per message", lambda: toasts(pg) and all(e["live"] == "polite" and e["h"] <= 30 for e in toasts(pg)))
            check(f"{t} 50 XP: milestone:sky and title:data-sorter stored", lambda: {"milestone:sky", "title:data-sorter"} <= earned(pg) and chip(pg).inner_text().strip() == "50 XP")
            if W == 375 or scheme == "light": pg.screenshot(path=f"{SHOT}/toast-50xp-{t}.png")

            # --- C. In order: finishing 2.4 at 135 -> 170 XP unlocks Dot grid and Model tester in the sheet
            ids = [f"lesson:{n}" for n in range(1, 12)] + ["unit:1"]
            seed(pg, list(range(1, 12)), ids + ["badge:first-step", "badge:unit-1"], profile={"avatar": "owl"}); theme()
            go(pg, f"/lessons/{L[12]['slug']}")
            answer(pg, 12); expect(sheet(pg)).to_be_visible(); pg.wait_for_timeout(300)
            row = sheet(pg).locator("[data-unlock=dots]")
            check(f"{t} 2.4 sheet: 'Unlocked: Dot grid and the title “Model tester”' + Wear it on Me", lambda: row.count() == 1 and "Unlocked: Dot grid and the title “Model tester”" in row.inner_text() and row.get_by_role("link", name="Wear it on Me").get_attribute("href") == "/me")
            check(f"{t} sheet streak pill has no countdown ('Streak: N day(s)' only)", lambda: re.search(r"^(Streak: \d+ days?|Day streak: start one today)$", sheet(pg).locator("p.rounded-pill").first.inner_text().strip()) is not None and "more for" not in sheet(pg).inner_text())
            check(f"{t} 2.4: Dot grid not in the toast (the sheet says it)", lambda: not any(e["kind"] == "u:dots" for e in toasts(pg)))
            check(f"{t} 2.4: 170 XP, Dot grid + Model tester stored", lambda: {"milestone:dots", "title:model-tester"} <= earned(pg) and xp_of(earned(pg)) == 170)
            if W == 375 or scheme == "light": pg.screenshot(path=f"{SHOT}/sheet-2.4-{t}.png")
            pg.keyboard.press("Escape")

            # --- D. First load after launch: XP but no milestone ids -> stored on load (N1), kept on reload
            ids = [f"lesson:{n}" for n in U1 + U2] + ["unit:1", "unit:2", "badge:first-step", "badge:unit-1", "badge:unit-2"]
            seed(pg, U1 + U2, ids, profile={"nickname": "Nova", "avatar": "robot"}); theme()
            go(pg, "/", 600)
            check(f"{t} load: 50 + 150 and both titles stored", lambda: {"milestone:sky", "milestone:dots", "title:data-sorter", "title:model-tester"} <= earned(pg) and "milestone:pin" not in earned(pg))
            got = earned(pg)
            def summ(): return [e for e in toasts(pg) if e["kind"] == "s"]
            check(f"{t} load (QA L3): several unlocks merge into one calm line", lambda: [e["text"] for e in summ()] == ["New on Me: 2 extras, 2 titles."] and not any(e["kind"].startswith("u:") for e in toasts(pg)))
            check(f"{t} load: the merged line fits on one line", lambda: summ() and summ()[0]["h"] <= 30)
            check(f"{t} load: XP unchanged (170)", lambda: chip(pg).inner_text().strip() == "170 XP")
            go(pg, "/", 600)
            check(f"{t} reload: still stored, nothing new, no toast", lambda: earned(pg) == got and toasts(pg) == [] and toast(pg).inner_text().strip() == "")
            # A single unlock on load keeps its own line.
            seed(pg, [1, 2, 3, 4, 5], [f"lesson:{n}" for n in range(1, 6)] + ["badge:first-step"]); theme()
            go(pg, "/", 300)
            check(f"{t} load with one unlock: its own line, no summary", lambda: [(e["kind"], e["text"]) for e in toasts(pg)] == [("u:sky", "Unlocked: Sky ring · Data sorter")])
            seed(pg, U1 + U2, ids + ["milestone:sky", "milestone:dots", "title:data-sorter", "title:model-tester"], profile={"nickname": "Nova", "avatar": "robot"}); theme()
            go(pg, "/badges")
            check(f"{t} /badges 170: rows Unlocked, Unlocked, Next, Reach 300, Reach 500", lambda: [r.split("\n")[-1] for r in rows(pg)] == ["Unlocked", "Unlocked", "Next", "Reach 300 XP", "Reach 500 XP"])
            check(f"{t} /badges 170: Next line names extra and title", lambda: pg.locator("[data-next-line]").inner_text() == "Next at 200 XP: Check pin and the title “Prompt writer”.")
            check(f"{t} /badges 170: bar '2 of 5 reached'", lambda: pg.get_by_role("img", name="170 XP. Milestones from 0 to 500 XP: 2 of 5 reached.").count() == 1)
            check(f"{t} /badges: no countdown/loss/premium words {words_ok(pg, XPCARD)}", lambda: not words_ok(pg, XPCARD))
            check(f"{t} /badges rings: 'Streak glow · 0 days', no '/7' countdown", lambda: "Streak glow · 0 days" in pg.locator("main").inner_text() and "/7" not in pg.locator("main").inner_text())
            check(f"{t} /badges: every control 44px+ {small_targets(pg)}", lambda: not small_targets(pg))
            check(f"{t} /badges: no sideways scroll", lambda: no_hscroll(pg))
            pg.screenshot(path=f"{SHOT}/badges-170xp-{t}.png", full_page=True)

            # --- G. Me: wear extras, one ring at a time, a title; persists after reload
            go(pg, "/me")
            sel = pg.locator("fieldset label:has(input[name=me-avatar]:checked)")
            brand = pg.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--brand').trim()")
            def rgb(h): h = h.lstrip("#"); return f"rgb({int(h[0:2],16)}, {int(h[2:4],16)}, {int(h[4:6],16)})"
            def shadow(): return sel.evaluate("e => getComputedStyle(e).boxShadow")
            check(f"{t} selected avatar is brand, not gold", lambda: rgb(brand) in shadow() and "rgb(246, 194, 92)" not in shadow() and "rgb(244, 183, 64)" not in shadow())
            mb = pg.locator("header a[href='/me']")
            check(f"{t} Me button on /me: outer brand outline only", lambda: rgb(brand) in mb.evaluate("e => getComputedStyle(e).boxShadow") and mb.evaluate("e => getComputedStyle(e).borderTopWidth") == "0px")
            sky = pg.locator("[data-extra-tile=sky]"); dots = pg.locator("[data-extra-tile=dots]"); pin = pg.locator("[data-extra-tile=pin]")
            check(f"{t} Me: Sky ring and Dot grid unlocked (Off), Check pin locked", lambda: sky.get_attribute("aria-pressed") == "false" and dots.get_attribute("aria-pressed") == "false" and pin.get_attribute("aria-disabled") == "true")
            # QA L1: before the saved data is read (the server-built page), nothing shows as locked.
            html = pg.request.get(B + "/me").text()
            check(f"{t} QA L1: /me before data: neutral tiles, no 'Locked'/'Reach N XP'", html.count("data-extra-loading") == 5 and "Locked." not in html and "Reach 200 XP" not in html and 'data-extras="locked' not in html)
            bh = pg.request.get(B + "/badges").text()
            check(f"{t} QA L1: /badges before data: no 'Reach N XP' pills, no locked look", "Reach 300 XP" not in bh and "locked" not in "".join(re.findall(r'data-extras="[^"]*"', bh)))
            pin.focus()
            check(f"{t} locked extra stays focusable", lambda: pg.evaluate("document.activeElement.dataset.extraTile") == "pin")
            pg.keyboard.press("Enter"); pg.wait_for_timeout(150)
            check(f"{t} locked extra: pressing does nothing", lambda: ls(pg, WEAR) is None)
            sky.click(); pg.wait_for_timeout(150)
            check(f"{t} wear Sky ring: On, saved, header button + Me header show it, no Orbit/shadow", lambda: sky.get_attribute("aria-pressed") == "true" and "On" in sky.inner_text() and json.loads(ls(pg, WEAR)) == {"ring": "sky"} and me_btn(pg) == "sky" and me_head(pg) == "sky" and pg.locator("[data-me-avatar]").evaluate("e => getComputedStyle(e).boxShadow") == "none")
            dots.click(); pg.wait_for_timeout(150)
            check(f"{t} Dot grid stacks with the ring", lambda: me_head(pg) == "sky dots" and me_btn(pg) == "sky dots")
            pg.locator("[data-title-row=data-sorter]").click(); pg.wait_for_timeout(150)
            check(f"{t} title Data sorter: shown under 'Hi, Nova', saved", lambda: pg.locator("[data-me-title]").inner_text() == "Data sorter" and json.loads(ls(pg, WEAR)).get("title") == "data-sorter")
            check(f"{t} Model tester unlocked (one-liner shown)", lambda: pg.locator("[data-title-row=model-tester]").inner_text() == "Model tester\nYou test a model on data it has never seen.")
            check(f"{t} /me: every control 44px+ {small_targets(pg)}", lambda: not small_targets(pg))
            check(f"{t} /me: no countdown/loss/premium words {words_ok(pg, YOU)}", lambda: not words_ok(pg, YOU))
            check(f"{t} /me: no sideways scroll", lambda: no_hscroll(pg))
            pg.screenshot(path=f"{SHOT}/me-worn-{t}.png", full_page=True)
            go(pg, "/me")
            check(f"{t} reload: extras and title still worn", lambda: me_head(pg) == "sky dots" and pg.locator("[data-me-title]").inner_text() == "Data sorter")
            # A Gold ring kept from an earlier, lower number (threshold change) still works; one ring at a time.
            pg.evaluate(f"(() => {{ const r = JSON.parse(localStorage.getItem('{RW}')); r.earned['milestone:gold'] = '{D}'; localStorage.setItem('{RW}', JSON.stringify(r)); }})()")
            go(pg, "/me")
            gold = pg.locator("[data-extra-tile=gold]")
            check(f"{t} Gold ring kept below 500 XP (stored id wins)", lambda: gold.get_attribute("aria-pressed") == "false" and chip(pg).inner_text().strip() == "170 XP")
            gold.click(); pg.wait_for_timeout(150)
            check(f"{t} one ring at a time: Gold replaces Sky", lambda: gold.get_attribute("aria-pressed") == "true" and sky.get_attribute("aria-pressed") == "false" and me_head(pg) == "gold dots")
            gold.click(); pg.wait_for_timeout(150)
            check(f"{t} no ring worn: Orbit frame comes back on Me only", lambda: "orbit" in me_head(pg) and "orbit" not in me_btn(pg))
            go(pg, "/me")
            check(f"{t} reload after a threshold change: Gold ring still unlocked", lambda: pg.locator("[data-extra-tile=gold]").get_attribute("aria-disabled") is None)

            # --- H. Clear my progress wipes extras, titles and choices
            data = pg.get_by_role("region", name="Your data", exact=True)
            data.get_by_role("button", name=re.compile("Clear my progress")).click()
            check(f"{t} Clear asks first and names extras and title", lambda: "extras and title" in data.inner_text())
            pg.get_by_role("button", name="Yes, clear it").click(); pg.wait_for_timeout(300)
            check(f"{t} Clear: rewards (milestones, titles) and wear gone", lambda: ls(pg, RW) is None and ls(pg, WEAR) is None)

            # --- E. Threshold change: ids stored earlier at lower numbers are kept at 115 XP
            ids = [f"lesson:{n}" for n in U1 + [9]] + ["unit:1", "milestone:sky", "milestone:dots", "milestone:pin", "title:data-sorter", "title:prompt-writer"]
            seed(pg, U1 + [9], ids); theme()
            go(pg, "/badges")
            check(f"{t} threshold change: Dot grid and Check pin stay Unlocked at 115 XP", lambda: [r.split("\n")[-1] for r in rows(pg)][:3] == ["Unlocked", "Unlocked", "Unlocked"] and chip(pg).inner_text().strip() == "115 XP")
            check(f"{t} threshold change: Model tester given on load (1.4 done)", lambda: "title:model-tester" in earned(pg))
            go(pg, "/me")
            check(f"{t} threshold change: Prompt writer still selectable", lambda: pg.locator("[data-title-row=prompt-writer] input").is_enabled())

            # --- F. Skipped 1.4, 2.1 and 2.4: extras unlock, three titles wait
            sk = [1, 2, 3, 5, 6, 7, 8, 10, 11] + FREE34 + list(range(13, 21))
            ids = [f"lesson:{n}" for n in sk] + [f"deeper:{n}" for n in sk] + ["unit:5", "unit:6", "unit:3"]
            seed(pg, sk, ids, profile={"avatar": "leaf"}); theme()
            go(pg, "/badges")
            x = xp_of(earned(pg))
            check(f"{t} skipped ({x} XP): 4 extras, only Data sorter", lambda: {"milestone:sky", "milestone:dots", "milestone:pin", "milestone:spark", "title:data-sorter"} <= earned(pg) and not {"title:model-tester", "title:prompt-writer", "title:app-planner"} & earned(pg))
            check(f"{t} skipped: rows say 'title after lesson x'", lambda: (lambda r: "150 XP · title after lesson 1.4" in r[1] and "200 XP · title after lesson 2.1" in r[2] and "300 XP · title after lesson 2.4" in r[3] and "title after" not in r[0])(rows(pg)))
            check(f"{t} skipped: Next line {pg.locator('[data-next-line]').inner_text()!r}", lambda: pg.locator("[data-next-line]").inner_text() == "Next at 500 XP: Gold ring and the title “Bug fixer”.")
            check(f"{t} skipped /badges: no countdown/loss/premium words {words_ok(pg, XPCARD)}", lambda: not words_ok(pg, XPCARD))
            pg.screenshot(path=f"{SHOT}/badges-skipped-{t}.png", full_page=True)
            go(pg, "/me")
            check(f"{t} skipped Me: 'Finish lesson 1.4', disabled", lambda: pg.locator("[data-title-row=model-tester]").inner_text() == "Model tester\nFinish lesson 1.4" and pg.locator("[data-title-row=model-tester] input").is_disabled())
            check(f"{t} skipped Me: extras on XP alone (Spark unlocked)", lambda: pg.locator("[data-extra-tile=spark]").get_attribute("aria-pressed") == "false")
            pg.screenshot(path=f"{SHOT}/me-skipped-{t}.png", full_page=True)
            go(pg, f"/lessons/{L[4]['slug']}")
            answer(pg, 4); expect(sheet(pg)).to_be_visible(); pg.wait_for_timeout(300)
            check(f"{t} finish 1.4 later: sheet 'Unlocked: the title “Model tester”'", lambda: "Unlocked: the title “Model tester”" in sheet(pg).locator("[data-unlock=dots]").inner_text())
            pg.keyboard.press("Escape")
            check(f"{t} finish 1.4 later: title stored", lambda: "title:model-tester" in earned(pg))
            # F1: the Next line at 151 XP without 2.1
            ids = [f"lesson:{n}" for n in U1 + [10, 11, 27, 28]] + ["unit:1", "deeper:1", "deeper:2", "deeper:3"]
            seed(pg, U1 + [10, 11, 27, 28], ids); theme()
            go(pg, "/badges")
            check(f"{t} F1: 'Next at 200 XP: Check pin. The title “Prompt writer” comes after lesson 2.1.'", lambda: pg.locator("[data-next-line]").inner_text() == "Next at 200 XP: Check pin. The title “Prompt writer” comes after lesson 2.1.")

            # --- I. Under 13 wipes extras, titles and choices
            seed(pg, U1, [f"lesson:{n}" for n in U1] + ["milestone:sky", "title:data-sorter"], wear={"ring": "sky", "title": "data-sorter"})
            pg.evaluate(f"localStorage.removeItem('{AGE}')")
            go(pg, "/", 300)
            pg.get_by_label("Under 13").check(); pg.get_by_role("button", name=re.compile("Continue", re.I)).click(); pg.wait_for_timeout(300)
            check(f"{t} under 13: rewards and wear gone", lambda: ls(pg, RW) is None and ls(pg, WEAR) is None)

            # --- Onboarding screen 6 mentions unlocks; privacy lists the new data
            pg.evaluate("localStorage.clear()"); go(pg, "/", 400)
            ob = lambda n: pg.get_by_role("button", name=n, exact=True)
            ob("Start").click(); pg.wait_for_timeout(250); pg.get_by_label("13 to 17").check()
            # Brief #27 v2 (8 steps): press Continue until the "XP, streaks and badges" screen, not a fixed count.
            for _ in range(10):
                if pg.get_by_role("heading", level=1).first.inner_text().strip() == "XP, streaks and badges": break
                ob("Continue").click(); pg.wait_for_timeout(300)
            check(f"{t} intro XP card says XP milestones unlock extras and titles", lambda: pg.get_by_role("heading", level=1).first.inner_text().strip() == "XP, streaks and badges" and "Get +10 XP for each lesson you finish and +25 XP for a whole unit. XP milestones unlock avatar extras and titles." in pg.locator("body").inner_text())
            go(pg, "/privacy")
            check(f"{t} privacy lists the extras and title you wear", lambda: pg.get_by_text("The avatar extras and title you wear").count() == 1)
            check(f"{t} no console errors {errs}", lambda: not errs)
            ctx.close()
    print(f"{sum(c for _, c in res)}/{len(res)} passed")

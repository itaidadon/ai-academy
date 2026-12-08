# Brief #27: first-visit intro v2 (8 steps, copy v2.1), Replay intro on Me, new age brackets, old-bracket migration,
# swipe cards (screens 5, 6, 8), Privacy "Back to the intro", and the no-scroll / no-overlap fit check of screens 5-8
# at 375x812, 375x667, 375x660, 375x548, 320x568 and 1280x800, light and dark.
# Also saves a screenshot of every intro screen (and the stop screen and Me) at 375 and 1280 px, dark and light,
# and of screens 5-8 at every fit size, in QA_SHOTS/onboarding/.
import os as _os  # paths: the repo this file sits in (REPO), screenshots in QA_SHOTS, Chrome in CHROME
REPO = _os.environ.get("REPO", _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))))
SHOTS_DIR = _os.path.join(_os.environ.get("QA_SHOTS", "/tmp/qa-shots"), "onboarding")
_os.makedirs(SHOTS_DIR, exist_ok=True)
CHROME = _os.environ.get("CHROME", "/usr/bin/google-chrome")
import re, json
from playwright.sync_api import sync_playwright
B = _os.environ.get("BASE", "http://localhost:8788")
AK, PK, LK, RK = "ai-academy:age-range:v1", "ai-academy:profile:v1", "ai-academy:lessons-done:v1", "ai-academy:rewards:v1"
res = []
def check(n, c): res.append((n, bool(c))); print(("PASS " if c else "FAIL ") + n)
def ls(pg, k): return pg.evaluate(f"localStorage.getItem('{k}')")
def app_keys(pg): return pg.evaluate("Object.keys(localStorage).filter(k => k.startsWith('ai-academy:'))")
def h1(pg): return pg.get_by_role("heading", level=1).first.inner_text().strip()
def focused_h1(pg): return pg.evaluate("document.activeElement && document.activeElement.tagName") == "H1"
def hidden_page(pg): return pg.evaluate("document.documentElement.dataset.age === 'ask' && getComputedStyle(document.getElementById('site-content')).display === 'none'")
def step_label(pg): return pg.locator("p .sr-only", has_text=re.compile(r"^Step \d of 8$")).inner_text() if pg.locator("p .sr-only", has_text=re.compile(r"^Step \d of 8$")).count() else None
def wait(pg, ms=300): pg.wait_for_timeout(ms)
def btn(pg, name): return pg.get_by_role("button", name=name, exact=True)

PROMISE = re.compile(r"stays on (this|your) device", re.I)  # no line in the intro may promise where the age is kept
CARDS = {
    5: [("Units", "Each unit is one big topic, like How AI learns."), ("Lessons", "Each lesson takes 6 to 8 minutes."),
        ("Try it", "Each lesson has a Try it part where you sort, guess or train."), ("Quick check", "Three quick questions, every answer explained, and you can retry.")],
    6: [("XP", "Get +10 XP for each lesson you finish and +25 XP for a whole unit. XP milestones unlock avatar extras and titles."),
        ("Day streak", "Finish a lesson on a day to count it, with one free skip each week if you miss a day."), ("Badges", "Badges start gray and light up when you earn them.")],
    8: [("Home", "Your next lesson, your streak and this week's project, all in one place."), ("Course map", "Tap Course to see every unit and lesson on one path."),
        ("Word vault", "Tap Words to find every AI word you've unlocked."), ("My builds", "Tap My builds to see what you've made, with your XP and streak."),
        ("Badges", "Tap your XP or streak at the top to see every badge."), ("Me", "Tap your avatar at the top to change your nickname, avatar or theme.")],
}
TITLES = {5: "How it works", 6: "XP, streaks and badges", 7: "What's free", 8: "Find your way around"}
LEADS = {5: "You learn by doing, a few minutes at a time.", 6: "You earn rewards for what you finish, not for speed. Your XP and badges are never taken away.",
         8: "These are the main places in the app."}
FREE = "Free: Units 1 to 4, completely free, plus parts of each new weekly project."
PREMIUM = "Premium · free in beta: A subscription that unlocks every new weekly hands-on project in full."
SIZES = [(375, 812), (375, 667), (375, 660), (375, 548), (320, 568), (1280, 800)]

# Screens 5-8: what scrolls, what overlaps, what's off screen, and whether each button's centre lands on itself.
FIT_JS = r"""() => {
  const m = document.querySelector('.intro-fit'); if (!m) return null;
  const pick = [['nav','.intro-nav'],['title','.intro-title'],['intro','.fit-lead'],['card title','.sc-text.on .sc-title'],['card line','.sc-text.on .sc-line'],
    ['picture','.sc-viewport'],['map','.map-frame'],['controls','.sc-controls'],['under','.fit-under'],['plans','.plans'],['lesson line','.lesson-meta']];
  const boxes = [];
  for (const [n, q] of pick) { const el = m.querySelector(q); if (!el) continue; const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0 || getComputedStyle(el).display === 'none') continue; boxes.push([n, r]); }
  m.querySelectorAll('.fit-btns button').forEach(b => boxes.push([b.textContent.trim(), b.getBoundingClientRect()]));
  const ov = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i][1], b = boxes[j][1];
    const h = Math.min(a.right, b.right) - Math.max(a.left, b.left), v = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (h > 0.5 && v > 0.5) ov.push(boxes[i][0] + ' x ' + boxes[j][0] + ' (' + Math.round(v) + 'px)'); }
  const out = boxes.filter(([n, r]) => r.bottom > innerHeight + .5 || r.top < -.5 || r.right > innerWidth + .5 || r.left < -.5).map(([n]) => n);
  const untappable = [...m.querySelectorAll('button')].filter(b => { const r = b.getBoundingClientRect(); if (!r.width) return false;
    const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !(e && b.contains(e)); }).map(b => b.textContent.trim() || b.getAttribute('aria-label'));
  const frame = m.querySelector('.map-frame') || m.querySelector('.sc-text.on') && m.querySelector('.sc-device');
  const fr = frame ? frame.getBoundingClientRect() : null;
  return {scroll: Math.max(m.scrollHeight - m.clientHeight, document.documentElement.scrollHeight - innerHeight),
    side: Math.max(document.documentElement.scrollWidth - innerWidth, m.scrollWidth - m.clientWidth),
    lastBtn: Math.round(Math.max(...[...m.querySelectorAll('.fit-btns button')].map(b => b.getBoundingClientRect().bottom))),
    picture: fr && getComputedStyle(frame.closest('.sc-viewport, .intro-map')).display !== 'none' ? Math.round(fr.height) : 0,
    overlaps: ov, outside: out, untappable};
}"""

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])

    def ctx_for(W=375, H=812, scheme="dark", **kw):
        c = b.new_context(viewport={"width": W, "height": H}, color_scheme=scheme, device_scale_factor=1, **kw)
        pg = c.new_page(); errs = []; reqs = []
        pg.on("console", lambda m: errs.append(m.text) if m.type == "error" or (m.type == "warning" and re.search("hydrat", m.text, re.I)) else None)
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("request", lambda r: reqs.append((r.url, r.post_data or "")))
        return c, pg, errs, reqs


    def to_screen5(pg, age="13 to 17"):
        """Fresh intro -> screen 5, skipping nickname and avatar."""
        btn(pg, "Start").click(); wait(pg, 200)
        pg.get_by_label(age).check(); btn(pg, "Continue").click(); wait(pg, 200)
        btn(pg, "Skip").click(); wait(pg, 200); btn(pg, "Skip for now").click(); wait(pg, 400)
    def card_state(pg):
        return pg.evaluate("""() => { const s = document.querySelector('section.swipe'); if (!s) return null;
          const on = s.querySelector('.sc-text.on');
          return {title: on.querySelector('h2').innerText, line: on.querySelector('p').innerText, label: on.getAttribute('aria-label'),
            status: s.querySelector('[aria-live=polite]').innerText, hint: getComputedStyle(s.querySelector('.sc-hint')).visibility,
            dot: [...s.querySelectorAll('.sc-dot')].findIndex(d => d.classList.contains('on')),
            transform: getComputedStyle(s.querySelector('.sc-track')).transform, inline: s.querySelector('.sc-track').style.transform,
            prevDis: s.querySelector('[aria-label="Previous card"]').getAttribute('aria-disabled'), nextDis: s.querySelector('[aria-label="Next card"]').getAttribute('aria-disabled')}; }""")
    def screen_cards(pg):
        return pg.evaluate("""() => [...document.querySelectorAll('section.swipe .sc-text')].map(t => [t.querySelector('h2').textContent, t.querySelector('p').textContent])""")
    def intro_text(pg):
        return pg.evaluate("document.querySelector('.intro-fit, .intro-fade') ? document.querySelector('.intro-fade').parentElement.innerText : ''")

    # ---------- 1. Fresh browser: the full flow with the mouse, nickname + avatar, Go to Home ----------
    for W in (375, 1280):
        t = f"@{W}"
        c, pg, errs, reqs = ctx_for(W, 812 if W == 375 else 900)
        pg.goto(B + "/"); wait(pg, 500)
        check(f"{t} fresh browser: intro, page hidden", h1(pg) == "Learn how AI works" and hidden_page(pg))
        check(f"{t} screen 1: 8 dots, 'Step 1 of 8', no Back", pg.locator("i.intro-dot").count() == 8 and step_label(pg) == "Step 1 of 8" and btn(pg, "Back").count() == 0)
        check(f"{t} screen 1: copy v2.1", "LoomaStack teaches how AI works, with short interactive lessons. It's for anyone aged 13 and older." in pg.content().replace("&#x27;", "'") and pg.get_by_text("Takes about 2 minutes. No account, no email, no ads.").count() == 1)
        check(f"{t} screen 1: decorative avatars hidden from screen readers", pg.locator("[aria-hidden=true] svg").count() >= 8)
        check(f"{t} screen 1: title focused with no visible ring (QA fix 3)", focused_h1(pg) and pg.evaluate("getComputedStyle(document.activeElement).boxShadow") == "none")
        tops = pg.evaluate("[...document.querySelectorAll('[aria-hidden=true].grid > span')].filter(e => e.getBoundingClientRect().width > 0).map(e => Math.round(e.getBoundingClientRect().top))")
        rows = sorted(set(tops))
        check(f"{t} screen 1: avatar row {'4 x 2' if W == 375 else 'one row of 8'} (QA fix 4)", len(tops) == 8 and (([tops.count(r) for r in rows] == [4, 4]) if W == 375 else len(rows) == 1))
        check(f"{t} no sideways scroll", pg.evaluate("document.documentElement.scrollWidth <= innerWidth"))
        btn(pg, "Start").click(); wait(pg)
        check(f"{t} screen 2: title focused, Back, Step 2 of 8", h1(pg) == "How old are you?" and focused_h1(pg) and btn(pg, "Back").count() == 1 and step_label(pg) == "Step 2 of 8")
        check(f"{t} screen 2: copy v2.1, no 'stays on this device' promise", "LoomaStack is for people aged 13 and older." in intro_text(pg) and not PROMISE.search(intro_text(pg)))
        check(f"{t} screen 2: four brackets", [x.strip() for x in pg.locator("fieldset label").all_inner_texts()] == ["Under 13", "13 to 17", "18 to 24", "25 or older"])
        check(f"{t} screen 2: privacy link", pg.get_by_role("link", name="Privacy: what we save and why").get_attribute("href") == "/privacy")
        btn(pg, "Continue").click(); wait(pg, 200)
        check(f"{t} screen 2: nothing picked -> error, focus on first radio", pg.get_by_text("Please pick one to continue.").count() == 1 and pg.evaluate("document.activeElement.type") == "radio")
        btn(pg, "Back").click(); wait(pg)
        check(f"{t} Back from 2 -> 1", h1(pg) == "Learn how AI works")
        btn(pg, "Start").click(); wait(pg)
        pg.get_by_label("13 to 17").check(); btn(pg, "Continue").click(); wait(pg)
        check(f"{t} screen 3: nickname, Step 3 of 8", h1(pg) == "What should we call you?" and step_label(pg) == "Step 3 of 8")
        check(f"{t} age not saved yet (saved only at the end)", app_keys(pg) == [])
        nick = pg.get_by_label(re.compile("^Nickname"))
        check(f"{t} nickname field: placeholder, hint linked", nick.get_attribute("placeholder") == "For example, Nova" and "intro-nickname-hint" in nick.get_attribute("aria-describedby"))
        nick.fill("Nova the robot builder"); wait(pg, 100)
        check(f"{t} too long: error shown, aria-invalid", pg.get_by_text("Keep it to 20 characters or fewer.").count() == 1 and nick.get_attribute("aria-invalid") == "true")
        nick.fill("Nova!"); wait(pg, 100)
        check(f"{t} other characters: error", pg.get_by_text("Use letters, numbers and spaces only.").count() == 1)
        btn(pg, "Continue").click(); wait(pg, 150)
        check(f"{t} invalid blocks Continue", h1(pg) == "What should we call you?")
        btn(pg, "Back").click(); wait(pg); btn(pg, "Continue").click(); wait(pg)
        check(f"{t} QA fix: Back then forward keeps what was typed ('Nova!')", pg.get_by_label(re.compile("^Nickname")).input_value() == "Nova!")
        pg.get_by_label(re.compile("^Nickname")).fill("Nova"); btn(pg, "Continue").click(); wait(pg)
        check(f"{t} screen 4: avatar, no preview until picked", h1(pg) == "Pick an avatar" and pg.get_by_text(re.compile(r"^Hi")).count() == 0)
        av = pg.locator("input[name=intro-avatar]")
        check(f"{t} 8 avatar radios named Robot..Wave", [av.nth(i).get_attribute("aria-label") for i in range(av.count())] == ["Robot", "Rocket", "Owl", "Planet", "Cube", "Leaf", "Bolt", "Wave"])
        pg.locator("fieldset label").nth(2).click(); wait(pg, 150)
        check(f"{t} pick Owl: preview 'Hi, Nova'", pg.get_by_text("Hi, Nova", exact=True).count() == 1)
        btn(pg, "Back").click(); wait(pg)
        check(f"{t} Back from 4 -> 3 keeps 'Nova'", pg.get_by_label(re.compile("^Nickname")).input_value() == "Nova")
        btn(pg, "Continue").click(); wait(pg)
        check(f"{t} forward again: Owl still picked", av.nth(2).is_checked())
        btn(pg, "Continue").click(); wait(pg)
        for st in (5, 6):
            txt = intro_text(pg)
            check(f"{t} screen {st}: title, intro line, Step {st} of 8", h1(pg) == TITLES[st] and LEADS[st] in txt and step_label(pg) == f"Step {st} of 8")
            check(f"{t} screen {st}: {len(CARDS[st])} swipe cards, words match copy v2.1", screen_cards(pg) == [list(x) for x in CARDS[st]])
            check(f"{t} screen {st}: carousel named by the title, card 1 showing", pg.locator(f"section[aria-roledescription=carousel][aria-label=\"{TITLES[st]}\"]").count() == 1 and card_state(pg)["label"] == f"Card 1 of {len(CARDS[st])}")
            check(f"{t} screen {st}: screenshots decorative (alt='', viewport aria-hidden), card 1 eager, rest lazy",
                  pg.evaluate("[...document.querySelectorAll('.sc-viewport img')].every(i => i.getAttribute('alt') === '' && i.closest('[aria-hidden=true]'))")
                  and pg.evaluate("[...document.querySelectorAll('.sc-viewport img')].map(i => i.loading)") == ["eager"] + ["lazy"] * (len(CARDS[st]) - 1))
            if st == 5:
                check(f"{t} screen 5: 'Lessons open in order' line under the cards", pg.locator(".fit-under").inner_text().strip() == "Lessons open in order: finish one to open the next.")
            if st == 6:
                btn(pg, "Back").click(); wait(pg)
                check(f"{t} Back from 6 -> 5", h1(pg) == "How it works")
                btn(pg, "Continue").click(); wait(pg)
            btn(pg, "Continue").click(); wait(pg)
        txt = intro_text(pg)
        check(f"{t} screen 7: What's free, Step 7 of 8", h1(pg) == "What's free" and step_label(pg) == "Step 7 of 8")
        check(f"{t} screen 7: two plan cards word for word", [x.strip() for x in pg.locator(".plan p").all_inner_texts()] == [FREE, PREMIUM])
        check(f"{t} screen 7: no body paragraph, no beta note", pg.locator(".fit-lead").count() == 0 and pg.get_by_role("note").count() == 0 and "This will change after the beta" not in txt and "Units 5 and 6" not in txt and "coming soon" not in txt)
        check(f"{t} screen 7: course map picture decorative (alt='', aria-hidden)", pg.locator(".intro-map img").get_attribute("alt") == "" and pg.locator(".intro-map").get_attribute("aria-hidden") == "true")
        check(f"{t} screen 7: no prices; Continue only", not re.search(r"[$€£]|price|/month|per month", txt, re.I) and btn(pg, "Continue").count() == 1 and btn(pg, "Go to Home").count() == 0)
        btn(pg, "Continue").click(); wait(pg)
        txt = intro_text(pg)
        check(f"{t} screen 8: Find your way around, Step 8 of 8", h1(pg) == "Find your way around" and LEADS[8] in txt and step_label(pg) == "Step 8 of 8")
        check(f"{t} screen 8: 6 swipe cards, words match copy v2.1", screen_cards(pg) == [list(x) for x in CARDS[8]])
        check(f"{t} screen 8: lesson line, Start lesson 1.1, Go to Home", re.search(r"Rules vs\. learning ·\s*7 min · \+10 XP", txt) is not None and btn(pg, "Start lesson 1.1").count() == 1 and btn(pg, "Go to Home").count() == 1)
        check(f"{t} whole intro: no line promises the age stays on the device", not PROMISE.search(txt))
        btn(pg, "Next card").click(); wait(pg, 350)
        check(f"{t} screen 8: Go to Home works from card 2", card_state(pg)["title"] == "Course map")
        body = pg.locator("body").inner_text()
        check(f"{t} nothing saved before the last screen", app_keys(pg) == [])
        btn(pg, "Go to Home").click(); wait(pg, 700)
        check(f"{t} Go to Home -> home page shows, greeting 'Hi, Nova'", pg.url.rstrip("/") == B and not hidden_page(pg) and pg.get_by_text("Hi, Nova", exact=True).count() >= 1)
        check(f"{t} saved on this device: age 13-17, nickname, avatar", ls(pg, AK) == "13-17" and json.loads(ls(pg, PK) or "{}") == {"nickname": "Nova", "avatar": "owl"})
        check(f"{t} header Me button 'Me: Nova'", pg.locator("header").get_by_role("link", name="Me: Nova").count() == 1)
        pg.reload(); wait(pg, 600)
        check(f"{t} reload after finishing -> Home, no intro", pg.get_by_role("heading", name="Learn how AI works").count() == 0 and not hidden_page(pg))
        pg.goto(B + "/me"); wait(pg, 500)
        check(f"{t} Me: 'Hi, Nova', age row '13 to 17'", h1(pg) == "Hi, Nova" and "13 to 17" in pg.get_by_role("region", name="Your data").inner_text())
        you = pg.get_by_role("region", name="You", exact=True)
        check(f"{t} Me: Replay intro + helper at the bottom of the You card", you.get_by_role("button", name="Replay intro").count() == 1 and "See the welcome steps again. Your progress stays as it is." in you.inner_text())
        pg.get_by_label(re.compile("^Nickname")).fill("Nova Star"); wait(pg, 150)
        check(f"{t} nickname editable on Me", json.loads(ls(pg, PK))["nickname"] == "Nova Star")
        sent = [u for (u, d) in reqs if re.search(r"Nova|13-17|13%20to%2017", u + d)]
        check(f"{t} no network call carries the nickname or bracket", sent == [])
        check(f"{t} no console errors or hydration warnings", errs == [])
        c.close()

    # ---------- 1b. Swipe cards: arrows, keys, live region, hint, swipe (mouse and touch), Back keeps the card ----------
    c, pg, errs, reqs = ctx_for(375, 812, "light", has_touch=True)
    pg.goto(B + "/"); wait(pg, 500); to_screen5(pg)
    s0 = card_state(pg)
    check("cards: arrive on card 1, live region empty, hint shown, Previous disabled", s0["title"] == "Units" and s0["status"] == "" and s0["hint"] == "visible" and s0["prevDis"] == "true" and s0["nextDis"] == "false" and s0["dot"] == 0)
    check("cards: only the current card's text is visible; the others are inert",
          pg.evaluate("[...document.querySelectorAll('.sc-text')].map(t => [getComputedStyle(t).visibility, t.inert])") == [["visible", False]] + [["hidden", True]] * 3)
    check("cards: no transition on the text (switches at once); slide 240ms on the pictures",
          pg.evaluate("getComputedStyle(document.querySelector('.sc-track')).transitionDuration") == "0.24s")
    btn(pg, "Previous card").click(force=True); wait(pg, 150)
    check("cards: Previous on card 1 does nothing (aria-disabled, still focusable)", card_state(pg)["title"] == "Units" and card_state(pg)["hint"] == "visible" and pg.evaluate("document.activeElement.getAttribute('aria-label')") == "Previous card")
    btn(pg, "Next card").click(); wait(pg, 350)
    s1 = card_state(pg)
    check("cards: Next -> card 2, 'Card 2 of 4' announced, dot 2, hint hidden (space kept)", s1["title"] == "Lessons" and s1["status"] == "Card 2 of 4" and s1["dot"] == 1 and s1["hint"] == "hidden" and s1["label"] == "Card 2 of 4")
    check("cards: focus stays on Next", pg.evaluate("document.activeElement.getAttribute('aria-label')") == "Next card")
    check("cards: pictures slide (track at -100%)", s1["inline"] == "translateX(-100%)")
    pg.keyboard.press("ArrowRight"); wait(pg, 350)
    check("cards: Right key -> card 3", card_state(pg)["title"] == "Try it" and card_state(pg)["status"] == "Card 3 of 4")
    pg.keyboard.press("ArrowRight"); wait(pg, 350); pg.keyboard.press("ArrowRight"); wait(pg, 350)
    s3 = card_state(pg)
    check("cards: no looping past the last card; Next disabled there", s3["title"] == "Quick check" and s3["nextDis"] == "true")
    pg.keyboard.press("ArrowLeft"); wait(pg, 350)
    check("cards: Left key -> card 3", card_state(pg)["title"] == "Try it")
    # Mouse drag on the text area (pointer events): left = next, small drag = stays
    box = pg.locator(".sc-viewport").bounding_box()
    y = box["y"] + 60; x = box["x"] + box["width"] / 2
    pg.mouse.move(x, y); pg.mouse.down(); pg.mouse.move(x - 20, y, steps=4); pg.mouse.up(); wait(pg, 350)
    check("cards: a 20 px drag doesn't move a card", card_state(pg)["title"] == "Try it")
    pg.mouse.move(x, y); pg.mouse.down(); pg.mouse.move(x - 60, y, steps=4)
    mid = card_state(pg)["inline"]
    pg.mouse.move(x - 120, y, steps=4); pg.mouse.up(); wait(pg, 350)
    check("cards: drag follows the pointer, a 120 px drag left -> next card", "px" in mid and card_state(pg)["title"] == "Quick check")
    # Touch swipe (CDP touch events -> pointer events), right = previous
    cdp = c.new_cdp_session(pg)
    def touch_swipe(x0, y0, dx, dy=0, n=8):
        cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x0, "y": y0}]})
        for k in range(1, n + 1):
            cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": x0 + dx * k / n, "y": y0 + dy * k / n}]})
        cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []}); wait(pg, 400)
    touch_swipe(x, y, 140)
    check("cards: touch swipe right -> previous card", card_state(pg)["title"] == "Try it")
    touch_swipe(x, y, -140)
    check("cards: touch swipe left -> next card", card_state(pg)["title"] == "Quick check")
    t0 = pg.locator(".sc-text.on").bounding_box()
    touch_swipe(t0["x"] + 150, t0["y"] + 20, 130)
    check("cards: swipe also works on the card text", card_state(pg)["title"] == "Try it")
    touch_swipe(x, y, 10, 140)
    check("cards: a vertical drag doesn't move a card", card_state(pg)["title"] == "Try it")
    btn(pg, "Continue").click(); wait(pg)
    check("cards: Continue works from card 3 of 4 -> screen 6 on card 1", h1(pg) == "XP, streaks and badges" and card_state(pg)["title"] == "XP")
    check("cards: hint stays hidden for the rest of this visit", card_state(pg)["hint"] == "hidden")
    btn(pg, "Next card").click(); wait(pg, 350); btn(pg, "Back").click(); wait(pg)
    check("cards: Back to screen 5 keeps its card (Try it)", h1(pg) == "How it works" and card_state(pg)["title"] == "Try it" and card_state(pg)["inline"] == "translateX(-200%)")
    btn(pg, "Continue").click(); wait(pg)
    check("cards: forward again keeps screen 6's card (Day streak)", card_state(pg)["title"] == "Day streak")
    # Keyboard order on a card screen: Back -> Previous card -> Next card -> Continue
    pg.locator(".intro-title").focus()
    order = []
    for _ in range(3):
        pg.keyboard.press("Tab"); order.append(pg.evaluate("(document.activeElement.getAttribute('aria-label') || document.activeElement.innerText || '').trim()"))
    check("cards: after the title, Tab goes Previous card -> Next card -> Continue", order == ["Previous card", "Next card", "Continue"])
    pg.locator(".intro-title").focus(); pg.keyboard.press("Shift+Tab")
    check("cards: Back comes before the title in tab order", pg.evaluate("document.activeElement.innerText.trim()") == "Back")
    check("cards run: no console errors", errs == [])
    c.close()

    # Reduced motion: no slide, no drag-follow (device setting, and the Me page switch)
    for how in ("device", "me-switch"):
        c, pg, errs, reqs = ctx_for(375, 812, "light", reduced_motion="reduce" if how == "device" else "no-preference")
        pg.goto(B + "/"); wait(pg, 500)
        if how == "me-switch":  # what the Me page switch does (saving it would count as app data and skip the intro)
            pg.evaluate("document.documentElement.dataset.motion = 'reduce'")
        to_screen5(pg)
        check(f"reduced motion ({how}): no slide transition", pg.evaluate("getComputedStyle(document.querySelector('.sc-track')).transitionDuration") == "0s")
        box = pg.locator(".sc-viewport").bounding_box(); y = box["y"] + 60; x = box["x"] + box["width"] / 2
        pg.mouse.move(x, y); pg.mouse.down(); pg.mouse.move(x - 80, y, steps=4)
        mid = card_state(pg)["inline"]
        pg.mouse.up(); wait(pg, 200)
        check(f"reduced motion ({how}): no drag-follow, but the swipe still moves a card", "px" not in mid and card_state(pg)["title"] == "Lessons")
        c.close()

    # ---------- 1c. Privacy "Back to the intro" ----------
    c, pg, errs, reqs = ctx_for(375, 812, "light")
    pg.goto(B + "/privacy"); wait(pg, 500)
    check("privacy direct visit: no 'Back to the intro'", btn(pg, "Back to the intro").count() == 0 and pg.locator(".intro-back").count() == 0)
    pg.goto(B + "/"); wait(pg, 500)
    btn(pg, "Start").click(); wait(pg); pg.get_by_label("25 or older").check()
    pg.get_by_role("link", name="Privacy: what we save and why").click(); pg.wait_for_url("**/privacy"); wait(pg, 500)
    check("privacy from the intro: 'Back to the intro' at the bottom, after Questions", btn(pg, "Back to the intro").is_visible()
          and pg.evaluate("(() => { const a = document.querySelector('article'); return a.lastElementChild.classList.contains('intro-back') && a.lastElementChild.previousElementSibling.innerText.startsWith('Email us'); })()"))
    check("privacy from the intro: full width on phones, 48 px tall", abs(pg.locator(".intro-back button").bounding_box()["width"] - pg.locator("article").bounding_box()["width"]) < 1 and pg.locator(".intro-back button").bounding_box()["height"] >= 48)
    btn(pg, "Back to the intro").click(); wait(pg, 600)
    check("Back to the intro -> age screen, Step 2 of 8, title focused, nothing picked", h1(pg) == "How old are you?" and step_label(pg) == "Step 2 of 8" and focused_h1(pg)
          and pg.locator("fieldset input:checked").count() == 0 and pg.url.rstrip("/") == B)
    check("Back to the intro: nothing saved", app_keys(pg) == [])
    pg.get_by_role("link", name="Privacy: what we save and why").click(); pg.wait_for_url("**/privacy"); wait(pg, 400)
    pg.reload(); wait(pg, 600)
    check("privacy from the intro, then reload: no button (memory only)", btn(pg, "Back to the intro").count() == 0)
    pg.goto(B + "/"); wait(pg, 500); btn(pg, "Start").click(); wait(pg)
    pg.get_by_role("link", name="Privacy: what we save and why").click(); pg.wait_for_url("**/privacy"); wait(pg, 400)
    pg.go_back(); wait(pg, 600)
    check("browser Back from Privacy -> the intro where you were", h1(pg) == "How old are you?")
    pg.go_forward(); wait(pg, 600)
    check("…then forward to Privacy: no button (the intro showed again, so it's spent)", pg.get_by_role("heading", name="Privacy", exact=True).count() == 1 and btn(pg, "Back to the intro").count() == 0)
    pg.goto(B + "/about"); wait(pg, 400)
    pg.locator("footer").get_by_role("link", name="Privacy").click(); pg.wait_for_url("**/privacy"); wait(pg, 400)
    check("privacy from the footer link: no button", btn(pg, "Back to the intro").count() == 0)
    check("privacy runs: no console errors or hydration warnings", errs == [])
    c.close()
    c, pg, errs, reqs = ctx_for(1280, 900, "dark")
    pg.goto(B + "/"); wait(pg, 500); btn(pg, "Start").click(); wait(pg)
    pg.get_by_role("link", name="Privacy: what we save and why").click(); pg.wait_for_url("**/privacy"); wait(pg, 500)
    bb = pg.locator(".intro-back button").bounding_box()
    check("@1280 privacy from the intro: button auto width", bb and bb["width"] < 400 and bb["height"] >= 48)
    _os.makedirs(SHOTS_DIR, exist_ok=True); pg.screenshot(path=_os.path.join(SHOTS_DIR, "privacy-back-1280-dark.png"), full_page=True)
    c.close()

    # ---------- 1d. Fit screens 5-8: no scroll, no overlap, all on screen, buttons tappable ----------
    fit_rows = []
    for scheme in ("light", "dark"):
        for W, H in SIZES:
            c, pg, errs, reqs = ctx_for(W, H, scheme, reduced_motion="reduce")
            pg.goto(B + "/"); wait(pg, 500); to_screen5(pg)
            for st in (5, 6, 7, 8):
                wait(pg, 250)
                for k in ((0, 1) if st != 7 else (0,)):
                    if k: btn(pg, "Next card").click(); wait(pg, 200)
                    r = pg.evaluate(FIT_JS)
                    ok = r["scroll"] <= 0 and r["side"] <= 0 and not r["overlaps"] and not r["outside"] and not r["untappable"]
                    pic_ok = (r["picture"] == 0) if (H - 61 - 24) <= 530 else (r["picture"] >= 96)
                    tag = f"fit {scheme} {W}x{H} screen {st}" + (f" card {k + 1}" if st != 7 else "")
                    check(f"{tag}: no scroll, no overlap, on screen, tappable; picture {'hidden' if (H - 61 - 24) <= 530 else str(r['picture']) + 'px'} (last button {r['lastBtn']}px)"
                          + ("" if ok else f" {r}"), ok and pic_ok)
                    fit_rows.append((scheme, W, H, st, r["lastBtn"], r["picture"]))
                    if k == 0: pg.screenshot(path=_os.path.join(SHOTS_DIR, f"fit-{st}-{W}x{H}-{scheme}.png"))
                if st < 8: btn(pg, "Continue").click()
            check(f"fit {scheme} {W}x{H}: no console errors", errs == [])
            c.close()

    # ---------- 2. Keyboard only: skip nickname and avatar, Start lesson 1.1 ----------
    c, pg, errs, reqs = ctx_for(375, 812)
    pg.goto(B + "/"); wait(pg, 500)
    def tab_to(name, max_tabs=15):
        for _ in range(max_tabs):
            pg.keyboard.press("Tab")
            n = pg.evaluate("(document.activeElement.innerText||document.activeElement.getAttribute('aria-label')||'').trim()")
            if n == name: return True
        return False
    ok = tab_to("Start"); pg.keyboard.press("Enter"); wait(pg)
    check("keyboard: Start", ok and h1(pg) == "How old are you?")
    tab_to("Back"); pg.keyboard.press("Tab")  # first radio
    pg.keyboard.press("ArrowDown"); pg.keyboard.press("ArrowDown")  # Under 13 -> 13 to 17 -> 18 to 24
    check("keyboard: arrows pick 18 to 24", pg.get_by_label("18 to 24").is_checked())
    tab_to("Continue"); pg.keyboard.press("Enter"); wait(pg)
    check("keyboard: screen 3", h1(pg) == "What should we call you?")
    tab_to("Skip"); pg.keyboard.press("Enter"); wait(pg)
    check("keyboard: Skip -> screen 4", h1(pg) == "Pick an avatar")
    tab_to("Skip for now", 20); pg.keyboard.press("Enter"); wait(pg)
    check("keyboard: screen 5", h1(pg) == "How it works")
    tab_to("Next card"); pg.keyboard.press("Enter"); wait(pg, 300); pg.keyboard.press("Space"); wait(pg, 300)
    check("keyboard: Enter/Space on Next card -> card 3", card_state(pg)["title"] == "Try it")
    for want in ("XP, streaks and badges", "What's free", "Find your way around"):
        tab_to("Continue"); pg.keyboard.press("Enter"); wait(pg)
    check("keyboard: reached screen 8", h1(pg) == "Find your way around")
    tab_to("Start lesson 1.1"); pg.keyboard.press("Enter"); wait(pg, 900)
    check("keyboard: Start lesson 1.1 opens lesson 1.1", "/lessons/01-rules-vs-learning" in pg.url and not hidden_page(pg))
    check("skipped nickname + avatar: only the age saved", app_keys(pg) == [AK] and ls(pg, AK) == "18-24")
    pg.goto(B + "/"); wait(pg, 500)
    check("skipped nickname: no 'Hi, …' greeting on Home", pg.get_by_text(re.compile(r"^Hi, ")).count() == 0)
    pg.goto(B + "/me"); wait(pg, 500)
    check("skipped nickname: Me shows 'Me' and the person outline", h1(pg) == "Me" and pg.locator("header a[href='/me']").get_attribute("aria-label") == "Me")
    # Replay intro
    pg.get_by_role("button", name="Replay intro").click(); wait(pg, 400)
    check("Replay intro: the intro shows from screen 1, page hidden", h1(pg) == "Learn how AI works" and hidden_page(pg))
    check("Replay: Back shown on screen 1", btn(pg, "Back").count() == 1)
    btn(pg, "Start").click(); wait(pg)
    pg.get_by_role("link", name="Privacy: what we save and why").click(); pg.wait_for_url("**/privacy"); wait(pg, 500)
    check("Replay: privacy link opens a readable privacy page (QA fix 1)", not hidden_page(pg) and pg.get_by_role("heading", name="Privacy", exact=True).is_visible() and pg.get_by_role("heading", name="How old are you?").count() == 0)
    check("Replay: 'Back to the intro' shows on Privacy (age already saved)", btn(pg, "Back to the intro").count() == 1)
    pg.go_back(); pg.wait_for_url("**/me"); wait(pg, 500)
    check("Replay: browser Back returns to the intro where you were (screen 2)", h1(pg) == "How old are you?" and hidden_page(pg))
    check("Replay: saved bracket pre-picked", pg.get_by_label("18 to 24").is_checked())
    pg.get_by_role("link", name="Privacy: what we save and why").click(); pg.wait_for_url("**/privacy"); wait(pg, 500)
    btn(pg, "Back to the intro").click(); wait(pg, 600)
    check("Replay: Back to the intro -> Me, Step 2 of 8, nothing picked, saved age untouched", pg.url.endswith("/me") and h1(pg) == "How old are you?" and step_label(pg) == "Step 2 of 8"
          and pg.locator("fieldset", has_text="Under 13").locator("input:checked").count() == 0 and ls(pg, AK) == "18-24")  # the age question only (Me's Title picker below has "No title" checked)
    btn(pg, "Back").click(); wait(pg); btn(pg, "Back").click(); wait(pg, 600)
    check("Replay: Back on screen 1 leaves the replay, Me shows, nothing changed (QA fix 1)", pg.url.endswith("/me") and not hidden_page(pg) and h1(pg) == "Me" and ls(pg, AK) == "18-24" and app_keys(pg) == [AK])
    pg.goto(B + "/privacy"); wait(pg, 400)
    check("Replay left: Privacy shows no button", btn(pg, "Back to the intro").count() == 0)
    pg.goto(B + "/me"); wait(pg, 400)
    pg.reload(); wait(pg, 500)
    check("Replay left: reload stays on Me (no intro)", h1(pg) == "Me" and not hidden_page(pg))
    pg.get_by_role("button", name="Replay intro").click(); wait(pg, 400)
    btn(pg, "Start").click(); wait(pg)
    check("Replay: saved bracket pre-picked again", pg.get_by_label("18 to 24").is_checked())
    btn(pg, "Continue").click(); wait(pg); btn(pg, "Skip").click(); wait(pg)
    check("Replay, nickname skipped: preview after picking says just 'Hi'", (pg.locator("fieldset label").nth(0).click() or True) and pg.wait_for_timeout(150) is None and pg.get_by_text("Hi", exact=True).count() == 1)
    btn(pg, "Continue").click(); wait(pg, 250)
    check("Replay starts the cards at card 1", card_state(pg)["title"] == "Units")
    for _ in range(3): btn(pg, "Continue").click(); wait(pg, 250)
    btn(pg, "Go to Home").click(); wait(pg, 700)
    check("Replay finished: Home, progress kept, avatar now Robot", pg.url.rstrip("/") == B and ls(pg, AK) == "18-24" and json.loads(ls(pg, PK) or "{}") == {"avatar": "robot"})
    check("keyboard run: no console errors", errs == [])
    c.close()

    # ---------- 3. Under 13: stop screen, nothing saved ----------
    c, pg, errs, reqs = ctx_for(375, 812)
    pg.goto(B + "/"); wait(pg, 500)
    btn(pg, "Start").click(); wait(pg)
    pg.get_by_label("Under 13").check(); btn(pg, "Continue").click(); wait(pg)
    stop = pg.get_by_role("region", name="Thanks for telling us")
    check("under 13: stop screen", stop.count() == 1 and focused_h1(pg))
    check("under 13: no dots, no Back, no buttons", pg.locator("i.intro-dot").count() == 0 and pg.locator("main button, #site-content button").filter(has=pg.locator(":visible")).count() == 0 and btn(pg, "Back").count() == 0 and stop.get_by_role("button").count() == 0)
    check("under 13: copy", "LoomaStack is for people 13 and older, so it's not open to you yet." in stop.inner_text() and "We didn't save your answer or anything else about you." in stop.inner_text())
    check("under 13: nothing saved (local + session)", app_keys(pg) == [] and pg.evaluate("Object.keys(sessionStorage).filter(k=>k.startsWith('ai-academy:')).length") == 0)
    pg.reload(); wait(pg, 500)
    check("under 13: reload asks again (intro)", h1(pg) == "Learn how AI works")
    check("under 13: no console errors", errs == [])
    c.close()
    # Replay then under 13 removes everything
    c, pg, errs, reqs = ctx_for(375, 812)
    pg.goto(B + "/privacy"); pg.evaluate(f"localStorage.setItem('{AK}','13-17');localStorage.setItem('{LK}','[1]');localStorage.setItem('{PK}','{{\"nickname\":\"Nova\"}}')")
    pg.goto(B + "/me"); wait(pg, 500); pg.get_by_role("button", name="Replay intro").click(); wait(pg, 300)
    btn(pg, "Start").click(); wait(pg); pg.get_by_label("Under 13").check(); btn(pg, "Continue").click(); wait(pg)
    check("replay then under 13: stop screen, all app data removed", pg.get_by_role("region", name="Thanks for telling us").count() == 1 and app_keys(pg) == [])
    c.close()

    # ---------- 4. Existing learners and old brackets ----------
    rewards = json.dumps({"earned": {"lesson:1": "2026-12-05", "lesson:2": "2026-12-06", "badge:first-step": "2026-12-05"}, "streak": {"count": 3, "best": 3, "lastDay": "2026-12-06", "lastAt": 1796600000000, "freezes": 1, "freezeWeek": "2026-11-30"}})
    for old, want in (("13-15", "13 to 17"), ("16-17", "13 to 17"), ("18+", "Not set")):
        c, pg, errs, reqs = ctx_for(375, 812)
        pg.goto(B + "/privacy")
        pg.evaluate(f"localStorage.setItem('{AK}','{old}');localStorage.setItem('{LK}','[1,2]');localStorage.setItem('{RK}',{json.dumps(rewards)})")
        chips_before = None
        pg.goto(B + "/"); wait(pg, 600)
        check(f"old {old} + progress: lands on Home, no intro, no question", not hidden_page(pg) and pg.get_by_role("heading", name="Learn how AI works").count() == 0 and pg.get_by_role("heading", name="Welcome! How old are you?").count() == 0)
        check(f"old {old}: lessons and rewards unchanged", ls(pg, LK) == "[1,2]" and ls(pg, RK) == rewards)
        check(f"old {old}: saved value now {'13-17' if old != '18+' else '18+ (kept)'}", ls(pg, AK) == ("13-17" if old != "18+" else "18+"))
        pg.goto(B + "/me"); wait(pg, 500)
        data = pg.get_by_role("region", name="Your data")
        check(f"old {old}: Me age row '{want}' with Change", want in data.inner_text() and data.get_by_role("button", name=re.compile("^Change")).count() == 1)
        if old == "18+":
            data.get_by_role("button", name=re.compile("^Change")).click(); wait(pg, 400)
            check("old 18+: Change asks the age question (new brackets), not the intro", pg.get_by_role("heading", name="Welcome! How old are you?").count() == 1 and pg.get_by_label("25 or older").count() == 1 and pg.get_by_label("18 or older").count() == 0)
            q = pg.locator("section[aria-labelledby=age-title]").inner_text()
            check("standalone age question: 'is for people aged 13 and older.' kept, no 'stays on this device' promise", "LoomaStack is for people aged 13 and older." in q and not PROMISE.search(q))
            pg.get_by_label("18 to 24").check(); btn(pg, "Continue").click(); wait(pg, 500)
            check("old 18+: picks 18 to 24 on Me", ls(pg, AK) == "18-24" and "18 to 24" in pg.get_by_role("region", name="Your data").inner_text() and ls(pg, RK) == rewards)
        check(f"old {old}: no console errors", errs == [])
        c.close()

    # ---------- 5. Privacy page, reduced motion ----------
    c, pg, errs, reqs = ctx_for(1280, 900, reduced_motion="reduce")
    pg.goto(B + "/privacy"); wait(pg, 300)
    txt = pg.locator("article").inner_text()
    check("privacy: new age line", "Your age range (13 to 17, 18 to 24, or 25 or older), so we don't ask every time." in txt)
    check("privacy: nickname line", "Your nickname and avatar, only if you pick them in the intro or on the Me page." in txt and "You can pick a nickname in the intro or on the Me page if you like." in txt)
    check("privacy: old brackets gone", "13 to 15" not in txt and "16 to 17" not in txt and "18 or older" not in txt)
    pg.goto(B + "/"); wait(pg, 400)
    check("reduced motion: no fade, no dot transition", pg.evaluate("getComputedStyle(document.querySelector('.intro-fade')).animationName") == "none" and pg.evaluate("getComputedStyle(document.querySelector('.intro-dot')).transitionDuration") in ("0s",))
    check("privacy + intro load: no console errors or hydration warnings", errs == [])
    c.close()

    # ---------- 6. Screenshots: every screen at 375 and 1280, dark and light ----------
    shots = []
    for scheme in ("dark", "light"):
        for W, H in ((375, 812), (1280, 900)):
            c, pg, errs, reqs = ctx_for(W, H, scheme, reduced_motion="reduce")
            pg.goto(B + "/"); wait(pg, 600)
            def shot(name):
                f = _os.path.join(SHOTS_DIR, f"{name}-{W}-{scheme}.png"); pg.screenshot(path=f, full_page=True); shots.append(f)
            shot("1-welcome"); btn(pg, "Start").click(); wait(pg)
            pg.get_by_label("13 to 17").check(); shot("2-age")
            btn(pg, "Continue").click(); wait(pg); pg.get_by_label(re.compile("^Nickname")).fill("Nova"); shot("3-nickname")
            btn(pg, "Continue").click(); wait(pg); pg.locator("fieldset label").nth(0).click(); wait(pg, 150); shot("4-avatar")
            btn(pg, "Continue").click(); wait(pg, 500); shot("5-how-it-works")
            btn(pg, "Continue").click(); wait(pg, 500); shot("6-rewards")
            btn(pg, "Continue").click(); wait(pg, 500); shot("7-whats-free")
            btn(pg, "Continue").click(); wait(pg, 500); shot("8-find-your-way")
            btn(pg, "Go to Home").click(); wait(pg, 700)
            pg.goto(B + "/me"); wait(pg, 500); shot("me-replay-intro")
            check(f"screens {scheme}@{W}: no console errors", errs == [])
            c.close()
            c, pg, errs, reqs = ctx_for(W, H, scheme, reduced_motion="reduce")
            pg.goto(B + "/"); wait(pg, 500); btn(pg, "Start").click(); wait(pg)
            btn(pg, "Continue").click(); wait(pg, 150); shot("state-age-error")
            pg.get_by_label("Under 13").check(); btn(pg, "Continue").click(); wait(pg); shot("stop-under-13")
            c.close()
    print("screenshots:", len(shots), "in", SHOTS_DIR)
    b.close()

passed = sum(1 for _, ok in res if ok)
print(f"{passed}/{len(res)} passed")

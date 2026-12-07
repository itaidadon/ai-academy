# Brief #27: first-visit intro (onboarding), Replay intro on Me, new age brackets, old-bracket migration.
# Also saves a screenshot of every intro screen (and the stop screen and Me) at 375 and 1280 px, dark and light,
# in QA_SHOTS/onboarding/.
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
def step_label(pg): return pg.locator("p .sr-only", has_text=re.compile(r"^Step \d of 7$")).inner_text() if pg.locator("p .sr-only", has_text=re.compile(r"^Step \d of 7$")).count() else None
def wait(pg, ms=300): pg.wait_for_timeout(ms)
def btn(pg, name): return pg.get_by_role("button", name=name, exact=True)

BETA = "This is the beta, so everything you see is free right now. This will change after the beta, using your feedback."

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])

    def ctx_for(W=375, H=812, scheme="dark", **kw):
        c = b.new_context(viewport={"width": W, "height": H}, color_scheme=scheme, device_scale_factor=1, **kw)
        pg = c.new_page(); errs = []; reqs = []
        pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("request", lambda r: reqs.append((r.url, r.post_data or "")))
        return c, pg, errs, reqs

    # ---------- 1. Fresh browser: the full flow with the mouse, nickname + avatar, Go to Home ----------
    for W in (375, 1280):
        t = f"@{W}"
        c, pg, errs, reqs = ctx_for(W, 812 if W == 375 else 900)
        pg.goto(B + "/"); wait(pg, 500)
        check(f"{t} fresh browser: intro, page hidden", h1(pg) == "Learn how AI works" and hidden_page(pg))
        check(f"{t} screen 1: 7 dots, 'Step 1 of 7', no Back", pg.locator("i.intro-dot").count() == 7 and step_label(pg) == "Step 1 of 7" and btn(pg, "Back").count() == 0)
        check(f"{t} screen 1: copy", "LoomaStack teaches how AI works, with short lessons you do, not watch. It's for anyone aged 13 and older." in pg.content().replace("&#x27;", "'") and pg.get_by_text("Takes about a minute. No account, no email, no ads.").count() == 1)
        check(f"{t} screen 1: decorative avatars hidden from screen readers", pg.locator("[aria-hidden=true] svg").count() >= 8)
        check(f"{t} screen 1: title focused with no visible ring (QA fix 3)", focused_h1(pg) and pg.evaluate("getComputedStyle(document.activeElement).boxShadow") == "none")
        tops = pg.evaluate("[...document.querySelectorAll('[aria-hidden=true].grid > span')].filter(e => e.getBoundingClientRect().width > 0).map(e => Math.round(e.getBoundingClientRect().top))")
        rows = sorted(set(tops))
        check(f"{t} screen 1: avatar row {'4 x 2' if W == 375 else 'one row of 8'} (QA fix 4)", len(tops) == 8 and (([tops.count(r) for r in rows] == [4, 4]) if W == 375 else len(rows) == 1))
        check(f"{t} no sideways scroll", pg.evaluate("document.documentElement.scrollWidth <= innerWidth"))
        btn(pg, "Start").click(); wait(pg)
        check(f"{t} screen 2: title focused, Back, Step 2 of 7", h1(pg) == "How old are you?" and focused_h1(pg) and btn(pg, "Back").count() == 1 and step_label(pg) == "Step 2 of 7")
        check(f"{t} screen 2: four brackets", [x.strip() for x in pg.locator("fieldset label").all_inner_texts()] == ["Under 13", "13 to 17", "18 to 24", "25 or older"])
        check(f"{t} screen 2: privacy link", pg.get_by_role("link", name="Privacy: what we save and why").get_attribute("href") == "/privacy")
        btn(pg, "Continue").click(); wait(pg, 200)
        check(f"{t} screen 2: nothing picked -> error, focus on first radio", pg.get_by_text("Please pick one to continue.").count() == 1 and pg.evaluate("document.activeElement.type") == "radio")
        btn(pg, "Back").click(); wait(pg)
        check(f"{t} Back from 2 -> 1", h1(pg) == "Learn how AI works")
        btn(pg, "Start").click(); wait(pg)
        pg.get_by_label("13 to 17").check(); btn(pg, "Continue").click(); wait(pg)
        check(f"{t} screen 3: nickname, Step 3 of 7", h1(pg) == "What should we call you?" and step_label(pg) == "Step 3 of 7")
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
        check(f"{t} screen 5: how it works, 4 steps", h1(pg) == "How it works" and pg.locator("ol li").count() == 4)
        btn(pg, "Continue").click(); wait(pg)
        check(f"{t} screen 6: rewards; sample chips aria-hidden", h1(pg) == "XP, streaks and badges" and pg.locator("[aria-hidden=true]", has_text="+10 XP").count() == 1 and pg.locator("li [aria-hidden=true]", has_text="3").count() >= 1)
        btn(pg, "Back").click(); wait(pg)
        check(f"{t} Back from 6 -> 5", h1(pg) == "How it works")
        btn(pg, "Continue").click(); wait(pg); btn(pg, "Continue").click(); wait(pg)
        body = pg.locator("body").inner_text()
        check(f"{t} screen 7: What's free, Step 7 of 7", h1(pg) == "What's free" and step_label(pg) == "Step 7 of 7")
        check(f"{t} screen 7: beta note word for word in its own role=note box", pg.get_by_role("note").inner_text().strip() == BETA)
        check(f"{t} screen 7: physical AI 'coming soon'", "Physical AI projects, with a simulator or real boards, are coming soon." in body)
        check(f"{t} screen 7: no prices", not re.search(r"[$€£]|price|/month|per month", body, re.I))
        check(f"{t} screen 7: lesson line", re.search(r"Rules vs\. learning ·\s*7 min · \+10 XP", body) is not None and btn(pg, "Start lesson 1.1").count() == 1 and btn(pg, "Go to Home").count() == 1)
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
        check(f"{t} no console errors", errs == [])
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
    for want in ("XP, streaks and badges", "What's free"):
        tab_to("Continue"); pg.keyboard.press("Enter"); wait(pg)
    check("keyboard: reached screen 7", h1(pg) == "What's free")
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
    pg.go_back(); pg.wait_for_url("**/me"); wait(pg, 500)
    check("Replay: browser Back returns to the intro where you were (screen 2)", h1(pg) == "How old are you?" and hidden_page(pg))
    btn(pg, "Back").click(); wait(pg); btn(pg, "Back").click(); wait(pg, 600)
    check("Replay: Back on screen 1 leaves the replay, Me shows, nothing changed (QA fix 1)", pg.url.endswith("/me") and not hidden_page(pg) and h1(pg) == "Me" and ls(pg, AK) == "18-24" and app_keys(pg) == [AK])
    pg.reload(); wait(pg, 500)
    check("Replay left: reload stays on Me (no intro)", h1(pg) == "Me" and not hidden_page(pg))
    pg.get_by_role("button", name="Replay intro").click(); wait(pg, 400)
    btn(pg, "Start").click(); wait(pg)
    check("Replay: saved bracket pre-picked", pg.get_by_label("18 to 24").is_checked())
    btn(pg, "Continue").click(); wait(pg); btn(pg, "Skip").click(); wait(pg)
    check("Replay, nickname skipped: preview after picking says just 'Hi'", (pg.locator("fieldset label").nth(0).click() or True) and pg.wait_for_timeout(150) is None and pg.get_by_text("Hi", exact=True).count() == 1)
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
            btn(pg, "Continue").click(); wait(pg); shot("5-how-it-works")
            btn(pg, "Continue").click(); wait(pg); shot("6-rewards")
            btn(pg, "Continue").click(); wait(pg); shot("7-whats-free")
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

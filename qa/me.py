# Brief #21: the Me page (/me), header Me button, nickname greeting, avatar, theme, reduce motion, Clear.
import os as _os  # paths: the repo this file sits in (REPO), screenshots in QA_SHOTS, Chrome in CHROME
REPO = _os.environ.get("REPO", _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))))
SHOTS_DIR = _os.environ.get("QA_SHOTS", "/tmp/qa-shots")
for _d in ("", "units", "locks", "polish", "vault"): _os.makedirs(_os.path.join(SHOTS_DIR, _d), exist_ok=True)
CHROME = _os.environ.get("CHROME", "/usr/bin/google-chrome")
import re, os
from playwright.sync_api import sync_playwright
B = os.environ.get("BASE", "http://localhost:8788")
PK, MK = "ai-academy:profile:v1", "ai-academy:motion:v1"
res = []
def check(n, c): res.append((n, bool(c))); print(("PASS " if c else "FAIL ") + n)
def ls(pg, k): return pg.evaluate(f"localStorage.getItem('{k}')")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    for scheme in ["dark", "light"]:
        for W, H in [(375, 812), (1280, 900)]:
            t = f"{scheme}@{W}"
            ctx = b.new_context(viewport={"width": W, "height": H}, color_scheme=scheme); pg = ctx.new_page(); errs = []
            pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None); pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.goto(B + "/privacy"); pg.evaluate("localStorage.setItem('ai-academy:age-range:v1','13-17')")
            pg.goto(B + "/"); pg.wait_for_timeout(400)
            me = pg.locator("header").get_by_role("link", name="Me", exact=True)
            bb = me.bounding_box()
            check(f"{t} header Me button there, 44px, named 'Me'", me.count() == 1 and bb["width"] >= 44 and bb["height"] >= 44)
            check(f"{t} header fits: no sideways scroll", pg.evaluate("document.documentElement.scrollWidth <= innerWidth"))
            # Brief #29: the text wordmark is the only brand in the header now, so it shows at every width.
            wm = pg.locator("header a[href='/'] [data-brand-mark]", has_text="Glimzu")
            check(f"{t} wordmark shown, and it names the home link", wm.bounding_box()["width"] > 20 and pg.locator("header").get_by_role("link", name="Glimzu").count() == 1)
            check(f"{t} home: no greeting without a nickname", pg.get_by_text(re.compile(r"^Hi, ")).count() == 0)
            me.click(); pg.wait_for_url("**/me"); pg.wait_for_timeout(300)
            check(f"{t} /me: heading 'Me', Me button marked current", pg.get_by_role("heading", level=1).inner_text() == "Me" and pg.locator("header a[href='/me']").get_attribute("aria-current") == "page")
            for s in ["You", "Appearance", "Progress at a glance", "Your data"]:
                check(f"{t} section '{s}'", pg.get_by_role("region", name=s, exact=True).count() == 1)
            check(f"{t} no Account placeholder", pg.get_by_text("Account").count() == 0)
            nick = pg.get_by_label(re.compile("^Nickname"))
            check(f"{t} nickname has label and hint", nick.get_attribute("aria-describedby") == "me-nickname-hint" and "Not your real name" in pg.locator("#me-nickname-hint").inner_text())
            nick.fill("Nova!"); pg.wait_for_timeout(150)
            check(f"{t} bad nickname: not saved, error shown and linked", ls(pg, PK) is None and nick.get_attribute("aria-invalid") == "true" and "me-nickname-error" in nick.get_attribute("aria-describedby"))
            nick.fill("  Nova "); pg.wait_for_timeout(150)
            check(f"{t} nickname saved trimmed, greeting 'Hi, Nova'", '"nickname":"Nova"' in (ls(pg, PK) or "") and pg.get_by_role("heading", level=1).inner_text() == "Hi, Nova")
            check(f"{t} header button now 'Me: Nova'", pg.locator("header").get_by_role("link", name="Me: Nova").count() == 1)
            radios = pg.get_by_role("radiogroup", name="Avatar") if pg.get_by_role("radiogroup", name="Avatar").count() else pg.locator("fieldset")
            av = pg.locator("input[name=me-avatar]")
            check(f"{t} 8 avatar radios with names", av.count() == 8 and [av.nth(i).get_attribute("aria-label") for i in range(8)] == ["Robot", "Rocket", "Owl", "Planet", "Cube", "Leaf", "Bolt", "Wave"])
            tiles = pg.locator("fieldset label")
            check(f"{t} avatar tiles 44px+", all(tiles.nth(i).bounding_box()["width"] >= 44 for i in range(8)))
            tiles.nth(2).click(); pg.wait_for_timeout(150)
            check(f"{t} pick Owl: saved, nickname kept", ls(pg, PK) == '{"nickname":"Nova","avatar":"owl"}')
            av.nth(2).focus(); pg.keyboard.press("ArrowRight"); pg.wait_for_timeout(150)
            check(f"{t} arrow key moves to Planet and saves", '"avatar":"planet"' in ls(pg, PK) and av.nth(3).is_checked())
            check(f"{t} focus ring drawn on the picked tile", "rgb" in tiles.nth(3).evaluate("e => getComputedStyle(e).boxShadow"))
            check(f"{t} header shows the avatar drawing", pg.locator("header a[href='/me'] svg circle[r='7']").count() == 1)
            # Theme radiogroup
            tg = pg.get_by_role("radiogroup", name="Theme")
            check(f"{t} theme radiogroup Device/Dark/Light, Device checked", [x.inner_text().strip() for x in tg.get_by_role("radio").all()] == ["Device", "Dark", "Light"] and tg.get_by_role("radio", name="Device").get_attribute("aria-checked") == "true")
            other = "Light" if scheme == "dark" else "Dark"
            tg.get_by_role("radio", name=other).click(); pg.wait_for_timeout(150)
            check(f"{t} pick {other}: saved and applied", ls(pg, "ai-academy:theme:v1") == other.lower() and pg.evaluate("document.documentElement.dataset.theme") == other.lower())
            tg.get_by_role("radio", name=other).focus(); pg.keyboard.press("ArrowLeft" if other == "Light" else "ArrowRight"); pg.wait_for_timeout(150)
            tg.get_by_role("radio", name="Device").click(); pg.wait_for_timeout(150)
            check(f"{t} Device removes the key", ls(pg, "ai-academy:theme:v1") is None and pg.evaluate("document.documentElement.dataset.theme") is None)
            check(f"{t} theme switch gone from the footer", pg.locator("footer [role=group]").count() == 0)
            # Reduce motion
            sw = pg.get_by_role("switch", name="Reduce motion")
            check(f"{t} motion switch off, 44px", sw.get_attribute("aria-checked") == "false" and sw.bounding_box()["height"] >= 44)
            sw.click(); pg.wait_for_timeout(150)
            check(f"{t} motion on: saved, html data-motion=reduce", ls(pg, MK) == "reduce" and pg.evaluate("document.documentElement.dataset.motion") == "reduce" and sw.get_attribute("aria-checked") == "true")
            pg.goto(B + "/course", wait_until="commit"); pg.wait_for_selector("body", state="attached")
            early = pg.evaluate("document.documentElement.dataset.motion"); pg.wait_for_timeout(300)
            check(f"{t} motion applied before paint on reload ({early})", early == "reduce")
            check(f"{t} motion: CSS turns transitions off", pg.evaluate("getComputedStyle(document.querySelector('a')).transitionDuration") in ("0s", "0s, 0s"))
            # Home greeting
            pg.goto(B + "/"); pg.wait_for_timeout(300)
            check(f"{t} home greeting 'Hi, Nova'", pg.get_by_text("Hi, Nova", exact=True).count() == 1)
            # Progress and data sections
            pg.goto(B + "/me"); pg.wait_for_timeout(400)
            prog = pg.get_by_role("region", name="Progress at a glance", exact=True)
            check(f"{t} rings: XP, streak, badges; links to My builds and Vault", prog.get_by_text("XP", exact=True).count() == 1 and prog.get_by_text(re.compile(r"day streak")).count() == 1 and prog.get_by_role("link", name="My builds").count() == 1 and prog.get_by_role("link", name=re.compile(r"^Vault · [0-9]+.[0-9]+")).count() == 1)
            data = pg.get_by_role("region", name="Your data", exact=True)
            check(f"{t} age range shown with Change", "13 to 17" in data.inner_text() and data.get_by_role("button", name=re.compile("Change")).count() == 1)
            check(f"{t} Privacy link", data.get_by_role("link", name="Privacy: what we save and why").get_attribute("href") == "/privacy")
            small = pg.evaluate("""[...document.querySelectorAll('main a, main button, main input:not([type=radio])')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.height < 44 }).map(e => e.outerHTML.slice(0, 80))""")
            check(f"{t} every control 44px+ {small}", not small)
            tiny = pg.evaluate("""[...document.querySelectorAll('main *')].filter(e => e.childNodes.length && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 13 && !e.closest('.sr-only')).map(e => e.textContent.slice(0, 30))""")
            check(f"{t} text 13px+ {tiny}", not tiny)
            check(f"{t} /me: no sideways scroll", pg.evaluate("document.documentElement.scrollWidth <= innerWidth"))
            pg.screenshot(path=f"/tmp/me-{t}.png", full_page=True)
            # Clear (asks first) wipes profile and motion
            data.get_by_role("button", name=re.compile("Clear my progress")).click()
            check(f"{t} Clear asks first and names nickname and motion", "nickname" in data.inner_text() and "motion" in data.inner_text() and ls(pg, PK) is not None)
            pg.get_by_role("button", name="Yes, clear it").click(); pg.wait_for_timeout(300)
            check(f"{t} Clear: profile and motion gone, data-motion off", ls(pg, PK) is None and ls(pg, MK) is None and pg.evaluate("document.documentElement.dataset.motion") is None)
            # Under 13 wipes them too
            pg.evaluate(f"""localStorage.setItem('{PK}','{{"nickname":"Nova"}}');localStorage.setItem('{MK}','reduce')""")
            pg.goto(B + "/"); pg.wait_for_timeout(300)
            check(f"{t} age gate hides the Me button", not pg.locator("header a[href='/me']").is_visible())
            pg.get_by_label("Under 13").check(); pg.get_by_role("button", name=re.compile("Continue", re.I)).click(); pg.wait_for_timeout(300)
            check(f"{t} under 13: profile and motion gone", ls(pg, PK) is None and ls(pg, MK) is None and pg.evaluate("document.documentElement.dataset.motion") is None)
            check(f"{t} no console errors {errs}", not errs)
            ctx.close()
    print(f"{sum(c for _, c in res)}/{len(res)} passed")

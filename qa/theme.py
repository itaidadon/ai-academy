# Brief #17 step 5 (moved to the Me page in #21): Theme radio group Device / Dark / Light. Saved as ai-academy:theme:v1, applied before paint, wiped by Clear.
import os as _os  # paths: the repo this file sits in (REPO), screenshots in QA_SHOTS, Chrome in CHROME
REPO = _os.environ.get("REPO", _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))))
SHOTS_DIR = _os.environ.get("QA_SHOTS", "/tmp/qa-shots")
for _d in ("", "units", "locks", "polish", "vault"): _os.makedirs(_os.path.join(SHOTS_DIR, _d), exist_ok=True)
CHROME = _os.environ.get("CHROME", "/usr/bin/google-chrome")
import re
from playwright.sync_api import sync_playwright
B = __import__("os").environ.get("BASE", "http://localhost:8788")
K = "ai-academy:theme:v1"
res = []
def check(n, c): res.append((n, bool(c))); print(("PASS " if c else "FAIL ") + n)
BG = {"dark": "rgb(11, 22, 34)", "light": "rgb(247, 245, 240)"}
def bg(pg): return pg.evaluate("getComputedStyle(document.body).backgroundColor")
def pressed(pg): return [b.inner_text().strip() for b in pg.get_by_role("radiogroup", name="Theme").locator("[role=radio][aria-checked=true]").all()]
def opt(pg, name): return pg.get_by_role("radiogroup", name="Theme").get_by_role("radio", name=name)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    for device in ["dark", "light"]:
        other = "light" if device == "dark" else "dark"
        for W, H in [(375, 812), (1280, 900)]:
            t = f"@{W} device {device}"
            ctx = b.new_context(viewport={"width": W, "height": H}, color_scheme=device); pg = ctx.new_page(); errs = []
            pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None); pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.goto(B + "/privacy"); pg.evaluate("localStorage.setItem('ai-academy:age-range:v1','18+')")
            pg.goto(B + "/me"); pg.wait_for_timeout(400)
            check(f"{t} no pick: follows the device, nothing saved, 'Device' checked", bg(pg) == BG[device] and pg.evaluate(f"localStorage.getItem('{K}')") is None and pg.evaluate("document.documentElement.dataset.theme") is None and pressed(pg) == ["Device"])
            sw = opt(pg, other.title())
            check(f"{t} theme choices 44px+", all(x.bounding_box()["height"] >= 44 for x in pg.get_by_role("radiogroup", name="Theme").get_by_role("radio").all()))
            sw.focus(); pg.keyboard.press("Enter"); pg.wait_for_timeout(200)
            check(f"{t} pick {other} by keyboard: page switches, saved", bg(pg) == BG[other] and pg.evaluate(f"localStorage.getItem('{K}')") == other and pressed(pg) == [other.title()])
            check(f"{t} focus ring shows on the switch", "rgb" in pg.evaluate("getComputedStyle(document.activeElement).boxShadow"))
            # Applied before paint: the head script sets it before any app code runs
            pg.goto(B + "/me", wait_until="commit"); pg.wait_for_selector("body", state="attached")
            early = pg.evaluate("document.documentElement.dataset.theme")
            pg.wait_for_timeout(300)
            check(f"{t} reload: pick kept and set before the page's own code ({early})", early == other and bg(pg) == BG[other])
            opt(pg, device.title()).click(); pg.wait_for_timeout(150)
            check(f"{t} pick {device} back", bg(pg) == BG[device] and pg.evaluate(f"localStorage.getItem('{K}')") == device)
            opt(pg, other.title()).click()
            # Clear my progress wipes it, live
            pg.goto(B + "/privacy"); pg.wait_for_timeout(300)
            pg.get_by_role("button", name="Clear my progress on this device").click(); pg.get_by_role("button", name="Yes, clear it").click(); pg.wait_for_timeout(300)
            check(f"{t} Clear: theme key gone, back to the device theme at once", pg.evaluate(f"localStorage.getItem('{K}')") is None and pg.evaluate("document.documentElement.dataset.theme") is None and bg(pg) == BG[device])
            check(f"{t} Clear: done text names the theme", pg.get_by_text(re.compile("theme, motion")).count() >= 1)
            # Under 13 wipes it too
            pg.evaluate(f"localStorage.setItem('{K}','{other}')"); pg.goto(B + "/"); pg.wait_for_timeout(300)
            pg.get_by_label("Under 13").check(); pg.get_by_role("button", name=re.compile("Continue", re.I)).click(); pg.wait_for_timeout(300)
            check(f"{t} under 13: theme key gone too", pg.evaluate(f"localStorage.getItem('{K}')") is None and bg(pg) == BG[device])
            check(f"{t} no console errors {errs}", not errs)
            ctx.close()
    # Both themes on a page full of states: no sideways scroll
    print(f"{sum(c for _, c in res)}/{len(res)} passed")

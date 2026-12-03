# Brief #27 (Itai, Dec 3 12:50pm): lesson 1.8's night-light room (scene: room). Layers by time, the lamp
# following the line, the chart's "now" marker, Play/Pause/Replay, a 3s hold + card at each event (announced
# once), Skip ahead, reduced-motion steps, keyboard, both themes at 375 and 1280.
import os as _os
REPO = _os.environ.get("REPO", _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))))
SHOTS_DIR = _os.environ.get("QA_SHOTS", "/tmp/qa-shots"); _os.makedirs(SHOTS_DIR, exist_ok=True)
CHROME = _os.environ.get("CHROME", "/usr/bin/google-chrome")
import json, re, time
from playwright.sync_api import sync_playwright
B = _os.environ.get("BASE", "http://localhost:8788")
L = {l["order"]: l for l in json.load(open(REPO + "/lib/lessons.generated.json"))}
W8 = next(w for w in L[8]["widgets"] if w.get("kind") == "thresholdSlider")
EVENTS = [it for it in W8["items"] if it["note"]]
res = []
def check(n, c): res.append((n, bool(c))); print(("PASS " if c else "FAIL ") + n)
def op(sec, layer): return float(sec.locator(f"[data-l='{layer}']").first.evaluate("e => getComputedStyle(e).opacity"))
def room(pg): return pg.locator("section").filter(has=pg.get_by_role("heading", name="The night-light", exact=True)).first
def page(b, scheme, W, H, T=None, speed=None, motion="no-preference"):
    ctx = b.new_context(viewport={"width": W, "height": H}, color_scheme=scheme, reduced_motion=motion)
    if T is not None: ctx.add_init_script(f"window.__AIA_ROOM_T = {T}")
    if speed: ctx.add_init_script(f"window.__AIA_ROOM_SPEED = {speed}")
    pg = ctx.new_page(); errs = []
    pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None); pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(B + "/privacy"); pg.evaluate("localStorage.setItem('ai-academy:age-range:v1','18+')")
    pg.goto(B + f"/lessons/{L[8]['slug']}"); pg.wait_for_timeout(700)
    return ctx, pg, errs
check(f"lesson 08's timeline uses scene: room, 3 events ({[e['time'] for e in EVENTS]})", W8["scene"] == "room" and [e["time"] for e in EVENTS] == ["2am", "1pm", "2pm"])
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    for scheme in ["dark", "light"]:
        for W, H in [(375, 812), (1280, 900)]:
            t = f"{scheme}@{W}"
            # Fixed times: layers and readouts
            for T, want in [(8, dict(time="8am", reading="50", lamp="Off", lean=0, dog=0, phone=0)), (13, dict(time="1pm", reading="12", lamp="On", lean=1, dog=0, phone=0)),
                            (14.5, dict(time="2:30pm", lamp="On", lean=0, dog=1, phone=0)), (2, dict(time="2am", reading="70", lamp="Off", lean=0, dog=0, phone=1)), (22, dict(time="10pm", reading="8", lamp="On", lean=0, dog=0, phone=0))]:
                ctx, pg, errs = page(b, scheme, W, H, T=T)
                sec = room(pg)
                got = {k: sec.locator(f"[data-room='{k}']").inner_text() for k in ("time", "reading", "lamp")}
                lay = dict(lean=op(sec, "person-lean"), dog=op(sec, "dog-nap"), phone=op(sec, "person-phone"))
                lamp_on = op(sec, "lamp-on")
                ok = got["time"] == want["time"] and got["lamp"] == want["lamp"] and ("reading" not in want or got["reading"] == want["reading"]) and all(abs(lay[k] - want[k]) < 0.01 for k in ("lean", "dog", "phone")) and (lamp_on > 0.5) == (want["lamp"] == "On")
                check(f"{t} at {want['time']}: readouts {got}, layers {lay}", ok)
                if T == 13:
                    sun, stars = op(sec, "sun"), op(sec, "stars")
                    mk = sec.locator("[data-now-marker]")
                    check(f"{t} 1pm: sun up, no stars, chart marker shown", sun == 1 and stars == 0 and mk.count() == 1)
                    # The lamp follows the line: raise to 10 -> reading 12 is above -> lamp off
                    sec.locator("input[type=range]").fill("10"); pg.wait_for_timeout(300)
                    check(f"{t} line 10: lamp follows at once (Off at 1pm)", sec.locator("[data-room='lamp']").inner_text() == "Off" and op(sec, "lamp-on") < 0.5)
                    scene = sec.locator(".night-room")
                    check(f"{t} scene is one labelled image; fits ({scene.bounding_box()['width']:.0f}px)", scene.get_attribute("role") == "img" and len(scene.get_attribute("aria-label")) > 20 and pg.evaluate("document.documentElement.scrollWidth <= innerWidth"))
                    if W == 375: sec.screenshot(path=f"{SHOTS_DIR}/room-{scheme}-375.png")
                if T == 22:
                    check(f"{t} 10pm: night sky, moon, stars", op(sec, "stars") > 0.9 and op(sec, "moon") == 1 and op(sec, "sun") == 0)
                check(f"{t} at {want['time']}: no console errors {errs[:1]}", not errs)
                ctx.close()
            # Playback: fast, with a 3s hold + card at the first event (1pm), announced once
            ctx, pg, errs = page(b, scheme, W, H, T=12.6, speed=1)
            sec = room(pg)
            play = sec.get_by_role("button", name=re.compile("^Play"))
            check(f"{t} Play/Replay 44px+", play.bounding_box()["height"] >= 44 and sec.get_by_role("button", name="Replay").bounding_box()["height"] >= 44)
            play.click(); pg.wait_for_timeout(1500)
            card = sec.locator("[data-room='card']")
            check(f"{t} reaching 1pm: holds with a card (note, lamp, verdict)", card.count() == 1 and "1pm" in card.inner_text() and "leans over the sensor" in card.inner_text() and "The lamp turned on." in card.inner_text() and "Not quite: it's daytime." in card.inner_text() and sec.locator("[data-room='time']").inner_text() == "1pm")
            live = sec.locator("[aria-live=polite]").filter(has_text="1pm").first
            check(f"{t} card text in the live region once", live.count() == 1 and live.inner_text().count("1pm:") == 1)
            # Pause during the hold keeps it held
            sec.get_by_role("button", name="Pause").click(); pg.wait_for_timeout(3500)
            check(f"{t} Pause during the hold: still 1pm, card still shown", sec.locator("[data-room='time']").inner_text() == "1pm" and card.count() == 1)
            sec.get_by_role("button", name=re.compile("^Play")).click(); pg.wait_for_timeout(200)
            # Keyboard: Skip ahead
            sk = sec.get_by_role("button", name="Skip ahead")
            sk.focus(); pg.keyboard.press("Enter"); pg.wait_for_timeout(700)
            check(f"{t} after Skip ahead (keyboard), focus is on Pause/Play, not the page", pg.evaluate("document.activeElement.tagName") == "BUTTON" and re.match(r"^(Pause|Play)", pg.evaluate("document.activeElement.innerText.trim()")) is not None)
            check(f"{t} Skip ahead (keyboard): card gone, time moves on", sec.locator("[data-room='card']").count() == 0 and sec.locator("[data-room='time']").inner_text() != "1pm")
            # Without skipping, the hold ends by itself after ~3s
            pg.wait_for_timeout(2500)
            check(f"{t} next event (2pm, the dog) holds with its card", sec.locator("[data-room='card']").count() == 1 and "dog naps" in sec.locator("[data-room='card']").inner_text())
            pg.wait_for_timeout(200)
            t0 = time.time(); pg.wait_for_function("!document.querySelector(\"[data-room='card']\")", timeout=6000); held = time.time() - t0
            check(f"{t} the hold ends by itself (~3s; {held:.1f}s after the check)", held <= 3.5)
            # Replay restarts at 6am
            sec.get_by_role("button", name="Replay").click(); pg.wait_for_timeout(150)
            check(f"{t} Replay: back near 6am and playing", re.match(r"^6(:\d\d)?am$", sec.locator("[data-room='time']").inner_text()) and sec.get_by_role("button", name="Pause").count() == 1)
            check(f"{t} playback: no console errors {errs[:1]}", not errs)
            ctx.close()
            # Tap path: Skip ahead with a pointer also leaves focus on Pause/Play
            ctx, pg, errs = page(b, scheme, W, H, T=12.6, speed=1)
            sec = room(pg); sec.get_by_role("button", name=re.compile("^Play")).click(); pg.wait_for_timeout(1500)
            sec.get_by_role("button", name="Skip ahead").click(); pg.wait_for_timeout(300)
            check(f"{t} Skip ahead (tap): focus on Pause/Play", pg.evaluate("document.activeElement.tagName") == "BUTTON" and re.match(r"^(Pause|Play)", pg.evaluate("document.activeElement.innerText.trim()")) is not None)
            ctx.close()
    # Reduced motion: steps, with the 3s hold on event steps
    for motion_way in ["media", "switch"]:
        ctx, pg, errs = page(b, "dark", 375, 812, motion="reduce" if motion_way == "media" else "no-preference")
        if motion_way == "switch": pg.evaluate("document.documentElement.dataset.motion='reduce'")
        sec = room(pg)
        sec.get_by_role("button", name="Play the day").click()
        seen = []
        for _ in range(16):
            pg.wait_for_timeout(700); tm = sec.locator("[data-room='time']").inner_text()
            if not seen or seen[-1] != tm: seen.append(tm)
            if tm == "2pm": break
        check(f"reduced motion ({motion_way}): steps by the hour, no in-between times {seen}", all(re.fullmatch(r"\d{1,2}(am|pm)", x) for x in seen) and "1pm" in seen)
        check(f"reduced motion ({motion_way}): lamp has no transition", sec.locator("[data-l='lamp-on'] .lamp-t, .lamp-t").first.evaluate("e => getComputedStyle(e).transitionDuration") in ("0s", "0s, 0s") if sec.locator(".lamp-t").count() else True)
        ctx.close()
    print(f"{sum(c for _, c in res)}/{len(res)} passed")

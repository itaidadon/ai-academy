# Brief #23: Train & Test mislabel fix, card art, "not sure" tag on one line. Both themes, 375 and 1280.
import os as _os  # paths: the repo this file sits in (REPO), screenshots in QA_SHOTS, Chrome in CHROME
REPO = _os.environ.get("REPO", _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))))
SHOTS_DIR = _os.environ.get("QA_SHOTS", "/tmp/qa-shots")
for _d in ("", "units", "locks", "polish", "vault"): _os.makedirs(_os.path.join(SHOTS_DIR, _d), exist_ok=True)
CHROME = _os.environ.get("CHROME", "/usr/bin/google-chrome")
import json, re
from playwright.sync_api import sync_playwright
B = __import__("os").environ.get("BASE", "http://localhost:8788")
L = {l["order"]: l for l in json.load(open(REPO + "/lib/lessons.generated.json"))}
res = []
def check(n, c): res.append((n, bool(c))); print(("PASS " if c else "FAIL ") + n)
def tt(n): return [w for w in L[n]["widgets"] if w["kind"] == "trainTest"][0]
LESSONS = [n for n in (2, 3, 5, 11) if n in L]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    for scheme in ["dark", "light"]:
        for W, H in [(375, 812), (1280, 900)]:
            t = f"@{W} {scheme}"
            ctx = b.new_context(viewport={"width": W, "height": H}, color_scheme=scheme, reduced_motion="reduce"); pg = ctx.new_page(); errs = []
            pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None); pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.goto(B + "/privacy"); pg.evaluate("localStorage.setItem('ai-academy:age-range:v1','18+'); localStorage.setItem('ai-academy:lessons-done:v1', JSON.stringify(Array.from({length: 26}, (_, i) => i + 1)))")
            for n in LESSONS:
                w = tt(n); lab = {l["key"]: l["label"] for l in w["labels"]}
                sec = lambda: pg.locator("section", has=pg.locator("h3", has_text="1. Label the training cards")).first
                # (A) all labels right: exactly as before
                pg.goto(B + f"/lessons/{L[n]['slug']}"); pg.wait_for_timeout(400)
                s = sec()
                s.get_by_role("button", name="Label the rest for me").click()
                s.get_by_role("button", name=re.compile("^Train")).first.click(); pg.wait_for_timeout(250)
                txt = s.inner_text()
                check(f"{t} L{L[n]['label']} right labels: no mislabel note, no marks", "Fix my labels" not in txt and "doesn't match the card" not in txt)
                if w["afterTest"] and w["onlyIfLabelsMatch"]:
                    first = max(re.split(r"\{\w+\}", w["afterTest"]), key=len).strip()[:25]
                    check(f"{t} L{L[n]['label']} right labels: lesson story shows ({first}…)", first in txt)
                if w["fix"]:
                    check(f"{t} L{L[n]['label']} right labels: fix button shows", s.get_by_role("button", name=w["fix"]["button"]).count() == 1)
                    s.get_by_role("button", name=w["fix"]["button"]).click(); pg.wait_for_timeout(250)
                    check(f"{t} L{L[n]['label']} fix flow still works", "The model retrained" in s.inner_text())
                if any(g["guess"] if False else True for g in []): pass
                check(f"{t} L{L[n]['label']} right labels: some 'Right' ticks", s.get_by_text("Right", exact=True).count() >= 1)
                # (B) most cards labelled with the first label
                pg.goto(B + f"/lessons/{L[n]['slug']}"); pg.wait_for_timeout(400)
                s = sec(); k0 = w["labels"][0]["label"]
                for x in s.get_by_role("button", name=k0, exact=True).all(): x.click()
                s.get_by_role("button", name=re.compile("^Train")).first.click(); pg.wait_for_timeout(250)
                txt = s.inner_text()
                nwrong = sum(1 for c in w["train"] if c["answer"] != w["labels"][0]["key"])
                note = w["mislabeled"] or "The model learned exactly what the labels taught it, and some labels don't match their cards."
                check(f"{t} L{L[n]['label']} mostly '{k0}': the lesson's note + 'Fix my labels'", note[:60] in txt and s.get_by_role("button", name="Fix my labels").count() == 1)
                check(f"{t} L{L[n]['label']} mostly '{k0}': no 'Right' tick, no story, no fix button", s.get_by_text("Right", exact=True).count() == 0 and (not w["afterTest"] or max(re.split(r"\{\w+\}", w["afterTest"]), key=len).strip()[:25] not in txt) and (not w["fix"] or s.get_by_role("button", name=w["fix"]["button"]).count() == 0))
                check(f"{t} L{L[n]['label']} mostly '{k0}': {nwrong} wrong cards marked, no old blaming heads-up", s.get_by_text("This label doesn't match the card").count() == nwrong and "mistakes included" not in txt and "you labelled" not in txt.lower())
                s.get_by_role("button", name="Fix my labels").click(); pg.wait_for_timeout(300)
                inmarked = pg.evaluate("!!document.activeElement.closest('li') && document.activeElement.closest('li').innerText.includes(\"doesn't match the card\")")
                check(f"{t} L{L[n]['label']} 'Fix my labels' takes focus to the first marked card", inmarked)
                # (C) 'not sure' on one line
                tags = s.get_by_text("not sure", exact=True)
                if tags.count():
                    check(f"{t} L{L[n]['label']} 'not sure' tag on one line", all(x.bounding_box()["height"] <= 24 for x in tags.all()))
                check(f"{t} L{L[n]['label']} no sideways scroll", pg.evaluate("document.documentElement.scrollWidth <= window.innerWidth"))
            # Art (lesson 02 once the art: fields land)
            for n in LESSONS:
                w = tt(n)
                pg.goto(B + f"/lessons/{L[n]['slug']}"); pg.wait_for_timeout(300)
                s = pg.locator("section", has=pg.locator("h3", has_text="1. Label the training cards")).first
                s.get_by_role("button", name="Label the rest for me").click(); s.get_by_role("button", name=re.compile("^Train")).first.click(); pg.wait_for_timeout(200)
                if w["newTest"]: s.get_by_role("button", name=w["newTest"]["button"]).click(); pg.wait_for_timeout(200)
                shown = len(w["train"]) + len(w["test"]) + (len(w["newTest"]["cards"]) if w["newTest"] else 0)
                imgs = s.locator(".train-art svg")
                emoji = s.locator("[role=img] > span[aria-hidden=true]").count()
                if any(c["artSvg"] for c in w["train"]):
                    check(f"{t} L{L[n]['label']} art: {imgs.count()} inline SVGs for {shown} cards shown, no emoji", imgs.count() == shown and emoji == 0)
                    same = {round(x.bounding_box()["height"]) for x in imgs.all()}
                    check(f"{t} L{L[n]['label']} art: same box size for every card (no size scaling) {same}", len(same) == 1)
                elif any(c.get("photo") for c in w["train"]):  # Brief #25: approved photos on every card
                    photos = s.locator(".card-photo").count()
                    check(f"{t} L{L[n]['label']} photos: on all {shown} cards, no SVG art or emoji", imgs.count() == 0 and emoji == 0 and photos == shown)
                else:  # every Train & Test lesson has photos now (Brief #25); a card set without them is a bug
                    check(f"{t} L{L[n]['label']} has photos", False)
                names = all(s.locator("[role=img]").nth(i).get_attribute("aria-label") for i in range(min(3, s.locator("[role=img]").count())))
                check(f"{t} L{L[n]['label']} art: each picture is named by its card", names)
            # Itai's exact labels in 1.5 (12:06): all big dogs Keep out, raccoons Keep out, small dogs and cats Let in
            if 5 in L:
                w = tt(5)
                pg.goto(B + f"/lessons/{L[5]['slug']}"); pg.wait_for_timeout(400)
                s = pg.locator("section", has=pg.locator("h3", has_text="1. Label the training cards")).first
                for c in w["train"]:
                    big_dog = "dog" in c["name"].lower() and str(c["clues"].get("size")) == "big"
                    raccoon = "raccoon" in c["name"].lower()
                    want = "Keep out" if (big_dog or raccoon) else "Let in"
                    s.get_by_role("group", name=f"Label for {c['name']}", exact=True).get_by_role("button", name=want, exact=True).click()
                s.get_by_role("button", name=re.compile("^Train")).first.click(); pg.wait_for_timeout(300)
                txt = s.inner_text()
                check(f"{t} L1.5 Itai's labels: no 'Right' and no 'Not quite' grading, the 1.5 note shows", s.get_by_text("Right", exact=True).count() == 0 and "Not quite" not in txt and w["mislabeled"][:50] in txt)
                check(f"{t} L1.5 prompt states the rule", "every pet gets in" in pg.locator("main").inner_text())
            check(f"{t} no console errors {errs[:2]}", not errs)
            ctx.close()
    print(f"{sum(c for _, c in res)}/{len(res)} passed")

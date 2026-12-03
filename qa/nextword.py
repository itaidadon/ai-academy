# Brief #26 (Itai, Dec 3): next-word widgets. (1) Build a sentence: no space before punctuation, 7 steps
# in 1.6. (2) 1.6 "Likely is not the same as true" (autoPick): the chatbot picks, read-only words, tally,
# seedable. (3) Every "Ask the chatbot" question shows its whole answer at once, with no toggles.
import os as _os
REPO = _os.environ.get("REPO", _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))))
SHOTS_DIR = _os.environ.get("QA_SHOTS", "/tmp/qa-shots"); _os.makedirs(SHOTS_DIR, exist_ok=True)
CHROME = _os.environ.get("CHROME", "/usr/bin/google-chrome")
import json, re
from playwright.sync_api import sync_playwright
B = _os.environ.get("BASE", "http://localhost:8788")
L = [l for l in json.load(open(REPO + "/lib/lessons.generated.json"))]
by = {l["order"]: l for l in L}
res = []
def check(n, c): res.append((n, bool(c))); print(("PASS " if c else "FAIL ") + n)
def widget(pg, title): return pg.locator("section").filter(has=pg.get_by_role("heading", name=title, exact=True)).first
CHAINS = [(l, w) for l in L for w in l["widgets"] if w.get("kind") == "nextWord" and w.get("chain")]
CHATS = [(l, w) for l in L for w in l["widgets"] if w.get("kind") == "nextWord" and w.get("chat")]
AUTO = [(l, w) for l in L for w in l["widgets"] if w.get("kind") == "nextWord" and w.get("autoPick")]
check("1.6 has one autoPick widget; no other widget uses it", [(l["label"], w["title"]) for l, w in AUTO] == [("1.6", "Likely is not the same as true")])
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    for scheme in ["dark", "light"]:
        for W, H in [(375, 812), (1280, 900)]:
            t = f"{scheme}@{W}"
            ctx = b.new_context(viewport={"width": W, "height": H}, color_scheme=scheme); ctx.add_init_script("window.__AIA_SEED = 42")
            pg = ctx.new_page(); errs = []
            pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None); pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.goto(B + "/privacy"); pg.evaluate("localStorage.setItem('ai-academy:age-range:v1','18+'); localStorage.setItem('ai-academy:lessons-done:v1', JSON.stringify([...Array(40).keys()].map(i => i + 1)))")
            # (1) Build a sentence: add the top word every step
            for l, w in CHAINS:
                pg.goto(B + f"/lessons/{l['slug']}"); pg.wait_for_timeout(400)
                sec = pg.locator("section").filter(has=pg.get_by_text("Build a sentence", exact=True)).first
                for _ in w["chain"]["steps"]:
                    sec.get_by_role("button", name=re.compile("^(Add the top word|Let the model pick)$")).click(); pg.wait_for_timeout(40)
                line = sec.locator("p.font-display").filter(has_text=w["chain"]["start"]).last.inner_text().strip()
                want = w["chain"]["start"] + " " + " ".join(max(s, key=lambda o: o["p"])["word"] for s in w["chain"]["steps"])
                want = re.sub(r" ([.,!?:;])", r"\1", want)
                check(f"{t} {l['label']} chain reads '{line}' (no space before punctuation)", line == want and not re.search(r" [.,!?:;]", line))
                if l["order"] == 6: check(f"{t} 1.6 chain has 7 steps ending 'very sleepy.'", len(w["chain"]["steps"]) == 7 and line.endswith("was very sleepy."))
            # (2) autoPick
            l = by[6]; pg.goto(B + f"/lessons/{l['slug']}"); pg.wait_for_timeout(400)
            sec = widget(pg, "Likely is not the same as true")
            cities = ["Sydney", "Canberra", "Melbourne"]
            check(f"{t} autoPick: no city buttons, bars shown read-only", all(sec.get_by_role("button", name=c, exact=True).count() == 0 for c in cities) and sec.locator("ul li").filter(has_text="Sydney").count() == 1)
            go = sec.get_by_role("button", name="Let the chatbot pick")
            check(f"{t} autoPick: one main button 'Let the chatbot pick' (44px+)", go.count() == 1 and go.bounding_box()["height"] >= 44)
            go.click(); pg.wait_for_timeout(100)
            again = sec.get_by_role("button", name="Pick again")
            for _ in range(5): again.click(); pg.wait_for_timeout(30)
            check(f"{t} Creativity off: always Sydney, sentence shows 'Sydney.'", "The capital of Australia is Sydney." in sec.inner_text().replace("\n", " ") and "Pick 6: the chatbot picked Sydney." in sec.locator("[aria-live=polite]").first.inner_text() and "Canberra 1" not in sec.inner_text())
            check(f"{t} 'But it's not true' + Canberra shown", "But it's not true." in sec.inner_text() and "The right answer is Canberra" in sec.inner_text())
            sec.get_by_role("button", name=re.compile("^Creativity: off")).click(); pg.wait_for_timeout(100)
            check(f"{t} Creativity on: starts over ('Let the chatbot pick'), no tally yet", sec.get_by_role("button", name="Let the chatbot pick").count() == 1 and not re.search(r"Sydney \d", sec.inner_text()))
            sec.get_by_role("button", name="Let the chatbot pick").click(); pg.wait_for_timeout(50)
            live = sec.locator("[aria-live=polite]").first.inner_text()
            check(f"{t} Creativity switch resets the pick counter: '{live}'", live.startswith("Pick 1:"))
            for _ in range(19): sec.get_by_role("button", name="Pick again").click()
            pg.wait_for_timeout(100)
            check(f"{t} counter matches the tally after 20 picks", sec.locator("[aria-live=polite]").first.inner_text().startswith("Pick 20:"))
            tally = sec.locator("p[aria-label^='Picks so far']").inner_text()
            counts = {w: int(n) for w, n in re.findall(r"(\w+) (\d+)", tally)}
            check(f"{t} Creativity on, seed 42, 20 picks: a mix ({tally})", sum(counts.values()) == 20 and len(counts) >= 2 and counts.get("Sydney", 0) >= 1)
            check(f"{t} tally reads 'Sydney N · Canberra N …' highest first", re.fullmatch(r"\w+ \d+( · \w+ \d+)*", tally) and list(counts.values()) == sorted(counts.values(), reverse=True))
            first_tally = tally
            sec.get_by_role("button", name=re.compile("^Creativity: on")).click(); pg.wait_for_timeout(100)
            sec.get_by_role("button", name="Let the chatbot pick").click(); pg.wait_for_timeout(50)
            check(f"{t} Creativity off again: counter back to Pick 1", sec.locator("[aria-live=polite]").first.inner_text().startswith("Pick 1:"))
            check(f"{t} Creativity off again: back to Sydney, tally gone", "is Sydney." in sec.inner_text() and sec.locator("p[aria-label^='Picks so far']").count() == 0)
            check(f"{t} one live region in the widget", sec.locator("[aria-live]").count() == 1)
            if W == 375: sec.screenshot(path=f"{SHOTS_DIR}/autopick-{scheme}-375.png")
            check(f"{t} 1.6 no sideways scroll", pg.evaluate("document.documentElement.scrollWidth <= innerWidth"))
            # same seed -> same sequence
            pg.reload(); pg.wait_for_timeout(400); sec = widget(pg, "Likely is not the same as true")
            sec.get_by_role("button", name=re.compile("^Creativity: off")).click(); sec.get_by_role("button", name="Let the chatbot pick").click()
            for _ in range(19): sec.get_by_role("button", name="Pick again").click()
            check(f"{t} same seed, same picks ({first_tally})", sec.locator("p[aria-label^='Picks so far']").inner_text() == first_tally)
            # 2.1 token view: a space-only token is read as "space" (shown as "·")
            pg.goto(B + f"/lessons/{by[9]['slug']}"); pg.wait_for_timeout(400)
            pg.get_by_role("button", name="Show tokens").click(); pg.wait_for_timeout(100)
            sr = pg.locator("p.sr-only", has_text="splits into").first.inner_text()
            check(f"{t} 2.1 tokens: spaces read as 'space', never '\" \"'", ", space," in sr and '" "' not in sr)
            # (3) Chat widgets: whole answer at once, no toggles
            for l, w in CHATS:
                pg.goto(B + f"/lessons/{l['slug']}"); pg.wait_for_timeout(400)
                grp = pg.get_by_role("group", name="Ask the chatbot").first
                for c in w["chat"]:
                    grp.get_by_role("button", name=c["ask"], exact=False).first.click(); pg.wait_for_timeout(80)
                    box = pg.locator(f"[data-chat-answer='{c['id']}']").first
                    txt = box.inner_text()
                    ok = c["answer"] in txt.replace("\n", " ") and box.get_by_role("button").count() == 0 and (not c.get("better") or c["better"] in txt) and (not c.get("note") or c["note"][:40] in txt)
                    check(f"{t} {l['label']} chat '{c['ask'][:30]}': whole answer at once, no toggle", ok)
                    if c["steps"]:
                        line = c.get("stepsNote") or "Every step looked likely, so the whole answer sounds smooth and sure."
                        other = "Every step looked likely" if c.get("stepsNote") else "Here the likely words are also true"
                        n_steps = box.locator("ul[aria-label^='Next words after']").count()
                        check(f"{t} {l['label']} chat '{c['ask'][:30]}': {len(c['steps'])} steps shown, its own closing line", n_steps == len(c["steps"]) and line in txt and other not in txt)
                    if l["order"] == 7: check(f"{t} 1.7 '{c['ask'][:30]}' has 3 steps", len(c["steps"]) == 3)
            check(f"{t} no 'Show the whole answer' / 'Show a better answer' anywhere", pg.get_by_role("button", name=re.compile("Show (the whole|a better) answer")).count() == 0)
            check(f"{t} no console errors {errs[:2]}", not errs)
            ctx.close()
    print(f"{sum(c for _, c in res)}/{len(res)} passed")

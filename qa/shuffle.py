# Random card order (Itai, Dec 4): every sort card list (tryIt, breaksSort), every Train & Test card list
# (training, test, new test) and the 1.6 "pick a word yourself" buttons show in a fresh random order on each
# load, never the file's order, with the same cards every time and no hydration warnings. Plus lesson 2.1
# "Which prompt wins?": the widget marks the prompt the lesson's `better:` names (A after the Dec 4 swap).
import os as _os
REPO = _os.environ.get("REPO", _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))))
SHOTS_DIR = _os.environ.get("QA_SHOTS", "/tmp/qa-shots"); _os.makedirs(SHOTS_DIR, exist_ok=True)
CHROME = _os.environ.get("CHROME", "/usr/bin/google-chrome")
import json, re
from playwright.sync_api import sync_playwright
B = _os.environ.get("BASE", "http://localhost:8788")
L = [l for l in json.load(open(REPO + "/lib/lessons.generated.json")) if not l.get("draft")]
res = []
def check(n, c): res.append((n, bool(c))); print(("PASS " if c else "FAIL ") + n)
norm = lambda x: " ".join(x.split())
LOADS = 4

SORTS = [(l, k, l[k]) for l in L for k in ("tryIt", "breaksSort") if l.get(k)]
TT = [(l, w) for l in L for w in l["widgets"] if w.get("kind") == "trainTest"]
CHAIN = [(l, w) for l in L for w in l["widgets"] if w.get("kind") == "nextWord" and w.get("chain")]
PICK = [(l, w, p) for l in L for w in l["widgets"] if w.get("kind") == "nextWordCompare" and w["mode"] == "pick" for p in w["pairs"]]
check(f"found {len(SORTS)} sort blocks, {len(TT)} Train & Test widgets, {len(CHAIN)} chains, {len(PICK)} pick pairs", len(SORTS) >= 20 and len(TT) >= 4 and CHAIN and PICK)

def verdict(name, file_order, orders):
    """orders: one list per load. Never the file order, same set each time, a new order across loads (3+ cards)."""
    same_set = all(sorted(o) == sorted(file_order) for o in orders)
    never = all(o != file_order for o in orders)
    varied = len(file_order) < 3 or len({json.dumps(o) for o in orders}) > 1
    check(f"{name}: {len(file_order)} cards, never in file order, same cards, new order on reload ({len({json.dumps(o) for o in orders})} orders in {len(orders)} loads)", same_set and never and varied)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 1280, "height": 900}); pg = ctx.new_page(); msgs = []
    pg.on("console", lambda m: msgs.append(f"{m.type}: {m.text}") if m.type in ("error", "warning") else None)
    pg.on("pageerror", lambda e: msgs.append(f"pageerror: {e}"))
    pg.goto(B + "/privacy"); pg.evaluate("localStorage.setItem('ai-academy:age-range:v1','25+'); localStorage.setItem('ai-academy:lessons-done:v1', JSON.stringify([...Array(40).keys()].map(i => i + 1)))")

    # Sorts: every block on every lesson, matched to its list by the set of card texts.
    by_lesson = {}
    for l, k, blk in SORTS: by_lesson.setdefault(l["slug"], []).append((l, k, blk))
    for slug, blocks in by_lesson.items():
        seen = {k: [] for _, k, _ in blocks}
        for _ in range(LOADS):
            pg.goto(B + f"/lessons/{slug}"); pg.wait_for_timeout(350)
            lists = pg.locator("ul[aria-label^='Cards to sort']").evaluate_all("us => us.map(u => [...u.querySelectorAll(':scope > li > button')].map(b => b.innerText))")
            for l, k, blk in blocks:
                want = [norm(it["text"]) for it in blk["items"]]
                got = next((list(map(norm, x)) for x in lists if sorted(map(norm, x)) == sorted(want)), None)
                seen[k].append(got or [])
        for l, k, blk in blocks:
            verdict(f"{l['label']} {k}", [norm(it["text"]) for it in blk["items"]], seen[k])
    hyd = [m for m in msgs if re.search(r"hydrat|did not match|server rendered|error #(418|423|425)", m, re.I)]
    check(f"sorts: no hydration warnings {hyd[:2]}", not hyd)
    errs = [m for m in msgs if m.startswith(("error", "pageerror"))]
    check(f"sorts: no console errors {errs[:2]}", not errs)

    # Train & Test: training cards on load; test (and new test) cards after Train. Scores don't change.
    msgs.clear()
    for l, w in TT:
        seen = {"train": [], "test": [], "newTest": []}; scores = set()
        for _ in range(LOADS):
            pg.goto(B + f"/lessons/{l['slug']}"); pg.wait_for_timeout(350)
            s = pg.locator("section", has=pg.locator("h3", has_text="1. Label the training cards")).first
            names = lambda which: s.locator(f"ul[data-cards={which}] > li [role=img]").evaluate_all("es => es.map(e => e.getAttribute('aria-label'))")
            seen["train"].append(names("train"))
            # Label every card right (by its name's group), train, read the score
            s.get_by_role("button", name="Label the rest for me").click()
            s.get_by_role("button", name=re.compile("^Train")).first.click(); pg.wait_for_timeout(200)
            seen["test"].append(names("test"))
            if w["newTest"]:
                s.get_by_role("button", name=w["newTest"]["button"]).click(); pg.wait_for_timeout(200)
                seen["newTest"].append(names("newTest"))
            # Photos follow their card: each picture's src is the photo of the card it names.
            photo = {c["name"]: c.get("photo") for c in w["train"] + w["test"] + (w["newTest"]["cards"] if w["newTest"] else [])}
            pairs = s.locator("ul[data-cards] > li [role=img]").evaluate_all("es => es.map(e => [e.getAttribute('aria-label'), e.querySelector('img')?.getAttribute('src') || null])")
            check(f"{l['label']} photos follow their cards ({len(pairs)} shown)", all(src == photo.get(n) for n, src in pairs) if any(photo.values()) else True)
            scores.add(re.search(r"Score: \d+ of \d+ right", s.inner_text()).group(0))
        verdict(f"{l['label']} training cards", [c["name"] for c in w["train"]], seen["train"])
        verdict(f"{l['label']} test cards", [c["name"] for c in w["test"]], seen["test"])
        if w["newTest"]: verdict(f"{l['label']} new test cards", [c["name"] for c in w["newTest"]["cards"]], seen["newTest"])
        check(f"{l['label']} score with every card labelled is the same on every load {scores}", len(scores) == 1)
    hyd = [m for m in msgs if re.search(r"hydrat|did not match|server rendered|error #(418|423|425)", m, re.I)]
    check(f"Train & Test: no hydration warnings {hyd[:2]}", not hyd)
    errs = [m for m in msgs if m.startswith(("error", "pageerror"))]
    check(f"Train & Test: no console errors {errs[:2]}", not errs)

    # 1.6 Build a sentence: "pick a word yourself" buttons, every step, plus picking your own words still works.
    msgs.clear()
    for l, w in CHAIN:
        steps = w["chain"]["steps"]; seen = [[] for _ in steps]; lines = set()
        for _ in range(LOADS):
            pg.goto(B + f"/lessons/{l['slug']}"); pg.wait_for_timeout(350)
            sec = pg.locator("section").filter(has=pg.get_by_text("Build a sentence", exact=True)).first
            for i, st in enumerate(steps):
                grp = sec.get_by_role("group", name="Or pick a word yourself")
                words = grp.get_by_role("button").all_inner_texts()
                seen[i].append(words)
                least = min(st, key=lambda o: o["p"])["word"]  # pick the least likely word yourself
                grp.get_by_role("button", name=least, exact=True).click(); pg.wait_for_timeout(40)
            lines.add(sec.locator("p.font-display").filter(has_text=w["chain"]["start"]).last.inner_text().strip())
        for i, st in enumerate(steps):
            verdict(f"{l['label']} chain step {i + 1} word buttons", [o["word"] for o in st], seen[i])
        want = re.sub(r" ([.,!?:;])", r"\1", w["chain"]["start"] + " " + " ".join(min(s, key=lambda o: o["p"])["word"] for s in steps))
        check(f"{l['label']} picking your own words builds the sentence ('{list(lines)[0]}')", lines == {want})
    hyd = [m for m in msgs if re.search(r"hydrat|did not match|server rendered|error #(418|423|425)", m, re.I)]
    check(f"chain: no hydration warnings {hyd[:2]}", not hyd)
    errs = [m for m in msgs if m.startswith(("error", "pageerror"))]
    check(f"chain: no console errors {errs[:2]}", not errs)

    # 2.1 Which prompt wins?: the side named by `better:` is the right one (read from the lesson, not assumed).
    for l, w, pair in PICK:
        good, bad = pair["better"], "b" if pair["better"] == "a" else "a"
        for pickside in (good, bad):
            pg.goto(B + f"/lessons/{l['slug']}"); pg.wait_for_timeout(350)
            sec = pg.locator("section").filter(has=pg.get_by_role("heading", name=w["title"], exact=True)).first
            sec.get_by_role("button", name=re.compile(re.escape(pair[pickside]["label"]))).first.click(); pg.wait_for_timeout(100)
            skip = sec.get_by_role("button", name="Show both answers now")
            if skip.count(): skip.click()
            pg.wait_for_timeout(300); txt = sec.inner_text()
            label = pair["better"].upper()
            if pickside == good:
                check(f"{l['label']} pick {pair[pickside]['label']} (better: {pair['better']}): 'Good pick: {pair[good]['label']} works better.'", f"Good pick: {pair[good]['label']} works better." in txt and pair["reveal"][:40] in txt)
            else:
                check(f"{l['label']} pick {pair[pickside]['label']}: '{pair[good]['label']} works better. Here's why.'", f"{pair[good]['label']} works better. Here's why." in txt and "Good pick" not in txt)
        if l["label"] == "2.1":
            check(f"2.1: Prompt A is the better prompt (better: {pair['better']}), reveal starts 'Prompt A gave the task'", pair["better"] == "a" and pair["reveal"].startswith("Prompt A gave the task"))
    ctx.close()
    print(f"{sum(c for _, c in res)}/{len(res)} passed")
_os._exit(0 if all(c for _, c in res) else 1)

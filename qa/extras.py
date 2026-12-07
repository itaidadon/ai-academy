# Brief #18: Word vault filter (All / Learned / Not yet) and the unit summary lesson list. Both themes, 375 and 1280.
import os as _os  # paths: the repo this file sits in (REPO), screenshots in QA_SHOTS, Chrome in CHROME
REPO = _os.environ.get("REPO", _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))))
SHOTS_DIR = _os.environ.get("QA_SHOTS", "/tmp/qa-shots")
for _d in ("", "units", "locks", "polish", "vault"): _os.makedirs(_os.path.join(SHOTS_DIR, _d), exist_ok=True)
CHROME = _os.environ.get("CHROME", "/usr/bin/google-chrome")
import json, re
from playwright.sync_api import sync_playwright
B = __import__("os").environ.get("BASE", "http://localhost:8788")
L = {l["order"]: l for l in json.load(open(REPO + "/lib/lessons.generated.json"))}
U = {u["unit"]: u for u in json.load(open(REPO + "/lib/units.generated.json"))}
G = json.load(open(REPO + "/lib/glossary.generated.json")); G = G if isinstance(G, list) else G["words"]
res = []
def check(n, c): res.append((n, bool(c))); print(("PASS " if c else "FAIL ") + n)
def terms(pg): return [x.strip() for x in pg.locator("details summary .vault-term").all_inner_texts()]
def small(pg, sel): return pg.evaluate(f"""() => [...document.querySelectorAll('{sel}')].filter(e => e.offsetParent).map(e => [e.innerText.trim().slice(0,30), Math.round(e.getBoundingClientRect().height)]).filter(([_, h]) => h < 44)""")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    for scheme in ["dark", "light"]:
        for W, H in [(375, 812), (1280, 900)]:
            t = f"@{W} {scheme}"
            ctx = b.new_context(viewport={"width": W, "height": H}, color_scheme=scheme); pg = ctx.new_page(); errs = []
            pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None); pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.goto(B + "/privacy"); pg.evaluate("localStorage.setItem('ai-academy:age-range:v1','25+'); localStorage.setItem('ai-academy:lessons-done:v1','[1,2,3]'); localStorage.setItem('ai-academy:rewards:v1', JSON.stringify({earned: {}}))")
            before = pg.evaluate("JSON.stringify(Object.keys(localStorage).sort().map(k => [k, localStorage.getItem(k)]))")
            # (a) Vault filter
            pg.goto(B + "/vault"); pg.wait_for_timeout(400)
            learned = [w["term"] for w in G if w["lesson"] in (1, 2, 3)]
            grp = pg.get_by_role("group", name="Show words")
            check(f"{t} filter buttons with counts: All {len(G)} / Learned {len(learned)} / Not yet {len(G) - len(learned)}", [" ".join(x.split()) for x in grp.get_by_role("button").all_inner_texts()] == [f"All {len(G)}", f"Learned {len(learned)}", f"Not yet {len(G) - len(learned)}"])
            check(f"{t} All is pressed first, shows every word", grp.get_by_role("button", name=re.compile("^All")).get_attribute("aria-pressed") == "true" and len(terms(pg)) == len(G))
            check(f"{t} filter buttons on one row", len({round(x.bounding_box()["y"]) for x in grp.get_by_role("button").all()}) == 1)
            grp.get_by_role("button", name=re.compile("^Learned")).click(); pg.wait_for_timeout(150)
            check(f"{t} Learned: only words from lessons 1.1-1.3 ({len(terms(pg))})", sorted(terms(pg)) == sorted(learned) and pg.get_by_text(f"{len(learned)} words shown").is_visible())
            grp.get_by_role("button", name=re.compile("^Not yet")).click(); pg.wait_for_timeout(150)
            ty = terms(pg)
            check(f"{t} Not yet: the rest, all locked ({len(ty)})", len(ty) == len(G) - len(learned) and not set(ty) & set(learned) and pg.locator("details summary", has_text="Learn it in").count() == len(ty))
            pg.get_by_label("Find a word").fill("model"); pg.wait_for_timeout(150)
            check(f"{t} filter + search together (Not yet + 'model')", all("model" in x.lower() for x in terms(pg)) and not set(terms(pg)) & set(learned))
            pg.get_by_label("Find a word").fill("")
            grp.get_by_role("button", name=re.compile("^Learned")).focus(); pg.keyboard.press("Enter"); pg.wait_for_timeout(100)
            check(f"{t} keyboard works; focus ring shows", grp.get_by_role("button", name=re.compile("^Learned")).get_attribute("aria-pressed") == "true" and "rgb" in pg.evaluate("getComputedStyle(document.activeElement).boxShadow"))
            check(f"{t} vault: 44px targets {small(pg, '#main a, #main button, #main summary')[:3]}", small(pg, "#main a, #main button, #main summary") == [])
            check(f"{t} vault: no sideways scroll", pg.evaluate("document.documentElement.scrollWidth <= window.innerWidth"))
            pg.goto(B + "/vault"); pg.wait_for_timeout(300)
            check(f"{t} filter isn't saved: back to All after reload", pg.get_by_role("group", name="Show words").get_by_role("button", name=re.compile("^All")).get_attribute("aria-pressed") == "true")
            if W == 375: pg.screenshot(path=f"{SHOTS_DIR}/vault-filter-{scheme}-375.png")
            # Fresh device: Learned 0 -> kind empty message
            pg.evaluate("localStorage.setItem('ai-academy:lessons-done:v1','[]')"); pg.goto(B + "/vault"); pg.wait_for_timeout(300)
            pg.get_by_role("group", name="Show words").get_by_role("button", name=re.compile("^Learned")).click()
            check(f"{t} nothing learned yet: kind message", pg.get_by_text("No words learned yet. Finish a lesson to unlock its words.").is_visible())
            # (b) Unit summary lesson list
            pg.evaluate("localStorage.setItem('ai-academy:lessons-done:v1','[1,2,3]')")
            for n in sorted(U):
                pg.goto(B + f"/units/{U[n]['slug']}"); pg.wait_for_timeout(300)
                sec = pg.locator("section[aria-labelledby=lessons-title]")
                links = sec.get_by_role("link")
                want = [f"{L[x]['label']} {L[x]['title']}" for x in U[n]["lessons"]]
                got = [" ".join(x.split()) for x in sec.locator("a > span.font-semibold").evaluate_all("es => es.map(e => [...e.childNodes].filter(c => c.nodeType === 3).map(c => c.data).join(''))")]
                hrefs = [a.get_attribute("href") for a in links.all()]
                check(f"{t} unit {n}: lessons in order, each linked", got == want and hrefs == [f"/lessons/{L[x]['slug']}" for x in U[n]["lessons"]])
                if n == 1:
                    marks = [("(done)" in x) for x in links.all_text_contents()]
                    check(f"{t} unit 1: 1.1-1.3 checked as done, the rest not", marks == [x in (1, 2, 3) for x in U[1]["lessons"]])
                    want_locked = [x not in (1, 2, 3) and any(r not in (1, 2, 3) for r in L[x]["requires"]) for x in U[1]["lessons"]]
                    check(f"{t} unit 1: locked marks follow the lock rules {want_locked}", [("(locked)" in x) for x in links.all_text_contents()] == want_locked and any(want_locked))
                    check(f"{t} unit page: 44px targets {small(pg, '#main a, #main button')[:3]}", small(pg, "#main a, #main button") == [])
                    check(f"{t} unit page: no sideways scroll", pg.evaluate("document.documentElement.scrollWidth <= window.innerWidth"))
                    if W == 375: pg.screenshot(path=f"{SHOTS_DIR}/unit-lessons-{scheme}-375.png")
            pg.evaluate("localStorage.setItem('ai-academy:lessons-done:v1','[1,2,3]')")
            after = pg.evaluate("JSON.stringify(Object.keys(localStorage).sort().map(k => [k, localStorage.getItem(k)]))")
            check(f"{t} nothing new saved", after == before)
            check(f"{t} no console errors {errs}", not errs)
            ctx.close()
    print(f"{sum(c for _, c in res)}/{len(res)} passed")

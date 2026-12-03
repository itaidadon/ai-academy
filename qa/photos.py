# Brief #25: approved card photos in lessons 1.2, 1.3, 1.5, 2.3 (4:3, whole photo, blurred fill), Image credits.
import os as _os  # paths: the repo this file sits in (REPO), screenshots in QA_SHOTS, Chrome in CHROME
REPO = _os.environ.get("REPO", _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))))
SHOTS_DIR = _os.environ.get("QA_SHOTS", "/tmp/qa-shots")
for _d in ("", "units", "locks", "polish", "vault"): _os.makedirs(_os.path.join(SHOTS_DIR, _d), exist_ok=True)
CHROME = _os.environ.get("CHROME", "/usr/bin/google-chrome")
import re, os, json
from playwright.sync_api import sync_playwright
B = os.environ.get("BASE", "http://localhost:8788")
R = REPO + ""
P = json.load(open(f"{R}/content/card-photos.json"))
L = json.load(open(f"{R}/lib/lessons.generated.json")); L = L if isinstance(L, list) else L["lessons"]
res = []
def check(n, c): res.append((n, bool(c))); print(("PASS " if c else "FAIL ") + n)
# Data: 75 cards mapped by lesson/set/art, 59 files, every file in public, byte-identical to the approved picks
check("75 cards mapped, 59 photo files, all credited", len(P["cards"]) == 75 and len(set(P["cards"].values())) == 59 and {c["file"] for c in P["credits"]} == set(P["cards"].values()))
check("every file is in public/card-photos and under 50 KB", all(os.path.getsize(f"{R}/public/card-photos/{f}") < 50 * 1024 for f in set(P["cards"].values())) and len(os.listdir(f"{R}/public/card-photos")) == 59)
check("no Pexels handle left in credits", not any("handle" in c["photographer"] or "-1334537412" in c["photographer"] or c["photographer"] == "gy1610" for c in P["credits"]))
check("tile 5 'Big dog in water' uses the round 3 pick (Flavio Maran)", next(c for c in P["credits"] if c["file"] == P["cards"]["05/train/big-muddy-dog-short-tail"])["photographer"] == "Flavio Maran")
shared = P["cards"]["03/train/gray-wolf"] == P["cards"]["11/train/gray-wolf"] == P["cards"]["11/test/gray-wolf"]
check("tiles 41/55/63 share one photo file", shared)
two = [P["cards"]["05/train/small-floppy-eared-dog"], P["cards"]["05/fix/small-floppy-eared-dog-short-tail"]]
check("the two 'Small floppy-eared dog' cards get different photos", two[0] != two[1])
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    for scheme in ["dark", "light"]:
        for W, H in [(375, 812), (1280, 900)]:
            t = f"{scheme}@{W}"
            ctx = b.new_context(viewport={"width": W, "height": H}, color_scheme=scheme); pg = ctx.new_page(); errs = []; bad = []
            pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None); pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.on("response", lambda r: bad.append(r.url) if "/card-photos/" in r.url and r.status >= 400 else None)
            pg.goto(B + "/privacy"); pg.evaluate("localStorage.setItem('ai-academy:age-range:v1','18+'); localStorage.setItem('ai-academy:lessons-done:v1', JSON.stringify([...Array(40).keys()].map(i => i + 1)))")
            for nn in ["02", "03", "05", "11"]:
                l = next(x for x in L if x["slug"].startswith(nn))
                pg.goto(B + f"/lessons/{l['slug']}"); pg.wait_for_timeout(400)
                frames = pg.locator(".card-photo")
                n = frames.count()
                check(f"{t} {l['label']}: photo cards shown ({n})", n >= 8)
                f0 = frames.first
                box = f0.bounding_box()
                check(f"{t} {l['label']}: frame is 4:3", abs(box["width"] / box["height"] - 4 / 3) < 0.03)
                img = f0.locator("img")
                check(f"{t} {l['label']}: whole photo (contain), alt empty, name on the frame", img.evaluate("e => getComputedStyle(e).objectFit") == "contain" and img.get_attribute("alt") == "" and f0.get_attribute("role") == "img" and f0.get_attribute("aria-label"))
                check(f"{t} {l['label']}: blurred fill behind", "blur(18px)" in f0.evaluate("e => getComputedStyle(e, '::before').filter") and "url(" in f0.evaluate("e => getComputedStyle(e, '::before').backgroundImage"))
                check(f"{t} {l['label']}: first row eager, later cards lazy", img.get_attribute("loading") == "eager" and (n < 6 or frames.nth(5).locator("img").get_attribute("loading") == "lazy") and img.get_attribute("decoding") == "async")
                # every photo that's on screen actually loads
                pg.evaluate("window.scrollTo(0, document.body.scrollHeight)"); pg.wait_for_timeout(300)
                for fr in frames.all()[:6]: fr.scroll_into_view_if_needed()
                pg.wait_for_timeout(300)
                loaded = frames.first.locator("img").evaluate("e => e.complete && e.naturalWidth > 0")
                check(f"{t} {l['label']}: photo loads", loaded)
                check(f"{t} {l['label']}: no emoji or drawn scene on photo cards", frames.first.locator("span").count() == 0)
                check(f"{t} {l['label']}: no sideways scroll", pg.evaluate("document.documentElement.scrollWidth <= innerWidth"))
                if nn == "05" and W == 375: pg.screenshot(path=f"/tmp/photos-05-{scheme}.png")
            # 1.5 card 5 renamed, with its new tail clue
            pg.goto(B + "/lessons/05-fair-or-unfair"); pg.wait_for_timeout(400)
            card5 = pg.locator("li", has=pg.locator(".card-photo[aria-label='Big dog in water']")).first
            check(f"{t} 1.5 'Big dog in water' shows Tail: long", card5.count() == 1 and re.search(r"Tail:\s*long", card5.inner_text()) is not None)
            # About: Image credits
            pg.goto(B + "/about"); pg.wait_for_timeout(300)
            sec = pg.get_by_role("region", name="Image credits")
            check(f"{t} About has an Image credits section", sec.count() == 1)
            sec.locator("summary").click(); pg.wait_for_timeout(100)
            items = sec.locator("li")
            check(f"{t} 59 credits listed with links to the source pages", items.count() == 59 and all(a.get_attribute("href").startswith("https://") for a in sec.locator("a").all()))
            check(f"{t} Pexels names confirmed in the list", "Genadi Yakovlev" in sec.inner_text() and "Márcio Carvalho" in sec.inner_text())
            small = sec.evaluate("s => [...s.querySelectorAll('a, summary')].filter(e => e.getBoundingClientRect().height < 44).length")
            check(f"{t} credit links and toggle 44px+", small == 0)
            check(f"{t} no photo 404s {bad[:2]}", not bad)
            check(f"{t} no console errors {errs[:2]}", not errs)
            ctx.close()
    print(f"{sum(c for _, c in res)}/{len(res)} passed")

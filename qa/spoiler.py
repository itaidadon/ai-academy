# Spoiler fix (Dec 14): a lesson can give its "How it breaks" box its own heading (breaksHeading).
# 1.1, 1.8 and 3.1 do: neutral icon and box, real <h2>, readable in both themes. Every other lesson keeps
# "How it breaks" with the warning icon and colour. Also the changed card and body lines.
# Dec 15 (Brief #40): 7 more headings (1.7, 2.1, 2.2, 3.3, 4.1, 4.2, 4.3; 2.4 keeps "How it breaks"). In those 8 boxes the
# activity now sits inside the box, after a one-line lead-in and before the explanation. Part 4 checks that order, does
# each activity, then finishes the lesson (+10 XP, saved done).
import os as _os  # paths: the repo this file sits in (REPO), screenshots in QA_SHOTS, Chrome in CHROME
REPO = _os.environ.get("REPO", _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__))))
SHOTS_DIR = _os.environ.get("QA_SHOTS", "/tmp/qa-shots")
_os.makedirs(SHOTS_DIR, exist_ok=True)
CHROME = _os.environ.get("CHROME", "/usr/bin/google-chrome")
import json
from playwright.sync_api import sync_playwright
B = _os.environ.get("BASE", "http://localhost:8788")
L = {l["order"]: l for l in json.load(open(REPO + "/lib/lessons.generated.json"))}
AXE = open(REPO + "/node_modules/axe-core/axe.min.js").read()
NEW = {1: "A rule for flying", 7: "Questions for the chatbot", 8: "Set the night-light", 9: "Ask about Mercury",
       10: "Last weekend's match", 27: "Back to the night-light", 29: "A very long chat", 30: "What would you do?",
       31: "Summarize a recipe page", 32: "What counts as general?"}
# The 8 boxes of Dec 15: (lesson order, widget id, lead-in start, first explanation line start)
BOX8 = [(7, "nextWord-1", "Your turn. Ask this chatbot", "Did you ask about Einstein"),
        (9, "nextWordCompare-2", "Here's one more prompt to try.", "You asked \"Tell me about Mercury\""),
        (10, "nextWord-1", "Who won last weekend's big match?", "The first bot answered with total confidence."),
        (12, "sort-breaks", "Now sort what's safe to put in a public repository", "Three cards never go there"),
        (29, "nextWord-1", "Now try a long chat with a made-up bot.", "Pebble's name was in message 1."),
        (30, "sort-breaks", "Here are five things you might make", "The tool wasn't the problem"),
        (31, "nextWord-1", "Here's a simple job for an agent", "The careless agent read the page"),
        (32, "sort-breaks", "Time to test the word \"general\".", "Being great at one thing")]
_U = json.load(open(REPO + "/lib/units.generated.json"))
COURSE = [x for u in _U for x in u["lessons"]]
LAST = {u["lessons"][-1] for u in _U}  # finishing a unit's last lesson earns +35 XP
def wdata(l, wid):
    if wid == "sort-breaks": return l["breaksSort"]
    return next(w for w in l["widgets"] if w["id"] == wid)
def answer_quiz(pg, n):
    q = pg.locator("section[aria-labelledby=quiz-title]"); items = q.locator("ol > li")
    for i, x in enumerate(L[n]["quiz"]):
        li = items.nth(i)
        if x["type"] == "choice": li.get_by_role("button", name=next(o["text"] for o in x["options"] if o["correct"]), exact=True).click()
        else: li.get_by_label("Your answer").fill(x["answers"][0]); li.get_by_role("button", name="Check").click()
ORDER_JS = """([title, lead, first]) => {
  const box = document.querySelector('section[aria-labelledby=breaks-title]');
  const heads = [...document.querySelectorAll('main h2, main h3')].filter(h => h.textContent.trim() === title);
  const w = heads[0] && heads[0].closest('section');
  const ps = box ? [...box.querySelectorAll('.prose-lesson > p')].filter(p => !(w && w.contains(p))) : [];  // the box's own text, not the widget's
  const a = ps.find(p => p.textContent.startsWith(lead)), z = ps.find(p => p.textContent.startsWith(first));
  const fol = (x, y) => !!(x && y && (x.compareDocumentPosition(y) & Node.DOCUMENT_POSITION_FOLLOWING));
  return { heads: heads.length, inBox: !!(box && w && box.contains(w) && w !== box), lead: !!a, first: !!z,
           leadFirstInBox: ps[0] === a, leadBeforeWidget: fol(a, w), widgetBeforeText: fol(w, z) };
}"""
res = []
def check(n, c): res.append(bool(c)); print(("PASS " if c else "FAIL ") + n)
ALL_DONE = sorted(L)
def seed(pg):
    pg.goto(B + "/privacy"); pg.evaluate("d => { localStorage.setItem('ai-academy:age-range:v1','25+'); localStorage.setItem('ai-academy:lessons-done:v1', JSON.stringify(d)); }", ALL_DONE)
def box_info(pg):
    return pg.evaluate("""() => {
      const s = document.querySelector('section[aria-labelledby=breaks-title]');
      if (!s) return null;
      const h = document.getElementById('breaks-title'), svg = h.querySelector('svg'), cs = getComputedStyle(s);
      const root = getComputedStyle(document.documentElement);
      return { tag: h.tagName, text: h.innerText.trim(), icon: svg ? svg.getAttribute('class') : '', iconHidden: svg?.getAttribute('aria-hidden'),
               neutral: s.hasAttribute('data-breaks-neutral'), cls: s.className, border: cs.borderTopColor, bg: cs.backgroundColor,
               labelled: s.getAttribute('aria-labelledby') };
    }""")

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    _new = b.new_context
    def _ctx(*a, **k):  # patient timeouts: other suites may share this machine
        c = _new(*a, **k); c.set_default_timeout(90000); return c
    b.new_context = _ctx

    # 1. Every lesson page with a "How it breaks" box: the right heading, icon and style
    ctx = b.new_context(viewport={"width": 1280, "height": 900}, color_scheme="light"); pg = ctx.new_page()
    seed(pg)
    ref = None
    for n, l in sorted(L.items()):
        if not l["howItBreaks"]: continue
        pg.goto(f"{B}/lessons/{l['slug']}"); pg.wait_for_load_state("networkidle")
        i = box_info(pg)
        if n in NEW:
            check(f"{l['label']}: heading '{NEW[n]}', compass icon, neutral box {i and (i['text'], i['neutral'])}",
                  i and i["tag"] == "H2" and i["text"] == NEW[n] and "lucide-compass" in i["icon"] and "triangle" not in i["icon"] and i["neutral"]
                  and "border-line-strong" in i["cls"] and "bg-card" in i["cls"] and "retry" not in i["cls"])
        else:
            ok = i and i["tag"] == "H2" and i["text"] == "How it breaks" and "lucide-triangle-alert" in i["icon"] and not i["neutral"] \
                 and i["cls"] == "max-w-[calc(var(--measure)+3rem)] rounded-lg border-[1.5px] border-retry bg-retry-soft p-4 sm:p-6"
            ref = ref or (i["border"], i["bg"]) if ok else ref
            check(f"{l['label']}: unchanged 'How it breaks', warning icon and box", ok and (i["border"], i["bg"]) == ref)
    ctx.close()

    # 2. The 3 changed boxes: both themes, phone and desktop: h2, icon hidden, axe clean (contrast), no sideways scroll
    for scheme, W, H in [("dark", 390, 844), ("light", 1280, 900), ("light", 390, 844), ("dark", 1280, 900)]:
        t = f"{scheme}@{W}"
        ctx = b.new_context(viewport={"width": W, "height": H}, color_scheme=scheme); pg = ctx.new_page(); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        seed(pg)
        for n in NEW:
            l = L[n]
            pg.goto(f"{B}/lessons/{l['slug']}"); pg.wait_for_load_state("networkidle")
            i = box_info(pg)
            check(f"{t} {l['label']}: one h2 '{NEW[n]}' labels the box; icon hidden from screen readers",
                  pg.get_by_role("heading", level=2, name=NEW[n], exact=True).count() == 1 and i["labelled"] == "breaks-title" and i["iconHidden"] == "true")
            check(f"{t} {l['label']}: no 'How it breaks' heading on the page", pg.get_by_role("heading", name="How it breaks").count() == 0)
            pg.add_script_tag(content=AXE)
            v = pg.evaluate("async () => (await axe.run(document.querySelector('section[aria-labelledby=breaks-title]'), {runOnly: ['wcag2a','wcag2aa']})).violations.map(v => v.id + ':' + v.nodes.length)")
            check(f"{t} {l['label']}: axe (WCAG A/AA, incl. contrast) finds nothing in the box {v}", v == [])
            # Heading text vs box background: 4.5:1 or more (computed, not just axe)
            cr = pg.evaluate("""() => {
              const lum = c => { const [r,g,b] = c.match(/[\\d.]+/g).slice(0,3).map(Number).map(v => { v/=255; return v <= 0.03928 ? v/12.92 : ((v+0.055)/1.055)**2.4; }); return 0.2126*r + 0.7152*g + 0.0722*b; };
              const h = document.getElementById('breaks-title'), s = h.closest('section');
              const a = lum(getComputedStyle(h).color), b = lum(getComputedStyle(s).backgroundColor);
              const ic = lum(getComputedStyle(h.querySelector('svg')).color);
              return [(Math.max(a,b)+0.05)/(Math.min(a,b)+0.05), (Math.max(ic,b)+0.05)/(Math.min(ic,b)+0.05)];
            }""")
            check(f"{t} {l['label']}: heading 4.5:1+ and icon 3:1+ on the box {[round(x, 2) for x in cr]}", cr[0] >= 4.5 and cr[1] >= 3)
            w = pg.evaluate("[document.documentElement.scrollWidth, window.innerWidth]")
            check(f"{t} {l['label']}: no sideways scroll {w}", w[0] <= w[1])
            if (scheme, W) in (("dark", 390), ("light", 1280)):
                # Hide the sticky top bar and tab bar so they don't cover the box in a full-length shot
                pg.evaluate("() => document.querySelectorAll('body *').forEach(e => { const p = getComputedStyle(e).position; if (p === 'fixed' || p === 'sticky') e.style.visibility = 'hidden'; })")
                pg.locator("section[aria-labelledby=breaks-title]").screenshot(path=f"{SHOTS_DIR}/spoiler-{l['label']}-{scheme}-{W}.png")
        check(f"{t} no page errors {errs[:2]}", not errs)
        ctx.close()

    # 3. Changed lines show on the page
    ctx = b.new_context(viewport={"width": 1280, "height": 900}); pg = ctx.new_page(); seed(pg)
    pg.goto(f"{B}/lessons/{L[8]['slug']}"); pg.wait_for_load_state("networkidle")
    box = pg.locator("section[aria-labelledby=breaks-title]")
    check("1.8: box opens with 'Time to test the night-light.'", box.inner_text().find("Time to test the night-light.") >= 0 and "Time to break something" not in box.inner_text())
    # Sort cards: pick the card, drop it in its right bin, read the "why" line the learner sees
    for n, key, card, line in [(1, "breaksSort", "Eagle", "Wings, and it flies. The rule works for this one."),
                               (26, "tryIt", "Your teacher, if a classmate shows them the link", "Once they have the link, they can open it."),
                               (32, "tryIt", "\"Surveys show AI researchers disagree about when AGI could arrive.\"", "You can check it by reading the surveys.")]:
        l = L[n]; sort = l[key]
        item = next(x for x in sort["items"] if x["text"] == card)
        bin_label = next(x["label"] for x in sort["bins"] if x["key"] == item["answer"])
        pg.goto(f"{B}/lessons/{l['slug']}"); pg.wait_for_load_state("networkidle")
        cards = pg.locator("ul[aria-label^='Cards to sort'] > li > button")
        btn = cards.filter(has_text=card.strip('"')[:40]).first
        sec = pg.locator("section").filter(has=pg.locator("ul[aria-label^='Cards to sort']")).filter(has_text=card.strip('"')[:40]).last
        btn.click()
        sec.locator(f"button[aria-label^='{bin_label},']").first.click()
        fb = sec.locator("p.mt-3.rounded-md").last.inner_text()
        check(f"{l['label']}: sorting '{card[:30]}' shows the new line {fb[:80]!r}", fb.strip() == "Right. " + line or fb.strip() == "Right. " + line.strip())
        check(f"{l['label']}: old line not on the page", not any(o in pg.content() for o in ["The rule works again.", "Same rule: whoever has the link", "You can check this one too"]))
    ctx.close()

    # 4. The 8 boxes of Dec 15: lead-in, then the activity (inside the box), then the explanation; the activity works
    #    as before; the lesson still finishes with +10 XP. Shots of each box at dark 390 and light 1280.
    for scheme, W, H in [("dark", 390, 844), ("light", 1280, 900), ("light", 390, 844), ("dark", 1280, 900)]:
        t = f"{scheme}@{W}"; full = (scheme, W) in (("dark", 390), ("light", 1280))
        for n, wid, lead, first in BOX8:
            l = L[n]; d = wdata(l, wid)
            ctx = b.new_context(viewport={"width": W, "height": H}, color_scheme=scheme); pg = ctx.new_page(); errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)))
            earlier = [x for x in COURSE if x < n]  # as in sweep.py: the lessons before this one are done
            pg.goto(B + "/privacy"); pg.evaluate("d => { localStorage.setItem('ai-academy:age-range:v1','25+'); localStorage.setItem('ai-academy:lessons-done:v1', JSON.stringify(d)); localStorage.setItem('ai-academy:rewards:v1', JSON.stringify({earned: Object.fromEntries(d.map(x => ['lesson:' + x, '2026-12-01']).concat([['badge:first-step', '2026-12-01']]))})); }", earlier)
            pg.goto(f"{B}/lessons/{l['slug']}"); pg.wait_for_load_state("networkidle")
            box = pg.locator("section[aria-labelledby=breaks-title]")
            o = pg.evaluate(ORDER_JS, [d["title"], lead, first])
            check(f"{t} {l['label']}: '{d['title']}' shows once, inside the box, after the lead-in and before the explanation {o}",
                  o == {"heads": 1, "inBox": True, "lead": True, "first": True, "leadFirstInBox": True, "leadBeforeWidget": True, "widgetBeforeText": True})
            if full:
                pg.evaluate("() => document.querySelectorAll('body *').forEach(e => { const p = getComputedStyle(e).position; if (p === 'fixed' || p === 'sticky') e.style.visibility = 'hidden'; })")
                box.screenshot(path=f"{SHOTS_DIR}/box8-{l['label']}-{scheme}-{W}.png")
                pg.evaluate("() => document.querySelectorAll('body *').forEach(e => { e.style.visibility = ''; })")
            w = box.locator("section").filter(has=pg.get_by_role("heading", name=d["title"], exact=True)).first
            if wid == "sort-breaks":
                for it in d["items"]:
                    lbl = next(x["label"] for x in d["bins"] if x["key"] == it["answer"])
                    w.locator("ul[aria-label^='Cards to sort'] > li > button").filter(has_text=it["text"].strip('"')[:40]).first.click()
                    w.locator(f"button[aria-label^={json.dumps(lbl + ',')}]").first.click()  # bin labels can hold an apostrophe
                txt = w.inner_text(); k = len(d["items"])
                check(f"{t} {l['label']}: sort all {k} cards in the box: 'You sorted all {k}: {k} matched.'", f"You sorted all {k}: {k} matched." in txt)
            elif wid == "nextWordCompare-2":
                w.get_by_role("button", name=d["text"]).click(); pg.wait_for_timeout(100)
                sk = w.get_by_role("button", name="Show the whole answer"); sk.count() and sk.click(); pg.wait_for_timeout(200)
                ok1 = d["answer"] in w.inner_text() and d["reveal"] in w.inner_text()
                w.get_by_role("button", name=d["fix"]["button"]).click(); pg.wait_for_timeout(100)
                sk = w.get_by_role("button", name="Show the whole answer"); sk.count() and sk.click(); pg.wait_for_timeout(200)
                check(f"{t} {l['label']}: send the prompt, see the planet answer and the reveal, then Fix it gives the metal answer", ok1 and d["fix"]["answer"] in w.inner_text())
            else:
                grp = w.get_by_role("group", name="Ask the chatbot").first; got = []
                for c in d["chat"]:
                    grp.get_by_role("button", name=c["ask"], exact=False).first.click(); pg.wait_for_timeout(80)
                    a = w.locator(f"[data-chat-answer='{c['id']}']").first
                    got.append(a.count() == 1 and c["answer"] in a.inner_text().replace("\n", " ") and (not c.get("better") or c["better"] in a.inner_text()))
                check(f"{t} {l['label']}: ask all {len(d['chat'])} questions in the box, each shows its answer {got}", got and all(got))
            if full:
                answer_quiz(pg, n); pg.wait_for_timeout(500)
                dl = pg.locator("dialog[open]"); txt = dl.inner_text() if dl.count() else ""
                done = json.loads(pg.evaluate("localStorage.getItem('ai-academy:lessons-done:v1')"))
                earned = pg.evaluate("Object.keys(JSON.parse(localStorage.getItem('ai-academy:rewards:v1')).earned)")
                xp = "+35 XP" if n in LAST else "+10 XP"
                check(f"{t} {l['label']}: lesson finishes as before: sheet with '{xp}', saved done, XP once",
                      dl.count() == 1 and xp in txt and n in done and earned.count(f"lesson:{n}") == 1)
            check(f"{t} {l['label']}: no sideways scroll, no page errors {errs[:1]}", pg.evaluate("document.documentElement.scrollWidth <= innerWidth") and not errs)
            ctx.close()
    b.close()

print(f"{sum(res)}/{len(res)} passed")

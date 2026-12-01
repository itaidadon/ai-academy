# Makes the 8 unit 4 lesson pictures from poll.html into public/lessons/images/.
# Run: python3 tools/poll-images/make.py   (needs Python Playwright + Pillow and a Chrome)
import io, json, os, sys
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[1] / "public" / "lessons" / "images"
CHROME = os.environ.get("CHROME", "/usr/bin/google-chrome")
MAX_BYTES = 150 * 1024
# name -> state. Pictures are drawn about phone width and saved at 2x, so on a 375 px phone
# (about 295 px for the picture inside a "How it breaks" box) every piece of text shows at 14 px or more.
SHOTS = {
    "poll-one-question.png": "one-question",
    "poll-fun-app-guess.png": "fun-app-guess",
    "poll-before.png": "before",
    "poll-after.png": "after",
    "poll-broken.png": "broken",
    "poll-laptop-12-votes.png": "laptop-12-votes",
    "poll-phone-0-votes.png": "phone-0-votes",
    "poll-three-bugs.png": "three-bugs",
}
SHOWN_AT_375 = 295   # px the picture gets on a 375 px phone in the narrowest place (the "How it breaks" box)
MIN_TEXT = 14        # px

# Smallest text in the picture, as drawn (text-box height / 1.164, DejaVu Sans line box).
SMALLEST = """() => {
  const out = []; const w = document.createTreeWalker(document.getElementById('stage'), NodeFilter.SHOW_TEXT);
  while (w.nextNode()) { const n = w.currentNode; if (!n.data.trim()) continue;
    const r = document.createRange(); r.selectNodeContents(n);
    for (const b of r.getClientRects()) if (b.width > 2) out.push({ h: b.height / 1.164, t: n.data.trim().slice(0, 30) }); }
  out.sort((a, b) => a.h - b.h); return out[0];
}"""

def save_small(img: Image.Image, path: Path):
    """Smallest of: full colour, then fewer palette colours, until it's under the limit."""
    for colors in (None, 256, 128, 64):
        im = img.convert("RGB") if colors is None else img.convert("RGB").quantize(colors=colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
        buf = io.BytesIO()
        im.save(buf, "PNG", optimize=True)
        if buf.tell() <= MAX_BYTES:
            path.write_bytes(buf.getvalue())
            return buf.tell(), colors
    sys.exit(f"{path.name} is still over {MAX_BYTES} bytes")

OUT.mkdir(parents=True, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    pg = b.new_page(viewport={"width": 1400, "height": 1000}, device_scale_factor=2)
    report = {}
    for name, state in SHOTS.items():
        pg.goto((HERE / "poll.html").as_uri() + f"?s={state}")
        pg.wait_for_timeout(200)
        css_w = pg.locator("#stage").bounding_box()["width"]
        small = pg.evaluate(SMALLEST)
        shown = small["h"] * min(1, SHOWN_AT_375 / css_w)
        img = Image.open(io.BytesIO(pg.locator("#stage").screenshot()))  # 2x
        size, colors = save_small(img, OUT / name)
        report[name] = {"cssWidth": round(css_w), "smallestText": round(small["h"], 1)}
        print(f"{name}: {img.width}x{img.height}, {size // 1024} KB{'' if colors is None else f', {colors} colours'}; smallest text at 375 px: {shown:.1f} px ('{small['t']}')")
        if shown < MIN_TEXT:
            sys.exit(f"{name}: text would show at {shown:.1f} px on a phone; make it bigger or the picture narrower")
    b.close()
# For the QA check that measures the pictures on a real 375 px page.
(HERE / "text-sizes.json").write_text(json.dumps(report, indent=2) + "\n")

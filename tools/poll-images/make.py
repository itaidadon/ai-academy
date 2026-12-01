# Makes the 8 unit 4 lesson pictures from poll.html into public/lessons/images/.
# Run: python3 tools/poll-images/make.py   (needs Python Playwright + Pillow and a Chrome)
import io, os, sys
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
OUT = HERE.parents[1] / "public" / "lessons" / "images"
CHROME = os.environ.get("CHROME", "/usr/bin/google-chrome")
MAX_BYTES = 150 * 1024
# name -> (state, width of the saved picture in px)
SHOTS = {
    "poll-one-question.png": ("one-question", 640),
    "poll-fun-app-guess.png": ("fun-app-guess", 640),
    "poll-before.png": ("before", 640),
    "poll-after.png": ("after", 640),
    "poll-broken.png": ("broken", 640),
    "poll-laptop-12-votes.png": ("laptop-12-votes", 720),
    "poll-phone-0-votes.png": ("phone-0-votes", 360),
    "poll-three-bugs.png": ("three-bugs", 640),
}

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
    for name, (state, width) in SHOTS.items():
        pg.goto((HERE / "poll.html").as_uri() + f"?s={state}")
        pg.wait_for_timeout(200)
        png = pg.locator("#stage").screenshot()
        img = Image.open(io.BytesIO(png))
        img = img.resize((width, round(img.height * width / img.width)), Image.LANCZOS)
        size, colors = save_small(img, OUT / name)
        print(f"{name}: {img.width}x{img.height}, {size // 1024} KB{'' if colors is None else f', {colors} colours'}")
    b.close()

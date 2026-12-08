# Makes every PNG icon in public/brand/ from its SVG source with Chrome (the engine that draws them in
# the app), at its final size (no upscaling). Then writes public/brand/icons.source-sha256: the sha256
# of every icon source. scripts/tests/brand.test.ts recomputes those hashes, so a changed source with
# old PNGs fails the test until you run this again.
# Run: python3 tools/brand/render-icons.py   (needs Python Playwright, Pillow and Chrome)
# Optional: --out DIR writes the PNGs to DIR instead (to compare), and leaves the sha file alone.
import base64, hashlib, io, os, sys
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
BRAND = ROOT / "public" / "brand"
OUT = Path(sys.argv[sys.argv.index("--out") + 1]) if "--out" in sys.argv else BRAND

# Every file an icon is drawn from. The header mark is listed too: the fox in each source must stay his.
SOURCES = ["public/brand/logo-mark.svg", "public/brand/favicon.svg", "tools/brand/src-apple-touch.svg", "tools/brand/src-maskable.svg"]
JOBS = [  # (source, output png, size, keep see-through corners?)
    ("public/brand/favicon.svg", "favicon-32.png", 32, True),  # favicon.svg = Itai's light tile
    ("public/brand/favicon.svg", "favicon-16.png", 16, True),
    ("tools/brand/src-apple-touch.svg", "apple-touch-icon.png", 180, False),  # iPhones turn see-through corners black
    ("public/brand/favicon.svg", "icon-192.png", 192, True),
    ("public/brand/favicon.svg", "icon-512.png", 512, True),
    ("tools/brand/src-maskable.svg", "maskable-512.png", 512, False),  # Android crops it; no see-through
]


def render(pg, svg: Path, size: int) -> Image.Image:
    data = "data:image/svg+xml;base64," + base64.b64encode(svg.read_bytes()).decode()
    pg.set_content(f'<body style="margin:0;background:transparent"><img id="m" src="{data}" width="{size}" height="{size}" style="display:block"></body>')
    pg.wait_for_function("document.getElementById('m').complete && document.getElementById('m').naturalWidth > 0")
    return Image.open(io.BytesIO(pg.locator("#m").screenshot(omit_background=True)))


OUT.mkdir(parents=True, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get("CHROME", "/usr/bin/google-chrome"), args=["--no-sandbox"])
    pg = b.new_page(viewport={"width": 600, "height": 600}, device_scale_factor=1)
    for src, out, size, alpha in JOBS:
        img = render(pg, ROOT / src, size)
        img = img.convert("RGBA") if alpha else img.convert("RGB")
        assert img.size == (size, size), (out, img.size)
        img.save(OUT / out, optimize=True)
        print(f"{out}: {size}x{size} {img.mode} {(OUT / out).stat().st_size} bytes")
    b.close()
if OUT == BRAND:
    lines = [f"{hashlib.sha256((ROOT / s).read_bytes()).hexdigest()}  {s}" for s in SOURCES]
    (BRAND / "icons.source-sha256").write_text("\n".join(lines) + "\n")
    print("wrote public/brand/icons.source-sha256")

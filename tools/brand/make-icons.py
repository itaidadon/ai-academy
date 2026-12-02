# Makes public/brand/apple-touch-icon.png (180x180) from public/brand/logo-mark.svg, and records which
# SVG it was made from (the brand test checks they match, so a swapped logo can't keep an old PNG).
# Run: python3 tools/brand/make-icons.py   (needs Python Playwright, Pillow and Chrome)
import hashlib, io, os
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

BRAND = Path(__file__).resolve().parents[2] / "public" / "brand"
SVG = BRAND / "logo-mark.svg"
# iPhones show transparent corners as black, so the mark sits on the app's light background.
BG = "#f7f5f0"
import base64
data = "data:image/svg+xml;base64," + base64.b64encode(SVG.read_bytes()).decode()
html = f"""<!doctype html><body style="margin:0"><div id="i" style="width:180px;height:180px;background:{BG};display:flex;align-items:center;justify-content:center">
<img id="m" src="{data}" style="width:150px;height:150px"></div></body>"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get("CHROME", "/usr/bin/google-chrome"), args=["--no-sandbox"])
    pg = b.new_page(viewport={"width": 200, "height": 200}, device_scale_factor=1)
    pg.set_content(html)
    pg.wait_for_function("document.getElementById('m').complete && document.getElementById('m').naturalWidth > 0", timeout=5000)
    png = pg.locator("#i").screenshot()
    b.close()
img = Image.open(io.BytesIO(png)).convert("RGB")
assert img.size == (180, 180), img.size
img.save(BRAND / "apple-touch-icon.png", optimize=True)
(BRAND / "apple-touch-icon.source-sha256").write_text(hashlib.sha256(SVG.read_bytes()).hexdigest() + "\n")
print("apple-touch-icon.png:", img.size, (BRAND / "apple-touch-icon.png").stat().st_size, "bytes")

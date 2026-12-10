# The iPhone app's icon and launch image (Brief #36), drawn with Chrome from the same sources as the web icons.
# - AppIcon: 1024x1024, no see-through pixels (App Store Connect rejects an icon with transparency).
#   Source: tools/brand/src-apple-touch.svg (the iPhone home-screen icon; iOS rounds the corners itself).
# - Splash: 2732x2732 (x3, one per light/dark/any slot Capacitor's template has): the fox on Itai's light tile colour.
# Run: python3 tools/brand/render-ios-icons.py   (needs Python Playwright, Pillow and Chrome; after `npx cap add ios`)
import base64, io, os
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
ASSETS = ROOT / "ios" / "App" / "App" / "Assets.xcassets"
BRAND_LIGHT = (0xF7, 0xF5, 0xF0)  # lib/brand.ts BRAND_LIGHT


def render(pg, svg: Path, size: int) -> Image.Image:
    data = "data:image/svg+xml;base64," + base64.b64encode(svg.read_bytes()).decode()
    pg.set_content(f'<body style="margin:0;background:transparent"><img id="m" src="{data}" width="{size}" height="{size}" style="display:block"></body>')
    pg.wait_for_function("document.getElementById('m').complete && document.getElementById('m').naturalWidth > 0")
    return Image.open(io.BytesIO(pg.locator("#m").screenshot(omit_background=True))).convert("RGBA")


with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get("CHROME", "/usr/bin/google-chrome"), args=["--no-sandbox"])
    pg = b.new_page(viewport={"width": 1100, "height": 1100}, device_scale_factor=1)
    icon = render(pg, ROOT / "tools/brand/src-apple-touch.svg", 1024)
    flat = Image.new("RGB", icon.size, BRAND_LIGHT)
    flat.paste(icon, mask=icon.split()[3])
    flat.save(ASSETS / "AppIcon.appiconset" / "AppIcon-512@2x.png", optimize=True)
    print("AppIcon-512@2x.png: 1024x1024 RGB")
    fox = render(pg, ROOT / "public/brand/logo-mark.svg", 640)
    splash = Image.new("RGB", (2732, 2732), BRAND_LIGHT)
    splash.paste(fox, ((2732 - 640) // 2, (2732 - 640) // 2), mask=fox.split()[3])
    for name in ["splash-2732x2732.png", "splash-2732x2732-1.png", "splash-2732x2732-2.png"]:
        splash.save(ASSETS / "Splash.imageset" / name, optimize=True)
        print(f"{name}: 2732x2732 RGB")
    b.close()

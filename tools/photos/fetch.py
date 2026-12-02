"""Download the Train & Test card photos (Brief: Itai, Dec 2), make 480px WebP files and credits.json.

Runs in GitHub Actions (.github/workflows/card-photos.yml) because the build workspace can't reach the
photo sites. Reads tools/photos/card-photos.json (from the Researcher's list). One file per unique photo:
<lesson>-<set>-<card-slug>.webp, named after the first card that uses it; credits.json maps EVERY card to
its file, source page, licence and photographer. Fails loudly on any plus.unsplash.com (Unsplash+) link,
any download error, or a duplicate. Not wired into the lessons: Itai approves the photos first.
"""
import io, json, os, sys, time, urllib.request
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
OUT = os.path.join(ROOT, "content", "card-photos")
WIDTH, LIMIT = 480, 40 * 1024
UA = "Mozilla/5.0 (photo fetch for a self-hosted learning app)"

def source_url(u: str) -> str:
    # Ask the photo CDN for a 960px JPEG (enough for 480px at 2x quality before our own resize).
    if "images.unsplash.com" in u:
        return u.split("?")[0] + "?w=960&q=85&fm=jpg"
    if "images.pexels.com" in u:
        return u.split("?")[0] + "?auto=compress&cs=tinysrgb&w=960"
    return u

def fetch(u: str) -> bytes:
    for attempt in range(3):
        try:
            req = urllib.request.Request(source_url(u), headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=60) as r:
                return r.read()
        except Exception as e:  # noqa: BLE001
            if attempt == 2:
                raise SystemExit(f"STOP: couldn't download {u}: {e}")
            time.sleep(3)

def webp(raw: bytes) -> bytes:
    im = Image.open(io.BytesIO(raw)).convert("RGB")
    if im.width > WIDTH:
        im = im.resize((WIDTH, round(im.height * WIDTH / im.width)), Image.LANCZOS)
    best = None
    for q in (80, 72, 64, 56, 48, 40):
        buf = io.BytesIO()
        im.save(buf, "WEBP", quality=q, method=6)
        best = buf.getvalue()
        if len(best) <= LIMIT:
            break
    return best


def main():
    cards = json.load(open(os.path.join(HERE, "card-photos.json")))

    bad = [c["card"] for c in cards if "plus.unsplash.com" in c["url"]]
    if bad:
        sys.exit(f"STOP: Unsplash+ (plus.unsplash.com) photos aren't free to use: {bad}")

    os.makedirs(OUT, exist_ok=True)
    files, credits, over = {}, [], []
    for c in cards:
        key = c["photo_key"]
        if key not in files:
            name = f"{c['lesson'][:2]}-{c['set']}-{c['slug']}.webp"
            if name in files.values():
                sys.exit(f"STOP: two photos would both be called {name}")
            data = webp(fetch(c["url"]))
            open(os.path.join(OUT, name), "wb").write(data)
            files[key] = name
            if len(data) > LIMIT:
                over.append(f"{name} ({len(data) // 1024} KB)")
            print(f"{name}: {len(data) // 1024} KB")
        credits.append({"lesson": c["lesson"], "set": c["set"], "card": c["card"], "file": files[key], "source_page": c["page"], "license": c["license"], "photographer": c["photographer"], "confidence": c["confidence"]})

    json.dump(credits, open(os.path.join(OUT, "credits.json"), "w"), indent=1, ensure_ascii=False)
    print(f"\n{len(files)} photos for {len(credits)} cards in content/card-photos/")
    if over:
        print("Over 40 KB even at the lowest quality tried:", ", ".join(over))

if __name__ == "__main__":
    main()

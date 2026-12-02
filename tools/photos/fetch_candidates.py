"""Round 2 (Itai rejected 11 photos, Dec 2): fetch 3 candidates per card for his review.

Reads tools/photos/card-photos-round2.json and writes content/card-photos/candidates/
<tile>-<card-slug>-c<rank>.webp (same 480px WebP settings as fetch.py) plus candidates.json with the
source page, licence, photographer, confidence and alt text for each. Stops on any Unsplash+ link.
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fetch import fetch, webp, LIMIT, ROOT  # same download and WebP settings

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, "content", "card-photos", "candidates")
rows = json.load(open(os.path.join(HERE, "card-photos-round2.json")))
bad = [r["card"] for r in rows if "plus.unsplash.com" in r["url"]]
if bad:
    sys.exit(f"STOP: Unsplash+ (plus.unsplash.com) photos aren't free to use: {bad}")
os.makedirs(OUT, exist_ok=True)
credits = []
for r in rows:
    name = f"{r['tile'].replace('/', '-')}-{r['slug']}-c{r['rank']}.webp"
    data = webp(fetch(r["url"]))
    open(os.path.join(OUT, name), "wb").write(data)
    print(f"{name}: {len(data) // 1024} KB{' (over 40 KB)' if len(data) > LIMIT else ''}")
    credits.append({"tile": r["tile"], "lesson": r["lesson"], "set": r["set"], "card": r["card"], "rank": r["rank"], "file": name, "source_page": r["page"], "license": r["license"], "photographer": r["photographer"], "confidence": r["confidence"], "alt": r["alt"], "notes": r["notes"]})
json.dump(credits, open(os.path.join(OUT, "candidates.json"), "w"), indent=1, ensure_ascii=False)
print(f"\n{len(credits)} candidates in content/card-photos/candidates/")

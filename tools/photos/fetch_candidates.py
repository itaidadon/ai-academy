"""Candidate photos for Itai's review (round 2: 3 per rejected card; round 3: 5 more for tiles 5, 7, 18).

Usage: python tools/photos/fetch_candidates.py [ROUND_FILE] [TAG]
  round 2 (default): card-photos-round2.json, files <tile>-<card-slug>-c<rank>.webp
  round 3:           card-photos-round3.json r3c, files <tile>-<card-slug>-r3c<rank>.webp

Writes content/card-photos/candidates/ with the same 480px WebP settings as fetch.py, and merges the
source page, licence, photographer, confidence and alt text into candidates.json (keyed by file name,
so earlier rounds stay). Files already there are not downloaded again. Stops on any Unsplash+ link,
and on any licence that isn't the free Unsplash or Pexels licence.
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fetch import fetch, webp, LIMIT, ROOT  # same download and WebP settings

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, "content", "card-photos", "candidates")
src = sys.argv[1] if len(sys.argv) > 1 else "card-photos-round2.json"
tag = sys.argv[2] if len(sys.argv) > 2 else "c"
rows = json.load(open(os.path.join(HERE, src)))
bad = [r["card"] for r in rows if "plus.unsplash.com" in r["url"] or "plus.unsplash.com" in r["page"]]
if bad:
    sys.exit(f"STOP: Unsplash+ (plus.unsplash.com) photos aren't free to use: {bad}")
odd = [r["card"] for r in rows if r["license"] not in ("Unsplash License", "Pexels License")]
if odd:
    sys.exit(f"STOP: licence isn't the free Unsplash or Pexels licence: {odd}")
os.makedirs(OUT, exist_ok=True)
cpath = os.path.join(OUT, "candidates.json")
credits = json.load(open(cpath)) if os.path.exists(cpath) else []
have = {c["file"] for c in credits}
new = 0
for r in rows:
    name = f"{r['tile'].replace('/', '-')}-{r['slug']}-{tag}{r['rank']}.webp"
    path = os.path.join(OUT, name)
    if os.path.exists(path) and name in have:
        continue
    data = webp(fetch(r["url"]))
    open(path, "wb").write(data)
    new += 1
    print(f"{name}: {len(data) // 1024} KB{' (over 40 KB)' if len(data) > LIMIT else ''}")
    credits = [c for c in credits if c["file"] != name]
    credits.append({"tile": r["tile"], "lesson": r["lesson"], "set": r["set"], "card": r["card"], "rank": r["rank"], "file": name, "source_page": r["page"], "license": r["license"], "photographer": r["photographer"], "confidence": r["confidence"], "alt": r["alt"], "notes": r["notes"]})
json.dump(credits, open(cpath, "w"), indent=1, ensure_ascii=False)
print(f"\n{new} new; {len(credits)} candidates in content/card-photos/candidates/")

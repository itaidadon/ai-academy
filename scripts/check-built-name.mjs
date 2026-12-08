// Brief #29: after a build, no old product name may appear in anything the site serves.
// Scans the built pages (.next/server/app: HTML, RSC payloads, metadata) and the served static files
// (.open-next/assets and .next/static: JS, CSS, icons, robots.txt, sitemap). Fails if no build exists.
// Run: npm run build:worker && npm run check:name
import fs from "node:fs";
import path from "node:path";

const root = new URL("../", import.meta.url).pathname;
const OLD_NAMES = /LoomaStack|Looma ?Stack|\bLooma\b|Model Makers Club|AI Academy/i;
const TEXT = /\.(html|rsc|body|meta|json|js|mjs|css|txt|xml|svg|webmanifest)$/;
const dirs = [".next/server/app", ".next/static", ".open-next/assets"].map((d) => path.join(root, d)).filter((d) => fs.existsSync(d));
if (!dirs.length) {
  console.log("FAIL no build found: run `npm run build:worker` first");
  process.exit(1);
}
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
let files = 0;
const hits = [];
for (const d of dirs) {
  for (const f of walk(d).filter((f) => TEXT.test(f))) {
    files++;
    const m = OLD_NAMES.exec(fs.readFileSync(f, "utf8"));
    if (m) hits.push(`${path.relative(root, f)}: "${m[0]}"`);
  }
}
const pages = dirs[0].endsWith("app") ? walk(dirs[0]).filter((f) => f.endsWith(".html")).length : 0;
console.log(`Scanned ${files} built files (${pages} prerendered pages)`);
for (const h of hits.slice(0, 20)) console.log(`FAIL old name in ${h}`);
console.log(hits.length ? `\n${hits.length} built files still name the old product` : "PASS no old product name in the built site");
process.exit(hits.length ? 1 : 0);

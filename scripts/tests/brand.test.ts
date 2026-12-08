// The product name lives in one place (lib/brand.ts); storage keys keep their old "ai-academy:" names.
// Run: node --experimental-strip-types scripts/tests/brand.test.ts
import fs from "node:fs";
import path from "node:path";
import { APPLE_TOUCH_ICON, BRAND_LIGHT, FAVICON_16, FAVICON_32, FAVICON_SVG, ICON_192, ICON_512, LOGO_MARK, MASKABLE_512, PRODUCT_NAME } from "../../lib/brand.ts";
import crypto from "node:crypto";
import { webManifest } from "../../lib/manifest.ts";
import { AGE_KEY, APP_PREFIX } from "../../lib/age-gate.ts";
import { LESSONS_DONE_KEY, P1_KEY } from "../../lib/progress.ts";

let fails = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fails++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : `\n     got  ${JSON.stringify(got)}\n     want ${JSON.stringify(want)}`}`);
};
const root = new URL("../../", import.meta.url).pathname;
const walk = (dir: string): string[] =>
  fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
const source = ["app", "components", "lib", "styles"].flatMap(walk).filter((f) => /\.(tsx?|css|mjs)$/.test(f) && !f.includes(".generated."));

eq("the name is the final name", PRODUCT_NAME, "Glimzu");
eq("no earlier placeholder name left in the app's source", source.filter((f) => /Model Makers Club|Looma/i.test(fs.readFileSync(path.join(root, f), "utf8"))), []);
eq("no old name left in the app's source", source.filter((f) => /AI Academy/i.test(fs.readFileSync(path.join(root, f), "utf8"))), []);
eq(
  "the name is written in one place only",
  source.filter((f) => fs.readFileSync(path.join(root, f), "utf8").includes(PRODUCT_NAME)),
  ["lib/brand.ts"]
);
eq("storage keys keep their names (renaming would wipe testers' progress)", [APP_PREFIX, AGE_KEY, LESSONS_DONE_KEY, P1_KEY], ["ai-academy:", "ai-academy:age-range:v1", "ai-academy:lessons-done:v1", "ai-academy:p1-scam-tester:v1"]);
eq("the Worker's name is unchanged", /"name":\s*"ai-academy"/.test(fs.readFileSync(path.join(root, "wrangler.jsonc"), "utf8")), true);
// --- Logo (Brief #31): Itai's fox. Safe SVGs, PNGs at their sizes, and PNGs made from the CURRENT sources
{
  const pub = (p: string) => path.join(root, "public", p);
  eq("logo: public/brand/logo-mark.svg is the mark", LOGO_MARK, "/brand/logo-mark.svg");
  const unsafe = /<script|\son\w+=|<foreignObject|javascript:|(?:xlink:)?href="(?:https?:)?\/\//i;
  for (const f of [pub(LOGO_MARK), pub(FAVICON_SVG), ...["src-apple-touch.svg", "src-maskable.svg", "glimzu-dark-tile.svg"].map((n) => path.join(root, "tools", "brand", n))])
    eq(`logo: ${path.relative(root, f)} is a plain SVG (no scripts, events or outside links)`, unsafe.test(fs.readFileSync(f, "utf8")), false);
  // A PNG's width and height sit at bytes 16-23; byte 25 is the colour type (6 = with transparency, 2 = without).
  const png = (p: string) => { const b = fs.readFileSync(pub(p)); return [b.toString("ascii", 1, 4), b.readUInt32BE(16), b.readUInt32BE(20)]; };
  const alpha = (p: string) => fs.readFileSync(pub(p))[25] === 6;
  for (const [p, n] of [[FAVICON_16, 16], [FAVICON_32, 32], [APPLE_TOUCH_ICON, 180], [ICON_192, 192], [ICON_512, 512], [MASKABLE_512, 512]] as const)
    eq(`icon ${p}: a ${n}x${n} PNG`, png(p), ["PNG", n, n]);
  eq("apple-touch and maskable icons have no see-through pixels (iPhones turn them black; Android crops)", [alpha(APPLE_TOUCH_ICON), alpha(MASKABLE_512)], [false, false]);
  // One record for every icon source: public/brand/icons.source-sha256 (written by tools/brand/render-icons.py).
  const record = fs.readFileSync(pub("brand/icons.source-sha256"), "utf8").trim().split("\n").map((l) => l.split(/\s+/));
  const SOURCES = ["public/brand/logo-mark.svg", "public/brand/favicon.svg", "tools/brand/src-apple-touch.svg", "tools/brand/src-maskable.svg"];
  eq("icon record lists every icon source", record.map((r) => r[1]), SOURCES);
  const sha = (f: string) => crypto.createHash("sha256").update(fs.readFileSync(path.join(root, f))).digest("hex");
  for (const [h, f] of record) eq(`icons were made from the current ${f} (else run python3 tools/brand/render-icons.py)`, h, sha(f));
  eq("no old icon tool or old record left", [fs.existsSync(path.join(root, "tools/brand/make-icons.py")), fs.existsSync(pub("brand/apple-touch-icon.source-sha256"))], [false, false]);
  // Each icon path is written in one place only (lib/brand.ts); the app imports it from there.
  for (const p of [LOGO_MARK, FAVICON_SVG, FAVICON_16, FAVICON_32, APPLE_TOUCH_ICON, ICON_192, ICON_512, MASKABLE_512]) {
    const file = p.split("/").pop()!;
    eq(`${file} path is written in one place only`, source.filter((f) => fs.readFileSync(path.join(root, f), "utf8").includes(file)), ["lib/brand.ts"]);
  }
  eq("manifest colour is Itai's tile colour", BRAND_LIGHT, "#F7F5F0");
}
// --- Web manifest (lib/manifest.ts, served by app/manifest.ts): name from PRODUCT_NAME, standalone, a maskable icon
{
  const m = webManifest();
  eq("manifest: name and short name are PRODUCT_NAME", [m.name, m.short_name], [PRODUCT_NAME, PRODUCT_NAME]);
  eq("manifest: start_url /, standalone, colours set", [m.start_url, m.display, m.background_color, m.theme_color], ["/", "standalone", BRAND_LIGHT, BRAND_LIGHT]);
  eq("manifest: icons 192 + 512 (any) and a maskable 512",
    (m.icons ?? []).map((i) => [i.src, i.sizes, i.purpose]),
    [[ICON_192, "192x192", "any"], [ICON_512, "512x512", "any"], [MASKABLE_512, "512x512", "maskable"]]);
}
console.log(fails ? `\n${fails} failed` : "\nAll brand tests passed");
process.exit(fails ? 1 : 0);

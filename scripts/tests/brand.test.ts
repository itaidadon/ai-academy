// The product name (Glimzu) lives in one place (lib/brand.ts); storage keys keep their old "ai-academy:" names.
// Run: node --experimental-strip-types scripts/tests/brand.test.ts
import fs from "node:fs";
import path from "node:path";
import { APPLE_TOUCH_ICON, LOGO_MARK, PRODUCT_NAME } from "../../lib/brand.ts";
import crypto from "node:crypto";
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

// Brief #29: the final name. The earlier working names must not come back anywhere a learner can see.
const OLD_NAMES = /LoomaStack|Looma ?Stack|\bLooma\b|Model Makers Club|AI Academy/i;
const read = (f: string) => fs.readFileSync(path.join(root, f), "utf8");
eq("the name is Glimzu", PRODUCT_NAME, "Glimzu");
eq("no old name (AI Academy, Model Makers Club, LoomaStack) in the app's source", source.filter((f) => OLD_NAMES.test(read(f))), []);
const content = walk("content").filter((f) => /\.(md|ya?ml|json)$/.test(f));
eq("no old name in lessons, units, projects or the About page", content.filter((f) => OLD_NAMES.test(read(f))), []);
const publicText = walk("public").filter((f) => /\.(svg|json|webmanifest|txt|xml|html)$/.test(f));
eq("no old name in public files (icons, manifest)", publicText.filter((f) => OLD_NAMES.test(read(f))), []);
eq("no old name in the design tokens' name", JSON.parse(read("styles/design/tokens.json")).name, PRODUCT_NAME);
eq("About page title uses the name", /^title:\s*"About (.+)"$/m.exec(read("content/about.md"))?.[1], PRODUCT_NAME);
eq("the README's first line is the name", read("README.md").split("\n")[0], `# ${PRODUCT_NAME}`);
eq("the header shows the text wordmark (until a new mark is supplied)", read("components/site-header.tsx").includes("<BrandMark />") && read("components/brand/brand-mark.tsx").includes("{PRODUCT_NAME}"), true);
eq(
  "the name is written in one place only",
  source.filter((f) => fs.readFileSync(path.join(root, f), "utf8").includes(PRODUCT_NAME)),
  ["lib/brand.ts"]
);
eq("storage keys keep their names (renaming would wipe testers' progress)", [APP_PREFIX, AGE_KEY, LESSONS_DONE_KEY, P1_KEY], ["ai-academy:", "ai-academy:age-range:v1", "ai-academy:lessons-done:v1", "ai-academy:p1-scam-tester:v1"]);
eq("the Worker's name is unchanged", /"name":\s*"ai-academy"/.test(fs.readFileSync(path.join(root, "wrangler.jsonc"), "utf8")), true);
// --- Logo mark: one file, a safe SVG, and an apple-touch PNG made from THIS file
{
  const svg = fs.readFileSync(path.join(root, "public", LOGO_MARK), "utf8");
  eq("logo: public/brand/logo-mark.svg is the mark", LOGO_MARK, "/brand/logo-mark.svg");
  eq("logo: plain SVG (no scripts, events or outside links)", /<script|\son\w+=|<foreignObject|javascript:|(?:xlink:)?href="(?:https?:)?\/\//i.test(svg), false);
  const png = fs.readFileSync(path.join(root, "public", APPLE_TOUCH_ICON));
  eq("apple-touch icon: a 180x180 PNG", [png.toString("ascii", 1, 4), png.readUInt32BE(16), png.readUInt32BE(20)], ["PNG", 180, 180]);
  const made = fs.readFileSync(path.join(root, "public", "brand", "apple-touch-icon.source-sha256"), "utf8").trim();
  eq("apple-touch icon was made from the current logo (else run tools/brand/make-icons.py)", made, crypto.createHash("sha256").update(fs.readFileSync(path.join(root, "public", LOGO_MARK))).digest("hex"));
  eq("logo path is written in one place only", source.filter((f) => fs.readFileSync(path.join(root, f), "utf8").includes("logo-mark.svg")), ["lib/brand.ts"]);
}
console.log(fails ? `\n${fails} failed` : "\nAll brand tests passed");
process.exit(fails ? 1 : 0);

// The product name lives in one place (lib/brand.ts); storage keys keep their old "ai-academy:" names.
// Run: node --experimental-strip-types scripts/tests/brand.test.ts
import fs from "node:fs";
import path from "node:path";
import { PRODUCT_NAME } from "../../lib/brand.ts";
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

eq("the name is set (placeholder until the final name)", PRODUCT_NAME, "LoomaStack");
eq("no earlier placeholder name left in the app's source", source.filter((f) => /Model Makers Club/i.test(fs.readFileSync(path.join(root, f), "utf8"))), []);
eq("no old name left in the app's source", source.filter((f) => /AI Academy/i.test(fs.readFileSync(path.join(root, f), "utf8"))), []);
eq(
  "the name is written in one place only",
  source.filter((f) => fs.readFileSync(path.join(root, f), "utf8").includes(PRODUCT_NAME)),
  ["lib/brand.ts"]
);
eq("storage keys keep their names (renaming would wipe testers' progress)", [APP_PREFIX, AGE_KEY, LESSONS_DONE_KEY, P1_KEY], ["ai-academy:", "ai-academy:age-range:v1", "ai-academy:lessons-done:v1", "ai-academy:p1-scam-tester:v1"]);
eq("the Worker's name is unchanged", /"name":\s*"ai-academy"/.test(fs.readFileSync(path.join(root, "wrangler.jsonc"), "utf8")), true);
console.log(fails ? `\n${fails} failed` : "\nAll brand tests passed");
process.exit(fails ? 1 : 0);

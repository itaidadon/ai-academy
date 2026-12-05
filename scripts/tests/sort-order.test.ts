// Sort cards show in a mixed, stable order (Itai, Dec 4): never the file's order, fewest same-bucket
// neighbours possible, same every build. Run: node --experimental-strip-types scripts/tests/sort-order.test.ts
import fs from "node:fs";
// @ts-expect-error plain JS module
import { fewestSame, mixedOrder, sameNeighbours } from "../sort-order.mjs";

let fails = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fails++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : ` (got ${JSON.stringify(got)}, want ${JSON.stringify(want)})`}`);
};
type It = { id: string; answer: string };
const L = JSON.parse(fs.readFileSync(new URL("../../lib/lessons.generated.json", import.meta.url), "utf8"));
let blocks = 0;
for (const l of L) {
  for (const k of ["tryIt", "breaksSort"]) {
    const t = l[k];
    if (!t) continue;
    blocks++;
    const items: It[] = t.items;
    const ids = items.map((i) => Number(i.id));
    eq(`${l.label} ${k}: not the file's order`, ids.join(",") !== [...ids].sort((a, b) => a - b).join(","), true);
    eq(`${l.label} ${k}: fewest same-bucket neighbours (${fewestSame(items)})`, sameNeighbours(items), fewestSame(items));
    const again = mixedOrder([...items].sort((a, b) => Number(a.id) - Number(b.id)), `${l.order}:${k}`).map((i: It) => i.id);
    eq(`${l.label} ${k}: same order every build`, again, items.map((i) => i.id));
  }
}
eq("blocks checked", blocks >= 20, true);
eq("a 2-card block is never left as is", mixedOrder([{ id: "0", answer: "a" }, { id: "1", answer: "b" }], "x").map((i: It) => i.id), ["1", "0"]);
console.log(fails ? `\n${fails} failed` : "\nAll sort-order tests passed");
process.exit(fails ? 1 : 0);

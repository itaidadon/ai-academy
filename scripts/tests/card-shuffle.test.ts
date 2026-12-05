// Random card order (Itai, Dec 4): sort cards, Train & Test cards and the 1.6 word buttons get a fresh random
// order on each page load, never the file's order. Content stays in file order; the page shuffles.
// Run: node --experimental-strip-types scripts/tests/card-shuffle.test.ts (after the lesson build)
import fs from "node:fs";
import { shuffledNotInOrder } from "../../lib/quiz.ts";

let fails = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fails++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : ` (got ${JSON.stringify(got)}, want ${JSON.stringify(want)})`}`);
};
const seeded = (seed: number) => () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const ids = (a: { id: string }[]) => a.map((x) => x.id).join(",");
const set = (a: { id: string }[]) => a.map((x) => x.id).sort().join(",");

type Card = { id: string };
const L = JSON.parse(fs.readFileSync(new URL("../../lib/lessons.generated.json", import.meta.url), "utf8"));
const lists: { name: string; items: Card[] }[] = [];
for (const l of L) {
  for (const k of ["tryIt", "breaksSort"]) if (l[k]) lists.push({ name: `${l.label} ${k}`, items: l[k].items });
  for (const w of l.widgets ?? []) {
    if (w.train) {
      lists.push({ name: `${l.label} ${w.id} train`, items: w.train }, { name: `${l.label} ${w.id} test`, items: w.test });
      if (w.newTest) lists.push({ name: `${l.label} ${w.id} newTest`, items: w.newTest.cards });
    }
    if (w.chain) w.chain.steps.forEach((st: { word: string }[], i: number) => lists.push({ name: `${l.label} chain step ${i + 1}`, items: st.map((o) => ({ id: o.word })) }));
  }
}
eq("lists found (sorts, Train & Test, chain steps)", lists.length >= 30, true);

// Built JSON keeps the file order (the old build-time order is gone): sort ids are 0..n-1 in order.
const sortsInFileOrder = L.every((l: Record<string, { items: Card[] } | undefined>) =>
  ["tryIt", "breaksSort"].every((k) => !l[k] || ids(l[k]!.items) === l[k]!.items.map((_, i) => String(i)).join(","))
);
eq("built sort items are in file order (the page shuffles, not the build)", sortsInFileOrder, true);

const rand = seeded(7);
let neverFile = true;
let sameSet = true;
let fresh = true;
for (const { name, items } of lists) {
  if (items.length < 2) continue;
  const seen = new Set<string>();
  for (let r = 0; r < 60; r++) {
    const s = shuffledNotInOrder(items, rand);
    if (ids(s) === ids(items)) {
      neverFile = false;
      console.log(`  ${name}: came out in file order`);
    }
    if (set(s) !== set(items) || s.length !== items.length) sameSet = false;
    seen.add(ids(s));
  }
  // A 2-item list has only one non-file order; 3+ should vary between loads.
  if (items.length >= 3 && seen.size < 2) {
    fresh = false;
    console.log(`  ${name}: same order every time`);
  }
}
eq("never the file's order, on any list", neverFile, true);
eq("same cards every time (nothing lost or doubled)", sameSet, true);
eq("a new order between loads", fresh, true);

// Every card can land in every spot (not just a rotation).
const five = [0, 1, 2, 3, 4].map((i) => ({ id: String(i) }));
const spots = five.map(() => new Set<number>());
for (let r = 0; r < 500; r++) shuffledNotInOrder(five, rand).forEach((x, i) => spots[Number(x.id)].add(i));
eq("every card shows up in every spot", spots.every((s) => s.size === 5), true);
eq("first card is not always moved to the same place", spots[0].size > 1, true);

// A rand that always gives the file order still never returns it.
eq("reshuffles when the file order comes up", ids(shuffledNotInOrder(five, () => 0.999999)) !== ids(five), true);
eq("2 cards: always swapped", ids(shuffledNotInOrder([{ id: "a" }, { id: "b" }], rand)), "b,a");
eq("1 card: left as is", ids(shuffledNotInOrder([{ id: "a" }])), "a");
eq("doesn't change the list it was given", ids(five), "0,1,2,3,4");

console.log(fails ? `\n${fails} failed` : "\nAll card-shuffle tests passed");
process.exit(fails ? 1 : 0);

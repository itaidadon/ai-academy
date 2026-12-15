// Spoiler fix (Dec 14): per-lesson "How it breaks" heading, and the card lines that leaned on an earlier card.
// Run: node --experimental-strip-types scripts/tests/spoiler.test.ts (after the lesson build)
import fs from "node:fs";

let fails = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fails++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : `\n     got  ${JSON.stringify(got)}\n     want ${JSON.stringify(want)}`}`);
};
type Item = { text: string; why: string };
type Sort = { items: Item[] } | null;
type L = { order: number; label: string; draft: boolean; breaksHeading: string; howItBreaks: string; tryIt: Sort; breaksSort: Sort };
const lessons: L[] = JSON.parse(fs.readFileSync(new URL("../../lib/lessons.generated.json", import.meta.url), "utf8"));
const byOrder = (n: number) => lessons.find((l) => l.order === n)!;

// --- Headings: only 1.1, 1.8 and 3.1 get their own; every other lesson keeps "How it breaks" (empty field)
const set = lessons.filter((l) => l.breaksHeading).map((l) => [l.order, l.breaksHeading]);
eq("only lessons 1, 8 and 27 set a heading, with the Writer's words", set, [
  [1, "A rule for flying"],
  [8, "Set the night-light"],
  [27, "Back to the night-light"],
]);
eq("every lesson has the field (a string)", lessons.every((l) => typeof l.breaksHeading === "string"), true);
eq("each new heading is 30 characters or fewer", set.every(([, h]) => String(h).length <= 30), true);
eq("each lesson with a heading has a How it breaks box", lessons.filter((l) => l.breaksHeading).every((l) => !!l.howItBreaks), true);

// --- Lesson 1.8 body: "Time to break something." -> "Time to test the night-light."
eq("1.8: new opening line", byOrder(8).howItBreaks.includes("Time to test the night-light."), true);
eq("no lesson says 'Time to break something.'", lessons.filter((l) => l.howItBreaks.includes("Time to break something")).map((l) => l.order), []);

// --- Card "why" lines (Table 2)
const why = (n: number, key: "tryIt" | "breaksSort", text: string) => byOrder(n)[key]?.items.find((i) => i.text === text)?.why;
eq("1.1 Eagle", why(1, "breaksSort", "Eagle"), "Wings, and it flies. The rule works for this one.");
eq("lesson 26 teacher card", why(26, "tryIt", "Your teacher, if a classmate shows them the link"), "Once they have the link, they can open it.");
eq("lesson 32 surveys card", why(32, "tryIt", "\"Surveys show AI researchers disagree about when AGI could arrive.\""), "You can check it by reading the surveys.");
const all = lessons.flatMap((l) => [l.tryIt, l.breaksSort]).flatMap((s) => s?.items ?? []).map((i) => i.why);
eq("old lines are gone", all.filter((w) => /The rule works again|Same rule: whoever|check this one too/.test(w)), []);

console.log(fails ? `\n${fails} failed` : "\nAll spoiler-fix tests passed");
process.exit(fails ? 1 : 0);

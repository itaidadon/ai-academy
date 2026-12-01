// Quiz options are shuffled so the right answer isn't always first.
// Run: node --experimental-strip-types scripts/tests/quiz-shuffle.test.ts (after the lesson build)
import fs from "node:fs";
import { shuffled } from "../../lib/quiz.ts";

let fails = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fails++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : `\n     got  ${JSON.stringify(got)}\n     want ${JSON.stringify(want)}`}`);
};
// Small seeded random so the test is repeatable.
const seeded = (seed: number) => () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);

type Option = { id: string; text: string; correct: boolean; why: string };
type Q = { id: string; type: string; options?: Option[] };
const lessons: { order: number; draft: boolean; quiz: Q[] }[] = JSON.parse(fs.readFileSync(new URL("../../lib/lessons.generated.json", import.meta.url), "utf8"));
const questions = lessons.filter((l) => !l.draft).flatMap((l) => l.quiz.filter((q) => q.type === "choice").map((q) => ({ lesson: l.order, q })));
eq("there are choice questions to check", questions.length > 10, true);

const rand = seeded(42);
let firstCorrect = 0;
let runs = 0;
let kept = true;
let scoring = true;
const positions = new Set<number>();
for (let round = 0; round < 50; round++) {
  for (const { q } of questions) {
    const opts = q.options!;
    const s = shuffled(opts, rand);
    runs++;
    if (s[0].correct) firstCorrect++;
    positions.add(s.findIndex((o) => o.correct));
    // Same options, each still with its own text, correct flag and why.
    const byId = (a: Option[]) => JSON.stringify([...a].sort((x, y) => x.id.localeCompare(y.id)));
    if (byId(s) !== byId(opts)) kept = false;
    // Scoring looks the picked option up by id, so picking the right one in any spot still counts.
    const picked = s.find((o) => o.correct)!;
    if (!opts.find((o) => o.id === picked.id)?.correct) scoring = false;
    const wrong = s.find((o) => !o.correct);
    if (wrong && opts.find((o) => o.id === wrong.id)?.correct) scoring = false;
  }
}
eq("correct option is not always first", firstCorrect < runs, true);
eq("correct option first only about 1 time in the number of options (< 45%)", firstCorrect / runs < 0.45, true);
eq("correct option shows up in every spot", [...positions].sort(), [0, 1, 2]);
eq("every option keeps its text, correct flag and why", kept, true);
eq("scoring still works after shuffling", scoring, true);
eq("doesn't change the original list", questions.every(({ q }) => q.options!.map((o) => o.id).join() === q.options!.map((_, i) => String(i)).join()), true);
eq("one option stays as is", shuffled([{ id: "0" }], rand), [{ id: "0" }]);

console.log(fails ? `\n${fails} failed` : "\nAll shuffle tests passed");
process.exit(fails ? 1 : 0);

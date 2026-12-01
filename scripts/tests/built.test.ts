// "What you built" on a unit summary page: numbers, plurals, and plain lines when there's no data.
// Run: node --experimental-strip-types scripts/tests/built.test.ts
import { fillBuilt, NOT_YET } from "../../lib/built-text.ts";

let fails = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fails++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : `\n     got  ${JSON.stringify(got)}\n     want ${JSON.stringify(want)}`}`);
};
const slot = (w: string) => `<span data-built="${w}">…</span>`;
const text = (html: string) => html.replace(/<[^>]+>/g, "").replace(/&#39;/g, "'");
// The unit 3 file's "What you built", as the build turns it into HTML.
const unit3 =
  `<p>AI rules: ${slot("rulesRight")} of ${slot("rulesTotal")} right, ${slot("rulesMissed")} scams missed, ${slot("rulesBlocked")} real messages blocked.</p>\n` +
  `<p>Learned model: ${slot("learnedRight")} of ${slot("rulesTotal")} right, ${slot("learnedMissed")} scams missed, ${slot("learnedBlocked")} real messages blocked.</p>\n` +
  `<p>Final test runs: ${slot("finalRuns")}.</p>`;
const tester = (used: boolean) => ({ tester: { used, startHref: "/lessons/13-meet-the-data", startLabel: "3.1" } });
const vals = (o: Record<string, string>) => ({ rulesRight: NOT_YET, rulesTotal: "20", rulesMissed: NOT_YET, rulesBlocked: NOT_YET, learnedRight: NOT_YET, learnedMissed: NOT_YET, learnedBlocked: NOT_YET, finalRuns: "0", ...o });

// (2) Never used the tester: one plain line with a link to start
{
  const out = fillBuilt(unit3, vals({}), tester(false));
  eq("no data: one plain line", text(out), "You haven't run the tester yet. Open lesson 3.1 to start.");
  eq("no data: links to 3.1", out.includes('href="/lessons/13-meet-the-data"'), true);
  eq("no data: never says 'not yet of 20'", text(out).includes("not yet"), false);
}
// Final test run, model not trained yet: the rules line, and a plain line for the model
{
  const out = text(fillBuilt(unit3, vals({ rulesRight: "18", rulesMissed: "2", rulesBlocked: "0", finalRuns: "1" }), tester(true)));
  eq("partial: rules line filled", out.includes("AI rules: 18 of 20 right, 2 scams missed, 0 real messages blocked."), true);
  eq("partial: plain line for the learned model", out.includes("Learned model: you haven't pressed Learn from examples yet."), true);
  eq("partial: no 'not yet' inside a sentence", out.includes("not yet of") || out.includes("not yet scams"), false);
}
// Model trained, final test not run yet
{
  const out = text(fillBuilt(unit3, vals({ learnedRight: "18", learnedMissed: "0", learnedBlocked: "2" }), tester(true)));
  eq("partial: plain line for the rules", out.includes("AI rules: you haven't run the final test yet."), true);
  eq("partial: learned line filled", out.includes("Learned model: 18 of 20 right, 0 scams missed, 2 real messages blocked."), true);
}
// (3) Plurals: 0, 1 and many
{
  const out = (missed: string, blocked: string) =>
    text(fillBuilt(unit3, vals({ rulesRight: "18", rulesMissed: missed, rulesBlocked: blocked, learnedRight: "18", learnedMissed: missed, learnedBlocked: blocked, finalRuns: "1" }), tester(true)));
  eq("plural: 1 -> '1 scam missed, 1 real message blocked'", out("1", "1").includes("AI rules: 18 of 20 right, 1 scam missed, 1 real message blocked."), true);
  eq("plural: 0 -> '0 scams missed, 0 real messages blocked'", out("0", "0").includes("0 scams missed, 0 real messages blocked."), true);
  eq("plural: many -> '2 scams missed, 3 real messages blocked'", out("2", "3").includes("2 scams missed, 3 real messages blocked."), true);
  eq("plural: 10 stays plural", out("10", "11").includes("10 scams missed, 11 real messages blocked."), true);
  eq("plural: words before the number are untouched ('Final test runs: 1.')", out("1", "1").includes("Final test runs: 1."), true);
}
// Units without the tester (lesson counts only)
{
  const html = `<p>${slot("lessonsDone")} of ${slot("lessonsTotal")} lessons done.</p>`;
  eq("lessons: 1 of 8 lessons done (the noun goes with the total)", text(fillBuilt(html, { lessonsDone: "1", lessonsTotal: "8" })), "1 of 8 lessons done.");
  eq("lessons: 0 of 8", text(fillBuilt(html, { lessonsDone: "0", lessonsTotal: "8" })), "0 of 8 lessons done.");
}
console.log(fails ? `\n${fails} failed` : "\nAll built-text tests passed");
process.exit(fails ? 1 : 0);

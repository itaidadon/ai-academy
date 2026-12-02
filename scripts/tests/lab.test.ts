// Weekly Project Lab steps: the labSteps format (README), its checks, and the safe text conversion.
// Run: node --experimental-strip-types scripts/tests/lab.test.ts
import fs from "node:fs";
// @ts-expect-error plain .mjs build helper
import { inlineText, readLabSteps } from "../lab.mjs";

let fails = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fails++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : ` (got ${JSON.stringify(got)}, want ${JSON.stringify(want)})`}`);
};
const check = (v: unknown) => {
  const errs: string[] = [];
  const need = (ok: unknown, _f: string, msg: string) => (ok ? true : (errs.push(msg), false));
  return { out: readLabSteps(v, "x.md", need), errs };
};

// TEST-ONLY example (not lesson content): checks the shape, not the words.
const FIXTURE = { needs: "Needs **an account**.", steps: [{ title: "Step A", text: "Do `this`." }, { title: "Step B", text: "Then that.", prompt: 'Say "hi" <b>' }], beforeYouStart: ["Line one."] };
const ok = check(FIXTURE);
eq("fixture: no errors", ok.errs, []);
eq("fixture: 2 steps, prompt kept exactly", [ok.out.steps.length, ok.out.steps[1].prompt], [2, 'Say "hi" <b>']);
eq("bold and code become HTML", [ok.out.needs, ok.out.steps[0].text], ["Needs <strong>an account</strong>.", "Do <code>this</code>."]);
eq("anything else stays plain text", inlineText('<img src=x onerror=alert(1)> [link](http://x) & "q"'), "&lt;img src=x onerror=alert(1)&gt; [link](http://x) &amp; &quot;q&quot;");
eq("no labSteps: null, no errors", check(undefined), { out: null, errs: [] });
eq("missing title / text stop the build", check({ steps: [{ text: "x" }, { title: "y" }] }).errs.length >= 2, true);
eq("misspelled key stops the build", check({ steps: [{ title: "a", text: "b", promt: "c" }] }).errs.some((e) => e.includes('unknown setting "promt"')), true);
eq("misspelled top key stops the build", check({ step: [] }).errs.some((e) => e.includes('unknown setting "step"')), true);
eq("more than 8 steps stops the build", check({ steps: Array.from({ length: 9 }, () => ({ title: "a", text: "b" })) }).errs.some((e) => e.includes("1 to 8")), true);
eq("title over 60 characters stops the build", check({ steps: [{ title: "x".repeat(61), text: "b" }] }).errs.some((e) => e.includes("keep it to 60")), true);
eq("a list instead of the map is explained", check([{ title: "a", text: "b" }]).errs.some((e) => e.includes('labSteps must hold "steps"')), true);

// The real lessons: every unit 4 lesson has labSteps that pass (the content build already checked them).
const lessons = JSON.parse(fs.readFileSync(new URL("../../lib/lessons.generated.json", import.meta.url), "utf8"));
const u4 = lessons.filter((l: { unit: number }) => l.unit === 4);
eq("unit 4: every lesson has lab steps", u4.length > 0 && u4.every((l: { labSteps: unknown }) => l.labSteps), true);
eq("only unit 4 has lab steps", lessons.filter((l: { unit: number; labSteps: unknown }) => l.labSteps && l.unit !== 4).length, 0);

console.log(fails ? `\n${fails} failed` : "\nAll lab tests passed");
process.exit(fails ? 1 : 0);

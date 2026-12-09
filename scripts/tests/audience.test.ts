// Brief #34: audience markers (build side and page side) and the softer locks for adults.
// Run: node --experimental-strip-types scripts/tests/audience.test.ts
import { marked } from "marked";
import { ADULT_SAVES, audienceOf, audienceParts, lockChain, softLock, suggestedFirstNote, textFor } from "../../lib/audience.ts";
import { AGE_KEY, ageHeadScript, normalizeSavedAge } from "../../lib/age-gate.ts";
import { missingLessons, nextUp } from "../../lib/progress.ts";
// @ts-expect-error plain JS build helper
import { audienceHtml, audienceLine, checkFrontmatter, checkPlain, inlineHtml, liftListItems } from "../audience.mjs";

let fails = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fails++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : ` (got ${JSON.stringify(got)}, want ${JSON.stringify(want)})`}`);
};
/** A fresh problem list and need() like the build's. */
const checker = () => {
  const problems: string[] = [];
  const need = (c: unknown, file: string, msg: string) => {
    if (!c) problems.push(`${file}: ${msg}`);
    return !!c;
  };
  return { problems, need };
};
const html = (md: string) => {
  const c = checker();
  const out = audienceHtml(md, "t.md", c.need, (m: string) => marked.parse(m) as string);
  return { out, problems: c.problems };
};

// ---- Who is an adult: every bracket, the old "18+", nothing and odd values
eq("13-17 is teen", audienceOf("13-17"), "teen");
eq("18-24 is adult", audienceOf("18-24"), "adult");
eq("25+ is adult", audienceOf("25+"), "adult");
eq('old "18+" is adult', audienceOf("18+"), "adult");
eq("no age is teen (safe default)", [audienceOf(null), audienceOf(undefined)], ["teen", "teen"]);
eq("unknown values are teen", ["", "adult", "18", "under-13", "26+", "18-24 "].map((v) => audienceOf(v)), ["teen", "teen", "teen", "teen", "teen", "teen"]);
eq('old "13-15" / "16-17" saves map to 13-17, so teen', ["13-15", "16-17"].map((v) => audienceOf(normalizeSavedAge(v))), ["teen", "teen"]);
eq("adult list", ADULT_SAVES, ["18-24", "25+", "18+"]);

// ---- The <head> script sets data-reader="adult" before the first paint
const head = (saved: string | null) => {
  const store: Record<string, string> = saved === null ? {} : { [AGE_KEY]: saved };
  const s = { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => (store[k] = v) };
  const html = { dataset: {} as Record<string, string> };
  new Function("localStorage", "location", "document", ageHeadScript())(s, { pathname: "/" }, { documentElement: html });
  return html.dataset.reader ?? "(none)";
};
eq("head: 18-24 / 25+ / 18+ -> adult", ["18-24", "25+", "18+"].map(head), ["adult", "adult", "adult"]);
eq("head: 13-17, none, old 13-15, odd -> no attribute (teen)", ["13-17", null, "13-15", "banana"].map(head), ["(none)", "(none)", "(none)", "(none)"]);

// ---- Plain text with inline markers (sort and widget intros)
const p = "Sort these. <!-- audience: teen -->Think of school.<!-- /audience --><!-- audience: adult -->Think of work.<!-- /audience --> Go!";
eq("parts", audienceParts(p).map((x) => [x.audience, x.text]), [[null, "Sort these. "], ["teen", "Think of school."], ["adult", "Think of work."], [null, " Go!"]]);
eq("teen text", textFor(p, "teen"), "Sort these. Think of school. Go!");
eq("adult text", textFor(p, "adult"), "Sort these. Think of work. Go!");
eq("no markers: one part", audienceParts("Plain."), [{ text: "Plain.", audience: null }]);
eq("spaces in markers are fine", textFor("A<!--audience:adult-->B<!--  /audience  -->C", "adult"), "ABC");

// ---- Build side: inline markers in a line
{
  const c = checker();
  eq("inline -> spans", inlineHtml("A <!-- audience: teen -->school<!-- /audience --> B", "t.md", c.need), 'A <span data-audience="teen">school</span> B');
  eq("inline: no problems", c.problems, []);
}
for (const [name, line, bit] of [
  ["unknown group", "<!-- audience: kids -->x<!-- /audience -->", "teen or adult"],
  ["not closed on the line", "A <!-- audience: adult -->x", "isn't closed"],
  ["close without open", "x<!-- /audience -->", "never started"],
  ["nested", "<!-- audience: teen -->a<!-- audience: adult -->b<!-- /audience --><!-- /audience -->", "inside another"],
  ["misspelt", "<!-- audience teen -->x<!-- /audience -->", "isn't written right"],
] as const) {
  const c = checker();
  inlineHtml(line, "t.md", c.need);
  eq(`inline problem: ${name}`, c.problems.length === 1 && c.problems[0].includes(bit), true);
}

// ---- Build side: blocks
{
  const r = html("Everyone.\n\n<!-- audience: teen -->\n**Under 18?** Ask a parent.\n<!-- /audience -->\n\n<!-- audience: adult -->\n- one\n- two\n<!-- /audience -->\nAfter.");
  eq("block: no problems", r.problems, []);
  eq("block: teen div with markdown inside", /<div data-audience="teen">\s*<p><strong>Under 18\?<\/strong> Ask a parent\.<\/p>\s*<\/div>/.test(r.out), true);
  eq("block: adult div holds a real list", /<div data-audience="adult">\s*<ul>\s*<li>one<\/li>\s*<li>two<\/li>\s*<\/ul>\s*<\/div>/.test(r.out), true);
  eq("block: unmarked text stays", r.out.includes("<p>Everyone.</p>") && r.out.includes("<p>After.</p>"), true);
  eq("block: no marker text left", r.out.includes("audience:") || r.out.includes("/audience"), false);
}
{
  const r = html("<!-- audience: teen -->\nNever closed.");
  eq("block: not closed is a problem", r.problems.length === 1 && r.problems[0].includes("never closed"), true);
}
{
  const r = html("<!-- audience: teen -->\nA\n<!-- audience: adult -->\nB\n<!-- /audience -->");
  eq("block: nested is a problem", r.problems.some((x) => x.includes("inside another")), true);
}
{
  const r = html("A\n<!-- /audience -->");
  eq("block: close without open is a problem", r.problems.some((x) => x.includes("never started")), true);
}
{
  const c = checker();
  const st = { open: null, line: "" };
  eq("line kinds", ["<!-- audience: adult -->", "text", "<!-- /audience -->"].map((l) => audienceLine(l, st, "t.md", c.need).kind), ["open", "line", "close"]);
}

// ---- Single list items (nice to have): an item that is only one inline part becomes that audience's item
{
  const r = html("- Everyone\n- <!-- audience: teen -->**School:** ask your teacher.<!-- /audience -->\n- <!-- audience: adult -->**Work:** ask your manager.<!-- /audience -->");
  eq("list items: no problems", r.problems, []);
  eq("list items: teen li", r.out.includes('<li data-audience="teen"><strong>School:</strong> ask your teacher.</li>'), true);
  eq("list items: adult li", r.out.includes('<li data-audience="adult"><strong>Work:</strong> ask your manager.</li>'), true);
  eq("list items: one list, three items", (r.out.match(/<ul>/g) ?? []).length === 1 && (r.out.match(/<li/g) ?? []).length === 3, true);
  eq("lift leaves mixed items alone", liftListItems('<li>A <span data-audience="teen">b</span></li>'), '<li>A <span data-audience="teen">b</span></li>');
}

// ---- Frontmatter: markers only where they work
{
  const c = checker();
  checkFrontmatter({ tryIt: { prompt: "Sort. <!-- audience: adult -->At work.<!-- /audience -->", items: [{ text: "ok" }] }, trainTest: [{ prompt: "Hi" }, { prompt: "<!-- audience: teen -->x<!-- /audience -->" }], afterQuiz: "<!-- audience: teen -->\nx\n<!-- /audience -->" }, "t.md", c.need);
  eq("frontmatter: prompts and afterQuiz allowed", c.problems, []);
}
{
  const c = checker();
  checkFrontmatter({ tryIt: { items: [{ text: "<!-- audience: adult -->x<!-- /audience -->" }] }, labSteps: { steps: [{ text: "<!-- audience: adult -->x<!-- /audience -->" }] } }, "t.md", c.need);
  eq("frontmatter: card text and labSteps refused", c.problems.length, 2);
}
{
  const c = checker();
  checkPlain("<!-- audience: adult -->never closed", "t.md", c.need);
  eq("frontmatter: unclosed prompt marker refused", c.problems.length, 1);
}

// ---- Softer locks (units 3 and 4 = lessons 27-33)
const OPEN = [27, 28, 29, 30, 31, 32, 33];
eq("adult, unit 3 lesson: no chain", lockChain(29, [6, 9, 10], "adult", OPEN), []);
eq("teen, unit 3 lesson: chain kept", lockChain(29, [6, 9, 10], "teen", OPEN), [6, 9, 10]);
eq("adult, unit 2 lesson: chain kept", lockChain(9, [6], "adult", OPEN), [6]);
eq("adult, premium unit 5 lesson: chain kept", lockChain(14, [1, 4, 6, 9, 13], "adult", OPEN), [1, 4, 6, 9, 13]);
eq("adult, no lesson (a project): chain kept", lockChain(undefined, [1, 4], "adult", OPEN), [1, 4]);
eq("softLock per reader", [softLock(30, "adult", OPEN), softLock(30, "teen", OPEN), softLock(9, "adult", OPEN)], [true, false, false]);
for (const age of ["18-24", "25+", "18+", "13-17", null, "odd"]) {
  const who = audienceOf(age);
  const missing = missingLessons(lockChain(31, [6, 8, 9, 12], who, OPEN), []);
  eq(`lesson 4.2 on a fresh device, age ${age}: ${who === "adult" ? "open" : "locked"}`, missing.length === 0, who === "adult");
}

// ---- The note
eq("note: two missing", suggestedFirstNote([{ n: 6, label: "1.6" }, { n: 9, label: "2.1" }], []), "Suggested first: lessons 1.6 and 2.1.");
eq("note: three missing", suggestedFirstNote([{ n: 8, label: "1.8" }, { n: 9, label: "2.1" }, { n: 12, label: "2.4" }], []), "Suggested first: lessons 1.8, 2.1 and 2.4.");
eq("note: one left", suggestedFirstNote([{ n: 6, label: "1.6" }, { n: 9, label: "2.1" }], [6]), "Suggested first: lesson 2.1.");
eq("note: all done -> none", suggestedFirstNote([{ n: 11, label: "2.3" }], [11]), "");

// ---- Continue (Up next) follows the same rule
const course = [
  { n: 6, label: "1.6", title: "", slug: "a", chain: [] },
  { n: 9, label: "2.1", title: "", slug: "b", chain: [6] },
  { n: 30, label: "4.1", title: "", slug: "c", chain: [6, 7] },
];
const done = [6];
const view = (who: "adult" | "teen") => course.map((l) => ({ ...l, chain: lockChain(l.n, l.chain, who, OPEN) }));
eq("continue: teen goes to 2.1", nextUp(view("teen"), done)?.label, "2.1");
eq("continue: adult reaches 4.1 without 1.7", nextUp(view("adult"), [6, 9])?.label, "4.1");
eq("continue: teen without 1.7 has nothing open", nextUp(view("teen"), [6, 9]), null);

console.log(fails ? `\n${fails} FAILED` : "\nAll audience checks passed");
process.exit(fails ? 1 : 0);

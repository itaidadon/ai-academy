// Reproduces every number the project 1 guide promises, from the project file itself.
// Run: node --experimental-strip-types scripts/tests/scam-guide.test.ts [path-to-project.md]
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { parseRules, parseExamples, scoreWithRules, learn, scamPercent, topClues, scoreSet, tokenize, looksPersonal } from "../../lib/scam.ts";

const require = createRequire(import.meta.url);
const matter = require("gray-matter");
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const file = process.argv[2] ?? path.join(root, "content/projects/p1-scam-message-detector.md");
const P = matter(fs.readFileSync(file, "utf8")).data.scamRuleTester;

let fails = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fails++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : `\n     got  ${JSON.stringify(got)}\n     want ${JSON.stringify(want)}`}`);
};

type M = { id: string; set: string; label: "scam" | "ok"; text: string };
const S = { minPoints: P.rules.minPoints, maxPoints: P.rules.maxPoints, maxRules: P.rules.maxRules, skippedLine: P.rules.skippedLine, outOfRange: P.rules.outOfRange, blockAtMin: P.slider.min, blockAtMax: P.slider.max };
const train = P.messages.filter((m: M) => m.set === "train");
const test = P.messages.filter((m: M) => m.set === "test");
const byRules = (rulesText: string, msgs: M[], blockAt?: number) => {
  const r = parseRules(rulesText, S);
  const b = blockAt ?? r.blockAt ?? P.slider.start;
  return { parsed: r, score: scoreSet(msgs, (m) => scoreWithRules(m.text, r.rules, b).scam) };
};
const setRule = (text: string, phrase: string, pts: number) => text.replace(new RegExp(`^${phrase} = \\d+$`, "m"), `${phrase} = ${pts}`);
const dropLine = (text: string, line: string) => text.split("\n").filter((l) => l.trim() !== line).join("\n");

// --- data
eq("data: 40 train (14 scam), 20 test (7 scam)", [train.length, train.filter((m: M) => m.label === "scam").length, test.length, test.filter((m: M) => m.label === "scam").length], [40, 14, 20, 7]);

// --- step 2: empty rules
eq("step 2: empty rules on training", byRules("", train).score, { right: 26, total: 40, missed: 14, falseAlarms: 0 });

// --- step 3: flawed sample
const s3 = P.sampleReplies.prompt.rules;
const r3 = byRules(s3, train);
eq("step 3: sample on training", r3.score, { right: 32, total: 40, missed: 3, falseAlarms: 5 });
eq("step 3: 2 skipped lines", r3.parsed.skipped.length, 2);
eq("step 3: block at read, not a rule", [r3.parsed.blockAt, r3.parsed.rules.some((r) => /block/.test(r.phrase))], [3, false]);
eq("step 3 (step 6 comparison): sample on test", byRules(s3, test).score, { right: 14, total: 20, missed: 3, falseAlarms: 3 });

// --- step 4: lower free/win/won/prize to 1
let s4 = s3;
for (const p of ["free", "win", "won", "prize"]) s4 = setRule(s4, p, 1);
eq("step 4: lowered rules on training", byRules(s4, train).score, { right: 36, total: 40, missed: 4, falseAlarms: 0 });
eq("step 4: win never fires on training", train.filter((m: M) => scoreWithRules(m.text, parseRules("win = 3", S).rules, 3).fired.length).length, 0);

// --- step 5: add improve rules; "you = 2" causes a false alarm; without it 39/40
const imp = P.sampleReplies.improve.rules;
const withYou = byRules(s4 + "\n" + imp, train);
const artPrize = train.find((m: M) => m.text.startsWith("Congrats on winning the art prize"));
eq("step 5: with 'you = 2', art prize message blocked", scoreWithRules(artPrize.text, withYou.parsed.rules, 3).scam, true);
const s5 = s4 + "\n" + dropLine(imp, "you = 2");
eq("step 5: without 'you = 2' on training", byRules(s5, train).score, { right: 39, total: 40, missed: 1, falseAlarms: 0 });
eq("step 6: fixed rules on test", byRules(s5, test).score, { right: 18, total: 20, missed: 2, falseAlarms: 0 });

// --- step 7: learned model
const L1 = learn(train);
const pct = (m: M, model = L1) => scamPercent(model, m.text) >= P.learner.blockAtPercent;
eq("step 7: learned model on test", scoreSet(test, (m) => pct(m)), { right: 18, total: 20, missed: 0, falseAlarms: 2 });
eq("step 7: top 10 clue words", topClues(L1, P.learner.topClues), ["card", "gift", "now", "account", "claim", "details", "number", "link", "bank", "been"]);
eq("step 7: learned model blocks the package message", pct(test.find((m: M) => m.text.startsWith("Your package was delivered"))), true);
eq("step 7: learned model catches 'Mom, my phone broke'", pct(test.find((m: M) => m.text.startsWith("Mom, my phone broke"))), true);

// --- step 8: break it
const [fr33, coach] = P.tryMessages;
eq("step 8: fr33 slips past fixed rules", scoreWithRules(fr33, parseRules(s5, S).rules, 3).scam, false);
eq("step 8: fr33 slips past learned model", scamPercent(L1, fr33) >= 50, false);
eq("step 8: coach message blocked by rules with free = 3", scoreWithRules(coach, parseRules(s3, S).rules, 3).scam, true);
eq("step 8: coach message passes learned model", scamPercent(L1, coach) >= 50, false);

// --- step 9: examples (with and without the mislabelled cookies line) + fix rules
const exOpts = { maxLines: P.examples.maxLines, maxChars: P.examples.maxChars, refuseMessage: P.examples.refuseMessage };
const exAll = parseExamples(P.sampleReplies.fix.examples, exOpts);
const exClean = parseExamples(dropLine(P.sampleReplies.fix.examples, "scam: Free cookies in the break room today"), exOpts);
eq("step 9: sample examples all read", [exAll.examples.length, exAll.skipped.length], [16, 0]);
const L2 = learn([...train, ...exClean.examples]);
const L2bad = learn([...train, ...exAll.examples]);
eq("step 9: learned (cookies deleted) on test", scoreSet(test, (m) => pct(m, L2)), { right: 18, total: 20, missed: 1, falseAlarms: 1 });
eq("step 9: learned (cookies kept) on test", scoreSet(test, (m) => pct(m, L2bad)), { right: 17, total: 20, missed: 1, falseAlarms: 2 });
eq("step 9: learned now misses the support-team scam", pct(test.find((m: M) => m.text.includes("support team")), L2), false);
const s9 = s5 + "\n" + P.sampleReplies.fix.rules;
eq("step 9: rules on test stay 18/20", byRules(s9, test).score, { right: 18, total: 20, missed: 2, falseAlarms: 0 });
eq("step 9: fr33 rules score 9 and blocked", (({ score, scam }) => [score, scam])(scoreWithRules(fr33, parseRules(s9, S).rules, 3)), [9, true]);
eq("step 9: fr33 caught by learned model", scamPercent(L2, fr33) >= 50, true);

// --- mixed reply: each box keeps its own lines and lists the others
const mixed = P.sampleReplies.fix.mixedReply;
const mx = parseExamples(mixed, exOpts);
eq("mixed reply: examples box keeps 16, lists the rest", [mx.examples.length, mx.skipped.length], [16, 8]);
const mr = parseRules(mixed, S);
eq("mixed reply: rules box keeps 5, lists the rest", [mr.rules.length, mr.skipped.length], [5, 19]);

// --- parser details QA asked for
const one = (line: string) => parseRules(line, S);
eq("parser: **bold** and `code` stripped", one("**gift card** = `4`").rules.map((r) => [r.phrase, r.points]), [["gift card", 4]]);
eq("parser: +3", one("prize = +3").rules[0]?.points, 3);
eq("parser: Unicode minus −", one("see you = −3").rules[0]?.points, -3);
eq("parser: en dash –", one("we won = –2").rules[0]?.points, -2);
eq("parser: arrow separator", one("act now → 4").rules[0]?.points, 4);
eq("parser: bullets and numbering", parseRules("- free = 1\n2. claim = 4\n• urgent = 3", S).rules.length, 3);
eq("parser: BLOCK AT, case-insensitive, never a rule", ((r) => [r.blockAt, r.rules.length])(one("BLOCK AT = 4")), [4, 0]);
eq("parser: 2.5 out of range", one("free = 2.5").skipped[0]?.reason, "Line 1 skipped: points must be a whole number from -5 to 5.");
eq("parser: 10 out of range", one("free = 10").skipped.length, 1);
eq("parser: free (3 points) skipped", one("free (3 points)").skipped[0]?.reason, "Line 1 skipped: couldn't find '= points'.");
eq("matching: sign-up fee = sign up fee", scoreWithRules("send a sign up fee", one("sign-up fee = 4").rules, 3).scam, true);
eq("matching: whole words (win not in winner)", scoreWithRules("Winner alert!", one("win = 3").rules, 3).fired.length, 0);
eq("tokenizer: apostrophes removed", tokenize("Don't share it"), ["dont", "share", "it"]);
eq("privacy: @ http www 7 digits refused", ["scam: mail me@x", "ok: see http://x", "scam: go to www.x", "scam: call 5551234567", "ok: score was 3-1"].map((l) => parseExamples(l, exOpts).examples.length), [0, 0, 0, 0, 1]);
eq("privacy: typed message guard", [looksPersonal("call 555 123 4567"), looksPersonal("Practice at 5pm")], [true, false]);

// --- QA round 2: colon separator, privacy guard, full-width digits
eq("parser: colon separator", one("free: 3").rules.map((r) => [r.phrase, r.points]), [["free", 3]]);
eq("parser: 'Block At: 5' sets block at, not a rule", ((r) => [r.blockAt, r.rules.length])(one("Block At: 5")), [5, 0]);
eq("parser: full-width digits and =", one("gift card ＝ ４").rules.map((r) => r.points), [4]);
eq("parser: full-width minus digits", one("we won = −２").rules.map((r) => r.points), [-2]);
eq("parser: scam: lines still go to the examples box", one("scam: free 3").rules.length, 0);
const refused = [
  "call 555.012.3456", "call (555) 012-3456", "call [555] 012 3456", "call ５５５１２３４５６７",
  "visit bankhelp.com now", "go to secure-login.net/verify", "hxxp://x", "h t t p://x", "w w w dot x", "mail me at name[at]example", "name (at) example",
  "https://x", "www.x.test", "me@x",
];
eq("privacy: refuses phones, web addresses, hxxp, [at], w w w", refused.filter((t) => !looksPersonal(t)), []);
const allowed = [
  "We won the game 3-1! Free pizza at my place after.", "Dinner's at 7. Don't be late.", "Reminder: dentist appointment on Tuesday at 3:30.",
  "Meeting moved to Room 12. Coffee is free in the lobby.", "Practice at 5 p.m. today", "fish  pie tonight", "Click [link] to claim",
];
eq("privacy: everyday messages still allowed", allowed.filter((t) => looksPersonal(t)), []);
eq("privacy: no training/test message is refused", P.messages.filter((m: M) => looksPersonal(m.text)).map((m: M) => m.id), []);
eq("privacy: sample example lines all accepted", exAll.skipped.length, 0);
eq("examples: refused line listed", parseExamples("ok: see bankhelp.com\nscam: call 555.012.3456", exOpts).skipped.map((x) => x.reason.slice(0, 14)), ["Line 1 refused", "Line 2 refused"]);

console.log(fails ? `\n${fails} FAILED` : "\nAll guide numbers reproduced.");
process.exit(fails ? 1 : 0);

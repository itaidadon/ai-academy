// "What you built" numbers on a unit summary page, from this device's saved work.
import type { TesterConfig } from "./projects";
import type { ScamState } from "./scam-store";
import { NOT_YET } from "./built-text";
import { learn, parseExamples, parseRules, scamPercent, scoreSet, scoreWithRules, type Message } from "./scam";


/** True once the learner has done anything in the tester that the summary can show. */
export function usedTester(state: ScamState | null): boolean {
  return !!state && (state.final !== null || state.learnedFrom !== null || state.finalRuns > 0);
}

export function builtNumbers({ lessons, done, tester, state }: { lessons: number[]; done: readonly number[] | null; tester: TesterConfig | null; state: ScamState | null }): Record<string, string> {
  const out: Record<string, string> = {
    lessonsDone: String(done ? lessons.filter((n) => done.includes(n)).length : 0),
    lessonsTotal: String(lessons.length),
    rulesRight: NOT_YET,
    rulesTotal: NOT_YET,
    rulesMissed: NOT_YET,
    rulesBlocked: NOT_YET,
    learnedRight: NOT_YET,
    learnedMissed: NOT_YET,
    learnedBlocked: NOT_YET,
    finalRuns: "0",
  };
  if (!tester || !state) return out;
  const train = tester.messages.filter((m) => m.set === "train") as Message[];
  const test = tester.messages.filter((m) => m.set === "test") as Message[];
  out.finalRuns = String(state.finalRuns);
  out.rulesTotal = String(test.length);
  if (state.final) {
    const p = parseRules(state.final.rulesText, { ...tester.rules, blockAtMin: tester.slider.min, blockAtMax: tester.slider.max });
    const sc = scoreSet(test, (m) => scoreWithRules(m.text, p.rules, state.final!.blockAt).scam);
    Object.assign(out, { rulesRight: String(sc.right), rulesMissed: String(sc.missed), rulesBlocked: String(sc.falseAlarms) });
  }
  if (state.learnedFrom !== null) {
    const model = learn([...train, ...parseExamples(state.learnedFrom, tester.examples).examples]);
    const sc = scoreSet(test, (m) => scamPercent(model, m.text) >= tester.learner.blockAtPercent);
    Object.assign(out, { learnedRight: String(sc.right), learnedMissed: String(sc.missed), learnedBlocked: String(sc.falseAlarms) });
  }
  return out;
}

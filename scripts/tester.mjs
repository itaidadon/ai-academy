// The Scam Rule Tester's settings block (`scamRuleTester:`), shared by project 1 and the
// unit 3 lessons. Checks it and fills in defaults.
const TESTER = new Set("rules examples learner slider finalTest tryMessages prompts messages sampleReplies".split(" "));
const str = (v) => (v == null ? "" : String(v));

export function readTester(t, file, need) {
  for (const k of Object.keys(t)) need(TESTER.has(k), file, `unknown setting "${k}" in scamRuleTester`);
  const r = t.rules ?? {};
  const sl = t.slider ?? {};
  const msgs = (t.messages ?? []).map((m, i) => {
    need(["train", "test"].includes(m.set), file, `message ${i + 1} needs "set: train" or "set: test"`);
    need(["scam", "ok"].includes(m.label), file, `message ${i + 1} needs "label: scam" or "label: ok"`);
    need(m.text, file, `message ${i + 1} needs "text"`);
    return { id: str(m.id ?? `m${i + 1}`), set: m.set, label: m.label, text: str(m.text) };
  });
  need(msgs.some((m) => m.set === "train") && msgs.some((m) => m.set === "test"), file, "scamRuleTester needs both train and test messages");
  const replies = {};
  for (const [k, v] of Object.entries(t.sampleReplies ?? {}))
    replies[k] = { note: str(v.note), rules: str(v.rules), examples: str(v.examples) };
  return {
    rules: {
      defaultBlockAt: Number(r.defaultBlockAt ?? 3),
      minPoints: Number(r.minPoints ?? -5),
      maxPoints: Number(r.maxPoints ?? 5),
      maxRules: Number(r.maxRules ?? 300),
      skippedLine: str(r.skippedLine || "Line {n} skipped: couldn't find '= points'."),
      outOfRange: str(r.outOfRange || "Line {n} skipped: points must be a whole number from -5 to 5."),
    },
    examples: {
      maxLines: Number(t.examples?.maxLines ?? 50),
      maxChars: Number(t.examples?.maxChars ?? 200),
      refuseMessage: str(t.examples?.refuseMessage || "Use made-up messages only."),
    },
    learner: { blockAtPercent: Number(t.learner?.blockAtPercent ?? 50), topClues: Number(t.learner?.topClues ?? 10) },
    slider: { min: Number(sl.min ?? 1), max: Number(sl.max ?? 10), start: Number(sl.start ?? r.defaultBlockAt ?? 3) },
    finalTest: { warning: str(t.finalTest?.warning), runCounterNote: str(t.finalTest?.runCounterNote) },
    tryMessages: (t.tryMessages ?? []).map(str),
    prompts: Object.fromEntries(Object.entries(t.prompts ?? {}).map(([k, v]) => [k, str(v).trim()])),
    sampleReplies: replies,
    messages: msgs,
  };
}

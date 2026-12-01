// Fills the "What you built" text on a unit summary page. Pure (no imports), so it can be tested.
// - Each {word} slot gets the learner's number.
// - "1 scams missed" becomes "1 scam missed": after a slot showing exactly 1, the next plural
//   noun (within 2 words) is made singular. 0 and many stay plural.
// - A paragraph about a part the learner hasn't done yet becomes one plain line, and if they
//   haven't used the tester at all, the whole section becomes one line with a link to start.

export const NOT_YET = "not yet";

const SINGULAR: Record<string, string> = {
  scams: "scam",
  messages: "message",
  alarms: "alarm",
  lessons: "lesson",
  runs: "run",
  rules: "rule",
  examples: "example",
  questions: "question",
  times: "time",
};

/** Makes the first plural noun among the next 3 words singular: " real messages blocked" -> " real message blocked". */
function singularNext(text: string): string {
  let seen = 0;
  return text.replace(/[A-Za-z-]+/g, (w) => {
    if (seen < 0 || seen++ >= 3) return w;
    if (SINGULAR[w]) {
      seen = -1;
      return SINGULAR[w];
    }
    return w;
  });
}

const SLOT = /<span data-built="(\w+)">…<\/span>/g;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Which part of the tester a slot belongs to (for "not done yet" lines). */
function partOf(word: string): "rules" | "learned" | null {
  if (/^rules(Right|Missed|Blocked)$/.test(word)) return "rules";
  if (/^learned/.test(word)) return "learned";
  return null;
}

export type BuiltOptions = {
  /** Does this unit's summary use tester numbers, and has the learner used the tester? */
  tester: { used: boolean; startHref: string; startLabel: string } | null;
};

export function fillBuilt(html: string, values: Record<string, string>, opts: BuiltOptions = { tester: null }): string {
  if (opts.tester && !opts.tester.used && [...html.matchAll(SLOT)].some((m) => partOf(m[1]))) {
    const t = opts.tester;
    return `<p data-built-empty="tester">You haven&#39;t run the tester yet. Open <a href="${esc(t.startHref)}">lesson ${esc(t.startLabel)}</a> to start.</p>`;
  }
  // Paragraphs (or list items) that need a part the learner hasn't done yet: one plain line instead.
  html = html.replace(/<(p|li)>([\s\S]*?)<\/\1>/g, (whole, tag: string, inner: string) => {
    const missing = new Set([...inner.matchAll(SLOT)].filter((m) => partOf(m[1]) && (values[m[1]] ?? NOT_YET) === NOT_YET).map((m) => partOf(m[1])));
    if (!missing.size) return whole;
    const line = missing.has("rules")
      ? "AI rules: you haven&#39;t run the final test yet."
      : "Learned model: you haven&#39;t pressed Learn from examples yet.";
    return `<${tag} data-built-empty="${[...missing].join(" ")}">${line}</${tag}>`;
  });
  // Numbers, and singular nouns after a 1.
  return html.replace(/<span data-built="(\w+)">…<\/span>([^<]*)/g, (_, w: string, after: string) => {
    const v = values[w] ?? NOT_YET;
    const rest = v === "1" ? singularNext(after) : after;
    return `<strong data-built="${w}">${esc(v)}</strong>${rest}`;
  });
}

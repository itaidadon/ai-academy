// Scam Rule Tester engine (premium project 1). Pure functions, no randomness, so the
// numbers in the project guide can be reproduced exactly by a test.
//
// Two detectors share ONE tokenizer:
//   1. Rules:   "phrase = points" lines; a rule fires once if its words appear in a row.
//   2. Learned: word-vote (multinomial naive Bayes on whole words, add-one smoothing).

export type Label = "scam" | "ok";
export type Message = { id: string; set: "train" | "test" | "added"; label: Label; text: string };

/** Lowercase; letters and digits only; apostrophes removed ("don't" -> "dont"); any other
 *  punctuation splits words, so "sign-up fee" and "sign up fee" are the same three words. */
export function tokenize(text: string): string[] {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/['’‘`]/g, "")
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
}

// ------------------------------------------------------------------ rules
export type Rule = { line: number; phrase: string; words: string[]; points: number };
export type Skipped = { line: number; text: string; reason: string };
export type ParsedRules = { rules: Rule[]; skipped: Skipped[]; blockAt: number | null };

export type RuleSettings = {
  minPoints: number;
  maxPoints: number;
  maxRules: number;
  skippedLine: string; // "Line {n} skipped: couldn't find '= points'."
  outOfRange: string; // "Line {n} skipped: points must be a whole number from -5 to 5."
  blockAtMin: number;
  blockAtMax: number;
};

const MINUS = /[−–—]/g; // Unicode minus, en dash, em dash -> "-"

/** Removes decoration an AI often adds: **bold**, `code`, bullets, numbering, quote marks. */
export function cleanLine(raw: string): string {
  return raw
    .normalize("NFKC")
    .replace(/\*\*|__|`/g, "")
    .replace(/^\s*(?:[-*•·▪◦>]+|\d{1,3}[.)])\s+/, "")
    .replace(/[“”"]/g, "")
    .trim();
}

export function parseRules(text: string, s: RuleSettings): ParsedRules {
  const rules: Rule[] = [];
  const skipped: Skipped[] = [];
  let blockAt: number | null = null;
  const lines = text.split(/\r?\n/);
  const say = (tpl: string, n: number) => tpl.replace("{n}", String(n));

  lines.forEach((raw, i) => {
    const n = i + 1;
    const line = cleanLine(raw);
    if (!line) return;
    if (/^(scam|ok)\s*:/i.test(line)) {
      skipped.push({ line: n, text: raw.trim(), reason: `Line ${n} skipped: this looks like an example message. Put scam:/ok: lines in Add training examples.` });
      return;
    }
    // phrase, then "=", ":" or an arrow, then a number like 3, +3, -3, −3 or 2.5
    const m = line.match(/^(.*?)\s*(?:=|→|->|=>|:)\s*([+\-−–—]?\s*\d+(?:[.,]\d+)?)\s*(?:points?|pts?)?\s*[.!]?\s*$/i);
    if (!m) {
      skipped.push({ line: n, text: raw.trim(), reason: say(s.skippedLine, n) });
      return;
    }
    const phrase = m[1].replace(/^['‘’]+|['‘’]+$/g, "").trim();
    const value = Number(m[2].replace(MINUS, "-").replace(/\s+/g, "").replace(",", "."));
    if (/^block\s*at$/i.test(phrase)) {
      if (Number.isInteger(value) && value >= s.blockAtMin && value <= s.blockAtMax) blockAt = value;
      else skipped.push({ line: n, text: raw.trim(), reason: `Line ${n} skipped: "block at" must be a whole number from ${s.blockAtMin} to ${s.blockAtMax}.` });
      return;
    }
    if (!Number.isInteger(value) || value < s.minPoints || value > s.maxPoints) {
      skipped.push({ line: n, text: raw.trim(), reason: say(s.outOfRange, n) });
      return;
    }
    const words = tokenize(phrase);
    if (!words.length) {
      skipped.push({ line: n, text: raw.trim(), reason: say(s.skippedLine, n) });
      return;
    }
    if (rules.length >= s.maxRules) {
      skipped.push({ line: n, text: raw.trim(), reason: `Line ${n} skipped: the tester reads up to ${s.maxRules} rules.` });
      return;
    }
    rules.push({ line: n, phrase, words, points: value });
  });
  return { rules, skipped, blockAt };
}

function hasRun(tokens: string[], words: string[]) {
  outer: for (let i = 0; i + words.length <= tokens.length; i++) {
    for (let j = 0; j < words.length; j++) if (tokens[i + j] !== words[j]) continue outer;
    return true;
  }
  return false;
}

export type RuleResult = { score: number; fired: Rule[]; scam: boolean };

/** Each rule fires at most once per message; the message is SCAM when the total reaches blockAt. */
export function scoreWithRules(text: string, rules: Rule[], blockAt: number): RuleResult {
  const tokens = tokenize(text);
  const fired = rules.filter((r) => hasRun(tokens, r.words));
  const score = fired.reduce((s, r) => s + r.points, 0);
  return { score, fired, scam: score >= blockAt };
}

// ------------------------------------------------------------ examples box
export type ParsedExamples = { examples: { label: Label; text: string; line: number }[]; skipped: Skipped[] };

const SEVEN_DIGITS = /\d{7,}/;

/** Only "scam: ..." and "ok: ..." lines are kept; everything else is skipped and listed.
 *  Lines that look like real contact details (@, http, www., 7+ digits) are refused. */
export function parseExamples(text: string, opts: { maxLines: number; maxChars: number; refuseMessage: string }): ParsedExamples {
  const examples: ParsedExamples["examples"] = [];
  const skipped: Skipped[] = [];
  text.split(/\r?\n/).forEach((raw, i) => {
    const n = i + 1;
    const line = cleanLine(raw);
    if (!line) return;
    const m = line.match(/^(scam|ok)\s*:\s*(.+)$/i);
    if (!m) {
      skipped.push({ line: n, text: raw.trim(), reason: `Line ${n} skipped: examples start with scam: or ok:` });
      return;
    }
    const body = m[2].trim();
    if (looksPersonal(body)) {
      skipped.push({ line: n, text: raw.trim(), reason: `Line ${n} refused: ${opts.refuseMessage}` });
      return;
    }
    if (body.length > opts.maxChars) {
      skipped.push({ line: n, text: raw.trim(), reason: `Line ${n} skipped: keep each example under ${opts.maxChars} characters.` });
      return;
    }
    if (examples.length >= opts.maxLines) {
      skipped.push({ line: n, text: raw.trim(), reason: `Line ${n} skipped: up to ${opts.maxLines} examples at a time.` });
      return;
    }
    examples.push({ label: m[1].toLowerCase() as Label, text: body, line: n });
  });
  return { examples, skipped };
}

/** True if text looks like it holds real contact details: an email (@, [at], (at)), a web
 *  address (http, hxxp, h t t p, www, w w w, or anything shaped like name.com), or a phone
 *  number (7+ digits once spaces, dots, dashes and brackets are removed). Full-width
 *  characters count as normal ones. */
export function looksPersonal(raw: string) {
  const text = raw.normalize("NFKC");
  if (/@|[[(]\s*at\s*[\])]/i.test(text)) return true;
  if (/\bh\s?[tx]\s?[tx]\s?p|\bw\s?w\s?w\b/i.test(text)) return true;
  if (/\b[\p{L}\p{N}-]+\.[a-z]{2,}(?:\/|\b)/iu.test(text.replace(/\.\s+/g, " "))) return true;
  return SEVEN_DIGITS.test(text.replace(/[\s.\-()[\]]/g, ""));
}

// ---------------------------------------------------------- learned model
export type Learned = {
  counts: Record<Label, Map<string, number>>;
  totals: Record<Label, number>;
  docs: Record<Label, number>;
  docFreq: Record<Label, Map<string, number>>;
  vocab: Set<string>;
};

export function learn(examples: { label: Label; text: string }[]): Learned {
  const m: Learned = {
    counts: { scam: new Map(), ok: new Map() },
    totals: { scam: 0, ok: 0 },
    docs: { scam: 0, ok: 0 },
    docFreq: { scam: new Map(), ok: new Map() },
    vocab: new Set(),
  };
  for (const e of examples) {
    const t = tokenize(e.text);
    m.docs[e.label] += 1;
    for (const w of t) {
      m.counts[e.label].set(w, (m.counts[e.label].get(w) ?? 0) + 1);
      m.totals[e.label] += 1;
      m.vocab.add(w);
    }
    for (const w of new Set(t)) m.docFreq[e.label].set(w, (m.docFreq[e.label].get(w) ?? 0) + 1);
  }
  return m;
}

const pWord = (m: Learned, label: Label, w: string) => ((m.counts[label].get(w) ?? 0) + 1) / (m.totals[label] + m.vocab.size);

/** Chance (0–100) that a message is a scam. Words never seen in training get no vote. */
export function scamPercent(m: Learned, text: string): number {
  const total = m.docs.scam + m.docs.ok;
  if (!total) return 0;
  let ls = Math.log((m.docs.scam + 1) / (total + 2));
  let lo = Math.log((m.docs.ok + 1) / (total + 2));
  for (const w of tokenize(text)) {
    if (!m.vocab.has(w)) continue;
    ls += Math.log(pWord(m, "scam", w));
    lo += Math.log(pWord(m, "ok", w));
  }
  return 100 / (1 + Math.exp(lo - ls));
}

/** Top clue words: seen in 2+ training scams, ranked by how much more likely they are in scams. Ties alphabetical. */
export function topClues(m: Learned, n: number): string[] {
  return [...m.docFreq.scam.entries()]
    .filter(([, df]) => df >= 2)
    .map(([w]) => ({ w, r: pWord(m, "scam", w) / pWord(m, "ok", w) }))
    .sort((a, b) => b.r - a.r || a.w.localeCompare(b.w))
    .slice(0, n)
    .map((x) => x.w);
}

// ---------------------------------------------------------------- scoring
export type Score = { right: number; total: number; missed: number; falseAlarms: number };

export function scoreSet(msgs: Message[], isScam: (m: Message) => boolean): Score {
  let right = 0;
  let missed = 0;
  let falseAlarms = 0;
  for (const m of msgs) {
    const said = isScam(m);
    if (said === (m.label === "scam")) right += 1;
    else if (m.label === "scam") missed += 1;
    else falseAlarms += 1;
  }
  return { right, total: msgs.length, missed, falseAlarms };
}

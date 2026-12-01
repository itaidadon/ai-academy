// The tiny "model" behind the Train & Test widget: k-nearest-neighbours.
// It is deliberately simple so a learner could follow it by hand:
//   1. Compare a new card with every training card, clue by clue.
//   2. Take the k most similar training cards (ties all count).
//   3. Closer cards get a much bigger vote (1 / (distance + 0.1)²). The label with most votes wins.
// No randomness: the same cards always give the same guesses.

import type { TTCard, TTFeature } from "./widgets";

export type Example = { clues: TTCard["clues"]; label: string };

export type Guess = {
  label: string;
  /** Share of the vote the winning label got, 0–1. */
  confidence: number;
  unsure: boolean;
  /** Plain-English reasons the model is unsure (empty when it is sure). */
  reasons: string[];
};

/** Range of each number clue across all cards, so every clue counts on the same 0–1 scale. */
export function numberRanges(features: TTFeature[], cards: { clues: TTCard["clues"] }[]) {
  const ranges: Record<string, number> = {};
  for (const f of features) {
    if (f.kind !== "number") continue;
    const vals = cards.map((c) => Number(c.clues[f.key])).filter(Number.isFinite);
    ranges[f.key] = Math.max(...vals) - Math.min(...vals) || 1;
  }
  return ranges;
}

/** How different one clue is between two cards: 0 = same, 1 = as different as it gets. */
export function clueDistance(f: TTFeature, a: string | number, b: string | number, ranges: Record<string, number>) {
  if (f.kind === "number") return Math.min(1, Math.abs(Number(a) - Number(b)) / (ranges[f.key] || 1));
  if (f.kind === "scale") {
    const i = f.values.indexOf(String(a));
    const j = f.values.indexOf(String(b));
    if (i < 0 || j < 0) return a === b ? 0 : 1;
    return Math.abs(i - j) / Math.max(1, f.values.length - 1);
  }
  return a === b ? 0 : 1;
}

/** Overall difference between two cards, 0–1, using each clue's weight. */
export function distance(features: TTFeature[], a: TTCard["clues"], b: TTCard["clues"], ranges: Record<string, number>, only?: string) {
  let sum = 0;
  let wsum = 0;
  for (const f of features) {
    if (only && f.key !== only) continue;
    sum += f.weight * clueDistance(f, a[f.key], b[f.key], ranges);
    wsum += f.weight;
  }
  return wsum ? sum / wsum : 0;
}

function vote(features: TTFeature[], train: Example[], clues: TTCard["clues"], k: number, ranges: Record<string, number>, only?: string) {
  const scored = train.map((e) => ({ e, d: distance(features, e.clues, clues, ranges, only) })).sort((x, y) => x.d - y.d);
  if (!scored.length) return { label: "", confidence: 0, nearest: 1 };
  const cut = scored[Math.min(k, scored.length) - 1].d;
  const near = scored.filter((s) => s.d <= cut + 1e-9);
  const votes = new Map<string, number>();
  for (const s of near) votes.set(s.e.label, (votes.get(s.e.label) ?? 0) + 1 / (s.d + 0.1) ** 2);
  // Highest vote wins; on an exact tie, the label of the single closest card wins.
  let best = "";
  let bestV = -1;
  let total = 0;
  for (const [label, v] of votes) {
    total += v;
    if (v > bestV + 1e-9 || (Math.abs(v - bestV) <= 1e-9 && label === scored[0].e.label)) {
      best = label;
      bestV = v;
    }
  }
  return { label: best, confidence: total ? bestV / total : 0, nearest: scored[0].d };
}

export function predict(
  features: TTFeature[],
  train: Example[],
  clues: TTCard["clues"],
  opts: { k: number; unsureBelow: number; farAway: number; ranges: Record<string, number> }
): Guess {
  const v = vote(features, train, clues, opts.k, opts.ranges);
  const reasons: string[] = [];
  for (const f of features) {
    if (f.kind === "number") continue;
    const val = String(clues[f.key]);
    if (!train.some((e) => String(e.clues[f.key]) === val)) reasons.push(`It never saw "${val}" for ${f.label.toLowerCase()}.`);
  }
  if (v.nearest > opts.farAway && !reasons.length) reasons.push("Nothing it trained on looks very close.");
  if (v.confidence < opts.unsureBelow) reasons.push("Its closest examples disagree.");
  return { label: v.label, confidence: v.confidence, unsure: reasons.length > 0, reasons };
}

/**
 * "What the model looked at": how much each clue drives the guesses.
 * For each clue we ask: using only this clue, how well can the training cards
 * be told apart (leave-one-out)? That skill, times the clue's weight, is its share.
 */
export function clueShares(features: TTFeature[], train: Example[], k: number, ranges: Record<string, number>) {
  const counts = new Map<string, number>();
  for (const e of train) counts.set(e.label, (counts.get(e.label) ?? 0) + 1);
  const base = Math.max(0, ...counts.values()) / Math.max(1, train.length);
  const raw = features.map((f) => {
    let right = 0;
    train.forEach((e, i) => {
      const others = train.filter((_, j) => j !== i);
      if (vote(features, others, e.clues, k, ranges, f.key).label === e.label) right += 1;
    });
    const acc = train.length ? right / train.length : 0;
    const skill = base < 1 ? Math.max(0, (acc - base) / (1 - base)) : 0;
    return { key: f.key, label: f.label, value: f.weight * skill };
  });
  let total = raw.reduce((s, r) => s + r.value, 0);
  if (total === 0) {
    raw.forEach((r, i) => (r.value = features[i].weight));
    total = raw.reduce((s, r) => s + r.value, 0) || 1;
  }
  // Round to whole percents that add up to 100.
  const shares = raw.map((r) => ({ ...r, share: Math.floor((r.value / total) * 100), rest: ((r.value / total) * 100) % 1 }));
  let left = 100 - shares.reduce((s, r) => s + r.share, 0);
  [...shares].sort((a, b) => b.rest - a.rest).forEach((r) => {
    if (left > 0) {
      r.share += 1;
      left -= 1;
    }
  });
  return shares.map(({ key, label, share }) => ({ key, label, share }));
}

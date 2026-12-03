// The course map's winding path (/course). Pure, so it can be tested. Lock rules are not decided
// here: a node is "locked" exactly when lib/locks.ts says a needed lesson isn't done.

export type NodeState = "done" | "current" | "open" | "locked";

/** Node centres across the column, as % of its width: a gentle zigzag (left, middle, right, middle). */
const XS = [18, 42, 66, 42] as const;
export const nodeX = (i: number): number => XS[i % XS.length];
/** Labels sit beside the node; on the right-hand nodes they go on the left so they fit on a phone. */
export const labelSide = (i: number): "left" | "right" => (nodeX(i) > 50 ? "left" : "right");

/**
 * done: finished on this device. current: the one "Up next" lesson (same rule as Continue).
 * locked: a lesson it needs isn't done. open: everything else.
 */
export function nodeState(n: number, chain: number[], done: readonly number[], current: number | null): NodeState {
  if (done.includes(n)) return "done";
  if (n === current) return "current";
  return chain.some((c) => !done.includes(c)) ? "locked" : "open";
}

/** The line from one node to the next is solid once you've walked it (done to done, or done to current). */
export const solidLink = (from: NodeState, to: NodeState): boolean => from === "done" && (to === "done" || to === "current");

/** SVG path (0-100 wide, `h` tall) from one node's x to the next one's, as a soft S-curve. */
export function linkPath(i: number, h: number): string {
  const a = nodeX(i);
  const b = nodeX(i + 1);
  return `M ${a} 0 C ${a} ${h / 2}, ${b} ${h / 2}, ${b} ${h}`;
}

// --- Unit navigation (Brief #19): the phone bar and the desktop sidebar ---

export type UnitState = "done" | "here" | "open" | "locked";

/**
 * done: every lesson done. here: holds the "you are here" lesson. locked: every lesson is locked
 * (a lesson it needs isn't done). open: anything else.
 */
export function unitState(lessons: { n: number; chain: number[] }[], done: readonly number[], current: number | null): UnitState {
  if (lessons.length && lessons.every((l) => done.includes(l.n))) return "done";
  if (current !== null && lessons.some((l) => l.n === current)) return "here";
  const open = (l: { n: number; chain: number[] }) => done.includes(l.n) || l.chain.every((c) => done.includes(c));
  return lessons.length && !lessons.some(open) ? "locked" : "open";
}

/** "Unit 3 · Scam message detector" */
export const navLabel = (position: number, title: string): string => `Unit ${position} · ${title}`;

/** The unit whose section top has passed `line` (px from the top of the window); the first unit before any has. */
export function unitInView(tops: { unit: number; top: number }[], line: number): number | null {
  let pick: number | null = tops[0]?.unit ?? null;
  for (const t of tops) if (t.top <= line) pick = t.unit;
  return pick;
}

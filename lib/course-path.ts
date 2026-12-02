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

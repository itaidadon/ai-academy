// Course map path: node states use the same lock rule as the rest of the app, and the zigzag stays on screen.
// Run: node --experimental-strip-types scripts/tests/course-path.test.ts
import { labelSide, linkPath, nodeState, nodeX, solidLink } from "../../lib/course-path.ts";

let fails = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fails++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : ` (got ${JSON.stringify(got)}, want ${JSON.stringify(want)})`}`);
};

eq("done wins", nodeState(1, [], [1], 1), "done");
eq("current = the Up next lesson", nodeState(5, [4], [1, 2, 3, 4], 5), "current");
eq("needs an unfinished lesson: locked", nodeState(7, [6], [1, 2, 3, 4], 5), "locked");
eq("indirect chain counts (3.2 needs 1.1, 1.4, 1.6, 2.1, 3.1)", nodeState(14, [1, 4, 6, 9, 13], [1, 4, 6, 9], 5), "locked");
eq("nothing missing, not next: open", nodeState(6, [], [1, 2, 3, 4], 5), "open");
eq("done even if its chain is undone (redo stays open)", nodeState(3, [2], [3], 1), "done");
eq("solid only along walked ground", [solidLink("done", "done"), solidLink("done", "current"), solidLink("current", "open"), solidLink("done", "locked")], [true, true, false, false]);
eq("zigzag repeats every 4", [0, 1, 2, 3, 4].map(nodeX), [18, 42, 66, 42, 18]);
eq("nodes keep room for a label (15-70%)", [0, 1, 2, 3].every((i) => nodeX(i) >= 15 && nodeX(i) <= 70), true);
eq("label side", [0, 1, 2, 3].map(labelSide), ["right", "right", "left", "right"]);
eq("link path ends at the next node", linkPath(1, 40), "M 42 0 C 42 20, 66 20, 66 40");

console.log(fails ? `\n${fails} failed` : "\nAll course path tests passed");
process.exit(fails ? 1 : 0);

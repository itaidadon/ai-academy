// Age check on first visit + "Clear my progress on this device".
// Run: node --experimental-strip-types scripts/tests/age-gate.test.ts
import { AGE_CHOICES, AGE_KEY, checkAge, clearAppData, forgetAge, forgetEverything, isAgeRange, readSavedAge, saveAge } from "../../lib/age-gate.ts";

let fails = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fails++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : `\n     got  ${JSON.stringify(got)}\n     want ${JSON.stringify(want)}`}`);
};

class FakeStorage {
  m = new Map<string, string>();
  writes = 0;
  get length() {
    return this.m.size;
  }
  key(i: number) {
    return [...this.m.keys()][i] ?? null;
  }
  getItem(k: string) {
    return this.m.has(k) ? this.m.get(k)! : null;
  }
  setItem(k: string, v: string) {
    this.writes++;
    this.m.set(k, String(v));
  }
  removeItem(k: string) {
    this.m.delete(k);
  }
}
const blocked = {
  length: 1,
  key: () => {
    throw new Error("blocked");
  },
  getItem: (): string | null => {
    throw new Error("blocked");
  },
  setItem: () => {
    throw new Error("blocked");
  },
  removeItem: () => {
    throw new Error("blocked");
  },
};

eq("choices: four, in order", AGE_CHOICES.map((c) => c.value), ["under-13", "13-15", "16-17", "18+"]);
eq("check: under 13 refused", checkAge("under-13"), { ok: false, reason: "under-13" });
eq("check: 13-15 / 16-17 / 18+ ok", ["13-15", "16-17", "18+"].map((c) => checkAge(c).ok), [true, true, true]);
eq("check: nothing picked or junk", [checkAge(null), checkAge(""), checkAge("12"), checkAge("18")].map((d) => d.ok), [false, false, false, false]);
eq("isAgeRange: only the three ranges", ["13-15", "16-17", "18+", "under-13", "13"].map(isAgeRange), [true, true, true, false, false]);

{
  const s = new FakeStorage();
  eq("first visit: ask", readSavedAge(s), null);
  eq("under 13: refused", saveAge(s, "under-13").ok, false);
  eq("under 13: nothing written at all", [s.writes, s.m.size], [0, 0]);
  eq("under 13: still asks next time", readSavedAge(s), null);
  eq("no choice: nothing written", [saveAge(s, "").ok, s.writes], [false, 0]);
  eq("13-15: saved", [saveAge(s, "13-15").ok, s.getItem(AGE_KEY)], [true, "13-15"]);
  eq("13-15: not asked again", readSavedAge(s), "13-15");
  eq("change: 18+ replaces it", [saveAge(s, "18+").ok, readSavedAge(s)], [true, "18+"]);
  forgetAge(s);
  eq("Change link: forgets, asks again", readSavedAge(s), null);
  s.setItem(AGE_KEY, "under-13");
  eq("tampered value: asks again", readSavedAge(s), null);
  s.setItem(AGE_KEY, "16-17");
  eq("under 13 after a saved 13+: saved value untouched", [saveAge(s, "under-13").ok, readSavedAge(s)], [false, "16-17"]);
}
{
  const s = new FakeStorage();
  s.setItem(AGE_KEY, "16-17");
  s.setItem("ai-academy:p1-scam-tester:v1", "{}");
  s.setItem("other-site-thing", "keep");
  eq("clear: removes all of the app's items (ai-academy: keys)", clearAppData(s), 2);
  eq("clear: other keys kept, age asked again", [[...s.m.keys()], readSavedAge(s)], [["other-site-thing"], null]);
  eq("clear: empty device -> 0", clearAppData(new FakeStorage()), 0);
}
{
  // Used the app as 16-17, saved project 1 work, then Change -> Under 13: everything goes.
  const local = new FakeStorage();
  const session = new FakeStorage();
  saveAge(local, "16-17");
  local.setItem("ai-academy:p1-scam-tester:v1", JSON.stringify({ rulesText: "free = 3" }));
  session.setItem("ai-academy:anything", "x");
  local.setItem("other-site-thing", "keep");
  forgetAge(local); // Change
  const d = saveAge(local, "under-13");
  const removed = d.ok ? 0 : forgetEverything(local, session);
  eq("under 13 after Change: all of the app's items deleted (local + session)", [removed, [...local.m.keys()], session.m.size], [2, ["other-site-thing"], 0]);
  eq("under 13 after Change: asked again next time", readSavedAge(local), null);
}
eq("forgetEverything: missing stores are fine", forgetEverything(null, null), 0);
eq("blocked storage: never crashes", [readSavedAge(blocked), saveAge(blocked, "18+").ok, clearAppData(blocked), readSavedAge(null)], [null, true, 0, null]);

console.log(fails ? `\n${fails} FAILED` : "\nAll age-check tests passed.");
process.exit(fails ? 1 : 0);

// Brief #36: the iPhone app keeps progress in Capacitor Preferences (main copy) and localStorage in step
// (lib/storage-sync.ts). Run: node --experimental-strip-types scripts/tests/storage-sync.test.ts
import { RELOADED_FLAG, appEntries, isAppKey, mayReload, planFlush, planRestore, type KV } from "../../lib/storage-sync.ts";
import { APP_PREFIX, clearAppData } from "../../lib/age-gate.ts";
import { LESSONS_DONE_KEY } from "../../lib/progress.ts";

let fails = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fails++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : `\n     got  ${JSON.stringify(got)}\n     want ${JSON.stringify(want)}`}`);
};

/** A tiny localStorage. */
function fakeStorage(init: KV = {}) {
  const m = new Map(Object.entries(init));
  return {
    get length() {
      return m.size;
    },
    key: (i: number) => [...m.keys()][i] ?? null,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, String(v)),
    removeItem: (k: string) => void m.delete(k),
    dump: () => Object.fromEntries(m),
  };
}
/** Apply a plan the way components/native/native-host.tsx does. */
function applyRestore(prefs: KV, local: ReturnType<typeof fakeStorage>) {
  const p = planRestore(prefs, appEntries(local));
  Object.entries(p.toLocal).forEach(([k, v]) => local.setItem(k, v));
  return { prefs: { ...prefs, ...p.toPrefs }, reload: p.reload };
}
function applyFlush(local: ReturnType<typeof fakeStorage>, prefs: KV): KV {
  const f = planFlush(appEntries(local), prefs);
  const out = { ...prefs, ...f.set };
  f.remove.forEach((k) => delete out[k]);
  return out;
}

const done = LESSONS_DONE_KEY;
const age = `${APP_PREFIX}age-range:v1`;
const xp = `${APP_PREFIX}rewards:v1`;

eq("key names are unchanged: every app key starts with ai-academy:", [APP_PREFIX, done.startsWith(APP_PREFIX)], ["ai-academy:", true]);
eq("only app keys count", ["ai-academy:x", "other", "", null, "CapacitorStorage.ai-academy:x"].map((k) => isAppKey(k)), [true, false, false, false, false]);
eq("appEntries reads only app keys", appEntries(fakeStorage({ [done]: "[1]", other: "x" })), { [done]: "[1]" });

// --- First launch: nothing in Preferences yet → localStorage is copied up, no reload
{
  const local = fakeStorage({ [done]: "[1,2]", [age]: "13-17", unrelated: "keep" });
  const r = applyRestore({}, local);
  eq("first launch: localStorage copied to Preferences", r.prefs, { [done]: "[1,2]", [age]: "13-17" });
  eq("first launch: no reload", r.reload, false);
}

// --- iOS wiped localStorage: Preferences puts it all back, page reloads once
{
  const local = fakeStorage({});
  const prefs = { [done]: "[1,2,3]", [age]: "18-24", [xp]: '{"points":40}' };
  const r = applyRestore(prefs, local);
  eq("wiped: localStorage restored from Preferences", local.dump(), prefs);
  eq("wiped: page reloads so every reader starts from it", r.reload, true);
  eq("after the reload: nothing more to do", planRestore(prefs, appEntries(local)), { toLocal: {}, toPrefs: {}, reload: false });
}

// --- Both have it and they differ: Preferences (the main copy) wins
{
  const local = fakeStorage({ [done]: "[1]" });
  const r = applyRestore({ [done]: "[1,2]" }, local);
  eq("differ: Preferences wins", [local.getItem(done), r.reload], ["[1,2]", true]);
}

// --- A key only in localStorage (written while the app was closing) is kept and copied up
{
  const local = fakeStorage({ [done]: "[1,2]", [xp]: "{}" });
  const r = applyRestore({ [done]: "[1,2]" }, local);
  eq("local-only key copied up, nothing lost", [r.prefs, r.reload], [{ [done]: "[1,2]", [xp]: "{}" }, false]);
}

// --- In step already: nothing to do
eq("same data: no writes, no reload", planRestore({ [done]: "[1]" }, { [done]: "[1]" }), { toLocal: {}, toPrefs: {}, reload: false });
eq("non-app keys in Preferences are left alone", planRestore({ "other:thing": "1" }, {}), { toLocal: {}, toPrefs: {}, reload: false });

// --- Background flush: Preferences becomes an exact copy (new, changed and removed keys)
{
  const local = fakeStorage({ [done]: "[1,2,3]", [age]: "13-17" });
  const prefs = { [done]: "[1,2]", [xp]: "{}", "other:thing": "keep" };
  eq("flush plan: set changed/new, remove gone", planFlush(appEntries(local), prefs), { set: { [done]: "[1,2,3]", [age]: "13-17" }, remove: [xp] });
  eq("flush result: exact copy of app keys, others kept", applyFlush(local, prefs), { [done]: "[1,2,3]", "other:thing": "keep", [age]: "13-17" });
}

// --- "Clear my progress": every app key goes from localStorage, the flush then empties Preferences, and the next
//     launch does NOT bring progress back.
{
  const local = fakeStorage({ [done]: "[1,2]", [age]: "13-17", unrelated: "x" });
  let prefs: KV = { [done]: "[1,2]", [age]: "13-17" };
  clearAppData(local);
  prefs = applyFlush(local, prefs);
  eq("clear: Preferences emptied of app keys", prefs, {});
  const r = applyRestore(prefs, local);
  eq("clear: next launch starts fresh (no progress comes back)", [local.dump(), r.reload], [{ unrelated: "x" }, false]);
}

// --- Round trip: use the app, background, iOS wipes storage, open again → same progress
{
  const local = fakeStorage({});
  let prefs: KV = {};
  local.setItem(age, "25+");
  local.setItem(done, "[1]");
  prefs = applyFlush(local, prefs);
  local.setItem(done, "[1,2]");
  prefs = applyFlush(local, prefs);
  const wiped = fakeStorage({});
  const r = applyRestore(prefs, wiped);
  eq("round trip: progress survives a wipe", [wiped.getItem(done), wiped.getItem(age), r.reload], ["[1,2]", "25+", true]);
}

// --- One reload per launch at most
eq("may reload once", [mayReload(fakeStorage({})), mayReload(fakeStorage({ [RELOADED_FLAG]: "1" }))], [true, false]);
eq("no sessionStorage → don't reload (it could never stop)", mayReload(null), false);
eq("reload flag is not an app key (Clear doesn't touch it, it isn't copied)", isAppKey(RELOADED_FLAG), false);

console.log(fails ? `\n${fails} FAILED` : "\nall passed");
process.exit(fails ? 1 : 0);

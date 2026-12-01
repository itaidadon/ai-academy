// Sign-in brief: age gate, progress merge ("newest wins"), browser storage and sync with a fake Supabase.
// Run: node --experimental-strip-types scripts/tests/login.test.ts
import { AGE_CHOICES, PENDING_AGE_KEY, checkAge, clearPendingAge, isAgeRange, readPendingAge, rememberAgeForSignIn } from "../../lib/age-gate.ts";
import { MAX_DATA_CHARS, fitsInAccount, itemToRow, mergeProgress, rowToItem, supabaseRemote, syncOnce, timeOf } from "../../lib/progress-sync.ts";
import type { ProgressItem, ProgressRow, ProgressTableClient } from "../../lib/progress-sync.ts";
import { INDEX_KEY, SCAM_KEY, UNKNOWN_TIME, applyLocalItems, clearLocalProgress, isLessonDone, readLocalItems, stampLocal } from "../../lib/local-progress.ts";

let fails = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fails++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : `\n     got  ${JSON.stringify(got)}\n     want ${JSON.stringify(want)}`}`);
};

class FakeStorage {
  m = new Map<string, string>();
  writes = 0;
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
class BlockedStorage {
  getItem(): string | null {
    throw new Error("blocked");
  }
  setItem() {
    throw new Error("blocked");
  }
  removeItem() {
    throw new Error("blocked");
  }
}

// ---------------- Age gate ----------------
eq("age: four choices in order", AGE_CHOICES.map((c) => c.value), ["under-13", "13-15", "16-17", "18+"]);
eq("age: under 13 refused", checkAge("under-13"), { ok: false, reason: "under-13" });
eq("age: 13-15 ok", checkAge("13-15"), { ok: true, ageRange: "13-15" });
eq("age: 16-17 ok", checkAge("16-17"), { ok: true, ageRange: "16-17" });
eq("age: 18+ ok", checkAge("18+"), { ok: true, ageRange: "18+" });
eq("age: nothing picked", [checkAge(null), checkAge(""), checkAge("12")].map((d) => d.ok), [false, false, false]);
eq("age: only DB values are age ranges", ["13-15", "16-17", "18+", "under-13", "13"].map(isAgeRange), [true, true, true, false, false]);
{
  const s = new FakeStorage();
  eq("age: under 13 is never written", [rememberAgeForSignIn(s, "under-13"), s.writes, s.m.size], [false, 0, 0]);
  eq("age: junk is never written", [rememberAgeForSignIn(s, "<script>"), s.writes], [false, 0]);
  eq("age: 16-17 kept for the sign-in trip", [rememberAgeForSignIn(s, "16-17"), s.getItem(PENDING_AGE_KEY), readPendingAge(s)], [true, "16-17", "16-17"]);
  s.setItem(PENDING_AGE_KEY, "under-13");
  eq("age: tampered pending value ignored", readPendingAge(s), null);
  clearPendingAge(s);
  eq("age: cleared after use", s.m.size, 0);
  const b = new BlockedStorage();
  eq("age: blocked storage doesn't crash", [rememberAgeForSignIn(b as unknown as Storage, "18+"), readPendingAge(b as unknown as Storage)], [false, null]);
}

// ---------------- Merge: newest wins ----------------
const it = (type: "lesson" | "project", slug: string, t: string, data: unknown = { v: t }): ProgressItem => ({ type, slug, data, updatedAt: t });
const T1 = "2026-11-01T10:00:00.000Z";
const T2 = "2026-11-02T10:00:00.000Z";
const T3 = "2026-11-03T10:00:00.000Z";
const keys = (xs: ProgressItem[]) => xs.map((x) => `${x.type}:${x.slug}@${x.updatedAt.slice(8, 10)}`);
{
  const r = mergeProgress([it("lesson", "a", T1), it("project", "p", T1)], []);
  eq("merge: first sign-in, empty account -> upload everything", [keys(r.toUpload), keys(r.toApplyLocally)], [["lesson:a@01", "project:p@01"], []]);
}
{
  const r = mergeProgress([], [it("lesson", "a", T1)]);
  eq("merge: new device -> download everything", [keys(r.toUpload), keys(r.toApplyLocally)], [[], ["lesson:a@01"]]);
}
{
  const r = mergeProgress([it("lesson", "a", T3), it("lesson", "b", T1)], [it("lesson", "a", T2), it("lesson", "b", T2), it("lesson", "c", T1)]);
  eq("merge: newer local goes up", keys(r.toUpload), ["lesson:a@03"]);
  eq("merge: newer/missing remote comes down", keys(r.toApplyLocally), ["lesson:b@02", "lesson:c@01"]);
  eq("merge: one winner per item", keys(r.merged), ["lesson:a@03", "lesson:b@02", "lesson:c@01"]);
}
{
  const r = mergeProgress([it("lesson", "a", T2, { x: 1 })], [it("lesson", "a", T2, { x: 2 })]);
  eq("merge: exact tie -> nothing moves", [r.toUpload.length, r.toApplyLocally.length, r.merged.length], [0, 0, 1]);
}
{
  const r = mergeProgress([it("project", "p", UNKNOWN_TIME)], [it("project", "p", T1)]);
  eq("merge: old browser work without a time loses to the account", [r.toUpload.length, keys(r.toApplyLocally)], [0, ["project:p@01"]]);
}
{
  const r = mergeProgress([it("lesson", "a", "not a date")], [it("lesson", "a", T1)]);
  eq("merge: broken time always loses", keys(r.toApplyLocally), ["lesson:a@01"]);
}
{
  const r = mergeProgress([it("lesson", "a", T1)], [it("project", "a", T1)]);
  eq("merge: same slug, different type = different items", keys(r.merged), ["lesson:a@01", "project:a@01"]);
}
{
  const r = mergeProgress([it("lesson", "a", T1), it("lesson", "a", T3)], [it("lesson", "a", T2)]);
  eq("merge: duplicates in one list -> newest kept", keys(r.toUpload), ["lesson:a@03"]);
}
{
  const bad = { type: "quiz", slug: "x", data: {}, updatedAt: T3 } as unknown as ProgressItem;
  const r = mergeProgress([bad, { ...it("lesson", "", T3) }], []);
  eq("merge: unknown type or empty slug dropped", r.merged.length, 0);
}
{
  // Postgres sends times like "2026-11-02 10:00:00+00" or with microseconds.
  eq("merge: Postgres time formats compare correctly", [timeOf(it("lesson", "a", "2026-11-02T10:00:00.123456+00:00")) > timeOf(it("lesson", "a", T2))], [true]);
}

// ---------------- Rows ----------------
{
  const row: ProgressRow = { item_type: "lesson", item_slug: "01-x", data: { completed: true }, updated_at: "2026-11-02T10:00:00+00:00" };
  eq("rows: row -> item", rowToItem(row), { type: "lesson", slug: "01-x", data: { completed: true }, updatedAt: "2026-11-02T10:00:00+00:00" });
  eq("rows: item -> row keeps the change time", itemToRow("u1", it("lesson", "01-x", T2, { completed: true })), {
    user_id: "u1", item_type: "lesson", item_slug: "01-x", data: { completed: true }, updated_at: T2,
  });
  eq("rows: unknown time sent as 1970", itemToRow("u1", it("project", "p", "garbage")).updated_at, UNKNOWN_TIME);
  eq("rows: huge data stays in the browser", [fitsInAccount(it("project", "p", T1, { t: "x".repeat(MAX_DATA_CHARS) })), fitsInAccount(it("project", "p", T1, { t: "ok" }))], [false, true]);
}

// ---------------- Browser storage ----------------
const P1 = "p1-scam-message-detector";
{
  const s = new FakeStorage();
  eq("local: empty browser -> nothing", readLocalItems(s), []);
  stampLocal(s, "lesson", "01-a", { completed: true }, new Date(T1));
  eq("local: lesson done recorded", [isLessonDone(s, "01-a"), isLessonDone(s, "02-b")], [true, false]);
  s.setItem(SCAM_KEY, JSON.stringify({ rulesText: "free = 3" }));
  eq("local: scam work saved before this feature counts as oldest", readLocalItems(s).map((i) => [i.type, i.slug, i.updatedAt]), [
    ["lesson", "01-a", T1],
    ["project", P1, UNKNOWN_TIME],
  ]);
  stampLocal(s, "project", P1, undefined, new Date(T2));
  eq("local: scam change stamped", readLocalItems(s).find((i) => i.type === "project")?.updatedAt, T2);
  eq("local: scam data read from its own key", readLocalItems(s).find((i) => i.type === "project")?.data, { rulesText: "free = 3" });

  const applied = applyLocalItems(s, [
    it("project", P1, T3, { rulesText: "prize = 4" }),
    it("lesson", "02-b", T3, { completed: true }),
    it("project", "p9-unknown", T3, { x: 1 }),
    it("lesson", "03-c", T3, "not an object"),
  ]);
  eq("local: apply skips unknown projects and bad data", keys(applied), ["project:" + P1 + "@03", "lesson:02-b@03"]);
  eq("local: scam key replaced from the account", JSON.parse(s.getItem(SCAM_KEY)!), { rulesText: "prize = 4" });
  eq("local: applied lesson shows as done", isLessonDone(s, "02-b"), true);

  s.setItem("ai-academy:pending-age", "18+");
  s.setItem("unrelated", "keep");
  clearLocalProgress(s);
  eq("local: clear removes progress only", [s.getItem(INDEX_KEY), s.getItem(SCAM_KEY), s.getItem("unrelated")], [null, null, "keep"]);
  s.setItem(INDEX_KEY, "{broken json");
  eq("local: broken saved data doesn't crash", readLocalItems(s), []);
}

// ---------------- Sync with a fake Supabase ----------------
class FakeSupabase implements ProgressTableClient {
  rows: Required<ProgressRow>[] = [];
  calls: string[] = [];
  failSelect = false;
  failUpsert = false;
  userId: string;
  constructor(userId: string) {
    this.userId = userId;
  }
  from(table: "progress") {
    this.calls.push(`from:${table}`);
    return {
      select: async (cols: string) => {
        this.calls.push(`select:${cols}`);
        if (this.failSelect) return { data: null, error: new Error("offline") };
        // RLS: only the signed-in user's rows come back.
        return { data: this.rows.filter((r) => r.user_id === this.userId).map((r) => ({ item_type: r.item_type, item_slug: r.item_slug, data: r.data, updated_at: r.updated_at })), error: null };
      },
      upsert: async (rows: Required<ProgressRow>[], opts: { onConflict: string }) => {
        this.calls.push(`upsert:${opts.onConflict}:${rows.length}`);
        if (this.failUpsert) return { data: null, error: new Error("offline") };
        for (const r of rows) {
          if (r.user_id !== this.userId) return { data: null, error: new Error("RLS") };
          const i = this.rows.findIndex((x) => x.user_id === r.user_id && x.item_type === r.item_type && x.item_slug === r.item_slug);
          // Server trigger: an older update never replaces a newer row.
          if (i < 0) this.rows.push(r);
          else if (Date.parse(r.updated_at) >= Date.parse(this.rows[i].updated_at)) this.rows[i] = r;
        }
        return { data: null, error: null };
      },
    };
  }
}
const localOf = (s: FakeStorage) => ({ readAll: () => readLocalItems(s), apply: (xs: ProgressItem[]) => void applyLocalItems(s, xs) });

async function syncTests() {
  // First sign-in on a laptop with progress -> copied up.
  const sb = new FakeSupabase("u1");
  sb.rows.push({ user_id: "u2", item_type: "lesson", item_slug: "01-a", data: { completed: true }, updated_at: T3 });
  const laptop = new FakeStorage();
  stampLocal(laptop, "lesson", "01-a", { completed: true, completedAt: T1 }, new Date(T1));
  laptop.setItem(SCAM_KEY, JSON.stringify({ rulesText: "free = 3" }));
  stampLocal(laptop, "project", P1, undefined, new Date(T1));
  const r1 = await syncOnce(supabaseRemote(sb, "u1"), localOf(laptop));
  eq("sync: first sign-in copies browser progress up", r1, { uploaded: 2, downloaded: 0 });
  eq("sync: uses the composite key for upsert", sb.calls.includes("upsert:user_id,item_type,item_slug:2"), true);
  eq("sync: another user's rows never seen", sb.rows.filter((r) => r.user_id === "u1").length, 2);

  // Phone signs in: gets everything; then makes a newer change.
  const phone = new FakeStorage();
  const r2 = await syncOnce(supabaseRemote(sb, "u1"), localOf(phone));
  eq("sync: new device downloads", [r2, isLessonDone(phone, "01-a"), JSON.parse(phone.getItem(SCAM_KEY)!)], [{ uploaded: 0, downloaded: 2 }, true, { rulesText: "free = 3" }]);
  phone.setItem(SCAM_KEY, JSON.stringify({ rulesText: "prize = 4" }));
  stampLocal(phone, "project", P1, undefined, new Date(T2));
  await syncOnce(supabaseRemote(sb, "u1"), localOf(phone));

  // Laptop, offline meanwhile, edited earlier (T1 < its edit at 1.5) — then syncs: the phone's newer work wins.
  laptop.setItem(SCAM_KEY, JSON.stringify({ rulesText: "old edit" }));
  stampLocal(laptop, "project", P1, undefined, new Date("2026-11-01T12:00:00.000Z"));
  const r3 = await syncOnce(supabaseRemote(sb, "u1"), localOf(laptop));
  eq("sync: newest wins across devices", [r3, JSON.parse(laptop.getItem(SCAM_KEY)!)], [{ uploaded: 0, downloaded: 1 }, { rulesText: "prize = 4" }]);

  // Second run with nothing new: nothing moves.
  const r4 = await syncOnce(supabaseRemote(sb, "u1"), localOf(laptop));
  eq("sync: steady state moves nothing", r4, { uploaded: 0, downloaded: 0 });

  // Offline: reading fails -> throws, and the browser copy is untouched.
  sb.failSelect = true;
  const before = laptop.getItem(SCAM_KEY);
  let threw = false;
  try {
    await syncOnce(supabaseRemote(sb, "u1"), localOf(laptop));
  } catch {
    threw = true;
  }
  eq("sync: offline -> error, local untouched", [threw, laptop.getItem(SCAM_KEY) === before], [true, true]);
  sb.failSelect = false;

  sb.failUpsert = true;
  stampLocal(laptop, "lesson", "02-b", { completed: true }, new Date(T3));
  threw = false;
  try {
    await syncOnce(supabaseRemote(sb, "u1"), localOf(laptop));
  } catch {
    threw = true;
  }
  eq("sync: upload fails -> error, retried next time", threw, true);
  sb.failUpsert = false;
  eq("sync: retry uploads the waiting change", await syncOnce(supabaseRemote(sb, "u1"), localOf(laptop)), { uploaded: 1, downloaded: 0 });

  // Server trigger keeps the newest even if an old copy is pushed directly.
  await supabaseRemote(sb, "u1").upsert([it("lesson", "02-b", T1, { completed: false })]);
  eq("sync: server never lets an older copy replace a newer one", sb.rows.find((r) => r.user_id === "u1" && r.item_slug === "02-b")?.updated_at, T3);
}

await syncTests();
console.log(fails ? `\n${fails} FAILED` : "\nAll sign-in checks passed.");
process.exit(fails ? 1 : 0);

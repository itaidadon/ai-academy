// Progress sync between this browser and the learner's account. Pure logic only:
// no browser storage and no Supabase here, so every rule can be unit-tested with fakes.
//
// Rule: for each item (one lesson or one project), the copy with the newest `updatedAt` wins.
// Nothing is ever deleted by a sync: an item missing on one side is copied to that side.

export type ItemType = "lesson" | "project";

export type ProgressItem = {
  type: ItemType;
  slug: string;
  data: unknown;
  /** ISO time of the last change, set by the device that made the change. */
  updatedAt: string;
};

export const itemKey = (i: Pick<ProgressItem, "type" | "slug">) => `${i.type}:${i.slug}`;

/** Time in ms, or -Infinity for a missing or broken time (so it always loses). */
export function timeOf(i: Pick<ProgressItem, "updatedAt"> | undefined): number {
  const t = i ? Date.parse(i.updatedAt) : NaN;
  return Number.isFinite(t) ? t : -Infinity;
}

export type MergeResult = {
  /** One winning copy per item. */
  merged: ProgressItem[];
  /** Items the account is missing or has an older copy of. */
  toUpload: ProgressItem[];
  /** Items this browser is missing or has an older copy of. */
  toApplyLocally: ProgressItem[];
};

/** Newest wins. On an exact tie the two copies are treated as the same and nothing moves. */
export function mergeProgress(local: ProgressItem[], remote: ProgressItem[]): MergeResult {
  const L = latestByKey(local);
  const R = latestByKey(remote);
  const keys = [...new Set([...L.keys(), ...R.keys()])].sort();
  const merged: ProgressItem[] = [];
  const toUpload: ProgressItem[] = [];
  const toApplyLocally: ProgressItem[] = [];
  for (const k of keys) {
    const l = L.get(k);
    const r = R.get(k);
    const tl = timeOf(l);
    const tr = timeOf(r);
    if (l && (!r || tl > tr)) {
      merged.push(l);
      toUpload.push(l);
    } else if (r && (!l || tr > tl)) {
      merged.push(r);
      toApplyLocally.push(r);
    } else if (r) {
      merged.push(r); // tie: same item on both sides
    }
  }
  return { merged, toUpload, toApplyLocally };
}

/** If a list holds the same item twice, keep the newest. Items with an unknown type are dropped. */
function latestByKey(items: ProgressItem[]) {
  const m = new Map<string, ProgressItem>();
  for (const i of items) {
    if (!i || (i.type !== "lesson" && i.type !== "project") || typeof i.slug !== "string" || !i.slug) continue;
    const k = itemKey(i);
    const prev = m.get(k);
    if (!prev || timeOf(i) > timeOf(prev)) m.set(k, i);
  }
  return m;
}

// ---- Rows as stored in the `progress` table -------------------------------------------------

export type ProgressRow = {
  user_id?: string;
  item_type: ItemType;
  item_slug: string;
  data: unknown;
  updated_at: string;
};

export const rowToItem = (r: ProgressRow): ProgressItem => ({ type: r.item_type, slug: r.item_slug, data: r.data, updatedAt: r.updated_at });

export const itemToRow = (userId: string, i: ProgressItem): Required<ProgressRow> => ({
  user_id: userId,
  item_type: i.type,
  item_slug: i.slug,
  data: i.data ?? null,
  updated_at: new Date(timeOf(i) === -Infinity ? 0 : timeOf(i)).toISOString(),
});

// ---- One sync round, with the two sides passed in (real ones in the app, fakes in tests) ----

export interface RemoteProgress {
  fetchAll(): Promise<ProgressItem[]>;
  upsert(items: ProgressItem[]): Promise<void>;
}

export interface LocalProgress {
  readAll(): ProgressItem[];
  apply(items: ProgressItem[]): void;
}

export type SyncSummary = { uploaded: number; downloaded: number };

/**
 * Fetch the account's copy, merge with this browser's, then send up what the account is missing
 * and save locally what this browser is missing. Throws if the network fails; local data is
 * only changed after the account's copy has been read successfully.
 */
export async function syncOnce(remote: RemoteProgress, local: LocalProgress): Promise<SyncSummary> {
  const remoteItems = await remote.fetchAll();
  const { toUpload, toApplyLocally } = mergeProgress(local.readAll(), remoteItems);
  if (toApplyLocally.length) local.apply(toApplyLocally);
  if (toUpload.length) await remote.upsert(toUpload);
  return { uploaded: toUpload.length, downloaded: toApplyLocally.length };
}

/** The database refuses `data` bigger than this (see the migration); such items stay in the browser only. */
export const MAX_DATA_CHARS = 100_000;
export function fitsInAccount(i: ProgressItem): boolean {
  try {
    return JSON.stringify(i.data ?? null).length <= MAX_DATA_CHARS && i.slug.length <= 100;
  } catch {
    return false;
  }
}

// ---- The account side, on top of a Supabase client ------------------------------------------
// Only the few calls we use are described here, so tests can pass a small fake instead.

type DbResult<T> = PromiseLike<{ data: T | null; error: unknown }>;
export interface ProgressTableClient {
  from(table: "progress"): {
    select(columns: string): DbResult<ProgressRow[]>;
    upsert(rows: Required<ProgressRow>[], opts: { onConflict: string }): DbResult<unknown>;
  };
}

export function supabaseRemote(sb: ProgressTableClient, userId: string): RemoteProgress {
  return {
    async fetchAll() {
      const { data, error } = await sb.from("progress").select("item_type,item_slug,data,updated_at");
      if (error) throw error;
      return (data ?? []).map(rowToItem);
    },
    async upsert(items) {
      const rows = items.filter(fitsInAccount).map((i) => itemToRow(userId, i));
      if (!rows.length) return;
      const { error } = await sb.from("progress").upsert(rows, { onConflict: "user_id,item_type,item_slug" });
      if (error) throw error;
    },
  };
}

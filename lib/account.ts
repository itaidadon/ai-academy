"use client";
// Sign-in (Google via Supabase Auth) and progress sync. Browser only: nothing runs on the Worker.
// If NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY were not set at build time,
// the app works exactly as before and the account page says sign-in is not available yet.
import * as React from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { checkAge, clearPendingAge, readPendingAge, rememberAgeForSignIn, type AgeRange } from "./age-gate";
import { supabaseRemote, syncOnce, type ProgressTableClient } from "./progress-sync";
import { applyFromAccount, clearAllLocal, onLocalChange, readAllLocal } from "./progress-client";

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const KEY_ = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
export const signInAvailable = /^https:\/\/[^\s/]+$/.test(URL_.replace(/\/$/, "")) && KEY_.length > 0;

export type SyncStatus = "idle" | "syncing" | "synced" | "offline";

export type AccountState =
  | { status: "unavailable" }
  | { status: "loading" }
  | { status: "signed-out"; message?: string; refusedUnder13?: boolean }
  /** Signed in with Google, but we don't know their age yet (e.g. the tab was closed mid sign-in). */
  | { status: "needs-age"; email: string }
  | { status: "signed-in"; email: string; ageRange: AgeRange; sync: SyncStatus }
  /** Signed in, but the account couldn't be reached. Progress is still saved in this browser. */
  | { status: "error"; message: string };

let state: AccountState = signInAvailable ? { status: "loading" } : { status: "unavailable" };
const listeners = new Set<() => void>();
function set(next: AccountState) {
  state = next;
  listeners.forEach((l) => l());
}

let clientPromise: Promise<SupabaseClient> | null = null;
function client(): Promise<SupabaseClient> {
  clientPromise ??= import("@supabase/supabase-js").then(({ createClient }) =>
    createClient(URL_.replace(/\/$/, ""), KEY_, {
      auth: { flowType: "pkce", persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    })
  );
  return clientPromise;
}

// ---- Progress sync -------------------------------------------------------------------------

function remoteFor(sb: SupabaseClient, userId: string) {
  return supabaseRemote(sb as unknown as ProgressTableClient, userId);
}

const local = { readAll: readAllLocal, apply: applyFromAccount };
let syncUser: string | null = null;
let syncTimer: ReturnType<typeof setTimeout> | undefined;
let syncing = false;
let again = false;

function setSync(sync: SyncStatus) {
  if (state.status === "signed-in") set({ ...state, sync });
}

async function runSync() {
  if (!syncUser) return;
  if (syncing) {
    again = true;
    return;
  }
  syncing = true;
  setSync("syncing");
  try {
    await syncOnce(remoteFor(await client(), syncUser), local);
    setSync("synced");
  } catch {
    setSync("offline"); // progress is still safe in this browser; we try again on the next change
  } finally {
    syncing = false;
    if (again) {
      again = false;
      void runSync();
    }
  }
}

function startSync(userId: string) {
  syncUser = userId;
  void runSync();
}

function stopSync() {
  syncUser = null;
  clearTimeout(syncTimer);
}

// ---- Sign-in state -------------------------------------------------------------------------

let started = false;

/** Called once, from <AccountBoot/> in the layout. Does nothing when sign-in isn't set up. */
export function startAccount() {
  if (started || !signInAvailable) return;
  started = true;
  onLocalChange(() => {
    if (!syncUser) return;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(() => void runSync(), 1500);
  });
  window.addEventListener("online", () => void runSync());

  void client().then((sb) => {
    sb.auth.onAuthStateChange((event, session) => {
      if (!session?.user) {
        stopSync();
        if (state.status !== "signed-out") set({ status: "signed-out" });
        return;
      }
      if (event === "INITIAL_SESSION" || event === "SIGNED_IN") {
        // Run outside the callback: Supabase asks for no awaits inside it.
        setTimeout(() => void afterSignIn(session.user.id, session.user.email ?? ""), 0);
      }
    });
    // Tidy the address bar after coming back from Google (?code=...).
    const u = new URL(window.location.href);
    if (u.searchParams.has("code") || u.searchParams.has("error")) {
      const err = u.searchParams.get("error_description");
      u.searchParams.delete("code");
      u.searchParams.delete("error");
      u.searchParams.delete("error_code");
      u.searchParams.delete("error_description");
      window.history.replaceState(null, "", u.pathname + u.search + u.hash);
      if (err) set({ status: "signed-out", message: "Sign-in didn't finish. Please try again." });
    }
  });
}

let afterSignInUser: string | null = null;
async function afterSignIn(userId: string, email: string) {
  if (afterSignInUser === userId && state.status === "signed-in") return;
  afterSignInUser = userId;
  const sb = await client();
  const { data, error } = await sb.from("profiles").select("age_range").eq("id", userId).maybeSingle();
  if (error) {
    // Can't reach the database right now. Keep the learner signed in; try the profile again later.
    afterSignInUser = null;
    set({ status: "error", message: "We couldn't reach your account just now. Your progress is still saved in this browser." });
    return;
  }
  let ageRange = data?.age_range as AgeRange | undefined;
  if (!ageRange) {
    const pending = readPendingAge(window.sessionStorage);
    if (!pending) {
      set({ status: "needs-age", email });
      return;
    }
    const ins = await sb.from("profiles").insert({ id: userId, age_range: pending });
    if (ins.error) {
      afterSignInUser = null;
      set({ status: "error", message: "We couldn't finish setting up your account. Please try again." });
      return;
    }
    ageRange = pending;
  }
  clearPendingAge(window.sessionStorage);
  set({ status: "signed-in", email, ageRange, sync: "idle" });
  startSync(userId);
}

// ---- Actions used by the account page --------------------------------------------------------

/** Step 2 of the age gate. Refuses under-13 before anything is stored. */
export async function signInWithGoogle(ageChoice: string): Promise<string | null> {
  if (!signInAvailable) return "Sign-in isn't available yet.";
  if (!checkAge(ageChoice).ok || !rememberAgeForSignIn(window.sessionStorage, ageChoice)) return "Please pick your age first.";
  const sb = await client();
  const { error } = await sb.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${window.location.origin}/account` },
  });
  if (error) {
    clearPendingAge(window.sessionStorage);
    return "Sign-in didn't start. Please try again.";
  }
  return null; // the browser is now going to Google
}

/** For "needs-age": the learner answers the age question after coming back from Google. */
export async function finishAge(ageChoice: string): Promise<"ok" | "under-13" | "error"> {
  const d = checkAge(ageChoice);
  if (!d.ok && d.reason === "under-13") {
    // They have an empty account from the Google step: remove it, store nothing.
    const ok = await deleteAccount({ keepLocal: true });
    if (!ok) {
      stopSync();
      await (await client()).auth.signOut({ scope: "local" });
    }
    afterSignInUser = null;
    set({ status: "signed-out", refusedUnder13: true });
    return "under-13";
  }
  if (!d.ok) return "error";
  const sb = await client();
  const { data } = await sb.auth.getUser();
  if (!data.user) return "error";
  const { error } = await sb.from("profiles").insert({ id: data.user.id, age_range: d.ageRange });
  if (error) return "error";
  afterSignInUser = null;
  await afterSignIn(data.user.id, data.user.email ?? "");
  return "ok";
}

export async function signOut() {
  if (!signInAvailable) return;
  stopSync();
  const sb = await client();
  await sb.auth.signOut();
  afterSignInUser = null;
  set({ status: "signed-out", message: "You're signed out. Your progress stays in this browser." });
}

/** Deletes the account (and, by default, the progress saved in this browser). */
export async function deleteAccount(opts: { keepLocal?: boolean } = {}): Promise<boolean> {
  if (!signInAvailable) return false;
  const sb = await client();
  const { error } = await sb.functions.invoke("delete-account", { method: "POST" });
  if (error) return false;
  stopSync();
  await sb.auth.signOut({ scope: "local" });
  afterSignInUser = null;
  clearPendingAge(window.sessionStorage);
  if (!opts.keepLocal) clearAllLocal();
  set({ status: "signed-out", message: opts.keepLocal ? undefined : "Your account and your saved progress are deleted." });
  return true;
}

const SERVER_STATE: AccountState = signInAvailable ? { status: "loading" } : { status: "unavailable" };
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

export function useAccount(): AccountState {
  return React.useSyncExternalStore(subscribe, () => state, () => SERVER_STATE);
}

/** "Try again" after an error: re-read the session and the profile. */
export async function retryAccount() {
  if (!signInAvailable) return;
  const sb = await client();
  const { data } = await sb.auth.getSession();
  const u = data.session?.user;
  if (!u) return set({ status: "signed-out" });
  afterSignInUser = null;
  await afterSignIn(u.id, u.email ?? "");
}

export function retrySync() {
  void runSync();
}

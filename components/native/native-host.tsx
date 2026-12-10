"use client";

// Brief #36: everything the iPhone app does in the background. Renders nothing. Does nothing on the website
// (isNativeApp() is false there, and in the web build it is false before any phone code loads).
// 1. Storage: Preferences is the main copy; localStorage is kept in step (rules: lib/storage-sync.ts).
// 2. Reminders: set again on every app open, return to the app and finished lesson; all cancelled by "Clear", an
//    under-13 answer, or the saved age going away ("Change" on the age answer); set again when a 13+ age is saved.
// 3. A tap on a reminder opens the Course page (Home if that fails).
// 4. A deep address loaded "cold" (see coldLoadScript in lib/native.ts) is opened by the router from Home.
// 5. Links to other sites open in Safari, not inside the app.
import * as React from "react";
import { useRouter } from "next/navigation";
import { CLEARED_EVENT } from "@/lib/age-client";
import { AGE_KEY } from "@/lib/age-gate";
import { LESSON_DONE_EVENT } from "@/lib/progress-client";
import { COLD_ROUTE_KEY, isExternalHref, isNativeApp, safeColdRoute } from "@/lib/native";
import { cancelAll, reschedule } from "@/lib/reminders-client";
import { tapRoute } from "@/lib/reminders";
import { RELOADED_FLAG, appEntries, isAppKey, mayReload, planFlush, planRestore, type KV } from "@/lib/storage-sync";

type Op = { op: "set"; k: string; v: string } | { op: "remove"; k: string };

// Never return a Capacitor plugin from a promise: the plugin answers any property, "then" included, so awaiting it
// breaks. Pass the module around and use the plugin from it.
const prefsModule = () => import("@capacitor/preferences");
const prefs = async () => ({ P: (await prefsModule()).Preferences });

async function readPrefs(): Promise<KV> {
  const { P } = await prefs();
  const { keys } = await P.keys();
  const out: KV = {};
  for (const k of keys) {
    if (!isAppKey(k)) continue;
    const { value } = await P.get({ key: k });
    if (value !== null) out[k] = value;
  }
  return out;
}

// ---------- Write-through: every change to an app key in localStorage is copied to Preferences.

let ready = false; // true once the start-up restore is done
let buffer: Op[] = [];
let chain: Promise<unknown> = Promise.resolve();
const apply = (o: Op) => {
  chain = chain
    .then(async () => {
      const { P } = await prefs();
      if (o.op === "set") await P.set({ key: o.k, value: o.v });
      else await P.remove({ key: o.k });
    })
    .catch(() => {});
};
const enqueue = (o: Op) => (ready ? apply(o) : buffer.push(o));

// QA #36 L6: no saved 13+ age means no reminders. "Change" on the age answer removes the saved age (and an under-13
// answer clears everything): cancel at once, so nothing arrives if the learner leaves without answering again.
// A new 13+ answer sets them again by the usual rules. Only after start-up (the restore writes the age back itself).
const onAgeChange = (o: Op) => {
  if (!ready || o.k !== AGE_KEY) return;
  if (o.op === "remove") void cancelAll();
  else void reschedule();
};

let patched = false;
function patchLocalStorage() {
  if (patched) return;
  patched = true;
  const proto = Storage.prototype;
  const set = proto.setItem;
  const remove = proto.removeItem;
  const clear = proto.clear;
  const isLocal = (s: Storage) => {
    try {
      return s === window.localStorage;
    } catch {
      return false;
    }
  };
  proto.setItem = function (this: Storage, k: string, v: string) {
    set.call(this, k, v);
    if (isLocal(this) && isAppKey(k)) {
      enqueue({ op: "set", k, v: String(v) });
      onAgeChange({ op: "set", k, v: String(v) });
    }
  };
  proto.removeItem = function (this: Storage, k: string) {
    remove.call(this, k);
    if (isLocal(this) && isAppKey(k)) {
      enqueue({ op: "remove", k });
      onAgeChange({ op: "remove", k });
    }
  };
  proto.clear = function (this: Storage) {
    const keys = isLocal(this) ? Object.keys(appEntries(this)) : [];
    clear.call(this);
    keys.forEach((k) => {
      enqueue({ op: "remove", k });
      onAgeChange({ op: "remove", k });
    });
  };
}

/** Start-up: Preferences → localStorage. Returns true if the page is reloading. */
async function restore(): Promise<boolean> {
  const local = window.localStorage;
  const p = planRestore(await readPrefs(), appEntries(local));
  const { P } = await prefs();
  for (const [k, v] of Object.entries(p.toPrefs)) await P.set({ key: k, value: v });
  if (p.reload) {
    // Write straight to localStorage (the restored values already are in Preferences).
    for (const [k, v] of Object.entries(p.toLocal)) Storage.prototype.setItem.call(local, k, v);
    if (mayReload(window.sessionStorage)) {
      window.sessionStorage.setItem(RELOADED_FLAG, "1");
      buffer = []; // the page starts again from the restored data
      window.location.replace("/");
      return true;
    }
  }
  return false;
}

/** Going to the background: Preferences becomes an exact copy of localStorage's app keys. */
async function flush() {
  if (!ready) return;
  await chain;
  const { P } = await prefs();
  const f = planFlush(appEntries(window.localStorage), await readPrefs());
  for (const [k, v] of Object.entries(f.set)) await P.set({ key: k, value: v });
  for (const k of f.remove) await P.remove({ key: k });
}

export function NativeHost() {
  const router = useRouter();
  const routerRef = React.useRef(router);
  React.useEffect(() => {
    routerRef.current = router;
  }, [router]);

  React.useEffect(() => {
    if (!isNativeApp()) return;
    let gone = false;
    const offs: (() => void)[] = [];

    const go = (route: string) => {
      try {
        routerRef.current.push(route);
      } catch {
        routerRef.current.push("/");
      }
    };

    // 5. Links to other sites → Safari.
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || !isExternalHref(a.getAttribute("href"), window.location.origin)) return;
      e.preventDefault();
      import("@capacitor/browser").then(({ Browser }) => Browser.open({ url: a.href })).catch(() => {});
    };
    document.addEventListener("click", onClick, true);
    offs.push(() => document.removeEventListener("click", onClick, true));

    // 2. Reminders follow lessons and "Clear".
    const onDone = () => void reschedule();
    const onCleared = () => void cancelAll();
    window.addEventListener(LESSON_DONE_EVENT, onDone);
    window.addEventListener(CLEARED_EVENT, onCleared);
    offs.push(() => {
      window.removeEventListener(LESSON_DONE_EVENT, onDone);
      window.removeEventListener(CLEARED_EVENT, onCleared);
    });

    (async () => {
      // 1. Storage first, before anything else reads or writes it.
      patchLocalStorage();
      try {
        if (await restore()) return;
      } catch {
        /* Preferences unavailable: carry on with localStorage */
      }
      ready = true;
      const pending = buffer;
      buffer = [];
      pending.forEach(apply);
      if (gone) return;

      // 4. A deep address loaded cold: open it now with the router.
      try {
        const r = safeColdRoute(window.sessionStorage.getItem(COLD_ROUTE_KEY));
        window.sessionStorage.removeItem(COLD_ROUTE_KEY);
        if (r) routerRef.current.replace(r);
      } catch {
        /* stay on Home */
      }

      // App open: set reminders again from now.
      void reschedule();

      const { App } = await import("@capacitor/app");
      const { LocalNotifications } = await import("@capacitor/local-notifications");
      const subs = await Promise.all([
        App.addListener("pause", () => void flush()),
        App.addListener("resume", () => void reschedule()),
        // 3. A tap on a reminder.
        LocalNotifications.addListener("localNotificationActionPerformed", (a) => go(tapRoute(a.notification?.extra))),
      ]);
      if (gone) subs.forEach((s) => void s.remove());
      else offs.push(() => subs.forEach((s) => void s.remove()));
    })();

    return () => {
      gone = true;
      offs.forEach((f) => f());
    };
  }, []);

  return null;
}

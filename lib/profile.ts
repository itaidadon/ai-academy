// The Me page (Brief #21, Itai Dec 2 9:44): an optional nickname and avatar, and a reduce-motion
// choice. Device-only, under the app prefix, so Clear and the under-13 answer remove them.
import { APP_PREFIX } from "./age-gate.ts";

export const PROFILE_KEY = `${APP_PREFIX}profile:v1`;
export const MOTION_KEY = `${APP_PREFIX}motion:v1`;

export const AVATARS = ["robot", "rocket", "owl", "planet", "cube", "leaf", "bolt", "wave"] as const;
export type Avatar = (typeof AVATARS)[number];
export type Profile = { nickname?: string; avatar?: Avatar };

/** A nickname is 1 to 20 letters, numbers or spaces, trimmed. Returns the cleaned name, or null if it isn't one. */
export function cleanNickname(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const t = v.replace(/\s+/g, " ").trim();
  return t.length >= 1 && t.length <= 20 && /^[\p{L}\p{N} ]+$/u.test(t) ? t : null;
}

/** Reads a saved profile; anything odd is dropped field by field. */
export function readProfile(raw: string | null): Profile {
  if (!raw) return {};
  try {
    const o = JSON.parse(raw) as Record<string, unknown>;
    const out: Profile = {};
    const n = cleanNickname(o?.nickname);
    if (n) out.nickname = n;
    if (AVATARS.includes(o?.avatar as Avatar)) out.avatar = o.avatar as Avatar;
    return out;
  } catch {
    return {};
  }
}

/** Runs in <head> before paint (with the theme): a saved "reduce" sets <html data-motion="reduce">. */
export const motionScript = `try{if(localStorage.getItem(${JSON.stringify(MOTION_KEY)})==="reduce")document.documentElement.dataset.motion="reduce"}catch(e){}`;

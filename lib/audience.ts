// Brief #34 ("light adult pass"): who a piece of lesson text is for, and the softer locks for adults.
// Pure logic, so it can be unit-tested. The browser side is lib/audience-client.ts.
//
// Audience blocks (written by the Writer in lesson markdown, built by scripts/audience.mjs):
//   <!-- audience: teen -->  ...  <!-- /audience -->   shown to 13 to 17, and to anyone whose age is
//                                                      not set or not known (the safe default)
//   <!-- audience: adult --> ...  <!-- /audience -->   shown to 18 to 24, 25 or older, and the old "18+"
// Text outside a block is shown to everyone.
//
// Softer locks: lessons in a unit marked "openForAdults: true" (units 3 and 4) are open to adults even
// when the lessons they need aren't done; the lesson shows "Suggested first: ..." instead. Teens and
// anyone whose age isn't known keep the usual locks.
import type { SavedAge } from "./age-gate.ts";

export type Audience = "teen" | "adult";

/** Saved age answers that count as adult. Everything else (13-17, nothing, anything odd) is "teen". */
export const ADULT_SAVES: readonly string[] = ["18-24", "25+", "18+"];

/** Who the text is for, from the saved age (after old brackets are mapped). */
export function audienceOf(saved: SavedAge | string | null | undefined): Audience {
  return typeof saved === "string" && ADULT_SAVES.includes(saved) ? "adult" : "teen";
}

/**
 * Set on <html> before the page shows (data-reader="adult"), so the CSS in app/globals.css hides the
 * other audience's text before the first paint. No attribute = teen text (the safe default).
 */
export const READER_ATTR = "data-reader";

/** The chain a lesson is locked by for this reader: none for adults in an open-for-adults unit. */
export function lockChain<T>(lesson: number | undefined, chain: T[], audience: Audience, adultOpen: readonly number[]): T[] {
  return audience === "adult" && lesson !== undefined && adultOpen.includes(lesson) ? [] : chain;
}

/** True when this reader can open the lesson without its needed lessons (adults, units 3 and 4). */
export const softLock = (lesson: number | undefined, audience: Audience, adultOpen: readonly number[]): boolean =>
  audience === "adult" && lesson !== undefined && adultOpen.includes(lesson);

/** "lesson 1.6" / "lessons 1.6 and 2.1" / "lessons 1.8, 2.1 and 2.4" */
function lessonList(labels: string[]): string {
  if (labels.length === 1) return `lesson ${labels[0]}`;
  return `lessons ${labels.slice(0, -1).join(", ")} and ${labels[labels.length - 1]}`;
}

/**
 * The note at the top of an open-for-adults lesson: its own needed lessons (direct "requires") that
 * aren't done yet, in course order. Empty string when there's nothing to suggest.
 */
export function suggestedFirstNote(direct: { n: number; label: string }[], done: readonly number[]): string {
  const todo = direct.filter((d) => !done.includes(d.n)).map((d) => d.label);
  return todo.length ? `Suggested first: ${lessonList(todo)}.` : "";
}

// ---- Inline markers in plain text (sort and widget intros) ----

const INLINE = /<!--\s*audience:\s*(teen|adult)\s*-->([\s\S]*?)<!--\s*\/audience\s*-->/g;

export type AudiencePart = { text: string; audience: Audience | null };

/** Splits plain text with inline audience markers into parts (null = shown to everyone). */
export function audienceParts(text: string): AudiencePart[] {
  const parts: AudiencePart[] = [];
  let at = 0;
  for (const m of text.matchAll(INLINE)) {
    if (m.index! > at) parts.push({ text: text.slice(at, m.index), audience: null });
    parts.push({ text: m[2], audience: m[1] as Audience });
    at = m.index! + m[0].length;
  }
  if (at < text.length) parts.push({ text: text.slice(at), audience: null });
  return parts;
}

/** The text one reader sees (tests and plain-text uses). */
export const textFor = (text: string, audience: Audience): string =>
  audienceParts(text)
    .filter((p) => p.audience === null || p.audience === audience)
    .map((p) => p.text)
    .join("");

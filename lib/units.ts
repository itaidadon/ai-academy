// Units come from content/units/*.md, built into units.generated.json by scripts/build-lessons.mjs.
import data from "./units.generated.json";
import type { QuizQuestion } from "./lessons";
import { getAllLessons } from "./lessons";
import type { TesterConfig } from "./projects";

export type Unit = {
  /** Fixed key: lessons ("unit: 3"), saved rewards ("unit:3", "badge:unit-3") and anchors use it. Never shown. */
  unit: number;
  /** The unit number learners see, and the course order (units are always sorted by this). */
  position: number;
  /** The unit's address: /units/<slug> (and /lab/<slug>). */
  slug: string;
  /** The unit badge's name from the unit file, or null (units 1-4 keep their names in lib/rewards.ts). */
  badge: string | null;
  title: string;
  /** Release date (YYYY-MM-DD, Pacific time) if the unit has one. Unreleased units aren't built at all. */
  releaseOn: string | null;
  premium: boolean;
  /** Adults (18+) can open this unit's lessons before the lessons they need (Brief #34). */
  openForAdults: boolean;
  blurb: string;
  /** Units shown as "Suggested first" (nothing is locked by this). */
  suggestedFirst: number[];
  /** Running numbers of this unit's lessons, in order. */
  lessons: number[];
  words: { term: string; meaning: string }[];
  recap: QuizQuestion[];
  /** Summary page sections (HTML). "built" has <span data-built="word"> slots. */
  learned: string;
  built: string;
  next: string;
  /** Scam Rule Tester settings for lessons in this unit (unit 3), or null. */
  tester: TesterConfig | null;
  /** The tester's Done checklist. */
  done: string[];
};

const units = data as unknown as Unit[];

/** Units that have lessons, in course order (by position; the build sorts them). */
export const getUnits = (): Unit[] => units;
/** A unit by its fixed key. */
export const getUnit = (n: number | null | undefined): Unit | undefined => units.find((u) => u.unit === n);
export const getUnitBySlug = (slug: string): Unit | undefined => units.find((u) => u.slug === slug);
/** The number learners see for a unit key ("Unit 3"). */
export const unitNo = (key: number | null | undefined): number | null => getUnit(key)?.position ?? null;
export const unitHref = (key: number) => `/units/${getUnit(key)?.slug ?? key}`;
export const labHref = (key: number) => `/lab/${getUnit(key)?.slug ?? key}`;
/** What the rewards engine needs per unit (key, lessons, badge name, shown number), in course order. */
export const rewardUnits = () => units.map((u) => ({ unit: u.unit, lessons: u.lessons, badge: u.badge, position: u.position }));

/** Where project 1's old address goes: the first lesson of the unit with the Scam Rule Tester. */
export function p1Redirect(): string | null {
  const u = units.find((x) => x.tester);
  const first = u && getAllLessons().find((l) => l.order === u.lessons[0]);
  return first ? `/lessons/${first.slug}` : null;
}

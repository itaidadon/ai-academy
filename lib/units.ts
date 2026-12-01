// Units come from content/units/*.md, built into units.generated.json by scripts/build-lessons.mjs.
import data from "./units.generated.json";
import type { QuizQuestion } from "./lessons";
import { getAllLessons } from "./lessons";
import type { TesterConfig } from "./projects";

export type Unit = {
  unit: number;
  title: string;
  /** Release date (YYYY-MM-DD, Pacific time) if the unit has one. Unreleased units aren't built at all. */
  releaseOn: string | null;
  premium: boolean;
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

/** Units that have lessons, in order. */
export const getUnits = (): Unit[] => units;
export const getUnit = (n: number | null | undefined): Unit | undefined => units.find((u) => u.unit === n);
export const unitHref = (n: number) => `/units/${n}`;

/** Where project 1's old address goes: the first lesson of the unit with the Scam Rule Tester. */
export function p1Redirect(): string | null {
  const u = units.find((x) => x.tester);
  const first = u && getAllLessons().find((l) => l.order === u.lessons[0]);
  return first ? `/lessons/${first.slug}` : null;
}

// The Word vault's words, from content/glossary.md (built by scripts/build-lessons.mjs).
import data from "./glossary.generated.json";

export type VaultWord = {
  /** Address-safe name, used as the page anchor (/vault#machine-learning). */
  id: string;
  term: string;
  /** Running id of the lesson that teaches it (unlocks when that lesson is done). */
  lesson: number;
  /** "Unit.Lesson" label of that lesson, like "2.3". */
  label: string;
  unit: number;
  short: string;
  example: string;
};

const words = data as unknown as VaultWord[];
export const getVaultWords = (): VaultWord[] => words;

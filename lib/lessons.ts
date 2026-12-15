// Lessons come from content/lessons/*.md. They are turned into
// lessons.generated.json at build time by scripts/build-lessons.mjs,
// so the live site never needs to read files (Cloudflare Workers can't).
import data from "./lessons.generated.json";
import type { WidgetData } from "./widgets";

export type LabStep = { title: string; text: string; prompt: string };
export type LabSteps = { needs: string; steps: LabStep[]; beforeYouStart: string[] };

export type TryItBin = { key: string; label: string };
export type TryItItem = { id: string; text: string; answer: string; why: string; icon: string; iconSvg: string };
export type TryIt = { pos: number; title: string; prompt: string; bins: TryItBin[]; items: TryItItem[] };

export type ChoiceOption = { id: string; text: string; correct: boolean; why: string };
export type ChoiceQuestion = { id: string; type: "choice"; question: string; options: ChoiceOption[] };
export type TextQuestion = { id: string; type: "text"; question: string; answers: string[]; explanation: string };
export type QuizQuestion = ChoiceQuestion | TextQuestion;

export type Lesson = {
  slug: string;
  title: string;
  minutes: number;
  /** Running number: the lesson's id for requires, saved progress and order. Not shown. */
  order: number;
  /** Unit number (null only for draft test pages). */
  unit: number | null;
  /** What learners see: "Unit.Lesson", like "3.2" (unit position, then place in the unit; drafts: their running number). */
  label: string;
  /** Place in the whole course (1, 2, ...): units by position, then lessons by order. Drafts have none. */
  seq?: number;
  premium: boolean;
  summary: string;
  /** "Up next" line on this lesson's end sheet, about the next lesson in course order (Brief #35). Empty for drafts. */
  upNext: string;
  /** Optional heading for the "How it breaks" box (spoiler fix). Empty: "How it breaks" with the warning icon and colour. */
  breaksHeading: string;
  /** Drafts are hidden from the home page but their address still works (for QA). */
  draft: boolean;
  /** Lesson numbers to finish first (direct only; see lib/progress.ts for the full chain). */
  requires: number[];
  /** Widgets/sorts placed inside a section by a <!-- widget: ... --> line: id -> section. */
  placed: Record<string, string>;
  tryIt: TryIt | null;
  /** Second sort, shown after "How it breaks". Same shape as tryIt. */
  breaksSort: TryIt | null;
  /** Train & Test, Threshold Slider and Next-Word Picker blocks, in frontmatter order. */
  widgets: WidgetData[];
  quiz: QuizQuestion[];
  /** HTML rendered from the lesson's markdown */
  intro: string;
  coreIdea: string;
  howItBreaks: string;
  /** Optional box after the quiz (frontmatter afterQuiz or "## After the quiz"). */
  afterQuiz: string;
  /** Weekly Project Lab steps (frontmatter labSteps; unit 4). HTML strings allow only <strong> and <code>. */
  labSteps: LabSteps | null;
  goDeeper: string;
};

const lessons = data as unknown as Lesson[];

/** Lessons shown on the home page (drafts left out). */
export function getAllLessons(): Lesson[] {
  return lessons.filter((l) => !l.draft);
}

/** Every lesson, drafts included: each one gets its own page. */
export function getEveryLesson(): Lesson[] {
  return lessons;
}

export function getLesson(slug: string): Lesson | undefined {
  return lessons.find((l) => l.slug === slug);
}

/** Which lessons each lesson needs, by lesson number. */
export function getRequiresMap(): Record<number, number[]> {
  return Object.fromEntries(lessons.map((l) => [l.order, l.requires]));
}

/** Course rank of a lesson number (its seq), for putting lessons in course order. */
export function getRankMap(): Record<number, number> {
  return Object.fromEntries(lessons.map((l) => [l.order, l.seq ?? 1000 + l.order]));
}

/** Label for a running lesson number, like 9 -> "2.1". */
export function labelOf(n: number): string {
  return lessons.find((l) => l.order === n)?.label ?? String(n);
}

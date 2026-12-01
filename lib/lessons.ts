// Lessons come from content/lessons/*.md. They are turned into
// lessons.generated.json at build time by scripts/build-lessons.mjs,
// so the live site never needs to read files (Cloudflare Workers can't).
import data from "./lessons.generated.json";

export type TryItBin = { key: string; label: string };
export type TryItItem = { id: string; text: string; answer: string; why: string };
export type TryIt = { prompt: string; bins: TryItBin[]; items: TryItItem[] };

export type ChoiceOption = { id: string; text: string; correct: boolean; why: string };
export type ChoiceQuestion = { id: string; type: "choice"; question: string; options: ChoiceOption[] };
export type TextQuestion = { id: string; type: "text"; question: string; answers: string[]; explanation: string };
export type QuizQuestion = ChoiceQuestion | TextQuestion;

export type Lesson = {
  slug: string;
  title: string;
  minutes: number;
  order: number;
  summary: string;
  tryIt: TryIt | null;
  quiz: QuizQuestion[];
  /** HTML rendered from the lesson's markdown */
  intro: string;
  coreIdea: string;
  howItBreaks: string;
  goDeeper: string;
};

const lessons = data as Lesson[];

export function getAllLessons(): Lesson[] {
  return lessons;
}

export function getLesson(slug: string): Lesson | undefined {
  return lessons.find((l) => l.slug === slug);
}

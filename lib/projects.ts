// Projects come from content/projects/*.md, turned into projects.generated.json
// at build time by scripts/build-projects.mjs.
import data from "./projects.generated.json";
import type { Label } from "./scam";

export type TesterConfig = {
  rules: { defaultBlockAt: number; minPoints: number; maxPoints: number; maxRules: number; skippedLine: string; outOfRange: string };
  examples: { maxLines: number; maxChars: number; refuseMessage: string };
  learner: { blockAtPercent: number; topClues: number };
  slider: { min: number; max: number; start: number };
  finalTest: { warning: string; runCounterNote: string };
  tryMessages: string[];
  prompts: Record<string, string>;
  sampleReplies: Record<string, { note: string; rules: string; examples: string }>;
  messages: { id: string; set: "train" | "test"; label: Label; text: string }[];
};
export type ProjectSection = { title: string; html: string };
export type ProjectStep = { n: number; title: string; html: string; id: string; minutes: number; sample: string; checklist: number[] };
export type Project = {
  slug: string;
  title: string;
  minutes: number;
  minutesLabel: string;
  premium: boolean;
  draft: boolean;
  order: number;
  summary: string;
  /** Lesson numbers to finish first (direct only). */
  requires: number[];
  done: string[];
  before: ProjectSection[];
  steps: ProjectStep[];
  after: ProjectSection[];
  tester: TesterConfig | null;
};

const projects = data as unknown as Project[];
export const getAllProjects = () => projects.filter((p) => !p.draft);
export const getEveryProject = () => projects;
export const getProject = (slug: string) => projects.find((p) => p.slug === slug);

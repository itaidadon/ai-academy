// Shapes of the three lesson widgets after scripts/widgets.mjs has checked them.
// Authors write the friendlier frontmatter described in README "Widgets".

export type WidgetPlace = "try" | "breaks";

// ---- Train & Test
export type TTFeature = { key: string; label: string; kind: "category" | "scale" | "number"; values: string[]; weight: number };
export type TTCard = {
  id: string;
  name: string;
  emoji: string;
  /** Card art name (content/train-art/<art>.svg) and its checked, inlined markup; "" = use the emoji. */
  art: string;
  artSvg: string;
  /** Approved photo (Brief #25): "/card-photos/<file>.webp", or "" for none. */
  photo: string;
  scene: "none" | "snow" | "grass" | "sky" | "indoor" | "night" | "water" | "sand";
  size: "small" | "medium" | "big";
  clues: Record<string, string | number>;
  answer: string;
  group: string | null;
  note: string;
};
export type TrainTestData = {
  kind: "trainTest";
  id: string;
  place: WidgetPlace;
  title: string;
  prompt: string;
  labels: { key: string; label: string }[];
  features: TTFeature[];
  k: number;
  unsureBelow: number;
  farAway: number;
  showClues: boolean;
  train: TTCard[];
  test: TTCard[];
  fix: { button: string; note: string; cards: TTCard[] } | null;
  /** A second test of the same trained model, on cards it never saw. */
  newTest: { button: string; afterTest: string; cards: TTCard[] } | null;
  afterTest: string;
  afterFix: string;
  onlyIfLabelsMatch: boolean;
  /** Why the results look wrong when the training labels don't match the cards; "" = the generic text. */
  mislabeled: string;
};

// ---- Threshold Slider
export type TSItem = { id: string; text: string; emoji: string; score: number; positive: boolean; count: number; time: string; note: string };
export type ThresholdWords = {
  score: string;
  line: string;
  flagged: string;
  notFlagged: string;
  positive: string;
  negative: string;
  falseAlarm: string;
  falseAlarmOne: string;
  miss: string;
  missOne: string;
};
export type ThresholdData = {
  kind: "thresholdSlider";
  id: string;
  place: WidgetPlace;
  title: string;
  prompt: string;
  view: "messages" | "timeline";
  /** "room": the animated night-light room above the timeline (lesson 1.8); "" for none. */
  scene: "" | "room";
  /** The room's inlined SVG (checked at build), or "". */
  sceneSvg: string;
  flag: "above" | "below";
  min: number;
  max: number;
  step: number;
  start: number;
  /** Line is fixed: no slider, no buttons. */
  locked: boolean;
  lockedNote: string;
  showAccuracy: boolean;
  banner: string;
  words: ThresholdWords;
  items: TSItem[];
};

// ---- Next-Word Picker
export type NWOption = { word: string; p: number };
export type NextWordData = {
  kind: "nextWord";
  id: string;
  place: WidgetPlace;
  title: string;
  prompt: string;
  creativity: boolean;
  /** The chatbot picks (read-only words, "Let the chatbot pick", a tally with Creativity on). Rounds only. */
  autoPick: boolean;
  rounds: { id: string; start: string; options: NWOption[]; truth: string; note: string }[];
  chain: { start: string; steps: NWOption[][]; note: string } | null;
  chat: { id: string; ask: string; answer: string; steps: { said: string; options: NWOption[] }[]; better: string; note: string; /** Replaces "Every step looked likely…" under this question's steps, when set. */ stepsNote: string }[];
  tokens: { id: string; text: string; pieces: string[] }[];
};

// ---- Next-Word Compare
export type CompareSide = { label: string; text: string; answer: string };
export type ComparePair = { id: string; prompt: string; a: CompareSide; b: CompareSide; better: "" | "a" | "b"; votes: { a: number; b: number } | null; reveal: string };
export type CompareData = {
  kind: "nextWordCompare";
  id: string;
  place: WidgetPlace;
  title: string;
  prompt: string;
  mode: "pick" | "vote" | "single";
  after: string;
  pairs: ComparePair[];
  // single mode
  note: string;
  text: string;
  answer: string;
  reveal: string;
  fix: { button: string; text: string; answer: string; reveal: string } | null;
};

// ---- Scam Rule Tester inside a lesson (unit 3). Its settings come from the unit.
export type CatchUp = {
  rulesText: string;
  examplesText: string;
  blockAt: number;
  runTraining: boolean;
  finalRuns: number;
  learned: boolean;
  /** Done checklist boxes ticked (1-based). */
  checklist: number[];
};
export type ScamTesterData = {
  kind: "scamTester";
  id: string;
  place: WidgetPlace;
  /** The tab this lesson opens on and highlights. */
  panel: "messages" | "rules" | "learn" | "try" | "card";
  /** Prompt names that get "Copy prompt" / "Use a sample AI reply" buttons here. */
  steps: string[];
  /** Done checklist items this lesson is about (1-based). */
  checklist: number[];
  catchUp: CatchUp;
};

export type WidgetData = (TrainTestData | ThresholdData | NextWordData | CompareData | ScamTesterData) & { pos: number };

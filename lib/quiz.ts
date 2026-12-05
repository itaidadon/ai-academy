// Answer checking for quizzes. Rules approved by Itai:
// - typed answers ignore capitals, extra spaces, end punctuation and a leading "the", "a" or "an"
// - any answer listed in the lesson file counts as right ("equivalent answers")

/** Makes two typed answers comparable: "  Data. " and "data" become the same. */
export function normalizeAnswer(input: string): string {
  return input
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^["'(]+|[.!?,;:"')]+$/g, "")
    .trim()
    // "the test data", "a token", "an example" count the same as without the little word in front.
    .replace(/^(?:the|a|an) (?=\S)/, "");
}

/** True if what the learner typed matches any accepted answer. */
export function isTextAnswerCorrect(typed: string, accepted: string[]): boolean {
  const t = normalizeAnswer(typed);
  if (!t) return false;
  return accepted.some((a) => normalizeAnswer(a) === t);
}

/**
 * A fresh random order for a question's options (Fisher-Yates). Every option keeps its own
 * text, "correct" flag and "why"; only the order changes. rand is Math.random unless a test passes one.
 */
export function shuffled<T>(items: readonly T[], rand: () => number = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Random card order (Itai, Dec 4: "random shuffling"): sort cards, Train & Test cards and the 1.6 word buttons
 * get a fresh order on every page load that is never the order they're written in (reshuffles if it comes up).
 * One item can't move, so it comes back as is. rand is Math.random unless a test passes one.
 */
export function shuffledNotInOrder<T>(items: readonly T[], rand: () => number = Math.random): T[] {
  if (items.length < 2) return [...items];
  for (let tries = 0; tries < 50; tries++) {
    const out = shuffled(items, rand);
    if (out.some((x, i) => x !== items[i])) return out;
  }
  // Only reached with a broken rand: move the first item to the end.
  return [...items.slice(1), items[0]];
}

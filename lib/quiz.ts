// Answer checking for quizzes. Rules approved by Itai:
// - typed answers ignore capitals, extra spaces and end punctuation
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
    .trim();
}

/** True if what the learner typed matches any accepted answer. */
export function isTextAnswerCorrect(typed: string, accepted: string[]): boolean {
  const t = normalizeAnswer(typed);
  if (!t) return false;
  return accepted.some((a) => normalizeAnswer(a) === t);
}

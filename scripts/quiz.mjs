// Quiz questions (lessons and unit recap checks). Every answer needs a "why".
export function readQuiz(list, file, need, what = "quiz question") {
  return (list ?? []).map((q, i) => {
    const n = i + 1;
    need(q.question, file, `${what} ${n} needs "question"`);
    if (q.type === "text") {
      need(Array.isArray(q.answers) && q.answers.length > 0, file, `${what} ${n} (text) needs "answers"`);
      need(q.explanation, file, `${what} ${n} (text) needs "explanation"`);
      return { id: String(i), type: "text", question: q.question, answers: (q.answers ?? []).map(String), explanation: q.explanation ?? "" };
    }
    need(Array.isArray(q.options) && q.options.some((o) => o.correct), file, `${what} ${n} needs options with at least one "correct: true"`);
    (q.options ?? []).forEach((o, j) => need(o.why, file, `${what} ${n}, option ${j + 1} needs a "why" (every answer shows an explanation)`));
    return { id: String(i), type: "choice", question: q.question, options: (q.options ?? []).map((o, j) => ({ id: String(j), text: o.text, correct: !!o.correct, why: o.why ?? "" })) };
  });
}

// Weekly Project Lab steps (Brief #17, format approved by the Lead): the lesson frontmatter key
// `labSteps` holds { needs?, steps: [{ title, text, prompt? }], beforeYouStart?: [lines] }.
// Text may use **bold** and `code` only; everything else is shown as plain text.

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** Plain text with **bold** and `code` turned into HTML. Nothing else becomes markup. */
export function inlineText(s) {
  return esc(String(s).trim())
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
}

const ALLOWED_TOP = new Set(["needs", "steps", "beforeYouStart"]);
const ALLOWED_STEP = new Set(["title", "text", "prompt"]);

/** Checks and converts one lesson's labSteps. Returns null when the lesson has none. */
export function readLabSteps(v, file, need) {
  if (v === undefined || v === null) return null;
  const where = `${file} (labSteps)`;
  if (!need(typeof v === "object" && !Array.isArray(v), where, 'labSteps must hold "steps" (and optionally "needs" and "beforeYouStart"), see README')) return null;
  for (const k of Object.keys(v)) need(ALLOWED_TOP.has(k), where, `unknown setting "${k}" in labSteps. Use needs, steps or beforeYouStart (see README)`);
  need(v.needs === undefined || (typeof v.needs === "string" && v.needs.trim()), where, '"needs" must be one line of text');
  const steps = Array.isArray(v.steps) ? v.steps : [];
  need(steps.length >= 1 && steps.length <= 8, where, `needs 1 to 8 "steps" (has ${steps.length})`);
  const out = steps.map((s, i) => {
    const at = `${where} step ${i + 1}`;
    if (!need(s && typeof s === "object" && !Array.isArray(s), at, 'each step needs a "title" and a "text"')) return null;
    for (const k of Object.keys(s)) need(ALLOWED_STEP.has(k), at, `unknown setting "${k}". Use title, text or prompt (see README)`);
    need(typeof s.title === "string" && s.title.trim(), at, 'needs a "title"');
    need(typeof s.title !== "string" || s.title.trim().length <= 60, at, `"title" is ${String(s.title).trim().length} characters; keep it to 60`);
    need(typeof s.text === "string" && s.text.trim(), at, 'needs a "text"');
    need(s.prompt === undefined || (typeof s.prompt === "string" && s.prompt.trim()), at, '"prompt" must be text');
    need(s.prompt === undefined || String(s.prompt).trim().length <= 1000, at, '"prompt" is over 1,000 characters');
    return { title: inlineText(s.title ?? ""), text: inlineText(s.text ?? ""), prompt: s.prompt ? String(s.prompt).trim() : "" };
  });
  const safety = v.beforeYouStart === undefined ? [] : Array.isArray(v.beforeYouStart) ? v.beforeYouStart : null;
  need(safety !== null && safety.length <= 6, where, '"beforeYouStart" must be a list of 1 to 6 short lines');
  (safety ?? []).forEach((x, i) => need(typeof x === "string" && x.trim(), where, `beforeYouStart line ${i + 1} must be text`));
  return {
    needs: v.needs ? inlineText(v.needs) : "",
    steps: out.filter(Boolean),
    beforeYouStart: (safety ?? []).filter((x) => typeof x === "string").map(inlineText),
  };
}

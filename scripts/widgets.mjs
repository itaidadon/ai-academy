// Checks and tidies the three lesson widgets written in lesson frontmatter:
//   trainTest:        Train & Test        (lessons 2, 3, 5)
//   thresholdSlider:  Threshold Slider    (lessons 4, 8)
//   nextWord:         Next-Word Picker    (lessons 6, 7, 9)
// Each key can hold one widget or a list of widgets. The README "Widgets" section
// documents every field. Problems are reported in plain English via `need`.

const PLACES = ["try", "breaks"];
const SCENES = ["none", "snow", "grass", "sky", "indoor", "night", "water", "sand"];
const SIZES = ["small", "medium", "big"];

const asList = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);
const str = (v) => (v == null ? "" : String(v));
const num = (v, d) => (Number.isFinite(Number(v)) && v !== "" && v !== null ? Number(v) : d);

/** Pairs like { apple: "Apple" } or [{ key, label }] or ["Apple", "Banana"] become [{ key, label }]. */
function keyLabelList(v) {
  if (!v) return [];
  if (Array.isArray(v))
    return v.map((x) => (typeof x === "object" ? { key: str(x.key ?? x.id ?? x.label), label: str(x.label ?? x.key) } : { key: str(x), label: str(x) }));
  return Object.entries(v).map(([key, label]) => ({ key, label: typeof label === "object" ? str(label.label ?? key) : str(label) }));
}

function place(w, fallback) {
  const p = str(w.place ?? fallback).toLowerCase();
  return p === "breaks" || p === "howitbreaks" || p === "how it breaks" ? "breaks" : PLACES.includes(p) ? p : "try";
}

// ---------------------------------------------------------------- Train & Test
function normFeatures(raw, where, need) {
  return Object.entries(raw ?? {}).map(([key, f]) => {
    if (typeof f === "string" || f == null) return { key, label: f || key, kind: "category", values: [], weight: 1 };
    const values = asList(f.values ?? f.scale).map(str);
    const kind = f.type === "number" ? "number" : values.length ? "scale" : "category";
    const weight = num(f.weight, 1);
    need(weight > 0, where, `clue "${key}" needs a "weight" above 0`);
    return { key, label: str(f.label ?? key), kind, values, weight };
  });
}

function normCard(c, i, ctx) {
  const { where, need, features, labelKeys, what, ids } = ctx;
  const name = str(c.name ?? c.text ?? c.title);
  const tag = `${what} card ${i + 1}${name ? ` ("${name}")` : ""}`;
  need(name, where, `${tag} needs a "name"`);
  const clues = c.clues ?? c.features ?? {};
  const out = {};
  for (const f of features) {
    const v = clues[f.key];
    if (!need(v !== undefined && v !== null && v !== "", where, `${tag} needs a value for clue "${f.key}"`)) continue;
    if (f.kind === "number") {
      need(Number.isFinite(Number(v)), where, `${tag}: clue "${f.key}" must be a number`);
      out[f.key] = Number(v);
    } else {
      if (f.kind === "scale") need(f.values.includes(str(v)), where, `${tag}: clue "${f.key}" is "${v}", which isn't in its values (${f.values.join(", ")})`);
      out[f.key] = str(v);
    }
  }
  for (const k of Object.keys(clues)) need(features.some((f) => f.key === k), where, `${tag} has clue "${k}", which isn't listed under "clues" at the top`);
  const answer = str(c.answer ?? c.label);
  need(labelKeys.includes(answer), where, `${tag} has answer "${answer}", which isn't one of the labels (${labelKeys.join(", ")})`);
  const scene = str(c.scene ?? c.background ?? "none").toLowerCase();
  need(SCENES.includes(scene), where, `${tag}: scene "${scene}" must be one of ${SCENES.join(", ")}`);
  const size = str(c.size ?? "medium").toLowerCase();
  need(SIZES.includes(size), where, `${tag}: size "${size}" must be one of ${SIZES.join(", ")}`);
  let id = str(c.id ?? `${what}-${i + 1}`);
  while (ids.has(id)) id += "x";
  ids.add(id);
  return { id, name, emoji: str(c.emoji ?? c.picture ?? "❓"), scene, size, clues: out, answer, group: c.group ? str(c.group) : null, note: str(c.note ?? c.why) };
}

export function normalizeTrainTest(w, file, n, need) {
  const where = `${file} (trainTest${n})`;
  const labels = keyLabelList(w.labels ?? w.bins);
  need(labels.length >= 2, where, 'needs at least 2 "labels", e.g. apple: "Apple"');
  const features = normFeatures(w.clues ?? w.features, where, need);
  need(features.length >= 1, where, 'needs at least 1 entry under "clues" (what the model can see, e.g. colour, shape)');
  const ids = new Set();
  const ctx = { where, need, features, labelKeys: labels.map((l) => l.key), ids };
  const train = asList(w.train ?? w.cards ?? w.trainCards).map((c, i) => normCard(c, i, { ...ctx, what: "train" }));
  const test = asList(w.test ?? w.tests ?? w.testCards).map((c, i) => normCard(c, i, { ...ctx, what: "test" }));
  need(train.length >= 2, where, 'needs at least 2 "train" cards');
  need(test.length >= 1, where, 'needs at least 1 "test" card');
  let fix = null;
  if (w.fix) {
    const cards = asList(w.fix.cards ?? w.fix.add).map((c, i) => normCard(c, i, { ...ctx, what: "fix" }));
    need(cards.length >= 1, where, 'fix needs at least 1 card under "cards"');
    fix = { button: str(w.fix.button ?? w.fix.label ?? "Fix it"), note: str(w.fix.note ?? w.fix.explain ?? w.fix.why) };
    fix.cards = cards;
  }
  let newTest = null;
  if (w.newTest) {
    const cards = asList(w.newTest.cards ?? w.newTest.test).map((c, i) => normCard(c, i, { ...ctx, what: "newTest" }));
    need(cards.length >= 1, where, 'newTest needs at least 1 card under "cards"');
    newTest = { button: str(w.newTest.button ?? "Test on new cards"), afterTest: str(w.newTest.afterTest ?? w.newTest.note), cards };
  }
  const k = Math.round(num(w.k, 3));
  need(k >= 1, where, '"k" must be 1 or more');
  return {
    kind: "trainTest",
    place: place(w, "try"),
    title: str(w.title),
    prompt: str(w.prompt),
    labels,
    features,
    k,
    unsureBelow: num(w.unsureBelow, 0.75),
    farAway: num(w.farAway, 0.25),
    showClues: w.showClues !== false && w.showClues !== "false",
    train,
    test,
    fix,
    newTest,
    afterTest: str(w.afterTest ?? w.note),
    afterFix: str(w.afterFix),
    // afterTest/afterFix only show when every training card has the expected label (default on).
    onlyIfLabelsMatch: w.onlyIfLabelsMatch !== false && w.onlyIfLabelsMatch !== "false",
  };
}

// ------------------------------------------------------------ Threshold Slider
const MESSAGE_WORDS = {
  score: "Spam score",
  line: "Block messages scoring at least",
  flagged: "Blocked",
  notFlagged: "Inbox",
  positive: "Scam",
  negative: "Real",
  falseAlarm: "Real messages blocked",
  falseAlarmOne: "Real message blocked",
  miss: "Scams that got through",
  missOne: "Scam that got through",
};
const TIMELINE_WORDS = {
  score: "Light reading",
  line: "Turn the light on below",
  flagged: "Light on",
  notFlagged: "Light off",
  positive: "Dark",
  negative: "Light enough",
  falseAlarm: "On when not needed",
  falseAlarmOne: "On when not needed",
  miss: "Off when it was dark",
  missOne: "Off when it was dark",
};

/** Defaults + the lesson's own wording. If a lesson changes a plural (miss) but not its
 *  singular (missOne), the singular follows the lesson's plural rather than the default. */
function wordsFor(view, own) {
  const base = view === "timeline" ? TIMELINE_WORDS : MESSAGE_WORDS;
  const mine = Object.fromEntries(Object.entries(own).map(([k, v]) => [k, str(v)]));
  const out = { ...base, ...mine };
  if (mine.miss && !mine.missOne) out.missOne = mine.miss;
  if (mine.falseAlarm && !mine.falseAlarmOne) out.falseAlarmOne = mine.falseAlarm;
  return out;
}

export function normalizeThreshold(w, file, n, need) {
  const where = `${file} (thresholdSlider${n})`;
  const view = str(w.view ?? w.mode ?? "messages").toLowerCase() === "timeline" ? "timeline" : "messages";
  const flag = str(w.flag ?? w.flagWhen ?? (view === "timeline" ? "below" : "above")).toLowerCase() === "below" ? "below" : "above";
  const min = num(w.min, 0);
  const max = num(w.max, 100);
  need(max > min, where, '"max" must be bigger than "min"');
  const items = asList(w.items ?? w.messages ?? w.readings).map((it, i) => {
    const text = str(it.text ?? it.message ?? it.name);
    const tag = `item ${i + 1}${text ? ` ("${text}")` : ""}`;
    need(view === "timeline" || text, where, `${tag} needs "text"`);
    const score = Number(it.score ?? it.reading);
    need(Number.isFinite(score), where, `${tag} needs a "score" (a number)`);
    need(score >= min && score <= max, where, `${tag}: score ${score} is outside ${min}–${max}`);
    const pos = it.positive ?? it.spam ?? it.scam ?? it.dark ?? it.shouldFlag;
    need(typeof pos === "boolean", where, `${tag} needs "positive: true" or "positive: false" (is it really a scam / really dark?)`);
    const count = Math.round(num(it.count, 1));
    need(count >= 1, where, `${tag}: "count" must be 1 or more`);
    return { id: String(i), text, emoji: str(it.emoji), score, positive: !!pos, count, time: str(it.time), note: str(it.note ?? it.event) };
  });
  need(items.length >= 1, where, 'needs "items"');
  const start = num(w.start, Math.round((min + max) / 2));
  // locked: the line is fixed (e.g. a filter that never blocks). A locked line may sit outside
  // min–max, e.g. start: 101 with max: 100 means "blocks nothing, not even a score of 100".
  const locked = w.locked === true || w.locked === "true";
  if (!locked) need(start >= min && start <= max, where, `"start" (${start}) must be between ${min} and ${max}, unless the slider is "locked: true"`);
  return {
    kind: "thresholdSlider",
    place: place(w, "try"),
    title: str(w.title),
    prompt: str(w.prompt),
    view,
    flag,
    min,
    max,
    step: num(w.step, 1),
    start,
    locked,
    lockedNote: str(w.lockedNote),
    showAccuracy: w.showAccuracy !== false && w.showAccuracy !== "false",
    banner: str(w.banner),
    words: wordsFor(view, w.words ?? w.labels ?? {}),
    items,
  };
}

// ------------------------------------------------------------ Next-Word Picker
function normOptions(raw, where, tag, need) {
  let list = [];
  if (Array.isArray(raw)) list = raw.map((o) => (typeof o === "object" ? { word: str(o.word ?? o.text), p: Number(o.p ?? o.percent ?? o.score) } : { word: str(o), p: NaN }));
  else if (raw && typeof raw === "object") list = Object.entries(raw).map(([word, p]) => ({ word, p: Number(p) }));
  need(list.length >= 2, where, `${tag} needs at least 2 "options"`);
  list.forEach((o, i) => {
    need(o.word, where, `${tag}, option ${i + 1} needs a "word"`);
    need(Number.isFinite(o.p) && o.p > 0, where, `${tag}, option "${o.word}" needs "p" (how likely, a number above 0)`);
  });
  const total = list.reduce((s, o) => s + (Number.isFinite(o.p) ? o.p : 0), 0) || 1;
  return list.map((o) => ({ word: o.word, p: Math.round(((Number.isFinite(o.p) ? o.p : 0) / total) * 1000) / 10 }));
}

/** Rough token split used only when the lesson does not list the pieces itself:
 *  words up to 8 letters stay whole (with their leading space), longer words split
 *  into chunks of about 5 letters, and each punctuation mark is its own token. */
function autoPieces(text) {
  const out = [];
  for (const m of text.match(/\s*[A-Za-z]+|\s*\d+|\s*[^\sA-Za-z\d]|\s+$/g) ?? [text]) {
    const word = m.trimStart();
    if (!/^[A-Za-z]{9,}$/.test(word)) { out.push(m); continue; }
    const lead = m.slice(0, m.length - word.length);
    for (let i = 0; i < word.length; i += 5) out.push((i === 0 ? lead : "") + word.slice(i, i + 5));
  }
  return out.sort((x, y) => x.pos - y.pos);
}

export function normalizeNextWord(w, file, n, need) {
  const where = `${file} (nextWord${n})`;
  const rounds = asList(w.rounds ?? w.sentences).map((r, i) => {
    const tag = `round ${i + 1}`;
    need(r.start ?? r.text, where, `${tag} needs "start" (the beginning of the sentence)`);
    return { id: String(i), start: str(r.start ?? r.text), options: normOptions(r.options, where, tag, need), truth: str(r.truth ?? r.true), note: str(r.note ?? r.why) };
  });
  let chain = null;
  if (w.chain) {
    const steps = asList(w.chain.steps).map((s, i) => normOptions(s.options ?? s, where, `chain step ${i + 1}`, need));
    need(w.chain.start, where, 'chain needs "start"');
    need(steps.length >= 1, where, 'chain needs at least 1 entry under "steps"');
    chain = { start: str(w.chain.start), steps, note: str(w.chain.note) };
  }
  const chat = asList(w.chat?.questions ?? w.chat).map((q, i) => {
    const tag = `chat question ${i + 1}`;
    need(q.ask ?? q.question, where, `${tag} needs "ask"`);
    need(q.answer, where, `${tag} needs "answer"`);
    const steps = asList(q.steps).map((s, j) => ({ said: str(s.said ?? s.after ?? s.start), options: normOptions(s.options, where, `${tag}, step ${j + 1}`, need) }));
    return { id: String(i), ask: str(q.ask ?? q.question), answer: str(q.answer), steps, better: str(q.better ?? q.betterAnswer), note: str(q.note) };
  });
  const tokens = asList(w.tokens).map((t, i) => {
    const text = str(typeof t === "string" ? t : t.text);
    need(text, where, `tokens example ${i + 1} needs "text"`);
    const pieces = typeof t === "object" && Array.isArray(t.pieces) ? t.pieces.map(str) : autoPieces(text);
    if (typeof t === "object" && Array.isArray(t.pieces))
      need(pieces.join("") === text, where, `tokens example ${i + 1}: the "pieces" joined together must spell the "text" exactly (spaces included)`);
    return { id: String(i), text, pieces };
  });
  need(rounds.length || chain || chat.length || tokens.length, where, 'needs at least one of "rounds", "chain", "chat" or "tokens"');
  return {
    kind: "nextWord",
    place: place(w, "try"),
    title: str(w.title),
    prompt: str(w.prompt),
    creativity: w.creativity === true || w.creativity === "true",
    rounds,
    chain,
    chat,
    tokens,
  };
}

// ------------------------------------------------------ Next-Word Compare
const SIDES = ["a", "b"];
export function normalizeCompare(w, file, n, need) {
  const where = `${file} (nextWordCompare${n})`;
  const mode = str(w.mode ?? "pick").toLowerCase();
  need(["pick", "vote", "single"].includes(mode), where, `"mode" must be pick, vote or single (it is "${mode}")`);
  const base = { kind: "nextWordCompare", place: place(w, "try"), title: str(w.title), prompt: str(w.prompt), mode, after: str(w.after) };
  if (mode === "single") {
    need(w.text, where, 'single mode needs "text" (the prompt the learner sends)');
    need(w.answer, where, 'single mode needs "answer"');
    let fix = null;
    if (w.fix) {
      need(w.fix.text, where, 'fix needs "text" (the better prompt)');
      need(w.fix.answer, where, 'fix needs "answer"');
      fix = { button: str(w.fix.button ?? "Fix it"), text: str(w.fix.text), answer: str(w.fix.answer), reveal: str(w.fix.reveal) };
    }
    return { ...base, pairs: [], note: str(w.note), text: str(w.text), answer: str(w.answer), reveal: str(w.reveal), fix };
  }
  const pairs = asList(w.pairs).map((p, i) => {
    const tag = `pair ${i + 1}`;
    const side = (k) => {
      const x = p[k] ?? {};
      need(x.label, where, `${tag}, ${k} needs a "label"`);
      need(x.answer, where, `${tag}, ${k} needs an "answer"`);
      if (mode === "pick") need(x.text, where, `${tag}, ${k} needs "text" (the prompt the learner can pick)`);
      return { label: str(x.label), text: str(x.text), answer: str(x.answer) };
    };
    const better = p.better == null ? "" : str(p.better).toLowerCase();
    if (mode === "pick") need(SIDES.includes(better), where, `${tag} needs "better: a" or "better: b"`);
    else need(!better || SIDES.includes(better), where, `${tag}: "better" must be a or b`);
    let votes = null;
    if (p.votes) {
      const a = Number(p.votes.a);
      const b = Number(p.votes.b);
      need(Number.isFinite(a) && Number.isFinite(b) && a >= 0 && b >= 0 && a + b > 0, where, `${tag}: "votes" needs numbers for a and b`);
      votes = { a: Math.round((a / (a + b)) * 100), b: 100 - Math.round((a / (a + b)) * 100) };
    }
    if (mode === "vote") need(votes, where, `${tag} needs "votes: { a: 60, b: 40 }" in vote mode`);
    need(p.reveal, where, `${tag} needs "reveal" (the explanation shown after the tap)`);
    return { id: String(i), prompt: str(p.prompt), a: side("a"), b: side("b"), better, votes, reveal: str(p.reveal) };
  });
  need(pairs.length >= 1, where, `${mode} mode needs at least 1 entry under "pairs"`);
  return { ...base, pairs, note: "", text: "", answer: "", reveal: "", fix: null };
}

const WIDGETS = [
  ["trainTest", normalizeTrainTest],
  ["thresholdSlider", normalizeThreshold],
  ["nextWord", normalizeNextWord],
  ["nextWordCompare", normalizeCompare],
];
const ALIASES = { trainAndTest: "trainTest", threshold: "thresholdSlider", nextWordPicker: "nextWord", compare: "nextWordCompare" };

export const keyPos = (data, key) => Math.max(0, Object.keys(data).indexOf(key));

/** Reads every widget in a lesson's frontmatter. Returns them in a stable order with ids. */
export function readWidgets(data, file, need) {
  const out = [];
  for (const [alias, real] of Object.entries(ALIASES)) if (data[alias] && !data[real]) data[real] = data[alias];
  for (const [key, fn] of WIDGETS) {
    const list = asList(data[key]);
    list.forEach((w, i) => {
      if (!w || typeof w !== "object") return need(false, file, `"${key}" must be a block of settings, not "${w}"`);
      const widget = fn(w, file, list.length > 1 ? ` #${i + 1}` : "", need);
      // pos = where the key sits in the frontmatter, so blocks show in the order they were written.
      out.push({ ...widget, id: `${key}-${i + 1}`, pos: keyPos(data, key) * 100 + i });
    });
  }
  return out.sort((x, y) => x.pos - y.pos);
}

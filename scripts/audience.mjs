// Audience blocks in lessons (Brief #34). The Writer marks text that only one group should see:
//
//   Block (each marker on its own line; can hold paragraphs, lists, pictures):
//     <!-- audience: teen -->
//     Text for 13 to 17 (and anyone whose age isn't set).
//     <!-- /audience -->
//
//   Inline (inside one line, closed on the same line):
//     Think of a <!-- audience: teen -->school test<!-- /audience --><!-- audience: adult -->job interview<!-- /audience -->.
//
// Blocks become <div data-audience="teen|adult">, inline ones <span data-audience="...">. The page shows
// one group's text and hides the other's before the first paint (lib/audience.ts, app/globals.css).
// Mistakes stop the build with a plain message.

const OPEN_LINE = /^\s*<!--\s*audience:\s*([A-Za-z]+)\s*-->\s*$/;
const CLOSE_LINE = /^\s*<!--\s*\/\s*audience\s*-->\s*$/;
const ANY = /<!--\s*\/?\s*audience\b[^>]*?-->|<!--\s*\/?\s*audience/gi;
const OPEN = /^<!--\s*audience:\s*([A-Za-z]+)\s*-->$/i;
const CLOSE = /^<!--\s*\/\s*audience\s*-->$/i;
export const AUDIENCES = ["teen", "adult"];
const HOW = "Use <!-- audience: teen --> or <!-- audience: adult -->, then <!-- /audience --> to end it";

export const hasAudience = (s) => /<!--\s*\/?\s*audience/i.test(String(s));

/**
 * Inline markers in one line. Returns the parts: { text, audience|null }, or null after reporting a
 * problem (unknown group, not closed, closed twice, nested).
 */
export function inlineParts(line, where, need) {
  const parts = [];
  let at = 0;
  let open = null;
  let buf = "";
  for (const m of String(line).matchAll(ANY)) {
    buf += line.slice(at, m.index);
    at = m.index + m[0].length;
    const tag = m[0];
    const o = tag.match(OPEN);
    if (o) {
      const who = o[1].toLowerCase();
      if (!need(AUDIENCES.includes(who), where, `"${tag}": the group must be teen or adult`)) return null;
      if (!need(!open, where, `"${tag}" starts inside another audience part. Close the first one with <!-- /audience --> before starting the next`)) return null;
      if (buf) parts.push({ text: buf, audience: null });
      buf = "";
      open = who;
    } else if (CLOSE.test(tag)) {
      if (!need(open, where, `"${tag}" ends an audience part that was never started. ${HOW}`)) return null;
      parts.push({ text: buf, audience: open });
      buf = "";
      open = null;
    } else {
      need(false, where, `"${tag}" looks like an audience marker but isn't written right. ${HOW}`);
      return null;
    }
  }
  buf += String(line).slice(at);
  if (!need(!open, where, `an inline <!-- audience: ${open} --> isn't closed on the same line. Add <!-- /audience -->, or put the markers on their own lines for a whole block`)) return null;
  if (buf) parts.push({ text: buf, audience: null });
  return parts;
}

/** One markdown line: inline markers become <span data-audience="...">. */
export function inlineHtml(line, where, need) {
  if (!hasAudience(line)) return line;
  const parts = inlineParts(line, where, need);
  if (!parts) return "";
  return parts.map((p) => (p.audience ? `<span data-audience="${p.audience}">${p.text}</span>` : p.text)).join("");
}

/**
 * Line by line, for lesson bodies. Returns { kind: "open"|"close"|"line", html } so the caller can
 * also stop a block from crossing a section heading or holding a widget.
 * state: { open: null | "teen" | "adult", line: string } (kept between calls).
 */
export function audienceLine(line, state, where, need) {
  const o = line.match(OPEN_LINE);
  if (o) {
    const who = o[1].toLowerCase();
    if (!need(AUDIENCES.includes(who), where, `"${line.trim()}": the group must be teen or adult`)) return { kind: "skip", html: "" };
    if (!need(!state.open, where, `"${line.trim()}" starts inside another audience block (started at "${state.line}"). Close it first with <!-- /audience -->`)) return { kind: "skip", html: "" };
    state.open = who;
    state.line = line.trim();
    // A blank line after the <div> lets the markdown inside it work as usual.
    return { kind: "open", html: `\n<div data-audience="${who}">\n\n` };
  }
  if (CLOSE_LINE.test(line)) {
    if (!need(state.open, where, `"${line.trim()}" ends an audience block that was never started. ${HOW}`)) return { kind: "skip", html: "" };
    state.open = null;
    return { kind: "close", html: "\n\n</div>\n\n" };
  }
  return { kind: "line", html: inlineHtml(line, where, need) };
}

/**
 * After markdown: a list item that holds nothing but one inline audience part becomes that audience's
 * item, so the other group sees no empty bullet: <li><span data-audience="adult">x</span></li>
 * -> <li data-audience="adult">x</li>.
 */
export function liftListItems(html) {
  return String(html).replace(/<li>\s*<span data-audience="(teen|adult)">((?:(?!<\/?span[\s>])[\s\S])*)<\/span>\s*<\/li>/g, '<li data-audience="$1">$2</li>');
}

/** Markdown to HTML with audience markers (project pages, unit summary pages, afterQuiz). */
export function audienceHtml(md, where, need, parse) {
  const t = String(md).trim();
  return t ? liftListItems(parse(audienceMarkdown(t, where, need))) : "";
}

/** A whole markdown text with no sections (e.g. frontmatter "afterQuiz"). */
export function audienceMarkdown(md, where, need) {
  const state = { open: null, line: "" };
  const out = String(md)
    .split("\n")
    .map((l) => audienceLine(l, state, where, need).html)
    .join("\n");
  need(!state.open, where, `"${state.line}" is never closed. Add a <!-- /audience --> line after the text`);
  return out;
}

/** Plain text (sort and widget intros): only inline markers, checked. The page splits them (lib/audience.ts). */
export function checkPlain(text, where, need) {
  if (!hasAudience(text)) return;
  inlineParts(String(text).replace(/\n/g, " "), where, need);
}

/**
 * Frontmatter fields whose text may hold inline audience markers. Anything else with a marker stops
 * the build, because the page would show the marker as text.
 */
const WIDGET_KEYS = "tryIt breaksSort trainTest thresholdSlider nextWord nextWordCompare trainAndTest threshold nextWordPicker compare";
const PLAIN_FIELD = new RegExp(`^(${WIDGET_KEYS.split(" ").join("|")})(\\.\\d+)?\\.prompt$`);
export const MARKDOWN_FIELD = /^afterQuiz$/;

/** Walks a lesson's frontmatter: markers only where they work. */
export function checkFrontmatter(data, file, need) {
  const walk = (v, at) => {
    if (typeof v === "string") {
      if (!hasAudience(v)) return;
      if (PLAIN_FIELD.test(at)) return checkPlain(v, `${file} (${at})`, need);
      if (MARKDOWN_FIELD.test(at)) return; // checked where it's built
      need(false, file, `"${at}" has an audience marker, but it only works in the lesson text, in afterQuiz and in sort and widget "prompt"s`);
    } else if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${at}.${i}`));
    else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) walk(x, at ? `${at}.${k}` : k);
  };
  walk(data, "");
}

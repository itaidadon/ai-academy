// Inline SVG art from our own folders (Train & Test card art, sort-card icons). Checked at build time:
// a plain file name, the file exists, and nothing that could run code or load from outside.
import fs from "node:fs";
import path from "node:path";

const NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Reads <dir>/<name>.svg and returns its markup (no XML header or comments), or "" after reporting a problem. */
export function loadSvg(dir, name, where, need, what = "art") {
  if (!need(NAME.test(name), where, `${what} "${name}" must be a plain name like "green-apple" (lowercase letters, numbers and dashes)`)) return "";
  const file = path.join(dir, `${name}.svg`);
  if (!need(fs.existsSync(file), where, `${what} "${name}" isn't in ${path.relative(process.cwd(), dir)}/ (no ${name}.svg)`)) return "";
  let svg = fs.readFileSync(file, "utf8").replace(/<\?xml[^>]*\?>/g, "").replace(/<!--[\s\S]*?-->/g, "").trim();
  const unsafe = /<script|\son[a-z]+\s*=|<foreignObject|javascript:|(?:xlink:)?href\s*=\s*["'](?:https?:)?\/\//i.test(svg);
  if (!need(!unsafe, where, `${what} "${name}": the SVG has scripts, event handlers or outside links; remove them`)) return "";
  if (!need(/^<svg[\s>]/i.test(svg), where, `${what} "${name}": the file doesn't start with <svg`)) return "";
  // Decorative inside the card (the card's name says what it is).
  svg = svg.replace(/^<svg/i, '<svg aria-hidden="true" focusable="false"');
  return svg;
}

/**
 * A lesson diagram (content/diagrams/<name>.svg), inlined so it follows the app's Dark/Light switch.
 * Unlike card art it keeps its own role="img", <title> and <desc> (it carries meaning). Same safety
 * checks, plus: its <style> may only point inside itself (url(#id)), never @import or outside files.
 */
export function loadDiagram(dir, name, where, need) {
  const svg = loadSvg(dir, name, where, need, "diagram");
  if (!svg) return "";
  const bad = /@import|url\(\s*["']?(?!#)/i.test(svg);
  if (!need(!bad, where, `diagram "${name}": the SVG loads something from outside (@import or url(...)); keep everything inside the file`)) return "";
  need(/<title[\s>]/.test(svg) && /role="img"/.test(svg), where, `diagram "${name}" needs role="img" and a <title> (its alt text)`);
  return svg.replace('<svg aria-hidden="true" focusable="false"', '<svg focusable="false"');
}

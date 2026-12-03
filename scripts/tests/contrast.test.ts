// WCAG AA contrast for the shipped colour tokens, in both themes.
// Text pairs need 4.5:1; borders, focus ring and other non-text marks need 3:1.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const css = readFileSync(new URL("../../styles/brand-tokens.css", import.meta.url), "utf8");

function block(startMarker: string): Record<string, string> {
  const i = css.indexOf(startMarker);
  assert.ok(i >= 0, `missing block ${startMarker}`);
  const body = css.slice(i + startMarker.length, css.indexOf("}", i));
  const out: Record<string, string> = {};
  for (const m of body.matchAll(/--([\w-]+):\s*(#[0-9A-Fa-f]{6})\s*;/g)) out[m[1]] = m[2];
  return out;
}

const themes = {
  dark: block(":root {"),
  light: block(':root[data-theme="light"] {'),
  lightByDevice: block(':root:not([data-theme="dark"]) {'),
};
assert.deepEqual(themes.light, themes.lightByDevice, "light-by-device and data-theme=light must match");

function lum(hex: string): number {
  const c = [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function ratio(a: string, b: string): number {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

const surfaces = ["background", "card", "muted", "surface-raised"];
const text: [string, string[]][] = [
  ["foreground", surfaces],
  ["muted-foreground", surfaces],
  ["primary", ["background", "card"]],
  ["primary-foreground", ["primary"]],
  ["success-foreground", ["success"]],
  ["retry-foreground", ["retry"]],
  ["progress-foreground", ["progress"]],
  ["secondary-foreground", ["secondary"]],
  // Numbers and picked words in widgets (tester "Block at", slider, next word) sit on muted / sunken boxes.
  ["brand-ink", ["background", "card", "brand-soft", "surface-sunken", "muted", "progress-soft", "surface-raised"]],
  ["foreground", ["brand-soft", "success-soft", "retry-soft", "progress-soft", "streak-soft", "surface-sunken"]],
  ["muted-foreground", ["streak-soft", "surface-sunken"]],
  ["xp", ["xp-soft", "card", "streak-soft"]],
  ["streak", ["streak-soft"]],
  ["gold", ["progress-soft", "card"]],
  ["success", ["success-soft", "card"]],
  ["retry", ["retry-soft", "card"]],
  ["ink-faint", ["surface-sunken"]],
  ["on-gold", ["highlight", "gold-fill"]],
  // Safety stop (4.2 agent diagram): its words on its fill, and ink on the fill.
  ["dg-stop", ["dg-stop-soft", "card", "background"]],
  ["foreground", ["dg-stop-soft"]],
];
const marks: [string, string[]][] = [
  ["line-strong", surfaces],
  ["ring", ["background", "card"]],
  ["success", ["background", "card"]],
  ["retry", ["background", "card"]],
  ["gold", ["background", "card"]],
  ["line-strong", ["brand-soft"]],
  ["dg-stop", ["dg-stop-soft"]],
];

let checks = 0;
for (const [name, t] of Object.entries(themes)) {
  if (name === "lightByDevice") continue;
  for (const [pairs, min] of [[text, 4.5], [marks, 3]] as const) {
    for (const [fg, bgs] of pairs) {
      for (const bg of bgs) {
        assert.ok(t[fg] && t[bg], `${name}: missing --${fg} or --${bg}`);
        const r = ratio(t[fg], t[bg]);
        assert.ok(r >= min, `${name}: --${fg} on --${bg} is ${r.toFixed(2)}:1, needs ${min}:1`);
        checks++;
      }
    }
  }
}
console.log(`contrast: ${checks} pairs pass WCAG AA in dark and light`);

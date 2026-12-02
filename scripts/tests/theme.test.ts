// Theme pick: one key under the app's prefix, applied before paint, wiped by "Clear my progress".
// Run: node --experimental-strip-types scripts/tests/theme.test.ts
import { THEME_KEY, isTheme, themeScript } from "../../lib/theme.ts";
import { APP_PREFIX, clearAppData } from "../../lib/age-gate.ts";

let fails = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fails++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : ` (got ${JSON.stringify(got)}, want ${JSON.stringify(want)})`}`);
};

eq("key name", THEME_KEY, "ai-academy:theme:v1");
eq("key is under the app prefix (so Clear and under-13 wipe it)", THEME_KEY.startsWith(APP_PREFIX), true);
eq("only dark and light are themes", ["dark", "light", "auto", "", null, 1].map(isTheme), [true, true, false, false, false, false]);

// Run the head script against a fake page.
function run(saved: string | null, throws = false) {
  const html = { dataset: {} as Record<string, string> };
  const localStorage = { getItem: (k: string) => { if (throws) throw new Error("blocked"); return k === THEME_KEY ? saved : null; } };
  new Function("localStorage", "document", themeScript)(localStorage, { documentElement: html });
  return html.dataset.theme ?? null;
}
eq("no pick: follow the device (no data-theme)", run(null), null);
eq("saved light: data-theme=light before paint", run("light"), "light");
eq("saved dark: data-theme=dark", run("dark"), "dark");
eq("junk value ignored", run("purple"), null);
eq("blocked storage: no error, follow the device", run(null, true), null);

// Clear my progress removes the pick along with everything else.
const store = new Map<string, string>([[THEME_KEY, "light"], ["ai-academy:lessons-done:v1", "[1]"], ["other-site", "x"]]);
const s = { get length() { return store.size; }, key: (i: number) => [...store.keys()][i] ?? null, getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };
clearAppData(s);
eq("Clear wipes the theme pick, leaves other sites' data", [store.has(THEME_KEY), store.has("other-site")], [false, true]);

console.log(fails ? `\n${fails} failed` : "\nAll theme tests passed");
process.exit(fails ? 1 : 0);

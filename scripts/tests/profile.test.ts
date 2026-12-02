// Me page keys (Brief #21): nickname/avatar and reduce motion. Under the app prefix, so Clear and the
// under-13 answer remove them; motion is applied before paint by a head script.
// Run: node --experimental-strip-types scripts/tests/profile.test.ts
import { AVATARS, MOTION_KEY, PROFILE_KEY, cleanNickname, motionScript, readProfile } from "../../lib/profile.ts";
import { APP_PREFIX, clearAppData } from "../../lib/age-gate.ts";

let fails = 0;
const eq = (name: string, got: unknown, want: unknown) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fails++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : ` (got ${JSON.stringify(got)}, want ${JSON.stringify(want)})`}`);
};

eq("key names", [PROFILE_KEY, MOTION_KEY], ["ai-academy:profile:v1", "ai-academy:motion:v1"]);
eq("both keys under the app prefix", [PROFILE_KEY, MOTION_KEY].every((k) => k.startsWith(APP_PREFIX)), true);
eq("8 avatars in the design's order", AVATARS, ["robot", "rocket", "owl", "planet", "cube", "leaf", "bolt", "wave"]);

eq("nickname trimmed, spaces squashed", cleanNickname("  Nova   Star "), "Nova Star");
eq("nickname: letters in any language and numbers", [cleanNickname("Zoë"), cleanNickname("נועה"), cleanNickname("R2D2")], ["Zoë", "נועה", "R2D2"]);
eq("nickname: 20 is fine, 21 is too long", [cleanNickname("a".repeat(20)), cleanNickname("a".repeat(21))], ["a".repeat(20), null]);
eq("nickname: blank, symbols, links and emails refused", ["", "   ", "<b>", "a@b.com", "x.com", "hi!", 5].map(cleanNickname), [null, null, null, null, null, null, null]);

eq("profile: none saved", readProfile(null), {});
eq("profile: good one read back", readProfile('{"nickname":"Nova","avatar":"owl"}'), { nickname: "Nova", avatar: "owl" });
eq("profile: odd fields dropped one by one", readProfile('{"nickname":"<script>","avatar":"owl","email":"x"}'), { avatar: "owl" });
eq("profile: unknown avatar dropped", readProfile('{"nickname":"Nova","avatar":"cat"}'), { nickname: "Nova" });
eq("profile: broken JSON", readProfile("{oops"), {});

function run(saved: string | null, throws = false) {
  const html = { dataset: {} as Record<string, string> };
  const localStorage = { getItem: (k: string) => { if (throws) throw new Error("blocked"); return k === MOTION_KEY ? saved : null; } };
  new Function("localStorage", "document", motionScript)(localStorage, { documentElement: html });
  return html.dataset.motion ?? null;
}
eq("motion: nothing saved follows the device", run(null), null);
eq("motion: saved reduce sets data-motion before paint", run("reduce"), "reduce");
eq("motion: junk value ignored", run("on"), null);
eq("motion: blocked storage, no error", run(null, true), null);

const store = new Map<string, string>([[PROFILE_KEY, '{"nickname":"Nova"}'], [MOTION_KEY, "reduce"], ["other-site", "x"]]);
const s = { get length() { return store.size; }, key: (i: number) => [...store.keys()][i] ?? null, getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };
clearAppData(s);
eq("Clear wipes profile and motion, leaves other sites' data", [store.has(PROFILE_KEY), store.has(MOTION_KEY), store.has("other-site")], [false, false, true]);

console.log(fails ? `\n${fails} failed` : "\nAll profile tests passed");
process.exit(fails ? 1 : 0);

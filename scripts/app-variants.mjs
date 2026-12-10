// Brief #36 fix round (QA #36 M1 + M3): the iPhone app's versions of 4 shared client components.
//
// Why: the website's scripts must stay exactly as they were (no app code, no @capacitor/*), but these 4 components
// need app words (the Writer's app-copy-fixes.md) or an app-only section. So the website keeps the files as they
// are, and the app build uses a copy made from each file plus the small changes listed here.
//
// How: `npm run build:app` (scripts/build-app.mjs) calls writeVariants() before `next build`. Each change must match
// the file exactly once, or the app build stops with an error (so a later edit to the file can't slip by). The
// copies are written next to the originals as <name>.app-variant.tsx (git-ignored) and removed after the build.
// next.config.ts points the app build's imports of each file at its copy (appAliases()).
// The new words themselves are in lib/app-strings.ts (APP_PAGE_TEXT). Checked by scripts/tests/reminders.test.ts.
import fs from "node:fs";
import path from "node:path";

const imports = (...fns) => `import { ${fns.join(", ")} } from "@/components/native/app-text";\nimport { APP_PAGE_TEXT as T } from "@/lib/app-strings";\n`;
const T_IMPORTS = imports("appText");

export const VARIANTS = [
  {
    file: "components/me/me-page.tsx",
    changes: [
      {
        find: `import { ClearDeviceButton } from "@/components/age/clear-device-button";\n`,
        replace: `import { ClearDeviceButton } from "@/components/age/clear-device-button";\nimport { RemindersSection } from "@/components/native/reminders-section";\n${imports("appAfter", "appText")}`,
      },
      {
        // The "Lesson reminders" switch (the app's settings), after Appearance.
        find: `            <MotionSwitch />\n          </section>\n`,
        replace: `            <MotionSwitch />\n          </section>\n\n          {/* iPhone app only: the "Lesson reminders" switch. Renders nothing outside the app. */}\n          <RemindersSection card={card} h2={h2} />\n`,
      },
      // Writer §4b
      {
        find: `<li>Theme, motion and unit list choices</li>`,
        replace: `{appAfter(<li>Theme, motion and unit list choices</li>, <li>{T.meListReminders}</li>)}`,
      },
      { find: `>Nothing is sent to us. Another device starts fresh.<`, replace: `>{appText(T.meSentNote.web, T.meSentNote.app)}<` },
      { find: `>Asks first. It removes everything in the list above from this device.<`, replace: `>{appText(T.meClearNote.web, T.meClearNote.app)}<` },
    ],
  },
  {
    // Writer §4c
    file: "components/age/clear-device-button.tsx",
    changes: [
      { find: `import { Button } from "@/components/ui/button";\n`, replace: `import { Button } from "@/components/ui/button";\n${T_IMPORTS}` },
      {
        find: `Done. Your finished lessons, project work, XP, badges, streak, nickname, avatar, extras and title, theme, motion and unit list choices, and age choice are cleared from this device.`,
        replace: `{appText(T.clearDone.web, T.clearDone.app)}`,
      },
      {
        find: `Clear everything on this device? Your finished lessons, project work, XP, badges, streak, nickname, avatar, extras and title, theme, motion and unit list choices, and age choice will be gone. This can&apos;t be undone.`,
        replace: `{appText(T.clearConfirm.web, T.clearConfirm.app)}`,
      },
    ],
  },
  {
    // Writer §3: the visible label says "in Safari", so the hidden "(opens a new tab)" is hidden in the app too.
    file: "components/lab/project-lab.tsx",
    changes: [
      { find: `"use client";\n`, replace: `"use client";\n${T_IMPORTS}` },
      {
        find: `Open ChatGPT in a new tab <ExternalLink aria-hidden="true" className="size-4" />\n                      <span className="sr-only">(opens a new tab)</span>`,
        replace: `{appText(T.chatgptLabel.web, T.chatgptLabel.app)} <ExternalLink aria-hidden="true" className="size-4" />\n                      <span className="sr-only" data-app-text="web">(opens a new tab)</span>`,
      },
    ],
  },
  {
    // Writer "Also found"
    file: "components/project/scam-tester.tsx",
    changes: [
      { find: `"use client";\n`, replace: `"use client";\n${T_IMPORTS}import { isNativeApp } from "@/lib/native";\n` },
      { find: `>Your work is saved in this browser only. Nothing is posted or shared.<`, replace: `>{appText(T.scamSaved.web, T.scamSaved.app)}<` },
      // Lead's L-D: the "Start over?" confirm (a browser dialog, so it picks its words when it opens)
      {
        find: `window.confirm("Start over? This clears your rules, examples, checklist and final-test runs in this browser.")`,
        replace: `window.confirm(isNativeApp() ? T.scamStartOver.app : T.scamStartOver.web)`,
      },
    ],
  },
];

export const variantPath = (file) => file.replace(/\.tsx$/, ".app-variant.tsx");

/** Applies one file's changes. Throws if a change doesn't match exactly once. */
export function makeVariant(source, changes, file = "?") {
  let out = source;
  for (const c of changes) {
    const n = out.split(c.find).length - 1;
    if (n !== 1) throw new Error(`app-variants: ${file}: expected 1 match, found ${n}, for:\n${c.find}`);
    out = out.replace(c.find, () => c.replace);
  }
  return `// MADE BY scripts/app-variants.mjs FROM ${file} FOR THE iPHONE APP BUILD. Do not edit; not in git.\n${out}`;
}

export function writeVariants(root) {
  return VARIANTS.map((v) => {
    const out = path.join(root, variantPath(v.file));
    fs.writeFileSync(out, makeVariant(fs.readFileSync(path.join(root, v.file), "utf8"), v.changes, v.file));
    return out;
  });
}

export function removeVariants(root) {
  for (const v of VARIANTS) fs.rmSync(path.join(root, variantPath(v.file)), { force: true });
}

/** The app build's import aliases: "@/components/x" → "./components/x.app-variant.tsx". */
export function appAliases() {
  return Object.fromEntries(VARIANTS.map((v) => [`@/${v.file.replace(/\.tsx$/, "")}`, `./${variantPath(v.file)}`]));
}

// Lead's L-A (QA recheck of 50b8cc4): after `next build`, build:app checks that the app-only parts really are in out/.
// If the app build ever lost them (a broken alias, a missing app version), it would look like the website and still
// "work", so it stops instead. Each marker is a plain string the minified files keep. The copy markers are tested
// against lib/app-strings.ts (scripts/tests/reminders.test.ts).
export const APP_MARKERS = [
  { what: "reminders (tap on a reminder)", where: "js", text: "localNotificationActionPerformed" },
  { what: "reminders (day-2 text)", where: "js", text: "Up for a short lesson?" },
  { what: "storage sync (Preferences)", where: "js", text: '"Preferences"' },
  { what: "storage sync (restore flag)", where: "js", text: "glimzu-app:restored" },
  { what: "Safari links (Browser plugin)", where: "js", text: '"Browser"' },
  { what: "app copy (nudge card)", where: "js", text: "Turn them off on the Me page." },
  { what: "app copy (Me page list)", where: "js", text: "Your reminder choices" },
  { what: "app copy (ChatGPT button)", where: "js", text: "Open ChatGPT in Safari" },
  { what: "app head script (data-native)", where: "index.html", text: "data-native" },
  { what: "app copy (Home)", where: "index.html", text: "Your progress is saved in the app, on this phone." },
];

/**
 * QA L-A2: per-page markers, so losing ONE app version is caught too. Words from lib/app-strings.ts can't prove much
 * in scripts (the whole word list ships in any script that uses one of them), so each marker is either
 * - "html": words rendered into that page's built HTML, or
 * - "scripts": code that only the app version has (a data attribute, or reading its own app words such as
 *   `T.clearDone.app`), looked for in the scripts that page loads.
 */
export const PAGE_MARKERS = [
  { page: "me.html", in: "html", what: "Me page app version (data list)", text: "Your reminder choices" },
  { page: "me.html", in: "scripts", what: "Me page app version (reminders switch)", text: "data-me-reminders" },
  { page: "me.html", in: "scripts", what: "Clear button app version (on Me)", text: ".clearDone.app" },
  { page: "privacy.html", in: "scripts", what: "Clear button app version (on Privacy)", text: ".clearDone.app" },
  { page: "lab/build-with-chatgpt.html", in: "html", what: "Project Lab app version (label)", text: "Open ChatGPT in Safari" },
  { page: "lab/build-with-chatgpt.html", in: "scripts", what: "Project Lab app version (code)", text: ".chatgptLabel.app" },
  { page: "projects/p1-scam-message-detector.html", in: "scripts", what: "Scam Tester app version", text: ".scamSaved.app" },
  { page: "index.html", in: "scripts", what: "app-only file (Home's Remind me tomorrow)", text: "data-remind-tomorrow" },
];

/** A page's HTML, or the scripts it loads (its <script src> list). null if the page is missing. */
function pageText(outDir, page, part) {
  const f = path.join(outDir, page);
  if (!fs.existsSync(f)) return null;
  const html = fs.readFileSync(f, "utf8");
  if (part === "html") return html;
  return [...new Set([...html.matchAll(/\/_next\/static\/[^"'\s]+?\.js/g)].map((m) => m[0]))]
    .map((src) => path.join(outDir, src))
    .filter((p) => fs.existsSync(p))
    .map((p) => fs.readFileSync(p, "utf8"))
    .join("\n");
}

/**
 * QA L-A2: the app versions replace imports written "@/components/…" only. Any other way of importing one of the 4
 * shared components (a relative path such as "./clear-device-button") would quietly get the website version.
 * Returns "file: specifier" for each such import in app/, components/ and lib/ (empty = none).
 */
export function strayImports(root) {
  const names = VARIANTS.map((v) => path.basename(v.file, ".tsx"));
  const keys = new Set(VARIANTS.map((v) => `@/${v.file.replace(/\.tsx$/, "")}`));
  const out = [];
  for (const dir of ["app", "components", "lib"]) {
    for (const rel of fs.readdirSync(path.join(root, dir), { recursive: true })) {
      const f = String(rel);
      if (!/\.(ts|tsx|mjs|js)$/.test(f) || f.endsWith(".app-variant.tsx")) continue;
      const src = fs.readFileSync(path.join(root, dir, f), "utf8");
      for (const m of src.matchAll(/(?:from|import)\s*\(?\s*["']([^"']+)["']/g)) {
        const spec = m[1];
        if (names.some((n) => spec === n || spec.endsWith(`/${n}`) || spec.endsWith(`/${n}.tsx`)) && !keys.has(spec)) out.push(`${dir}/${f}: ${spec}`);
      }
    }
  }
  return out;
}

/** Returns the markers missing from an app build's out/ folder (empty = all there). */
export function missingMarkers(outDir) {
  const chunks = path.join(outDir, "_next", "static", "chunks");
  const js = fs.existsSync(chunks)
    ? fs.readdirSync(chunks, { recursive: true }).filter((f) => String(f).endsWith(".js")).map((f) => fs.readFileSync(path.join(chunks, String(f)), "utf8")).join("\n")
    : "";
  const indexPath = path.join(outDir, "index.html");
  const index = fs.existsSync(indexPath) ? fs.readFileSync(indexPath, "utf8") : "";
  const missing = APP_MARKERS.filter((m) => !(m.where === "js" ? js : index).includes(m.text));
  for (const m of PAGE_MARKERS) {
    const t = pageText(outDir, m.page, m.in);
    if (t === null || !t.includes(m.text)) missing.push({ what: m.what, where: `${m.page} ${m.in === "html" ? "(HTML)" : "(its scripts)"}`, text: m.text });
  }
  return missing;
}

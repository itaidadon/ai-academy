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

/** Returns the markers missing from an app build's out/ folder (empty = all there). */
export function missingMarkers(outDir) {
  const chunks = path.join(outDir, "_next", "static", "chunks");
  const js = fs.existsSync(chunks)
    ? fs.readdirSync(chunks, { recursive: true }).filter((f) => String(f).endsWith(".js")).map((f) => fs.readFileSync(path.join(chunks, String(f)), "utf8")).join("\n")
    : "";
  const indexPath = path.join(outDir, "index.html");
  const index = fs.existsSync(indexPath) ? fs.readFileSync(indexPath, "utf8") : "";
  return APP_MARKERS.filter((m) => !(m.where === "js" ? js : index).includes(m.text));
}

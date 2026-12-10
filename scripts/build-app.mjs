// The iPhone app build (Brief #36): plain files in out/ for Capacitor.
//   npm run build:app      (then: npx cap sync ios)
// The web build (npm run build / build:worker / deploy) is not touched by this file.
//
// A static export can't have middleware, and the app doesn't need it (it only sends the old workers.dev
// address to glimzu.com). So middleware.ts is moved aside while this build runs and always put back after,
// even if the build fails or is stopped. (If this script is killed outright, `npm run build` / build:worker / deploy
// refuse to run until middleware.ts is back: scripts/check-middleware.mjs. The next build:app also puts it back.)
// It also writes the app versions of 4 shared components before the build and removes them after
// (scripts/app-variants.mjs, QA #36 M1/M3).
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { missingMarkers, removeVariants, strayImports, writeVariants } from "./app-variants.mjs";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const mw = path.join(root, "middleware.ts");
const aside = path.join(root, "middleware.ts.app-build-off");

if (fs.existsSync(aside) && !fs.existsSync(mw)) {
  // A previous run was killed hard: put it back first.
  fs.renameSync(aside, mw);
}

const hadMw = fs.existsSync(mw);
const restore = () => {
  if (hadMw && fs.existsSync(aside)) fs.renameSync(aside, mw);
  removeVariants(root);
};
for (const sig of ["SIGINT", "SIGTERM"]) {
  process.on(sig, () => {
    restore();
    process.exit(130);
  });
}

// QA L-A2: the 4 app versions only replace "@/components/…" imports; stop on any other way of importing them.
const stray = strayImports(root);
if (stray.length) {
  console.error(
    "\nSTOP: these files import a shared component in a way the app build can't swap for its app version:\n" +
      stray.map((x) => `  - ${x}`).join("\n") +
      '\nWrite the import as "@/components/…" (as everywhere else), then build again.\n'
  );
  process.exit(1);
}
let status = 1;
try {
  if (hadMw) fs.renameSync(mw, aside);
  writeVariants(root);
  const run = (cmd, args, env = {}) => spawnSync(cmd, args, { cwd: root, stdio: "inherit", env: { ...process.env, ...env } }).status;
  status = run("node", ["scripts/build-lessons.mjs"]) || run("node", ["scripts/build-projects.mjs"]);
  if (!status) status = run(process.execPath, [path.join(root, "node_modules", "next", "dist", "bin", "next"), "build"], { GLIMZU_APP: "1" });
  if (!status) {
    const index = path.join(root, "out", "index.html");
    if (!fs.existsSync(index)) {
      console.error("build:app: out/index.html is missing");
      status = 1;
    } else {
      // L-A: the app-only parts must be in the build, or it would just be the website in an app.
      const missing = missingMarkers(path.join(root, "out"));
      if (missing.length) {
        console.error(
          "\nSTOP: this app build is missing app-only parts, so it would act like the website:\n" +
            missing.map((m) => `  - ${m.what}: [${m.text}] not found in out/${m.where === "js" ? "_next/static/chunks/*.js" : m.where === "index.html" ? "index.html" : m.where}`).join("\n") +
            "\nDon't sync or upload it. Send this message to the Lead.\n"
        );
        status = 1;
      } else {
        console.log("build:app: app-only parts found in out/ (reminders, storage sync, Safari links, app words).");
      }
    }
  }
} finally {
  restore();
}
process.exit(status ?? 1);

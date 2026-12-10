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
import { removeVariants, writeVariants } from "./app-variants.mjs";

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
    }
  }
} finally {
  restore();
}
process.exit(status ?? 1);

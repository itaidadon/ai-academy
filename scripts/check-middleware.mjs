// QA #36 L1: the website build and deploy stop if middleware.ts is missing. It sends the old workers.dev address to
// glimzu.com; `npm run build:app` moves it aside while it runs and puts it back after. If that build was killed
// outright, the file is still at middleware.ts.app-build-off, and deploying then would drop the redirect.
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
if (!fs.existsSync(path.join(root, "middleware.ts"))) {
  const aside = fs.existsSync(path.join(root, "middleware.ts.app-build-off"));
  console.error(
    "\nSTOP: middleware.ts is missing, so this website build would lose the workers.dev → glimzu.com redirect.\n" +
      (aside
        ? "It is at middleware.ts.app-build-off (an app build was stopped part-way). Run `npm run build:app` once, or rename it back to middleware.ts, then try again.\n"
        : "Get it back from git (`git checkout -- middleware.ts`), then try again.\n")
  );
  process.exit(1);
}

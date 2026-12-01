// Where content is read from. Test-only content (content-fixtures/, not committed) is added only
// when AI_ACADEMY_FIXTURES=1, so it never ships by accident. The tests use it to override a unit
// file, e.g. to check unit 4 both hidden and visible. A fixture unit file replaces the real one.
import fs from "node:fs";
import path from "node:path";

export const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
export const useFixtures = process.env.AI_ACADEMY_FIXTURES === "1";

/** Real folder first, then the fixtures one (if on and present). */
export function contentDirs(kind) {
  const dirs = [path.join(root, "content", kind)];
  const fx = path.join(root, "content-fixtures", kind);
  if (useFixtures && fs.existsSync(fx)) dirs.push(fx);
  return dirs.filter((d) => fs.existsSync(d));
}

/** Every .md file in those folders: { file (name), full (path), fixture (bool) }, sorted by name. */
export function contentFiles(kind) {
  return contentDirs(kind)
    .flatMap((d) => fs.readdirSync(d).filter((f) => f.endsWith(".md")).map((f) => ({ file: f, full: path.join(d, f), fixture: d.includes("content-fixtures") })))
    .sort((a, b) => a.file.localeCompare(b.file));
}

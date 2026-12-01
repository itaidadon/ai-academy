// "requires: [lesson numbers]" in a lesson or project file: the lessons to finish first.
// Shared by build-lessons.mjs and build-projects.mjs.
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

/** Reads and shape-checks a "requires" list. Missing means none. */
export function readRequires(v, file, need) {
  if (v === undefined || v === null) return [];
  if (!need(Array.isArray(v) && v.every((n) => Number.isInteger(n) && n > 0), file, '"requires" must be a list of lesson numbers, like [2] or [1, 4, 9] (or [] for none)')) return [];
  need(new Set(v).size === v.length, file, '"requires" lists the same lesson twice');
  return [...new Set(v)].sort((a, b) => a - b);
}

/** Lesson number -> { draft } for every lesson file, read straight from content/lessons. */
export function lessonNumbers(lessonsDir) {
  const out = new Map();
  for (const f of fs.readdirSync(lessonsDir).filter((f) => f.endsWith(".md"))) {
    const { data } = matter(fs.readFileSync(path.join(lessonsDir, f), "utf8"));
    if (Number.isFinite(data.order)) out.set(data.order, { draft: data.draft === true });
  }
  return out;
}

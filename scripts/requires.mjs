// "requires: [lesson numbers]" in a lesson or project file: the lessons to finish first.
// Shared by build-lessons.mjs and build-projects.mjs.
import fs from "node:fs";
import { contentFiles } from "./content-dirs.mjs";
import matter from "gray-matter";

/** Reads and shape-checks a "requires" list. Missing means none. */
export function readRequires(v, file, need) {
  if (v === undefined || v === null) return [];
  if (!need(Array.isArray(v) && v.every((n) => Number.isInteger(n) && n > 0), file, '"requires" must be a list of lesson numbers, like [2] or [1, 4, 9] (or [] for none)')) return [];
  need(new Set(v).size === v.length, file, '"requires" lists the same lesson twice');
  return [...new Set(v)].sort((a, b) => a - b);
}

/** Lesson number -> { draft } for every lesson file, read straight from the lesson folders. */
export function lessonNumbers() {
  const out = new Map();
  for (const { full } of contentFiles("lessons")) {
    const { data } = matter(fs.readFileSync(full, "utf8"));
    if (Number.isFinite(data.order)) out.set(data.order, { draft: data.draft === true });
  }
  return out;
}

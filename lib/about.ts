// The public About page (content/about.md, built by scripts/build-lessons.mjs).
import data from "./about.generated.json";

export type About = { title: string; summary: string; html: string };
export const getAbout = (): About => data as unknown as About;

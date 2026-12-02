// /course sidebar: open (300px) or collapsed to a rail (72px), from 1024px wide. Saved on this device.
import { APP_PREFIX } from "./age-gate.ts";

export const COURSE_NAV_KEY = `${APP_PREFIX}course-nav:v1`;
export type CourseNavState = "open" | "rail";
export const isCourseNav = (v: unknown): v is CourseNavState => v === "open" || v === "rail";

/** Runs in <head> before paint (like the theme pick), so a collapsed sidebar never jumps. */
export const courseNavScript = `try{var c=localStorage.getItem(${JSON.stringify(COURSE_NAV_KEY)});if(c==="rail")document.documentElement.dataset.courseNav="rail"}catch(e){}`;

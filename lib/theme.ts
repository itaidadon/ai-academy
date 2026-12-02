// Dark / Light theme pick (Itai approved the redesign Dec 1). The only new thing saved by the redesign.
// No pick = follow the device. A pick sets data-theme on <html>; styles/brand-tokens.css does the rest.
import { APP_PREFIX } from "./age-gate.ts";

export const THEME_KEY = `${APP_PREFIX}theme:v1`;
export type Theme = "dark" | "light";
export const isTheme = (v: unknown): v is Theme => v === "dark" || v === "light";

/** Runs in <head> before the page paints, so a saved pick never flashes the other theme first. */
export const themeScript = `try{var t=localStorage.getItem(${JSON.stringify(THEME_KEY)});if(t==="dark"||t==="light")document.documentElement.dataset.theme=t}catch(e){}`;

/** True when the learner asked for less motion: the device setting, or "Reduce motion" on the Me page. */
export function prefersLessMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.motion === "reduce";
}

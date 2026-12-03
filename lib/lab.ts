import { getAllLessons } from "./lessons";
import { getUnits } from "./units";

/** Units with a Weekly Project Lab page (by key): visible units where at least one lesson has labSteps. */
export function labUnits(): number[] {
  const lessons = getAllLessons();
  return getUnits()
    .filter((u) => lessons.some((l) => l.unit === u.unit && l.labSteps))
    .map((u) => u.unit);
}

// Lessons adults (18+) can open before the lessons they need: the lessons of every unit marked
// "openForAdults: true" (units 3 and 4). Built by scripts/build-lessons.mjs. See lib/audience.ts.
import data from "./adult-open.generated.json";

export const ADULT_OPEN_LESSONS: readonly number[] = data.lessons;

"use client";
// Browser side of Brief #34: who's reading, and the lock rule that goes with it.
import { useAgeStatus } from "./age-client";
import { audienceOf, lockChain, softLock, type Audience } from "./audience";
import { ADULT_OPEN_LESSONS } from "./adult-open";
import { useDoneLessons } from "./progress-client";

/** "adult" or "teen" once the saved age is read; null on the server and the first paint. */
export function useAudience(): Audience | null {
  const s = useAgeStatus();
  return s === "unknown" ? null : audienceOf(s === "ask" ? null : s);
}

export type LockView = {
  done: number[];
  audience: Audience;
  /** The chain that locks this lesson for this reader (none for adults in units 3 and 4). */
  chainOf: <T>(lesson: number | undefined, chain: T[]) => T[];
  /** True when this reader can open the lesson early (adults, units 3 and 4). */
  soft: (lesson: number | undefined) => boolean;
};

/**
 * Lessons done on this device plus who's reading, or null until both are known (so a lock never
 * flashes for an adult, and an open lesson never flashes for a teen).
 */
export function useLockView(): LockView | null {
  const done = useDoneLessons();
  const audience = useAudience();
  if (!done || !audience) return null;
  return {
    done,
    audience,
    chainOf: (lesson, chain) => lockChain(lesson, chain, audience, ADULT_OPEN_LESSONS),
    soft: (lesson) => softLock(lesson, audience, ADULT_OPEN_LESSONS),
  };
}

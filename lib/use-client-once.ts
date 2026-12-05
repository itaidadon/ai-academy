"use client";

import * as React from "react";

const noSubscribe = () => () => {};

/**
 * Makes a value once, in the browser only (e.g. a random card order). The server copy and the browser's first,
 * hydrating render both get null, so a random order can never differ between them (no hydration mismatch).
 * Same pattern as the quiz options.
 */
export function useClientOnce<T>(make: () => T): T | null {
  const [box] = React.useState<{ value: T | null }>(() => ({ value: null }));
  return React.useSyncExternalStore(
    noSubscribe,
    () => (box.value ??= make()),
    () => null
  );
}

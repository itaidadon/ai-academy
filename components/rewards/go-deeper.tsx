"use client";

import type * as React from "react";
import { emitReward } from "@/lib/rewards-client";

/** The lesson's "Go deeper" box. Opening it (the learner's own tap) is a reward event: +2 once per lesson. */
export function GoDeeper({ lesson, className, children }: { lesson: number; className?: string; children: React.ReactNode }) {
  return (
    <details
      className={className}
      onToggle={(e) => {
        if ((e.currentTarget as HTMLDetailsElement).open) emitReward({ kind: "deeper", lesson });
      }}
    >
      {children}
    </details>
  );
}

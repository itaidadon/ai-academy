import type * as React from "react";
import { cn } from "@/lib/utils";

const COLORS = { xp: "var(--xp)", gold: "var(--gold)", streak: "var(--streak)", brand: "var(--primary)" } as const;

/**
 * ProgressRing (design system): a 6px ring on a sunken track from 12 o'clock. Decorative (aria-hidden):
 * always pair it with a label and a number. Fills once over dur-slow; instantly with reduced motion.
 */
export function ProgressRing({ value, max, tone, size = 64, children, className }: { value: number; max: number; tone: keyof typeof COLORS; size?: number; children?: React.ReactNode; className?: string }) {
  const r = (size - 6) / 2;
  const c = 2 * Math.PI * r;
  const frac = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  return (
    <span aria-hidden="true" className={cn("relative inline-flex shrink-0 items-center justify-center", className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="absolute inset-0 -rotate-90 overflow-visible">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={6} stroke="var(--surface-sunken)" />
        <circle
          className="ring-fill"
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={6}
          strokeLinecap="round"
          stroke={COLORS[tone]}
          strokeDasharray={c}
          strokeDashoffset={c * (1 - frac)}
          style={{ filter: `drop-shadow(0 0 var(--svg-glow) ${COLORS[tone]})`, ["--ring-c" as string]: c }}
        />
      </svg>
      <span className="relative flex items-center justify-center text-sm font-extrabold tabular-nums">{children}</span>
    </span>
  );
}

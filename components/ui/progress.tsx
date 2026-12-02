import * as React from "react";
import { cn } from "@/lib/utils";

/** Accessible progress bar in the friendly "progress" colour. value is 0–100. */
function Progress({ value, label, className }: { value: number; label: string; className?: string }) {
  const v = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={v}
      className={cn("h-2 w-full overflow-hidden rounded-pill bg-surface-sunken", className)}
    >
      <div className="h-full rounded-pill bg-primary transition-[width] duration-500" style={{ width: `${v}%` }} />
    </div>
  );
}

export { Progress };

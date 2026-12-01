import * as React from "react";
import { RotateCcw, Sparkles, FlaskConical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Shared box around every lesson widget: title, prompt and an always-available
 * "Start over" button, so nobody can get stuck.
 */
export function WidgetFrame({
  id,
  title,
  prompt,
  place,
  onReset,
  children,
}: {
  id: string;
  title: string;
  prompt: string;
  place: "try" | "breaks";
  onReset: () => void;
  children: React.ReactNode;
}) {
  const titleId = `${id}-title`;
  const Icon = place === "try" ? Sparkles : FlaskConical;
  return (
    <section
      aria-labelledby={titleId}
      className={cn(
        "rounded-lg border-2 p-4 sm:p-6",
        place === "try" ? "border-progress bg-progress-soft" : "border-retry bg-retry-soft"
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        <Icon aria-hidden="true" className={cn("size-5", place === "try" ? "text-progress-foreground dark:text-progress" : "text-retry")} />
        <h2 id={titleId} className="text-xl font-bold">
          {title}
        </h2>
        <Button type="button" variant="ghost" size="sm" className="ml-auto" onClick={onReset} aria-label={`Start over: ${title}`}>
          <RotateCcw aria-hidden="true" /> Start over
        </Button>
      </div>
      {prompt && <p className="mt-2 max-w-[var(--measure)]">{prompt}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

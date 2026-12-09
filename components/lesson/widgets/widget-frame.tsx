import * as React from "react";
import { RotateCcw, Sparkles, FlaskConical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AudienceText } from "@/components/audience/audience-text";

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
        "rounded-lg border-[1.5px] p-4 sm:p-6",
        place === "try" ? "border-line-strong bg-card shadow-card" : "border-retry bg-retry-soft"
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        <Icon aria-hidden="true" className={cn("size-5", place === "try" ? "text-primary" : "text-retry")} />
        <h2 id={titleId} className="text-[21px] font-bold leading-7">
          {title}
        </h2>
        <Button type="button" variant="ghost" size="sm" className="ml-auto" onClick={onReset} aria-label={`Start over: ${title}`}>
          <RotateCcw aria-hidden="true" /> Start over
        </Button>
      </div>
      {prompt && <p className="mt-2 max-w-[var(--measure)]"><AudienceText text={prompt} /></p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

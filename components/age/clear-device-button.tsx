"use client";

import * as React from "react";
import { Trash2 } from "lucide-react";
import { clearThisDevice } from "@/lib/age-client";
import { Button } from "@/components/ui/button";

/**
 * Privacy and Me pages: removes everything this app saved in this browser (it asks first).
 * tone="plum" is the Me page's full-width plum button; the default is the Privacy page's outline button.
 */
export function ClearDeviceButton({ tone = "outline" }: { tone?: "outline" | "plum" }) {
  const [step, setStep] = React.useState<"idle" | "confirm" | "done">("idle");
  const confirmRef = React.useRef<HTMLParagraphElement>(null);
  const doneRef = React.useRef<HTMLParagraphElement>(null);
  React.useEffect(() => {
    if (step === "confirm") confirmRef.current?.focus();
    if (step === "done") doneRef.current?.focus();
  }, [step]);

  if (step === "done") {
    return (
      <p ref={doneRef} tabIndex={-1} role="status" className="rounded-md bg-success-soft p-3 font-semibold">
        Done. Your finished lessons, project work, XP, badges, streak, nickname, avatar, extras and title, theme, motion and unit list choices, and age choice are cleared from this device.
      </p>
    );
  }
  if (step === "confirm") {
    return (
      <div className="rounded-md border-2 border-retry bg-retry-soft p-4">
        <p ref={confirmRef} tabIndex={-1} className="font-semibold">
          Clear everything on this device? Your finished lessons, project work, XP, badges, streak, nickname, avatar, extras and title, theme, motion and unit list choices, and age choice will be gone. This can&apos;t be undone.
        </p>
        <div className="mt-3 flex flex-wrap gap-3">
          <Button
            type="button"
            className="bg-retry text-retry-foreground hover:bg-retry/90"
            onClick={() => {
              clearThisDevice();
              setStep("done");
            }}
          >
            Yes, clear it
          </Button>
          <Button type="button" variant="ghost" onClick={() => setStep("idle")}>
            Cancel
          </Button>
        </div>
      </div>
    );
  }
  return (
    tone === "plum" ? (
      <Button type="button" variant="outline" className="min-h-12 w-full border-2 border-retry bg-retry-soft text-foreground hover:bg-retry-soft/80" onClick={() => setStep("confirm")}>
        <Trash2 aria-hidden="true" /> Clear my progress…
      </Button>
    ) : (
      <Button type="button" variant="outline" onClick={() => setStep("confirm")}>
        <Trash2 aria-hidden="true" /> Clear my progress on this device
      </Button>
    )
  );
}

"use client";

import * as React from "react";
import { Trash2 } from "lucide-react";
import { clearThisDevice } from "@/lib/age-client";
import { Button } from "@/components/ui/button";

/** Privacy page: removes all of this app's progress and the age choice from this browser. */
export function ClearDeviceButton() {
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
        Done. Your finished lessons, progress, XP, badges, streak, theme pick, unit list setting and age choice are cleared from this device.
      </p>
    );
  }
  if (step === "confirm") {
    return (
      <div className="rounded-md border-2 border-retry bg-retry-soft p-4">
        <p ref={confirmRef} tabIndex={-1} className="font-semibold">
          Clear everything on this device? Your finished lessons, project work, XP, badges, streak, theme pick, unit list setting and age choice will be gone. This can&apos;t be undone.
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
    <Button type="button" variant="outline" onClick={() => setStep("confirm")}>
      <Trash2 aria-hidden="true" /> Clear my progress on this device
    </Button>
  );
}

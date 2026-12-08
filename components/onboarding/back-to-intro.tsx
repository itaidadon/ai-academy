"use client";
// Privacy page: "Back to the intro" (Brief #27 v2, handoff section 6). Shows only when Privacy was opened
// from the intro's age screen (including during Replay intro). A reload, the footer link or a direct
// visit never shows it: the return point is kept in memory only (components/onboarding/onboarding.tsx).
// Nothing on the server or on first paint.

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAgeStatus, useReplaying } from "@/lib/age-client";
import { showBackToIntro } from "@/lib/onboarding";
import { backToIntro, useIntroReturn } from "@/components/onboarding/onboarding";

export function BackToIntro() {
  const router = useRouter();
  const ret = useIntroReturn();
  const age = useAgeStatus();
  const replaying = useReplaying();
  if (!showBackToIntro(ret, age, replaying)) return null;
  return (
    <div className="intro-back">
      <Button
        className="min-h-12 w-full md:w-auto"
        onClick={() => {
          const path = backToIntro();
          if (path) router.push(path);
        }}
      >
        <ArrowLeft aria-hidden="true" /> Back to the intro
      </Button>
    </div>
  );
}

"use client";

import * as React from "react";
import { ListChecks, RotateCw } from "lucide-react";
import type { TesterConfig } from "@/lib/projects";
import type { CatchUp, ScamTesterData } from "@/lib/widgets";
import { P1_KEY, projectStatus } from "@/lib/progress";
import { setScam, type ScamState } from "@/lib/scam-store";
import { DoneChecklist, ScamTester, StepActions, useTester } from "@/components/project/scam-tester";
import { Button } from "@/components/ui/button";

/** The saved tester work this lesson's starting point would put in place. */
export function catchUpState(cu: CatchUp, panel: string, doneCount: number): Partial<ScamState> {
  return {
    rulesText: cu.rulesText,
    examplesText: cu.examplesText,
    blockAt: cu.blockAt,
    lastRun: cu.runTraining ? { rulesText: cu.rulesText, blockAt: cu.blockAt } : null,
    final: cu.finalRuns > 0 ? { rulesText: cu.rulesText, blockAt: cu.blockAt } : null,
    finalRuns: cu.finalRuns,
    learnedFrom: cu.learned ? cu.examplesText : null,
    checklist: Array.from({ length: doneCount }, (_, i) => cu.checklist.includes(i + 1)),
    tab: panel,
    tryText: "",
  };
}

/** True if this device has tester work that "Catch me up" would replace. */
function hasSavedWork(doneCount: number): boolean {
  try {
    return projectStatus(window.localStorage.getItem(P1_KEY), doneCount) !== "not started";
  } catch {
    return false;
  }
}

/** "Catch me up": loads this lesson's starting point. Asks first if there's saved work to replace. */
function CatchMeUp({ data, done, label }: { data: ScamTesterData; done: string[]; label: string }) {
  const [step, setStep] = React.useState<"idle" | "confirm" | "done">("idle");
  const confirmRef = React.useRef<HTMLParagraphElement>(null);
  const doneRef = React.useRef<HTMLParagraphElement>(null);
  const idleRef = React.useRef<HTMLDivElement>(null);
  const backToButton = React.useRef(false);
  React.useEffect(() => {
    if (step === "confirm") confirmRef.current?.focus();
    if (step === "done") doneRef.current?.focus();
    if (step === "idle" && backToButton.current) {
      backToButton.current = false;
      idleRef.current?.querySelector("button")?.focus();
    }
  }, [step]);

  const load = () => {
    setScam(catchUpState(data.catchUp, data.panel, done.length));
    setStep("done");
  };

  return (
    <div className="mt-3 rounded-md bg-muted p-3">
      {step === "confirm" ? (
        <div role="group" aria-label="Replace your work?">
          <p ref={confirmRef} tabIndex={-1} className="font-semibold">
            Replace your work with the starting point for lesson {label}? Your rules, examples, slider, final-test runs and checklist will be
            replaced. This can&apos;t be undone.
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button type="button" className="bg-retry text-retry-foreground hover:bg-retry/90" onClick={load}>
              Yes, replace my work
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                backToButton.current = true;
                setStep("idle");
              }}
            >
              Keep my work
            </Button>
          </div>
        </div>
      ) : (
        <div ref={idleRef} className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-h-11"
            onClick={() => (hasSavedWork(done.length) ? setStep("confirm") : load())}
          >
            <RotateCw aria-hidden="true" /> Catch me up
          </Button>
          <p className="text-sm text-muted-foreground">Skipped ahead or lost your work? This loads the starting point for this lesson.</p>
        </div>
      )}
      {step === "done" && (
        <p ref={doneRef} tabIndex={-1} role="status" className="mt-2 rounded-md bg-success-soft p-2 text-sm font-semibold">
          Loaded the starting point for lesson {label}.
        </p>
      )}
    </div>
  );
}

/** The Scam Rule Tester inside a unit 3 lesson: shared saved work, this lesson's tab, Catch me up. */
export function LessonTester({ data, c, done, label }: { data: ScamTesterData; c: TesterConfig; done: string[]; label: string }) {
  useTester(c, done.length); // load saved work before any button can change it
  return (
    <div className="grid gap-4">
      {data.steps.map((st) => (
        <StepActions key={st} c={c} done={done} sample={st} stepId={st} />
      ))}
      <ScamTester c={c} done={done} highlight={data.panel} toolbar={<CatchMeUp data={data} done={done} label={label} />} />
      {data.checklist.length > 0 && (
        <section aria-label="Done checklist" className="rounded-lg border bg-card p-4">
          <h3 className="flex items-center gap-2 font-bold">
            <ListChecks aria-hidden="true" className="size-5 text-primary" /> Done checklist
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">Tick it when you&apos;ve done it. Saved in this browser.</p>
          <div className="mt-2">
            <DoneChecklist c={c} done={done} only={data.checklist} />
          </div>
        </section>
      )}
    </div>
  );
}

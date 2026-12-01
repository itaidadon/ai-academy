"use client";

import * as React from "react";
import type { TesterConfig } from "@/lib/projects";
import { useDoneLessons } from "@/lib/progress-client";
import { builtNumbers, fillBuilt } from "@/lib/built";
import { useTester } from "@/components/project/scam-tester";

/** "What you built": fills the {word} slots with this learner's own numbers, from this device. */
export function BuiltText({ html, lessons, tester, doneCount }: { html: string; lessons: number[]; tester: TesterConfig | null; doneCount: number }) {
  const done = useDoneLessons();
  if (!tester) return <Filled html={html} values={builtNumbers({ lessons, done, tester: null, state: null })} known={done !== null} />;
  return <WithTester html={html} lessons={lessons} tester={tester} doneCount={doneCount} done={done} />;
}

function WithTester({ html, lessons, tester, doneCount, done }: { html: string; lessons: number[]; tester: TesterConfig; doneCount: number; done: number[] | null }) {
  const { s } = useTester(tester, doneCount);
  return <Filled html={html} values={builtNumbers({ lessons, done, tester, state: s })} known={done !== null} />;
}

function Filled({ html, values, known }: { html: string; values: Record<string, string>; known: boolean }) {
  // Before the page knows what's on this device, the slots keep their "…".
  return <div className="prose-lesson" dangerouslySetInnerHTML={{ __html: known ? fillBuilt(html, values) : html }} />;
}

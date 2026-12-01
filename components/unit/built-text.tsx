"use client";

import * as React from "react";
import type { TesterConfig } from "@/lib/projects";
import { useDoneLessons } from "@/lib/progress-client";
import { builtNumbers, usedTester } from "@/lib/built";
import { fillBuilt, type BuiltOptions } from "@/lib/built-text";
import { useTester } from "@/components/project/scam-tester";

/** "What you built": fills the {word} slots with this learner's own numbers, from this device. */
type Start = { href: string; label: string };

export function BuiltText({ html, lessons, tester, doneCount, start }: { html: string; lessons: number[]; tester: TesterConfig | null; doneCount: number; start: Start }) {
  const done = useDoneLessons();
  if (!tester) return <Filled html={html} values={builtNumbers({ lessons, done, tester: null, state: null })} known={done !== null} opts={{ tester: null }} />;
  return <WithTester html={html} lessons={lessons} tester={tester} doneCount={doneCount} done={done} start={start} />;
}

function WithTester({ html, lessons, tester, doneCount, done, start }: { html: string; lessons: number[]; tester: TesterConfig; doneCount: number; done: number[] | null; start: Start }) {
  const { s } = useTester(tester, doneCount);
  const opts = { tester: { used: usedTester(s), startHref: start.href, startLabel: start.label } };
  return <Filled html={html} values={builtNumbers({ lessons, done, tester, state: s })} known={done !== null} opts={opts} />;
}

function Filled({ html, values, known, opts }: { html: string; values: Record<string, string>; known: boolean; opts: BuiltOptions }) {
  // Before the page knows what's on this device, the slots keep their "…".
  return <div className="prose-lesson" dangerouslySetInnerHTML={{ __html: known ? fillBuilt(html, values, opts) : html }} />;
}

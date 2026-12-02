"use client";

import * as React from "react";
import { Brain, ClipboardCopy, FlaskConical, IdCard, ListChecks, MessageSquare, Play, RotateCcw, ShieldAlert, Sparkles } from "lucide-react";
import type { TesterConfig } from "@/lib/projects";
import {
  learn,
  looksPersonal,
  parseExamples,
  parseRules,
  scamPercent,
  scoreSet,
  scoreWithRules,
  tokenize,
  topClues,
  type Learned,
  type Message,
  type ParsedRules,
  type Score,
} from "@/lib/scam";
import { makeDefaults, resetScam, setScam, useScam, type ScamState } from "@/lib/scam-store";
import { emitReward } from "@/lib/rewards-client";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CopyButton } from "./copy-button";

// ----------------------------------------------------------------- helpers
export function ruleSettings(c: TesterConfig) {
  return { ...c.rules, blockAtMin: c.slider.min, blockAtMax: c.slider.max };
}

export function useTester(c: TesterConfig, doneCount: number) {
  const defaults = React.useMemo(() => makeDefaults(c.slider.start, doneCount), [c, doneCount]);
  const s = useScam(defaults);
  const settings = React.useMemo(() => ruleSettings(c), [c]);
  const train = React.useMemo(() => c.messages.filter((m) => m.set === "train") as Message[], [c]);
  const test = React.useMemo(() => c.messages.filter((m) => m.set === "test") as Message[], [c]);
  return { s, settings, train, test };
}

/** Training scams the current rules let through, one per line (for "Copy missed scams"). */
export function missedScamsText(c: TesterConfig, s: ScamState) {
  const p = parseRules(s.rulesText, ruleSettings(c));
  return c.messages
    .filter((m) => m.set === "train" && m.label === "scam" && !scoreWithRules(m.text, p.rules, s.blockAt).scam)
    .map((m) => m.text)
    .join("\n");
}

function learnedModel(c: TesterConfig, train: Message[], from: string | null): { model: Learned; added: number } | null {
  if (from === null) return null;
  const ex = parseExamples(from, c.examples).examples;
  return { model: learn([...train, ...ex]), added: ex.length };
}

/** Words in a message that pushed the learned model toward "scam", strongest first. */
function pushWords(m: Learned, text: string) {
  const v = m.vocab.size;
  const p = (label: "scam" | "ok", w: string) => ((m.counts[label].get(w) ?? 0) + 1) / (m.totals[label] + v);
  return [...new Set(tokenize(text))]
    .filter((w) => m.vocab.has(w))
    .map((w) => ({ w, push: Math.log(p("scam", w) / p("ok", w)) }))
    .sort((a, b) => b.push - a.push);
}

function ScoreLine({ score, label }: { score: Score; label?: string }) {
  const pct = Math.round((score.right / Math.max(1, score.total)) * 100);
  return (
    <div className="grid grid-cols-3 gap-2 text-center">
      {label && <p className="col-span-3 text-left text-sm font-semibold">{label}</p>}
      <div className="rounded-md border-2 border-success bg-card p-2">
        <div className="text-xl font-extrabold tabular-nums text-success">
          {score.right}/{score.total}
        </div>
        <div className="text-xs">right ({pct}%)</div>
      </div>
      <div className={cn("rounded-md border-2 bg-card p-2", score.missed && "border-retry")}>
        <div className={cn("text-xl font-extrabold tabular-nums", score.missed && "text-retry")}>{score.missed}</div>
        <div className="text-xs">{score.missed === 1 ? "scam missed" : "scams missed"}</div>
      </div>
      <div className={cn("rounded-md border-2 bg-card p-2", score.falseAlarms && "border-retry")}>
        <div className={cn("text-xl font-extrabold tabular-nums", score.falseAlarms && "text-retry")}>{score.falseAlarms}</div>
        <div className="text-xs">{score.falseAlarms === 1 ? "real message blocked" : "real messages blocked"}</div>
      </div>
    </div>
  );
}

function SkippedList({ skipped }: { skipped: { line: number; text: string; reason: string }[] }) {
  if (!skipped.length) return null;
  return (
    <div className="rounded-md border-2 border-dashed border-retry bg-card p-3 text-sm">
      <p className="font-bold">
        {skipped.length} {skipped.length === 1 ? "line" : "lines"} skipped
      </p>
      <ul className="mt-1 grid gap-1">
        {skipped.map((x) => (
          <li key={x.line + x.reason}>
            <span className="font-semibold">{x.reason}</span>
            <span className="block break-words text-muted-foreground">&ldquo;{x.text}&rdquo;</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** One message with what the rules did; tap to see which rules fired. */
function RuleMessage({ m, parsed, blockAt }: { m: Message; parsed: ParsedRules; blockAt: number }) {
  const r = scoreWithRules(m.text, parsed.rules, blockAt);
  const wrong = r.scam !== (m.label === "scam");
  const tag = !wrong ? null : m.label === "scam" ? "Missed scam" : "False alarm";
  return (
    <li>
      <details className={cn("group rounded-md border-2 bg-card", wrong ? "border-retry" : "border-transparent")}>
        <summary className="flex min-h-11 cursor-pointer list-none items-start gap-2 rounded-md p-2 text-sm [&::-webkit-details-marker]:hidden">
          <span className="flex-1 break-words">{m.text}</span>
          <span className="shrink-0 rounded-pill bg-muted px-2 font-semibold tabular-nums">{r.score}</span>
          <span className={cn("shrink-0 rounded-pill px-2 text-xs font-semibold", r.scam ? "bg-retry text-retry-foreground" : "bg-secondary text-secondary-foreground")}>
            {r.scam ? "SCAM" : "OK"}
          </span>
        </summary>
        <div className="border-t px-2 pb-2 pt-1 text-sm">
          <p>
            Really: <strong>{m.label === "scam" ? "a scam" : "a normal message"}</strong>
            {tag && <span className="ml-2 rounded-pill bg-retry px-2 text-xs font-semibold text-retry-foreground">{tag}</span>}
          </p>
          {r.fired.length ? (
            <ul className="mt-1">
              {r.fired.map((f) => (
                <li key={f.line}>
                  <code>{f.phrase}</code> {f.points > 0 ? `+${f.points}` : f.points}
                </li>
              ))}
              <li className="font-semibold">
                Total {r.score} {r.scam ? "≥" : "<"} block at {blockAt}
              </li>
            </ul>
          ) : (
            <p className="mt-1 text-muted-foreground">No rules fired. Total 0.</p>
          )}
        </div>
      </details>
    </li>
  );
}

function LearnedMessage({ m, model, cut }: { m: Message; model: Learned; cut: number }) {
  const pct = scamPercent(model, m.text);
  const said = pct >= cut;
  const wrong = said !== (m.label === "scam");
  const words = pushWords(model, m.text);
  return (
    <li>
      <details className={cn("rounded-md border-2 bg-card", wrong ? "border-retry" : "border-transparent")}>
        <summary className="flex min-h-11 cursor-pointer list-none items-start gap-2 rounded-md p-2 text-sm [&::-webkit-details-marker]:hidden">
          <span className="flex-1 break-words">{m.text}</span>
          <span className="shrink-0 rounded-pill bg-muted px-2 font-semibold tabular-nums">{Math.round(pct)}%</span>
          <span className={cn("shrink-0 rounded-pill px-2 text-xs font-semibold", said ? "bg-retry text-retry-foreground" : "bg-secondary text-secondary-foreground")}>
            {said ? "SCAM" : "OK"}
          </span>
        </summary>
        <div className="border-t px-2 pb-2 pt-1 text-sm">
          <p>
            Really: <strong>{m.label === "scam" ? "a scam" : "a normal message"}</strong>
            {wrong && <span className="ml-2 rounded-pill bg-retry px-2 text-xs font-semibold text-retry-foreground">{m.label === "scam" ? "Missed scam" : "False alarm"}</span>}
          </p>
          <p className="mt-1">
            Words that looked most scammy to it:{" "}
            {words.filter((x) => x.push > 0).slice(0, 4).map((x) => x.w).join(", ") || "none"}.
          </p>
          <p>
            Words that looked most normal:{" "}
            {words.filter((x) => x.push < 0).slice(-3).reverse().map((x) => x.w).join(", ") || "none"}.
          </p>
        </div>
      </details>
    </li>
  );
}

// ------------------------------------------------------------------ tabs
const TABS = [
  { id: "messages", label: "Messages", icon: MessageSquare },
  { id: "rules", label: "Rules", icon: ListChecks },
  { id: "learn", label: "Learn from examples", icon: Brain },
  { id: "try", label: "Try a message", icon: Sparkles },
  { id: "card", label: "My detector card", icon: IdCard },
] as const;

/**
 * highlight: in a unit 3 lesson, the tab this lesson is about. It opens on that tab when the
 * page loads and marks it "This lesson". Saved work is shared by every lesson.
 */
export function ScamTester({ c, done, highlight, toolbar }: { c: TesterConfig; done: string[]; highlight?: string; toolbar?: React.ReactNode }) {
  const { s, settings, train, test } = useTester(c, done.length);
  const tabRefs = React.useRef<(HTMLButtonElement | null)[]>([]);
  const tab = TABS.some((t) => t.id === s.tab) ? s.tab : "messages";
  React.useEffect(() => {
    if (highlight) setScam({ tab: highlight });
  }, [highlight]);

  function onTabKey(e: React.KeyboardEvent, i: number) {
    const n = TABS.length;
    const go = e.key === "ArrowRight" ? (i + 1) % n : e.key === "ArrowLeft" ? (i - 1 + n) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : -1;
    if (go < 0) return;
    e.preventDefault();
    setScam({ tab: TABS[go].id });
    tabRefs.current[go]?.focus();
  }

  return (
    <section id="scam-tester" aria-labelledby="tester-title" className="scroll-mt-4 rounded-lg border-2 border-primary bg-card p-3 shadow-card sm:p-5">
      <div className="flex flex-wrap items-center gap-2">
        <FlaskConical aria-hidden="true" className="size-5 text-primary" />
        <h2 id="tester-title" className="text-xl font-bold">
          Scam Rule Tester
        </h2>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="ml-auto"
          onClick={() => {
            if (window.confirm("Start over? This clears your rules, examples, checklist and final-test runs in this browser.")) resetScam();
          }}
        >
          <RotateCcw aria-hidden="true" /> Start over
        </Button>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">Your work is saved in this browser only. Nothing is posted or shared.</p>
      {toolbar}

      <div role="tablist" aria-label="Tester sections" className="mt-3 flex flex-wrap gap-1">
        {TABS.map((t, i) => {
          const Icon = t.icon;
          const on = tab === t.id;
          return (
            <button
              key={t.id}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              id={`tab-${t.id}`}
              role="tab"
              type="button"
              aria-selected={on}
              aria-controls={`panel-${t.id}`}
              tabIndex={on ? 0 : -1}
              onClick={() => setScam({ tab: t.id })}
              onKeyDown={(e) => onTabKey(e, i)}
              className={cn(
                "flex min-h-11 items-center gap-1.5 rounded-pill px-3 text-sm font-semibold",
                on ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-secondary"
              )}
            >
              <Icon aria-hidden="true" className="size-4" /> {t.label}
              {highlight === t.id && (
                <span className={cn("ml-1 rounded-pill px-2 text-xs", on ? "bg-progress text-progress-foreground" : "bg-progress-soft text-foreground")}>
                  This lesson
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div id={`panel-${tab}`} role="tabpanel" aria-labelledby={`tab-${tab}`} tabIndex={0} className="mt-3 rounded-md">
        {tab === "messages" && <MessagesPanel train={train} test={test} s={s} />}
        {tab === "rules" && <RulesPanel c={c} s={s} settings={settings} train={train} test={test} />}
        {tab === "learn" && <LearnPanel c={c} s={s} train={train} test={test} settings={settings} />}
        {tab === "try" && <TryPanel c={c} s={s} train={train} settings={settings} />}
        {tab === "card" && <CardPanel c={c} s={s} train={train} test={test} settings={settings} done={done} />}
      </div>
    </section>
  );
}

// -------------------------------------------------------------- messages
function MessagesPanel({ train, test, s }: { train: Message[]; test: Message[]; s: ScamState }) {
  const scams = train.filter((m) => m.label === "scam");
  const oks = train.filter((m) => m.label === "ok");
  const list = (title: string, ms: Message[]) => (
    <div>
      <h3 className="font-bold">
        {title} <span className="font-normal text-muted-foreground">({ms.length})</span>
      </h3>
      <ul className="mt-2 grid gap-1.5 text-sm">
        {ms.map((m) => (
          <li key={m.id} className="rounded-sm bg-muted p-2 break-words">
            {m.text}
          </li>
        ))}
      </ul>
    </div>
  );
  return (
    <div className="grid gap-4">
      <p>
        <strong>{train.length} training messages</strong> ({scams.length} scams, {oks.length} normal). You can test on these as often as you like.{" "}
        <strong>{test.length} test messages</strong> stay hidden until you run the final test{s.finalRuns > 0 ? " (you have, so they're shown below)" : ""}.
      </p>
      <div className="grid gap-4 md:grid-cols-2">
        {list("Training scams", scams)}
        {list("Training normal messages", oks)}
      </div>
      {s.finalRuns > 0 && list("Test messages (from the final test)", test)}
    </div>
  );
}

// ----------------------------------------------------------------- rules
function BlockAt({ c, s }: { c: TesterConfig; s: ScamState }) {
  return (
    <div className="rounded-md bg-muted p-3">
      <label htmlFor="block-at" className="font-semibold">
        Block at: <span className="tabular-nums text-brand-ink">{s.blockAt}</span> points
      </label>
      <p className="text-xs text-muted-foreground">Lower blocks more (more scams caught, more false alarms). Higher blocks less.</p>
      <input
        id="block-at"
        type="range"
        min={c.slider.min}
        max={c.slider.max}
        step={1}
        value={s.blockAt}
        onChange={(e) => setScam({ blockAt: Number(e.target.value) })}
        className="mt-1 h-11 w-full cursor-pointer accent-[var(--primary)]"
      />
    </div>
  );
}

function RulesPanel({ c, s, settings, train, test }: { c: TesterConfig; s: ScamState; settings: ReturnType<typeof ruleSettings>; train: Message[]; test: Message[] }) {
  const [confirming, setConfirming] = React.useState(false);
  const live = parseRules(s.rulesText, settings);
  const run = s.lastRun ? { parsed: parseRules(s.lastRun.rulesText, settings), blockAt: s.lastRun.blockAt } : null;
  const stale = s.lastRun !== null && (s.lastRun.rulesText !== s.rulesText || s.lastRun.blockAt !== s.blockAt);
  const final = s.final ? { parsed: parseRules(s.final.rulesText, settings), blockAt: s.final.blockAt } : null;
  const resultsRef = React.useRef<HTMLHeadingElement>(null);
  const finalRef = React.useRef<HTMLHeadingElement>(null);

  function runTraining() {
    // A "block at = N" line in the rules sets the slider when that line is new or changed.
    const prev = s.lastRun ? parseRules(s.lastRun.rulesText, settings).blockAt : null;
    const blockAt = live.blockAt !== null && live.blockAt !== prev ? live.blockAt : s.blockAt;
    setScam({ blockAt, lastRun: { rulesText: s.rulesText, blockAt } });
    // Points and badges: the learner's own press only (Catch me up never comes through here).
    const sc = scoreSet(train, (m) => scoreWithRules(m.text, live.rules, blockAt).scam);
    // changed: the rules differ from the last run (Catch me up loads a run, so pressing Run right after isn't a change).
    const changed = s.rulesText.trim() !== (s.lastRun?.rulesText ?? "").trim();
    emitReward({ kind: "train", right: sc.right, total: sc.total, missed: sc.missed, scams: train.filter((m) => m.label === "scam").length, changed });
    requestAnimationFrame(() => resultsRef.current?.focus());
  }

  function runFinal() {
    setConfirming(false);
    setScam((st) => ({ final: { rulesText: st.rulesText, blockAt: st.blockAt }, finalRuns: st.finalRuns + 1 }));
    emitReward({ kind: "final" });
    requestAnimationFrame(() => finalRef.current?.focus());
  }

  return (
    <div className="grid gap-4">
      <div>
        <label htmlFor="rules-box" className="font-semibold">
          Rules box
        </label>
        <p className="text-xs text-muted-foreground">One rule per line: phrase = points (from {c.rules.minPoints} to {c.rules.maxPoints}). Chat lines are skipped and listed.</p>
        <textarea
          id="rules-box"
          value={s.rulesText}
          onChange={(e) => setScam({ rulesText: e.target.value })}
          rows={10}
          spellCheck={false}
          placeholder={"gift card = 4\nsee you at practice = -3\nblock at = 3"}
          className="mt-1 w-full rounded-md border-[1.5px] border-line-strong bg-card p-2 font-mono text-sm"
        />
        <p className="text-xs text-muted-foreground" aria-live="polite">
          {live.rules.length} {live.rules.length === 1 ? "rule" : "rules"} read{live.skipped.length ? `, ${live.skipped.length} skipped` : ""}.
        </p>
      </div>
      <BlockAt c={c} s={s} />
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={runTraining}>
          <Play aria-hidden="true" /> Run on training messages
        </Button>
        {run && <CopyButton label="Copy missed scams" text={() => missedScamsText(c, s)} variant="outline" />}
      </div>

      {run && (
        <div className="grid gap-3">
          <h3 ref={resultsRef} tabIndex={-1} className="font-bold">
            Training results
          </h3>
          {stale && <p className="text-sm font-semibold text-retry">You changed the rules or the slider. Press Run again to update.</p>}
          <SkippedList skipped={run.parsed.skipped} />
          <div aria-live="polite">
            <ScoreLine score={scoreSet(train, (m) => scoreWithRules(m.text, run.parsed.rules, run.blockAt).scam)} label={`${run.parsed.rules.length} rules, block at ${run.blockAt}`} />
          </div>
          <p className="text-sm">Tap a message to see which rules fired.</p>
          <ul className="grid gap-1.5">
            {[...train]
              .sort((a, b) => Number(wrongR(b, run)) - Number(wrongR(a, run)))
              .map((m) => (
                <RuleMessage key={m.id} m={m} parsed={run.parsed} blockAt={run.blockAt} />
              ))}
          </ul>
        </div>
      )}

      {/* Final test */}
      <div className="rounded-md border-2 border-gold bg-progress-soft p-3">
        <h3 className="flex items-center gap-2 font-bold">
          <ShieldAlert aria-hidden="true" className="size-5" /> Final test
        </h3>
        <p className="mt-1 text-sm">{c.finalTest.warning}</p>
        {!confirming ? (
          <Button type="button" variant="progress" className="mt-2" onClick={() => setConfirming(true)}>
            Run final test
          </Button>
        ) : (
          <div role="group" aria-label="Confirm final test" className="mt-2 flex flex-wrap items-center gap-2">
            <p className="w-full text-sm font-semibold">Done improving? This counts as a final-test run.</p>
            <Button type="button" variant="progress" onClick={runFinal} autoFocus>
              Yes, run it
            </Button>
            <Button type="button" variant="outline" onClick={() => setConfirming(false)}>
              Not yet
            </Button>
          </div>
        )}
        <p className="mt-2 text-sm font-semibold" aria-live="polite">
          {c.finalTest.runCounterNote.replace("{runs}", String(s.finalRuns))}
        </p>
        {final && (
          <div className="mt-3 grid gap-3">
            <h4 ref={finalRef} tabIndex={-1} className="font-bold">
              Your rules on {test.length} test messages
            </h4>
            <ScoreLine score={scoreSet(test, (m) => scoreWithRules(m.text, final.parsed.rules, final.blockAt).scam)} label={`Block at ${final.blockAt}`} />
            <ul className="grid gap-1.5">
              {test.map((m) => (
                <RuleMessage key={m.id} m={m} parsed={final.parsed} blockAt={final.blockAt} />
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

function wrongR(m: Message, run: { parsed: ParsedRules; blockAt: number }) {
  return scoreWithRules(m.text, run.parsed.rules, run.blockAt).scam !== (m.label === "scam");
}

// ----------------------------------------------------------------- learn
function LearnPanel({ c, s, train, test, settings }: { c: TesterConfig; s: ScamState; train: Message[]; test: Message[]; settings: ReturnType<typeof ruleSettings> }) {
  const live = parseExamples(s.examplesText, c.examples);
  const learned = React.useMemo(() => learnedModel(c, train, s.learnedFrom), [c, train, s.learnedFrom]);
  const headRef = React.useRef<HTMLHeadingElement>(null);
  const stale = s.learnedFrom !== null && s.learnedFrom !== s.examplesText;
  const cut = c.learner.blockAtPercent;
  const final = s.final ? parseRules(s.final.rulesText, settings) : null;
  const learnedScore = learned ? scoreSet(test, (m) => scamPercent(learned.model, m.text) >= cut) : null;

  return (
    <div className="grid gap-4">
      <p className="text-sm">
        The built-in detector reads the {train.length} training messages and their labels. It counts which words show up more in scams and which in normal messages.
        No rules needed. It is not a live AI: it runs in your browser.
      </p>
      <div>
        <label htmlFor="examples-box" className="font-semibold">
          Add training examples (optional)
        </label>
        <p className="text-xs text-muted-foreground">One per line, starting with scam: or ok:. Made-up messages only.</p>
        <textarea
          id="examples-box"
          value={s.examplesText}
          onChange={(e) => setScam({ examplesText: e.target.value })}
          rows={6}
          spellCheck={false}
          placeholder={"scam: U h4ve w0n a pr1ze, cl4im it n0w\nok: We won the quiz night, free snacks for everyone"}
          className="mt-1 w-full rounded-md border-[1.5px] border-line-strong bg-card p-2 font-mono text-sm"
        />
        <p className="text-xs text-muted-foreground" aria-live="polite">
          {live.examples.length} {live.examples.length === 1 ? "example" : "examples"} read{live.skipped.length ? `, ${live.skipped.length} skipped` : ""}.
        </p>
      </div>
      <SkippedList skipped={live.skipped} />
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          onClick={() => {
            setScam({ learnedFrom: s.examplesText });
            emitReward({ kind: "learn" });
            requestAnimationFrame(() => headRef.current?.focus());
          }}
        >
          <Brain aria-hidden="true" /> {s.learnedFrom === null ? "Learn from examples" : "Learn again"}
        </Button>
        {stale && <p className="text-sm font-semibold text-retry">Your examples changed. Press Learn again.</p>}
      </div>

      {learned && learnedScore && (
        <div className="grid gap-3">
          <h3 ref={headRef} tabIndex={-1} className="font-bold">
            Learned from {train.length + learned.added} messages{learned.added ? ` (${learned.added} added by you)` : ""}
          </h3>
          <div>
            <p className="text-sm font-semibold">Top {c.learner.topClues} clue words</p>
            <ol className="mt-1 flex flex-wrap gap-1.5">
              {topClues(learned.model, c.learner.topClues).map((w, i) => (
                <li key={w} className="rounded-pill bg-secondary px-2.5 py-0.5 text-sm font-semibold text-secondary-foreground">
                  {i + 1}. {w}
                </li>
              ))}
            </ol>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[20rem] text-left text-sm">
              <caption className="mb-1 text-left font-semibold">Both detectors on the same {test.length} test messages</caption>
              <thead>
                <tr className="border-b">
                  <th scope="col" className="py-1 pr-2"></th>
                  <th scope="col" className="py-1 pr-2">Right</th>
                  <th scope="col" className="py-1 pr-2">Scams missed</th>
                  <th scope="col" className="py-1">Real messages blocked</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b">
                  <th scope="row" className="py-1 pr-2">Your rules</th>
                  {final ? (
                    (() => {
                      const sc = scoreSet(test, (m) => scoreWithRules(m.text, final.rules, s.final!.blockAt).scam);
                      return (
                        <>
                          <td className="tabular-nums">{sc.right} of {sc.total}</td>
                          <td className="tabular-nums">{sc.missed}</td>
                          <td className="tabular-nums">{sc.falseAlarms}</td>
                        </>
                      );
                    })()
                  ) : (
                    <td colSpan={3} className="text-muted-foreground">Run the final test on the Rules tab first.</td>
                  )}
                </tr>
                <tr>
                  <th scope="row" className="py-1 pr-2">Learned model</th>
                  <td className="tabular-nums">{learnedScore.right} of {learnedScore.total}</td>
                  <td className="tabular-nums">{learnedScore.missed}</td>
                  <td className="tabular-nums">{learnedScore.falseAlarms}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-xs text-muted-foreground">Seeing the learned model&apos;s score doesn&apos;t add to your final-test runs.</p>
          {s.finalRuns > 0 ? (
            <>
              <p className="text-sm">Tap a test message to see which words swayed the learned model.</p>
              <ul className="grid gap-1.5">
                {[...test]
                  .sort((a, b) => Number((scamPercent(learned.model, b.text) >= cut) !== (b.label === "scam")) - Number((scamPercent(learned.model, a.text) >= cut) !== (a.label === "scam")))
                  .map((m) => (
                    <LearnedMessage key={m.id} m={m} model={learned.model} cut={cut} />
                  ))}
              </ul>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">The test messages stay hidden until you run the final test.</p>
          )}
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------------- try
function TryPanel({ c, s, train, settings }: { c: TesterConfig; s: ScamState; train: Message[]; settings: ReturnType<typeof ruleSettings> }) {
  const parsed = parseRules(s.rulesText, settings);
  const learned = React.useMemo(() => learnedModel(c, train, s.learnedFrom), [c, train, s.learnedFrom]);
  const text = s.tryText.trim();
  const personal = text && looksPersonal(text);
  const r = text && !personal ? scoreWithRules(text, parsed.rules, s.blockAt) : null;
  const pct = text && !personal && learned ? scamPercent(learned.model, text) : null;
  return (
    <div className="grid gap-3">
      <label htmlFor="try-box" className="font-semibold">
        Type a made-up message
      </label>
      <input
        id="try-box"
        value={s.tryText}
        onChange={(e) => setScam({ tryText: e.target.value })}
        autoComplete="off"
        maxLength={300}
        className="min-h-11 w-full rounded-md border-[1.5px] border-line-strong bg-card px-3"
      />
      <div className="flex flex-wrap gap-2">
        {c.tryMessages.map((m) => (
          <Button key={m} type="button" variant="outline" size="sm" className="min-h-11" onClick={() => setScam({ tryText: m })}>
            {m}
          </Button>
        ))}
      </div>
      <div aria-live="polite" className="grid gap-2">
        {personal && <p className="rounded-md bg-retry-soft p-3 font-semibold">{c.examples.refuseMessage}</p>}
        {r && (
          <div className="rounded-md bg-muted p-3">
            <p>
              <strong>Your rules:</strong> {r.scam ? "SCAM" : "OK"}, score {r.score} (blocks at {s.blockAt})
            </p>
            <p className="text-sm text-muted-foreground">
              {r.fired.length ? `Fired: ${r.fired.map((f) => `${f.phrase} ${f.points > 0 ? "+" : ""}${f.points}`).join(", ")}` : "No rules fired."}
            </p>
          </div>
        )}
        {text && !personal && (
          <div className="rounded-md bg-muted p-3">
            {pct === null ? (
              <p>
                <strong>Learned model:</strong> press Learn from examples first.
              </p>
            ) : (
              <p>
                <strong>Learned model:</strong> {pct >= c.learner.blockAtPercent ? "SCAM" : "OK"}, {Math.round(pct)}% sure it&apos;s a scam
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ card
function CardPanel({ c, s, train, test, settings, done }: { c: TesterConfig; s: ScamState; train: Message[]; test: Message[]; settings: ReturnType<typeof ruleSettings>; done: string[] }) {
  const learned = React.useMemo(() => learnedModel(c, train, s.learnedFrom), [c, train, s.learnedFrom]);
  const final = s.final ? parseRules(s.final.rulesText, settings) : null;
  const rs = final ? scoreSet(test, (m) => scoreWithRules(m.text, final.rules, s.final!.blockAt).scam) : null;
  const ls = learned ? scoreSet(test, (m) => scamPercent(learned.model, m.text) >= c.learner.blockAtPercent) : null;
  const line = (sc: Score | null, none: string) =>
    sc ? `${sc.right} of ${sc.total} right · missed ${sc.missed} ${sc.missed === 1 ? "scam" : "scams"} · ${sc.falseAlarms} ${sc.falseAlarms === 1 ? "false alarm" : "false alarms"}` : none;
  const tryText = s.tryText.trim();
  const tr = tryText && !looksPersonal(tryText) ? scoreWithRules(tryText, parseRules(s.rulesText, settings).rules, s.blockAt) : null;
  return (
    <div className="grid gap-3">
      <div className="rounded-lg border-2 border-primary bg-background p-4">
        <h3 className="font-display text-lg font-bold">My detector</h3>
        <dl className="mt-2 grid gap-2 text-sm">
          <div>
            <dt className="font-bold">AI rules (final test)</dt>
            <dd>{line(rs, "Not tested yet: run the final test on the Rules tab.")}</dd>
          </div>
          <div>
            <dt className="font-bold">Learned model</dt>
            <dd>{line(ls, "Not trained yet: press Learn from examples.")}</dd>
          </div>
          {tr && (
            <div>
              <dt className="font-bold">Try a message</dt>
              <dd>
                &ldquo;{tryText}&rdquo; → <strong>{tr.scam ? "SCAM" : "OK"}</strong>, score {tr.score} (blocks at {s.blockAt})
              </dd>
            </div>
          )}
          <div>
            <dt className="font-bold">Final test runs</dt>
            <dd>{s.finalRuns}</dd>
          </div>
        </dl>
        <h4 className="mt-3 font-bold">Done checklist</h4>
        <ul className="mt-1 grid gap-1 text-sm">
          {done.map((d, i) => (
            <li key={i} className="flex gap-2">
              <span aria-hidden="true">{s.checklist[i] ? "✅" : "⬜"}</span>
              <span>
                <span className="sr-only">{s.checklist[i] ? "Done: " : "Not done yet: "}</span>
                {d}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <p className="text-sm text-muted-foreground">Take a screenshot to keep it. The app doesn&apos;t post or share anything.</p>
    </div>
  );
}

// ----------------------------------------------------- checklist (page)
/** only: show just these items (1-based), e.g. the ones a lesson is about. */
export function DoneChecklist({ c, done, only }: { c: TesterConfig; done: string[]; only?: number[] }) {
  const { s } = useTester(c, done.length);
  return (
    <ul className="grid gap-2">
      {done.map((d, i) => (only && !only.includes(i + 1) ? null :
        <li key={i}>
          <label className="flex cursor-pointer items-start gap-3 rounded-md border-2 bg-card p-3">
            <input
              type="checkbox"
              checked={!!s.checklist[i]}
              onChange={(e) => setScam((st) => ({ checklist: done.map((_, j) => (j === i ? e.target.checked : !!st.checklist[j])) }))}
              className="mt-1 size-5 shrink-0 accent-[var(--primary)]"
            />
            <span>
              <strong>{i + 1}.</strong> {d}
            </span>
          </label>
        </li>
      ))}
    </ul>
  );
}

// ------------------------------------------------------ per-step buttons
export function StepActions({ c, done, sample, stepId }: { c: TesterConfig; done: string[]; sample: string; stepId: string }) {
  const { s } = useTester(c, done.length);
  const [msg, setMsg] = React.useState("");
  const prompt = c.prompts[sample];
  const reply = c.sampleReplies[sample];
  if (!prompt && !reply) return null;

  function goTester(tab: string) {
    setScam({ tab });
    requestAnimationFrame(() => document.getElementById("scam-tester")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  function useSample() {
    if (!reply) return;
    const add = (old: string, extra: string) => (old.trim() ? old.replace(/\s*$/, "\n") + extra.trim() : extra.trim());
    if (sample === "prompt") {
      if (s.rulesText.trim() && !window.confirm("Replace what's in your Rules box with the sample AI reply?")) return;
      setScam({ rulesText: reply.rules.trim() });
      setMsg("Sample reply pasted into the Rules box.");
      goTester("rules");
    } else if (reply.examples) {
      setScam((st) => ({ examplesText: add(st.examplesText, reply.examples), rulesText: reply.rules ? add(st.rulesText, reply.rules) : st.rulesText }));
      setMsg("Sample examples added to Add training examples, and sample rules added to the end of your Rules box.");
      goTester("learn");
    } else {
      setScam((st) => ({ rulesText: add(st.rulesText, reply.rules) }));
      setMsg("Sample rules added to the end of your Rules box.");
      goTester("rules");
    }
  }

  return (
    <div className="mt-4 grid gap-2 rounded-md bg-muted p-3">
      <div className="flex flex-wrap gap-2">
        {prompt && <CopyButton label={stepId === "prompt" ? "Copy prompt starter" : stepId === "improve" ? "Copy follow-up prompt" : "Copy prompt"} text={() => prompt} />}
        {stepId === "improve" && (
          <CopyButton
            label="Copy missed scams"
            text={() => missedScamsText(c, s)}
            variant="outline"
            disabled={!s.lastRun}
            hint="Run your rules on the training messages first."
          />
        )}
        {reply && (
          <Button type="button" variant="outline" onClick={useSample}>
            <ClipboardCopy aria-hidden="true" /> Use a sample AI reply
          </Button>
        )}
      </div>
      <p aria-live="polite" className="text-sm">
        {msg}
      </p>
    </div>
  );
}

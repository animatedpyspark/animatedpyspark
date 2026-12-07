import React, { useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Clock,
  Cpu,
  AlertTriangle,
  Zap,
  ShieldCheck,
  Terminal,
  Copy,
  Check,
  ArrowLeft,
  ArrowRight,
  Brain,
  Sliders,
  HelpCircle,
} from 'lucide-react';
import { Topic, Track, PlanLine } from '../types/curriculum';
import { SimulatorRegistry } from './simulators/SimulatorRegistry';

interface TopicViewProps {
  topic: Topic;
  track: Track;
  isCompleted: boolean;
  onToggleComplete: (topicId: string) => void;
  prevTopic: Topic | null;
  nextTopic: Topic | null;
  onSelectTopic: (topicId: string) => void;
}

const PLAN_STYLE: Record<NonNullable<PlanLine['highlight']>, string> = {
  codegen: 'border-l-cyan-400 bg-cyan-500/5 text-cyan-300',
  shuffle: 'border-l-violet-400 bg-violet-500/10 text-violet-300',
  broadcast: 'border-l-emerald-400 bg-emerald-500/10 text-emerald-300',
  scan: 'border-l-amber-400 bg-amber-500/10 text-amber-300',
  skew: 'border-l-rose-400 bg-rose-500/10 text-rose-300',
  normal: 'border-l-slate-500 bg-slate-800/30 text-slate-200',
};

export const TopicView: React.FC<TopicViewProps> = ({
  topic,
  track,
  isCompleted,
  onToggleComplete,
  prevTopic,
  nextTopic,
  onSelectTopic,
}) => {
  const [copiedBlock, setCopiedBlock] = useState<'bad' | 'good' | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});

  const copyCode = (text: string, which: 'bad' | 'good') => {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopiedBlock(which);
    setTimeout(() => setCopiedBlock(null), 1600);
  };

  return (
    <article className="space-y-8 pb-20">
      {/* Topic Hero Header */}
      <header className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-orange-500/15 px-2.5 py-1 font-mono text-xs font-bold text-orange-400">
              MODULE {String(topic.number).padStart(2, '0')}
            </span>
            <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)]">
              {track.badgeText}: {track.title}
            </span>
            <span className="rounded-md bg-cyan-500/10 px-2.5 py-1 text-xs font-medium text-cyan-400">
              {topic.difficulty}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
              <Clock className="h-3.5 w-3.5" />
              {topic.readMinutes} min · {topic.sparkVersions}
            </span>
            <button
              type="button"
              onClick={() => onToggleComplete(topic.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                isCompleted
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-400'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-emerald-500/40 hover:text-emerald-400'
              }`}
            >
              {isCompleted ? (
                <CheckCircle2 className="h-3.5 w-3.5" />
              ) : (
                <Circle className="h-3.5 w-3.5" />
              )}
              {isCompleted ? 'Mastered' : 'Mark Complete'}
            </button>
          </div>
        </div>

        <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
          {topic.title}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
          {topic.tagline}
        </p>

        {/* Mental Model + Scale Impact Dual Callouts */}
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-cyan-500/25 bg-cyan-500/5 p-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-400">
              <Brain className="h-3.5 w-3.5" />
              Core Mental Model
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
              {topic.mentalModel}
            </p>
          </div>

          <div className="rounded-xl border border-orange-500/25 bg-orange-500/5 p-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-orange-400">
              <Zap className="h-3.5 w-3.5" />
              Why It Matters at 10TB Scale
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
              {topic.scaleImpact}
            </p>
          </div>
        </div>
      </header>

      {/* Interactive Animated Simulator Stage */}
      <section className="rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 sm:p-6 shadow-md">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-orange-500/15 text-orange-400">
              <Cpu className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                Interactive Execution Simulator
              </h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                Press Animate or step manually through internal Spark states and tweak parameters live
              </p>
            </div>
          </div>
        </div>

        <SimulatorRegistry simulatorId={topic.simulatorId} />
      </section>

      {/* Deep Internals Breakdown */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-bold text-[var(--text-primary)]">
            Deep Engine Mechanics
          </h2>
          <span className="h-px flex-1 bg-[var(--border-subtle)]" />
        </div>

        <div className="space-y-4">
          {topic.deepSections.map((sec, idx) => (
            <div
              key={idx}
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-bold text-[var(--text-primary)]">
                  {sec.title}
                </h3>
                {sec.badge && (
                  <span className="rounded-md border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-cyan-400">
                    {sec.badge}
                  </span>
                )}
              </div>

              <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
                {sec.summary}
              </p>

              <div className="mt-4 space-y-3">
                {sec.bullets.map((b, bIdx) => (
                  <div
                    key={bIdx}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/45 p-3.5"
                  >
                    <div className="text-xs font-bold text-[var(--text-primary)]">
                      {b.label}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {b.detail}
                    </p>
                  </div>
                ))}
              </div>

              {sec.callout && (
                <div
                  className={`mt-4 flex gap-3 rounded-xl border p-3.5 ${
                    sec.callout.type === 'warning'
                      ? 'border-rose-500/30 bg-rose-500/10'
                      : sec.callout.type === 'performance'
                        ? 'border-emerald-500/30 bg-emerald-500/10'
                        : 'border-amber-500/30 bg-amber-500/10'
                  }`}
                >
                  <div className="mt-0.5 shrink-0">
                    {sec.callout.type === 'warning' ? (
                      <AlertTriangle className="h-4 w-4 text-rose-400" />
                    ) : sec.callout.type === 'performance' ? (
                      <Zap className="h-4 w-4 text-emerald-400" />
                    ) : (
                      <ShieldCheck className="h-4 w-4 text-amber-400" />
                    )}
                  </div>
                  <div>
                    <div className="text-xs font-bold text-[var(--text-primary)]">
                      {sec.callout.title}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {sec.callout.body}
                    </p>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Annotated Physical Plan Inspector */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <Terminal className="h-4 w-4 text-cyan-400" />
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            Annotated Physical Plan (`df.explain()`)
          </h2>
        </div>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          {topic.physicalPlan.queryContext}
        </p>

        <div className="mt-4 overflow-x-auto rounded-xl border border-slate-800 bg-[var(--bg-code)] p-4 font-mono text-xs">
          <div className="min-w-[640px] space-y-2">
            {topic.physicalPlan.lines.map((line, idx) => (
              <div
                key={idx}
                className={`flex flex-col gap-1 rounded-lg border-l-2 px-3 py-2 lg:flex-row lg:items-center lg:justify-between lg:gap-4 ${
                  PLAN_STYLE[line.highlight || 'normal']
                }`}
              >
                <div
                  className="font-semibold break-all"
                  style={{ paddingLeft: `${line.indent * 14}px` }}
                >
                  {line.operator}
                </div>
                <div className="shrink-0 text-[11px] font-sans text-slate-400">
                  // {line.annotation}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PySpark Production Code Lab */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6">
        <h2 className="text-base font-bold text-[var(--text-primary)]">
          {topic.codeExample.title}
        </h2>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          {topic.codeExample.subtitle}
        </p>

        <div className="mt-4 grid gap-4 xl:grid-cols-2">
          {topic.codeExample.badCode && (
            <div className="flex flex-col overflow-hidden rounded-xl border border-rose-500/30 bg-[var(--bg-code)]">
              <div className="flex items-center justify-between border-b border-rose-500/20 bg-rose-500/10 px-3.5 py-2">
                <span className="text-xs font-semibold text-rose-300">
                  {topic.codeExample.badCode.label}
                </span>
                <button
                  type="button"
                  onClick={() => copyCode(topic.codeExample.badCode!.code, 'bad')}
                  className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] text-slate-300 hover:bg-white/10"
                >
                  {copiedBlock === 'bad' ? (
                    <Check className="h-3 w-3 text-emerald-400" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                  Copy
                </button>
              </div>
              <pre className="flex-1 overflow-x-auto p-4 font-mono text-[11.5px] leading-relaxed text-slate-200">
                <code>{topic.codeExample.badCode.code}</code>
              </pre>
              <div className="border-t border-rose-500/20 bg-rose-950/30 px-3.5 py-2.5 text-[11px] leading-relaxed text-rose-200">
                <strong className="text-rose-400">Why it struggles: </strong>
                {topic.codeExample.badCode.whySlow}
              </div>
            </div>
          )}

          <div
            className={`flex flex-col overflow-hidden rounded-xl border border-emerald-500/30 bg-[var(--bg-code)] ${
              !topic.codeExample.badCode ? 'xl:col-span-2' : ''
            }`}
          >
            <div className="flex items-center justify-between border-b border-emerald-500/20 bg-emerald-500/10 px-3.5 py-2">
              <span className="text-xs font-semibold text-emerald-300">
                {topic.codeExample.goodCode.label}
              </span>
              <button
                type="button"
                onClick={() => copyCode(topic.codeExample.goodCode.code, 'good')}
                className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] text-slate-300 hover:bg-white/10"
              >
                {copiedBlock === 'good' ? (
                  <Check className="h-3 w-3 text-emerald-400" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
                Copy
              </button>
            </div>
            <pre className="flex-1 overflow-x-auto p-4 font-mono text-[11.5px] leading-relaxed text-slate-200">
              <code>{topic.codeExample.goodCode.code}</code>
            </pre>
            <div className="border-t border-emerald-500/20 bg-emerald-950/30 px-3.5 py-2.5 text-[11px] leading-relaxed text-emerald-200">
              <strong className="text-emerald-400">Why it scales: </strong>
              {topic.codeExample.goodCode.whyFast}
            </div>
          </div>
        </div>
      </section>

      {/* Production Spark Config Tuning Knobs */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <Sliders className="h-4 w-4 text-amber-400" />
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            Production Configuration Knobs (`spark.conf`)
          </h2>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[600px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                <th className="py-2.5 pr-4">Config Key</th>
                <th className="py-2.5 pr-4">Default</th>
                <th className="py-2.5 pr-4">Production Guidance</th>
                <th className="py-2.5">Internal Impact</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {topic.tuningKnobs.map((knob) => (
                <tr key={knob.key}>
                  <td className="py-3 pr-4 align-top font-mono font-semibold text-cyan-400">
                    {knob.key}
                  </td>
                  <td className="py-3 pr-4 align-top font-mono text-[var(--text-muted)]">
                    {knob.defaultVal}
                  </td>
                  <td className="py-3 pr-4 align-top font-mono text-emerald-400">
                    {knob.recommended}
                  </td>
                  <td className="py-3 align-top leading-relaxed text-[var(--text-secondary)]">
                    {knob.impact}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Scenario Mastery Check */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <HelpCircle className="h-4 w-4 text-violet-400" />
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            Staff-Level Scenario Check
          </h2>
        </div>

        <div className="mt-4 space-y-5">
          {topic.quiz.map((q, qIdx) => {
            const chosen = quizAnswers[q.id];
            const answered = chosen !== undefined;

            return (
              <div
                key={q.id}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-4"
              >
                <p className="text-xs font-semibold leading-relaxed text-[var(--text-primary)] sm:text-sm">
                  <span className="mr-2 font-mono text-violet-400">Q{qIdx + 1}.</span>
                  {q.scenario}
                </p>

                <div className="mt-3 grid gap-2">
                  {q.options.map((opt, oIdx) => {
                    const isSelected = chosen === oIdx;
                    const isRight = oIdx === q.correctIndex;

                    let style =
                      'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-violet-500/40';
                    if (answered) {
                      if (isRight) {
                        style =
                          'border-emerald-500/60 bg-emerald-500/15 text-emerald-300 font-medium';
                      } else if (isSelected && !isRight) {
                        style =
                          'border-rose-500/60 bg-rose-500/15 text-rose-300';
                      } else {
                        style =
                          'border-[var(--border-subtle)] bg-[var(--bg-surface)]/50 text-[var(--text-muted)] opacity-60';
                      }
                    }

                    return (
                      <button
                        key={oIdx}
                        type="button"
                        onClick={() =>
                          setQuizAnswers((prev) => ({ ...prev, [q.id]: oIdx }))
                        }
                        className={`rounded-lg border px-3.5 py-2.5 text-left text-xs transition ${style}`}
                      >
                        <span className="mr-2 font-mono opacity-70">
                          {String.fromCharCode(65 + oIdx)}.
                        </span>
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {answered && (
                  <div className="mt-3 rounded-lg border border-cyan-500/25 bg-cyan-500/5 px-3.5 py-2.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    <strong className="text-cyan-400">Deep Explanation: </strong>
                    {q.explanation}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Prev / Next Navigation Footer */}
      <footer className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-t border-[var(--border-subtle)] pt-6">
        {prevTopic ? (
          <button
            type="button"
            onClick={() => onSelectTopic(prevTopic.id)}
            className="flex items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 text-left transition hover:border-orange-500/40"
          >
            <ArrowLeft className="h-4 w-4 text-[var(--text-muted)]" />
            <div>
              <div className="text-[10px] font-mono uppercase text-[var(--text-muted)]">
                Previous Module
              </div>
              <div className="text-xs font-semibold text-[var(--text-primary)]">
                #{prevTopic.number} {prevTopic.shortTitle}
              </div>
            </div>
          </button>
        ) : (
          <div />
        )}

        {nextTopic && (
          <button
            type="button"
            onClick={() => {
              if (!isCompleted) onToggleComplete(topic.id);
              onSelectTopic(nextTopic.id);
            }}
            className="flex items-center justify-end gap-3 rounded-xl border border-orange-500/35 bg-gradient-to-r from-orange-500/10 to-amber-500/10 px-4 py-3 text-right transition hover:border-orange-400"
          >
            <div>
              <div className="text-[10px] font-mono uppercase text-orange-400">
                Complete & Continue
              </div>
              <div className="text-xs font-semibold text-[var(--text-primary)]">
                #{nextTopic.number} {nextTopic.shortTitle}
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-orange-400" />
          </button>
        )}
      </footer>
    </article>
  );
};

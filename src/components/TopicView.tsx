import React, { useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Clock,
  AlertTriangle,
  Zap,
  ShieldCheck,
  Terminal,
  Copy,
  Check,
  ArrowLeft,
  ArrowRight,
  Lightbulb,
  BookOpen,
  Code2,
  Sliders,
  HelpCircle,
  Cpu,
  RotateCcw,
} from 'lucide-react';
import { Topic, Track, PlanLine, ExperienceLevel } from '../types/curriculum';
import { SimulatorRegistry } from './simulators/SimulatorRegistry';
import { RichInlineText } from './RichInlineText';
import { InlineVisualBlock } from './visuals/InlineVisualBlock';

interface TopicViewProps {
  topic: Topic;
  track: Track;
  isCompleted: boolean;
  onToggleComplete: (topicId: string) => void;
  prevTopic: Topic | null;
  nextTopic: Topic | null;
  onSelectTopic: (topicId: string) => void;
}

type StudioTab = 'guide' | 'plan' | 'code' | 'knobs' | 'quiz';

const PLAN_STYLE: Record<NonNullable<PlanLine['highlight']>, string> = {
  codegen: 'border-l-cyan-400 bg-cyan-500/10 text-cyan-200',
  shuffle: 'border-l-violet-400 bg-violet-500/10 text-violet-200',
  broadcast: 'border-l-emerald-400 bg-emerald-500/10 text-emerald-200',
  scan: 'border-l-amber-400 bg-amber-500/10 text-amber-200',
  skew: 'border-l-rose-400 bg-rose-500/10 text-rose-200',
  normal: 'border-l-slate-500 bg-slate-800/40 text-slate-200',
};

const LEVEL_META: Record<
  ExperienceLevel,
  { label: string; short: string; tag: string; accent: string }
> = {
  zero: {
    label: 'Level 0 · From Zero',
    short: '0 · From Zero',
    tag: 'text-amber-600 dark:text-amber-400',
    accent: 'border-l-amber-500',
  },
  practitioner: {
    label: 'Level 1 · Practitioner',
    short: '1 · Practitioner',
    tag: 'text-emerald-600 dark:text-emerald-400',
    accent: 'border-l-emerald-500',
  },
  internals: {
    label: 'Level 2 · Engine Internals',
    short: '2 · Internals',
    tag: 'text-indigo-600 dark:text-indigo-400',
    accent: 'border-l-indigo-500',
  },
  principal: {
    label: 'Level 3 · 40-Yr Principal',
    short: '3 · Principal',
    tag: 'text-violet-600 dark:text-violet-400',
    accent: 'border-l-violet-500',
  },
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
  const [studioTab, setStudioTab] = useState<StudioTab>('guide');
  const [activeLevel, setActiveLevel] = useState<ExperienceLevel | 'all'>('all');
  const [copiedBlock, setCopiedBlock] = useState<string | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});

  const copyCode = (text: string, which: string) => {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopiedBlock(which);
    setTimeout(() => setCopiedBlock(null), 1600);
  };

  const visibleSections =
    activeLevel === 'all'
      ? topic.deepSections
      : topic.deepSections.filter((s) => s.level === activeLevel);

  const levelsOrder: ExperienceLevel[] = ['zero', 'practitioner', 'internals', 'principal'];
  const currentLvlIdx = activeLevel === 'all' ? -1 : levelsOrder.indexOf(activeLevel);

  return (
    <article className="animate-view-enter space-y-8 pb-20">
      {/* Compact Editorial Lesson Header */}
      <header className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
            <span className="rounded-md bg-indigo-50 px-2.5 py-0.5 font-bold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
              LESSON {String(topic.number).padStart(2, '0')}
            </span>
            <span className="text-[var(--text-muted)]">{track.title}</span>
            <span className="text-[var(--text-muted)]">·</span>
            <span className="flex items-center gap-1 text-[var(--text-muted)]">
              <Clock className="h-3 w-3" />
              {topic.readMinutes}m
            </span>
          </div>

          <button
            type="button"
            onClick={() => onToggleComplete(topic.id)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              isCompleted
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-emerald-500/40'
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

        <h1 className="max-w-4xl text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl leading-tight">
          <RichInlineText text={topic.title} />
        </h1>

        <p className="max-w-3xl text-sm leading-relaxed text-[var(--text-secondary)]">
          <RichInlineText text={topic.tagline} />
        </p>

        {/* 3-Pillar Concept Clarity Blueprint */}
        <div className="grid gap-3 pt-1 lg:grid-cols-3">
          <div className="elevated-card flex items-start gap-2.5 rounded-xl border border-amber-500/25 bg-amber-50/70 px-4 py-3.5 text-[13px] leading-relaxed text-[var(--text-secondary)] dark:bg-amber-500/10">
            <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <div>
              <div className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                1. Everyday Intuition
              </div>
              <div className="mt-1">
                <RichInlineText text={topic.zeroAnalogy} />
              </div>
            </div>
          </div>

          <div className="elevated-card flex items-start gap-2.5 rounded-xl border border-indigo-500/25 bg-indigo-50/60 px-4 py-3.5 text-[13px] leading-relaxed text-[var(--text-secondary)] dark:bg-indigo-500/10">
            <Cpu className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
            <div>
              <div className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                2. Core Engine Rule
              </div>
              <div className="mt-1">
                <RichInlineText text={topic.mentalModel} />
              </div>
            </div>
          </div>

          <div className="elevated-card flex items-start gap-2.5 rounded-xl border border-emerald-500/25 bg-emerald-50/60 px-4 py-3.5 text-[13px] leading-relaxed text-[var(--text-secondary)] dark:bg-emerald-500/10">
            <Zap className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <div>
              <div className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                3. Real-World Scale Impact
              </div>
              <div className="mt-1">
                <RichInlineText text={topic.scaleImpact} />
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Visual Interactive Animation Theater */}
      <section className="space-y-2">
        <SimulatorRegistry simulatorId={topic.simulatorId} />
      </section>

      {/* Focused Tabbed Deep-Learning Workspace */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-center gap-1.5 border-b border-[var(--border-subtle)] pb-2.5">
          {(
            [
              ['guide', 'Complete Guide (0→40 Yrs)', BookOpen],
              ['plan', 'Physical Plan', Terminal],
              ['code', 'Code Lab', Code2],
              ['knobs', 'Config Knobs', Sliders],
              ['quiz', `Practice Check (${topic.quiz.length})`, HelpCircle],
            ] as [StudioTab, string, React.FC<{ className?: string }>][]
          ).map(([id, label, Icon]) => {
            const active = studioTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setStudioTab(id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            );
          })}
        </div>

        {/* TAB 1: Focused Progressive Depth Guide */}
        {studioTab === 'guide' && (
          <div className="animate-view-enter space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveLevel('all')}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                    activeLevel === 'all'
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  Complete Tutorial (All Levels)
                </button>
                {levelsOrder.map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setActiveLevel(lvl)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                      activeLevel === lvl
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {LEVEL_META[lvl].short}
                  </button>
                ))}
              </div>
            </div>

            <div className="max-w-4xl space-y-12">
              {visibleSections.map((sec, idx) => {
                const meta = LEVEL_META[sec.level];
                const codeKey = `sec-${idx}`;
                return (
                  <section
                    key={idx}
                    className={`elevated-card rounded-2xl border border-[var(--border-subtle)] border-l-4 p-6 sm:p-7 space-y-5 ${meta.accent}`}
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                        <span className={`font-bold uppercase tracking-wider ${meta.tag}`}>
                          {meta.label}
                        </span>
                        {sec.badge && (
                          <span className="rounded-md bg-[var(--bg-elevated)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--text-muted)]">
                            {sec.badge}
                          </span>
                        )}
                      </div>

                      <h3 className="text-xl font-extrabold tracking-tight text-[var(--text-primary)] leading-snug">
                        <RichInlineText text={sec.title} />
                      </h3>

                      <p className="concept-prose">
                        <RichInlineText text={sec.summary} />
                      </p>
                    </div>

                    {/* SparkByExamples-Style Syntax & Parameters Reference */}
                    {sec.syntax && (
                      <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)]">
                        <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/75 px-4 py-2 font-mono text-[11px] font-bold text-indigo-700 dark:text-indigo-300">
                          Syntax &amp; Parameters
                        </div>
                        <div className="bg-[var(--bg-code)] px-4 py-3 font-mono text-xs text-cyan-200 overflow-x-auto">
                          <code>{sec.syntax.signature}</code>
                        </div>
                        {sec.syntax.params.length > 0 && (
                          <div className="divide-y divide-[var(--border-subtle)] px-4 text-[13px]">
                            {sec.syntax.params.map((p) => (
                              <div
                                key={p.name}
                                className="grid gap-2 py-2.5 sm:grid-cols-12 items-baseline"
                              >
                                <code className="sm:col-span-4 font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-300">
                                  {p.name}
                                </code>
                                <div className="sm:col-span-8 leading-relaxed text-[var(--text-secondary)]">
                                  <RichInlineText text={p.description} />
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                        {sec.syntax.returns && (
                          <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs text-[var(--text-muted)]">
                            <strong className="text-[var(--text-primary)]">Returns: </strong>
                            <RichInlineText text={sec.syntax.returns} />
                          </div>
                        )}
                      </div>
                    )}

                    <ol className="space-y-3 pt-1">
                      {sec.bullets.map((b, bIdx) => (
                        <li
                          key={bIdx}
                          className="flex items-start gap-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)]/70 px-4 py-4 transition hover:border-indigo-500/30"
                        >
                          <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-indigo-500/12 font-mono text-[11px] font-bold text-indigo-600 dark:text-indigo-300">
                            {String(bIdx + 1).padStart(2, '0')}
                          </span>
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="text-[15px] font-bold text-[var(--text-primary)] leading-snug">
                              <RichInlineText text={b.label} />
                            </div>
                            <div className="text-[14px] leading-relaxed text-[var(--text-secondary)]">
                              <RichInlineText text={b.detail} />
                            </div>
                          </div>
                        </li>
                      ))}
                    </ol>

                    {/* Runnable PySpark Example + Console Output Table */}
                    {sec.codeBlock && (
                      <div className="overflow-hidden rounded-xl border border-indigo-500/25 bg-[var(--bg-code)]">
                        <div className="flex items-center justify-between border-b border-white/10 bg-white/5 px-4 py-2">
                          <span className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold text-cyan-200">
                            <Code2 className="h-3.5 w-3.5 text-indigo-400" />
                            <RichInlineText text={sec.codeBlock.title} tone="darkSurface" />
                          </span>
                          <button
                            type="button"
                            onClick={() => copyCode(sec.codeBlock!.code, codeKey)}
                            className="inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono text-[10.5px] text-slate-300 hover:bg-white/10"
                          >
                            {copiedBlock === codeKey ? (
                              <Check className="h-3 w-3 text-emerald-400" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                            {copiedBlock === codeKey ? 'Copied' : 'Copy'}
                          </button>
                        </div>

                        <pre className="overflow-x-auto p-4 font-mono text-[11.5px] leading-relaxed text-slate-100">
                          <code>{sec.codeBlock.code}</code>
                        </pre>

                        {sec.codeBlock.outputTable && (
                          <div className="border-t border-white/10 bg-black/35 px-4 py-3">
                            <div className="mb-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                              Console Output (df.show())
                            </div>
                            <pre className="overflow-x-auto font-mono text-[11px] leading-snug text-emerald-200">
                              <code>{sec.codeBlock.outputTable}</code>
                            </pre>
                          </div>
                        )}

                        {sec.codeBlock.note && (
                          <div className="border-t border-white/10 bg-indigo-950/50 px-4 py-2 text-[11px] leading-relaxed text-indigo-200">
                            <RichInlineText text={sec.codeBlock.note} tone="darkSurface" />
                          </div>
                        )}
                      </div>
                    )}

                    {/* Animated Interlude Visual Directly Between Tutorial Sections */}
                    {sec.inlineAnim && <InlineVisualBlock spec={sec.inlineAnim} />}

                    {sec.callout && (
                      <div
                        className={`flex gap-3 rounded-xl border px-4 py-3 text-xs leading-relaxed ${
                          sec.callout.type === 'warning'
                            ? 'border-rose-500/30 bg-rose-500/5 text-[var(--text-secondary)]'
                            : sec.callout.type === 'performance'
                              ? 'border-emerald-500/30 bg-emerald-500/5 text-[var(--text-secondary)]'
                              : 'border-amber-500/30 bg-amber-500/5 text-[var(--text-secondary)]'
                        }`}
                      >
                        <div className="mt-0.5 shrink-0">
                          {sec.callout.type === 'warning' ? (
                            <AlertTriangle className="h-4 w-4 text-rose-500" />
                          ) : sec.callout.type === 'performance' ? (
                            <Zap className="h-4 w-4 text-emerald-500" />
                          ) : (
                            <ShieldCheck className="h-4 w-4 text-amber-500" />
                          )}
                        </div>
                        <div>
                          <div className="font-semibold text-[var(--text-primary)]">
                            <RichInlineText text={sec.callout.title} />
                          </div>
                          <div className="mt-0.5">
                            <RichInlineText text={sec.callout.body} />
                          </div>
                        </div>
                      </div>
                    )}
                  </section>
                );
              })}
            </div>

            {currentLvlIdx >= 0 && currentLvlIdx < levelsOrder.length - 1 && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setActiveLevel(levelsOrder[currentLvlIdx + 1])}
                  className="inline-flex items-center gap-2 rounded-xl border border-indigo-500/30 bg-indigo-50 px-4 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:bg-indigo-500/15 dark:text-indigo-300"
                >
                  Go Deeper: {LEVEL_META[levelsOrder[currentLvlIdx + 1]].label}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: Physical Plan */}
        {studioTab === 'plan' && (
          <div className="animate-view-enter space-y-5">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="elevated-card rounded-xl border border-[var(--border-subtle)] p-4">
                <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  Engine Mental Model
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  <RichInlineText text={topic.mentalModel} />
                </p>
              </div>
              <div className="elevated-card rounded-xl border border-[var(--border-subtle)] p-4">
                <div className="text-[11px] font-bold uppercase tracking-wider text-orange-600 dark:text-orange-400">
                  At 10TB+ Scale
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                  <RichInlineText text={topic.scaleImpact} />
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs text-[var(--text-muted)]">
                <RichInlineText text={topic.physicalPlan.queryContext} />
              </div>
              <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[var(--bg-code)] p-4 font-mono text-xs">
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
                      <div className="shrink-0 font-sans text-[11px] text-slate-400">
                        // {line.annotation}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: Code Lab */}
        {studioTab === 'code' && (
          <div className="animate-view-enter space-y-4">
            <div>
              <h3 className="text-base font-bold text-[var(--text-primary)]">
                <RichInlineText text={topic.codeExample.title} />
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                <RichInlineText text={topic.codeExample.subtitle} />
              </p>
            </div>

            <div className="grid gap-4 xl:grid-cols-2">
              {topic.codeExample.badCode && (
                <div className="flex flex-col overflow-hidden rounded-xl border border-rose-500/30 bg-[var(--bg-code)]">
                  <div className="flex items-center justify-between border-b border-rose-500/20 bg-rose-500/15 px-3.5 py-2">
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
                  <div className="border-t border-rose-500/20 bg-rose-950/40 px-3.5 py-2.5 text-[11px] leading-relaxed text-rose-200">
                    <strong className="text-rose-400">Why it struggles: </strong>
                    <RichInlineText text={topic.codeExample.badCode.whySlow} tone="darkSurface" />
                  </div>
                </div>
              )}

              <div
                className={`flex flex-col overflow-hidden rounded-xl border border-emerald-500/30 bg-[var(--bg-code)] ${
                  !topic.codeExample.badCode ? 'xl:col-span-2' : ''
                }`}
              >
                <div className="flex items-center justify-between border-b border-emerald-500/20 bg-emerald-500/15 px-3.5 py-2">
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
                <div className="border-t border-emerald-500/20 bg-emerald-950/40 px-3.5 py-2.5 text-[11px] leading-relaxed text-emerald-200">
                  <strong className="text-emerald-400">Why it scales: </strong>
                  <RichInlineText text={topic.codeExample.goodCode.whyFast} tone="darkSurface" />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: Tuning Knobs */}
        {studioTab === 'knobs' && (
          <div className="animate-view-enter elevated-card overflow-x-auto rounded-xl border border-[var(--border-subtle)] px-4">
            <table className="w-full min-w-[600px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                  <th className="py-3 pr-4">Config Key</th>
                  <th className="py-3 pr-4">Default</th>
                  <th className="py-3 pr-4">Guidance</th>
                  <th className="py-3">Impact</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {topic.tuningKnobs.map((knob) => (
                  <tr key={knob.key}>
                    <td className="py-3 pr-4 align-top font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                      {knob.key}
                    </td>
                    <td className="py-3 pr-4 align-top font-mono text-[var(--text-muted)]">
                      {knob.defaultVal}
                    </td>
                    <td className="py-3 pr-4 align-top font-mono text-emerald-600 dark:text-emerald-400">
                      <RichInlineText text={knob.recommended} />
                    </td>
                    <td className="py-3 align-top leading-relaxed text-[var(--text-secondary)]">
                      <RichInlineText text={knob.impact} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 5: Practice Check */}
        {studioTab === 'quiz' && (
          <div className="animate-view-enter space-y-4">
            <div className="elevated-card flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] px-4 py-3">
              <div className="text-xs font-semibold text-[var(--text-secondary)]">
                Score:{' '}
                <strong className="font-mono text-emerald-600 dark:text-emerald-400">
                  {
                    topic.quiz.filter((q) => quizAnswers[q.id] === q.correctIndex).length
                  }{' '}
                  / {topic.quiz.length}
                </strong>{' '}
                correct ({Object.keys(quizAnswers).length} answered)
              </div>
              {Object.keys(quizAnswers).length > 0 && (
                <button
                  type="button"
                  onClick={() => setQuizAnswers({})}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset Answers
                </button>
              )}
            </div>

            {topic.quiz.map((q, qIdx) => {
              const chosen = quizAnswers[q.id];
              const answered = chosen !== undefined;

              return (
                <div
                  key={q.id}
                  className="elevated-card rounded-xl border border-[var(--border-subtle)] p-5"
                >
                  <p className="text-sm font-semibold leading-relaxed text-[var(--text-primary)]">
                    <span className="mr-2 font-mono text-indigo-600 dark:text-indigo-400">
                      Q{qIdx + 1}.
                    </span>
                    <RichInlineText text={q.scenario} />
                  </p>

                  <div className="mt-3 grid gap-2">
                    {q.options.map((opt, oIdx) => {
                      const isSelected = chosen === oIdx;
                      const isRight = oIdx === q.correctIndex;

                      let style =
                        'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-indigo-500/40';
                      if (answered) {
                        if (isRight) {
                          style =
                            'border-emerald-500/60 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-medium';
                        } else if (isSelected && !isRight) {
                          style =
                            'border-rose-500/60 bg-rose-500/10 text-rose-700 dark:text-rose-300';
                        } else {
                          style = 'border-[var(--border-subtle)] opacity-55';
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
                          <span className="mr-2 font-mono opacity-65">
                            {String.fromCharCode(65 + oIdx)}.
                          </span>
                          <RichInlineText text={opt} />
                        </button>
                      );
                    })}
                  </div>

                  {answered && (
                    <div className="mt-3 border-l-2 border-indigo-500 pl-3 text-xs leading-relaxed text-[var(--text-secondary)]">
                      <strong className="text-indigo-600 dark:text-indigo-400">
                        Explanation:{' '}
                      </strong>
                      <RichInlineText text={q.explanation} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Prev / Next Footer */}
      <footer className="flex flex-col gap-3 border-t border-[var(--border-subtle)] pt-6 sm:flex-row sm:items-center sm:justify-between">
        {prevTopic ? (
          <button
            type="button"
            onClick={() => onSelectTopic(prevTopic.id)}
            className="elevated-card flex items-center gap-3 rounded-xl border border-[var(--border-subtle)] px-4 py-3 text-left transition hover:border-indigo-500/40"
          >
            <ArrowLeft className="h-4 w-4 text-[var(--text-muted)]" />
            <div>
              <div className="text-[10px] font-mono uppercase text-[var(--text-muted)]">
                Previous
              </div>
              <div className="text-xs font-semibold text-[var(--text-primary)]">
                #{String(prevTopic.number).padStart(2, '0')} {prevTopic.shortTitle}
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
            className="flex items-center justify-end gap-3 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 px-5 py-3 text-right text-white shadow-md shadow-indigo-500/20 transition hover:brightness-110"
          >
            <div>
              <div className="text-[10px] font-mono uppercase opacity-85">
                Complete &amp; Next Lesson
              </div>
              <div className="text-xs font-bold">
                #{String(nextTopic.number).padStart(2, '0')} {nextTopic.shortTitle}
              </div>
            </div>
            <ArrowRight className="h-4 w-4" />
          </button>
        )}
      </footer>
    </article>
  );
};

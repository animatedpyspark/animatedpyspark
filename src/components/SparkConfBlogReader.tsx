import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Flame,
  Lightbulb,
  ShieldAlert,
  Sliders,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { SparkConfEntry, SPARK_CONF_ENTRIES } from '../data/sparkConfData';
import { SPARK_CONF_ARTICLE_MAP, type SparkConfArticle } from '../data/sparkConfArticles';
import { RichInlineText, RichProseBlocks } from './RichInlineText';
import { SparkConfInteractiveSim } from './simulators/SparkConfInteractiveSim';

interface SparkConfBlogReaderProps {
  entry: SparkConfEntry;
  articleOverride?: SparkConfArticle;
  onBack: () => void;
  onSelectConf: (confId: string) => void;
  onSelectTopic: (topicId: string) => void;
  onOpenCalculator?: () => void;
}

export const SparkConfBlogReader: React.FC<SparkConfBlogReaderProps> = ({
  entry,
  articleOverride,
  onBack,
  onSelectConf,
  onSelectTopic,
  onOpenCalculator,
}) => {
  const article = articleOverride || SPARK_CONF_ARTICLE_MAP[entry.id];
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const idx = SPARK_CONF_ENTRIES.findIndex((c) => c.id === entry.id);
  const prevEntry = idx > 0 ? SPARK_CONF_ENTRIES[idx - 1] : null;
  const nextEntry = idx >= 0 && idx < SPARK_CONF_ENTRIES.length - 1 ? SPARK_CONF_ENTRIES[idx + 1] : null;

  const copyCode = (id: string, code: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedId(id);
    setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
  };

  if (!article) return null;

  const isStatic = entry.mutability.startsWith('Static');

  return (
    <div className="animate-view-enter mx-auto max-w-4xl space-y-8 pb-16">
      {/* Top Reader Breadcrumb Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 shadow-2xs">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-stage)] px-3 py-1.5 text-xs font-bold text-[var(--text-primary)] transition hover:border-sky-500/50 hover:text-sky-600 dark:hover:text-sky-300"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All {SPARK_CONF_ENTRIES.length} Featured + 700 Official Confs
        </button>

        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
          <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/12 px-2.5 py-1 font-bold text-sky-700 dark:text-sky-300">
            <Clock className="h-3 w-3" />
            {article.readTimeMin} min read
          </span>
          {onOpenCalculator && (
            <button
              type="button"
              onClick={onOpenCalculator}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 font-bold text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300"
            >
              <Sliders className="h-3 w-3" />
              Open Calc
            </button>
          )}
        </div>
      </div>

      {/* Medium-Style Editorial Article Container */}
      <article className="space-y-9 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-8 shadow-sm sm:px-10 sm:py-11">
        {/* 1. Headline & Meta Header */}
        <header className="space-y-4 border-b border-[var(--border-subtle)] pb-7">
          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
            <span className="rounded-lg border border-sky-500/35 bg-sky-500/10 px-2.5 py-1 font-bold uppercase text-sky-700 dark:text-sky-300">
              Spark Engineering Deep-Dive
            </span>
            <span className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-stage)] px-2.5 py-1 font-semibold text-[var(--text-secondary)]">
              {entry.categoryLabel}
            </span>
            <span
              className={`rounded-lg border px-2.5 py-1 font-bold ${
                isStatic
                  ? 'border-amber-500/40 bg-amber-500/12 text-amber-700 dark:text-amber-300'
                  : 'border-emerald-500/40 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
              }`}
            >
              {entry.mutability}
            </span>
          </div>

          <h1 className="text-3xl font-extrabold leading-[1.18] tracking-tight text-[var(--text-primary)] sm:text-[38px]">
            {article.headline}
          </h1>

          <p className="text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
            <RichInlineText text={article.subheadline} />
          </p>

          {/* Config Key Spec Bar */}
          <div className="grid gap-2.5 pt-2 sm:grid-cols-3 font-mono text-xs">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3">
              <div className="text-[10px] uppercase text-[var(--text-muted)]">Config Key</div>
              <div className="mt-0.5 font-bold text-sky-600 dark:text-sky-300 break-words">
                {entry.key}
              </div>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3">
              <div className="text-[10px] uppercase text-[var(--text-muted)]">Spark Default</div>
              <div className="mt-0.5 font-semibold text-[var(--text-primary)]">{entry.defaultVal}</div>
            </div>
            <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/8 p-3">
              <div className="text-[10px] uppercase text-emerald-700 dark:text-emerald-300">
                Production Target
              </div>
              <div className="mt-0.5 font-bold text-emerald-700 dark:text-emerald-200">
                {entry.recommended}
              </div>
            </div>
          </div>
        </header>

        {/* 2. Executive TL;DR Block */}
        <section className="rounded-2xl border border-emerald-500/30 bg-emerald-500/8 p-5 space-y-3">
          <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
            <Sparkles className="h-4 w-4" />
            Executive Takeaways (TL;DR)
          </div>
          <ul className="space-y-2 text-sm leading-relaxed text-[var(--text-secondary)]">
            {article.tldr.map((item, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-emerald-500" />
                <span><RichInlineText text={item} /></span>
              </li>
            ))}
          </ul>
        </section>

        {/* 3. The Wake-Up Call (Editorial Story Hook) */}
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 text-xl font-extrabold tracking-tight text-[var(--text-primary)]">
            <Flame className="h-5 w-5 text-amber-500" />
            1. The Production Problem Story
          </h2>
          <RichProseBlocks text={article.storyHook} />
        </section>

        {/* 4. REAL LIVE INTERACTIVE SIMULATOR RIGHT INSIDE THE ARTICLE */}
        <section className="space-y-3">
          <h2 className="text-xl font-extrabold tracking-tight text-[var(--text-primary)]">
            2. Interactive Live Simulator: Break &amp; Fix It Yourself
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            Toggle <strong>Simulate Problem</strong> vs <strong>Optimal Config</strong> or adjust the sliders directly below to watch how Spark reacts internally in real time.
          </p>
          <SparkConfInteractiveSim key={entry.id} article={article} />
        </section>

        {/* 5. Under the Hood Mechanics */}
        <section className="space-y-4">
          <h2 className="text-xl font-extrabold tracking-tight text-[var(--text-primary)]">
            3. {article.howInternallyWorks.heading}
          </h2>
          <div className="space-y-3.5 text-[15.5px] leading-[1.78] text-[var(--text-secondary)]">
            {article.howInternallyWorks.paragraphs.map((p, i) => (
              <RichProseBlocks key={i} text={p} className="space-y-3.5" />
            ))}
          </div>

          <div className="grid gap-3 pt-2 sm:grid-cols-3">
            {article.howInternallyWorks.bulletSteps.map((step) => (
              <div
                key={step.title}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-4 space-y-1.5"
              >
                <div className="text-xs font-bold text-indigo-600 dark:text-indigo-300">
                  {step.title}
                </div>
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  <RichInlineText text={step.detail} />
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* 6. Before vs After Code & Architecture Comparison */}
        <section className="space-y-4">
          <h2 className="text-xl font-extrabold tracking-tight text-[var(--text-primary)]">
            4. Side-by-Side Code &amp; Config Transformation
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            {/* Bad Config */}
            <div className="flex flex-col justify-between rounded-2xl border border-rose-500/35 bg-rose-500/6 p-4 space-y-3">
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase text-rose-600 dark:text-rose-300">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Before: {article.beforeCode.title}
                </div>
                <pre className="overflow-x-auto rounded-xl bg-[#090d16] p-3.5 font-mono text-[11px] leading-relaxed text-rose-200">
                  {article.beforeCode.code}
                </pre>
              </div>
              <p className="text-xs leading-relaxed text-rose-700 dark:text-rose-200">
                <strong>Why it breaks:</strong> <RichInlineText text={article.beforeCode.issue} />
              </p>
            </div>

            {/* Good Config */}
            <div className="flex flex-col justify-between rounded-2xl border border-emerald-500/40 bg-emerald-500/8 p-4 space-y-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    After: {article.afterCode.title}
                  </span>
                  <button
                    type="button"
                    onClick={() => copyCode('after', article.afterCode.code)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-emerald-500/40 bg-[var(--bg-surface)] px-2 py-1 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300"
                  >
                    {copiedId === 'after' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    {copiedId === 'after' ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <pre className="overflow-x-auto rounded-xl bg-[#090d16] p-3.5 font-mono text-[11px] leading-relaxed text-emerald-300">
                  {article.afterCode.code}
                </pre>
              </div>
              <p className="text-xs leading-relaxed text-emerald-800 dark:text-emerald-200">
                <strong>Why it wins:</strong> <RichInlineText text={article.afterCode.benefit} />
              </p>
            </div>
          </div>
        </section>

        {/* 7. Real-World Incident Retrospective */}
        <section className="rounded-2xl border border-violet-500/35 bg-violet-500/8 p-5 space-y-4">
          <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-violet-700 dark:text-violet-300">
            <Wrench className="h-4 w-4" />
            5. Real-World Incident Case Study: {entry.realWorldScenario.title}
          </div>

          <div className="grid gap-3 sm:grid-cols-2 font-mono text-xs">
            <div className="rounded-xl border border-rose-500/30 bg-[var(--bg-surface)] p-3 text-rose-700 dark:text-rose-300">
              <strong>Before:</strong> {entry.realWorldScenario.beforeMetrics}
            </div>
            <div className="rounded-xl border border-emerald-500/40 bg-[var(--bg-surface)] p-3 text-emerald-700 dark:text-emerald-300">
              <strong>After Fix:</strong> {entry.realWorldScenario.afterMetrics}
            </div>
          </div>

          <ol className="space-y-2 border-l-2 border-violet-500/35 pl-4 text-sm text-[var(--text-secondary)]">
            {article.incidentTimeline.map((line, i) => (
              <li key={i} className="leading-relaxed">
                <RichInlineText text={line} />
              </li>
            ))}
          </ol>
        </section>

        {/* 8. Decision Formula & Common Mistakes */}
        <section className="grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-amber-500/35 bg-amber-500/8 p-5 space-y-2">
            <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase text-amber-700 dark:text-amber-300">
              <Lightbulb className="h-4 w-4" />
              Rule-of-Thumb Formula
            </div>
            <p className="text-sm font-medium leading-relaxed text-[var(--text-primary)]">
              <RichInlineText text={article.formulaOrRule} />
            </p>
          </div>

          <div className="rounded-2xl border border-rose-500/30 bg-rose-500/6 p-5 space-y-2">
            <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase text-rose-600 dark:text-rose-300">
              <ShieldAlert className="h-4 w-4" />
              Common Production Mistakes
            </div>
            <ul className="space-y-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
              {article.commonMistakes.map((m, i) => (
                <li key={i}>• <RichInlineText text={m} /></li>
              ))}
            </ul>
          </div>
        </section>

        {/* Beginner vs Senior Takeaway Strip */}
        <section className="grid gap-4 md:grid-cols-2 border-t border-[var(--border-subtle)] pt-6">
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/[0.05] p-4 space-y-1.5">
            <div className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
              If You&apos;re Learning From Scratch
            </div>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              Start by confirming <code className="font-mono font-semibold">{entry.key.split(' ')[0]}</code> in Spark UI → <strong>Environment (:4040)</strong>. If it isn&apos;t listed there, Spark uses the default (<strong className="text-[var(--text-primary)]">{entry.defaultVal}</strong>). Remember{' '}
              <strong>{isStatic ? 'Static / Deploy-Time' : 'Runtime Mutable'}</strong> controls whether <code>spark.conf.set()</code> works.
            </p>
          </div>
          <div className="rounded-2xl border border-indigo-500/30 bg-indigo-500/[0.05] p-4 space-y-1.5">
            <div className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
              When Senior Engineers Bend the Default
            </div>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              Don&apos;t tune blindly across every job. Change this knob only when a specific Stage, GC, Spill, or Fetch metric justifies the trade-off — and verify before/after metrics on a representative volume run.
            </p>
          </div>
        </section>

        {/* Related Full Visual Simulator Lesson Link */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-500/30 bg-indigo-500/8 px-5 py-4">
          <div className="text-xs text-[var(--text-secondary)]">
            Want to trace the full multi-stage Spark DAG behind this config?
          </div>
          <button
            type="button"
            onClick={() => onSelectTopic(entry.linkedTopicId)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-500"
          >
            <BookOpen className="h-3.5 w-3.5" />
            Open Full Animated Engine Lesson
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </article>

      {/* Previous / Next Spark Conf Blog Navigation */}
      <div className="grid gap-3 sm:grid-cols-2">
        {prevEntry ? (
          <button
            type="button"
            onClick={() => onSelectConf(prevEntry.id)}
            className="flex cursor-pointer items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-left transition hover:border-sky-500/50"
          >
            <div className="min-w-0 pr-3">
              <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
                ← Previous Conf Blog
              </div>
              <div className="mt-0.5 truncate font-mono text-xs font-bold text-[var(--text-primary)]">
                {prevEntry.key}
              </div>
            </div>
            <ArrowLeft className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
          </button>
        ) : (
          <div />
        )}

        {nextEntry && (
          <button
            type="button"
            onClick={() => onSelectConf(nextEntry.id)}
            className="flex cursor-pointer items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-right transition hover:border-sky-500/50"
          >
            <ArrowRight className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
            <div className="min-w-0 pl-3 flex-1">
              <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
                Next Conf Blog →
              </div>
              <div className="mt-0.5 truncate font-mono text-xs font-bold text-[var(--text-primary)]">
                {nextEntry.key}
              </div>
            </div>
          </button>
        )}
      </div>
    </div>
  );
};

import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Cpu,
  Database,
  Layers,
  AlertTriangle,
  HardDrive,
  Terminal,
  Sparkles,
  Copy,
  Check,
  Code2,
  Monitor,
  Network,
  Compass,
  Clock,
  CheckCircle2,
  Lightbulb,
  Flame,
  Server,
  ArrowLeft,
  ArrowRight,
  BookOpen,
} from 'lucide-react';
import {
  FUNCTION_CATEGORIES,
  FunctionCategoryId,
  LineStageTag,
} from '../types/functionsLab';
import { FUNCTIONS_CATALOG_A } from '../data/functionsCatalogA';
import { FUNCTIONS_CATALOG_B } from '../data/functionsCatalogB';
import { FUNCTIONS_INTERNALS_META } from '../data/functionsInternalsMeta';
import { FUNCTIONS_CORNER_CASES } from '../data/functionsCornerCases';
import { FUNCTIONS_BLOG_MAP } from '../data/functionsBlogData';
import { RichInlineText, RichProseBlocks } from './RichInlineText';
import { LiveMemoryRequestFlow } from './visuals/LiveMemoryRequestFlow';
import { StepDagGraph } from './visuals/StepDagGraph';
import {
  RealSparkUiFunctionEmulator,
  SparkSessionCallScopeVisualizer,
  MemoryArchitectureDeepDive,
  SparkUiEmulatorInput,
} from './visuals/FunctionSparkUiAndScope';
import { getFunctionLineDag } from '../data/stepDagSpecs';

const ALL_FUNCTIONS = [...FUNCTIONS_CATALOG_A, ...FUNCTIONS_CATALOG_B];

function resolveDagKind(
  fnId: string,
  stageTag: LineStageTag
): SparkUiEmulatorInput['dagKind'] {
  if (stageTag === 'DRIVER PLAN' || stageTag === 'PY4J RPC' || stageTag === 'CATALYST RULE') {
    return 'lazy';
  }
  if (stageTag === 'PYTHON WORKER' || fnId === 'fn-udf-arrow-ipc') return 'python';
  if (fnId === 'fn-window-ranking-frames') return 'window';
  if (fnId === 'fn-arrays-higher-order') return 'explode';
  if (fnId === 'fn-joins-union') return 'broadcast';
  if (fnId === 'fn-rollup-cube-pivot') return 'expand';
  if (
    stageTag === 'SHUFFLE NET' ||
    fnId === 'fn-repartition-coalesce' ||
    fnId === 'fn-agg-distinct-collect'
  ) {
    return 'shuffle';
  }
  return 'narrow';
}

const STAGE_TAG_STYLE: Record<LineStageTag, string> = {
  'DRIVER PLAN': 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  'PY4J RPC': 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  'CATALYST RULE': 'bg-indigo-500/20 text-indigo-300 border-indigo-400/35',
  'NARROW CPU': 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  'SHUFFLE NET': 'bg-violet-500/20 text-violet-300 border-violet-400/35',
  'PYTHON WORKER': 'bg-orange-500/20 text-orange-300 border-orange-400/35',
  'ACTION DISK': 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
  'HEAP DANGER': 'bg-rose-500/20 text-rose-300 border-rose-500/40',
};

export const FunctionsLabView: React.FC<{
  initialFunctionId?: string | null;
  onSelectFunctionUrl?: (fnId: string) => void;
}> = ({ initialFunctionId, onSelectFunctionUrl }) => {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<FunctionCategoryId | 'all'>('all');
  const [selectedId, setSelectedId] = useState<string>(() => {
    if (initialFunctionId && ALL_FUNCTIONS.some((f) => f.id === initialFunctionId)) {
      return initialFunctionId;
    }
    return ALL_FUNCTIONS[0].id;
  });
  const [viewMode, setViewMode] = useState<'blog' | 'ide'>('blog');
  const [activeLineIdx, setActiveLineIdx] = useState<number>(0);
  const [playing, setPlaying] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [rightFocus, setRightFocus] = useState<'spark-ui' | 'call-scope' | 'memory' | 'all'>('spark-ui');

  const filteredFunctions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ALL_FUNCTIONS.filter((fn) => {
      if (catFilter !== 'all' && fn.category !== catFilter) return false;
      if (!q) return true;
      const hay = [
        fn.name,
        fn.signature,
        fn.summary,
        fn.categoryLabel,
        ...fn.coveredApiList,
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [search, catFilter]);

  const activeFn = useMemo(
    () => ALL_FUNCTIONS.find((f) => f.id === selectedId) || filteredFunctions[0] || ALL_FUNCTIONS[0],
    [selectedId, filteredFunctions]
  );

  const activeFnIdx = ALL_FUNCTIONS.findIndex((f) => f.id === activeFn.id);
  const prevFn = activeFnIdx > 0 ? ALL_FUNCTIONS[activeFnIdx - 1] : null;
  const nextFn =
    activeFnIdx >= 0 && activeFnIdx < ALL_FUNCTIONS.length - 1
      ? ALL_FUNCTIONS[activeFnIdx + 1]
      : null;

  const safeLineIdx = Math.min(activeLineIdx, activeFn.lines.length - 1);
  const currentLine = activeFn.lines[safeLineIdx] || activeFn.lines[0];
  const mem = currentLine.memorySnapshot;
  const fnMeta = FUNCTIONS_INTERNALS_META[activeFn.id];
  const cornerData = FUNCTIONS_CORNER_CASES[activeFn.id];
  const blogSpec = FUNCTIONS_BLOG_MAP[activeFn.id];
  const dagKind = resolveDagKind(activeFn.id, currentLine.stageTag);

  useEffect(() => {
    if (initialFunctionId && ALL_FUNCTIONS.some((f) => f.id === initialFunctionId)) {
      setSelectedId(initialFunctionId);
      setActiveLineIdx(0);
      setPlaying(false);
    }
  }, [initialFunctionId]);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setActiveLineIdx((idx) => (idx + 1) % activeFn.lines.length);
    }, 3400);
    return () => window.clearInterval(id);
  }, [playing, activeFn.lines.length]);

  const selectFunction = (id: string) => {
    setSelectedId(id);
    setActiveLineIdx(0);
    setPlaying(false);
    onSelectFunctionUrl?.(id);
  };

  const copyText = (key: string, text: string) => {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopiedId(key);
    setTimeout(() => setCopiedId((prev) => (prev === key ? null : prev)), 1500);
  };

  return (
    <div className="animate-view-enter space-y-6 pb-20">
      {/* Studio Hero & Function Navigator */}
      <header className="elevated-card rounded-2xl border border-[var(--border-strong)] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-0.5 font-mono text-[10.5px] font-bold text-indigo-700 dark:text-indigo-300">
              <Sparkles className="h-3 w-3" />
              ENGINEERING DEEP-DIVE BLOGS &amp; BACKEND X-RAY · DRIVER · EXECUTOR MEMORY
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-2xl">
              PySpark Functions Deep Internals &amp; Architecture Blogs ({ALL_FUNCTIONS.length} APIs)
            </h1>
            <p className="max-w-3xl text-xs sm:text-sm text-[var(--text-secondary)]">
              Read a complete Medium-style breakdown for any PySpark API: Problem Story → Production Solution → Step-by-Step Backend Driver Memory vs Executor Memory Internals → Interactive Spark UI &amp; Code X-Ray Simulator.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Layout Mode Switcher */}
            <div className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-1 font-mono text-[11px]">
              <button
                type="button"
                onClick={() => setViewMode('blog')}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 font-bold transition ${
                  viewMode === 'blog'
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" />
                Medium Blog + Sim
              </button>
              <button
                type="button"
                onClick={() => setViewMode('ide')}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 font-bold transition ${
                  viewMode === 'ide'
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Code2 className="h-3.5 w-3.5" />
                Compact IDE Split
              </button>
            </div>

            {/* Search Input */}
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--text-muted)]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search function (repartition, window, udf)..."
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] py-2 pl-9 pr-3 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none focus:border-indigo-500"
              />
            </div>
          </div>
        </div>

        {/* Category Filter Strip */}
        <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={() => setCatFilter('all')}
            className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
              catFilter === 'all'
                ? 'bg-indigo-600 text-white'
                : 'bg-[var(--bg-stage)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            All APIs ({ALL_FUNCTIONS.length})
          </button>
          {FUNCTION_CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCatFilter(c.id)}
              className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                catFilter === c.id
                  ? 'bg-indigo-600 text-white'
                  : 'bg-[var(--bg-stage)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        {/* Function Selector Pills */}
        <div className="flex flex-wrap gap-2">
          {filteredFunctions.length === 0 ? (
            <div className="text-xs text-[var(--text-muted)] py-1">
              No PySpark function matched "{search}". Try `join`, `collect_list`, `window`, or `parquet`.
            </div>
          ) : (
            filteredFunctions.map((fn) => {
              const active = fn.id === activeFn.id;
              return (
                <button
                  key={fn.id}
                  type="button"
                  onClick={() => selectFunction(fn.id)}
                  className={`cursor-pointer rounded-xl border px-3 py-1.5 text-left font-mono text-[11px] font-semibold transition ${
                    active
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-700 ring-2 ring-indigo-500/20 dark:bg-indigo-500/20 dark:text-indigo-200'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-indigo-500/35'
                  }`}
                >
                  {fn.name}
                </button>
              );
            })
          )}
        </div>
      </header>

      {/* ===================================================================== */}
      {/* MODE 1: MEDIUM-STYLE DEEP-DIVE ENGINEERING BLOG + LIVE MEMORY LAB     */}
      {/* ===================================================================== */}
      {viewMode === 'blog' && blogSpec && (
        <div className="mx-auto max-w-5xl space-y-8">
          <article className="space-y-9 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-7 shadow-sm sm:px-10 sm:py-10">
            {/* 1. Editorial Headline & Function Spec Header */}
            <header className="space-y-4 border-b border-[var(--border-subtle)] pb-7">
              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                <span className="rounded-lg border border-indigo-500/35 bg-indigo-500/12 px-2.5 py-1 font-bold uppercase text-indigo-700 dark:text-indigo-300">
                  PySpark Engineering Blog
                </span>
                <span className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-stage)] px-2.5 py-1 font-semibold text-[var(--text-secondary)]">
                  {activeFn.categoryLabel}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2.5 py-1 font-bold text-emerald-700 dark:text-emerald-300">
                  <Clock className="h-3 w-3" />
                  {blogSpec.readTimeMin} min read
                </span>
                <span className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-stage)] px-2.5 py-1 text-[var(--text-muted)]">
                  {activeFn.sparkVersion} · {activeFn.complexityBadge}
                </span>
              </div>

              <h2 className="text-2xl font-extrabold leading-[1.2] tracking-tight text-[var(--text-primary)] sm:text-[34px]">
                {blogSpec.blogHeadline}
              </h2>

              <p className="text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
                {blogSpec.blogSubtitle}
              </p>

              {/* Function Signature + Copy Button */}
              <div className="flex items-center justify-between gap-2 rounded-xl bg-[var(--bg-code)] px-4 py-2.5 font-mono text-xs text-cyan-200">
                <code className="overflow-x-auto whitespace-nowrap">{activeFn.signature}</code>
                <button
                  type="button"
                  onClick={() => copyText('sig', activeFn.signature)}
                  className="shrink-0 cursor-pointer rounded p-1 text-slate-300 hover:bg-white/10"
                  title="Copy signature"
                >
                  {copiedId === 'sig' ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {activeFn.coveredApiList.map((api) => (
                  <span
                    key={api}
                    className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-stage)] px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-[var(--text-secondary)]"
                  >
                    {api}
                  </span>
                ))}
              </div>
            </header>

            {/* Executive Takeaways (TL;DR) */}
            <section className="rounded-2xl border border-emerald-500/30 bg-emerald-500/8 p-5 space-y-3">
              <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                <Sparkles className="h-4 w-4" />
                Executive Takeaways (TL;DR)
              </div>
              <ul className="space-y-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                {blogSpec.tldr.map((pt, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-emerald-500" />
                    <span><RichInlineText text={pt} /></span>
                  </li>
                ))}
              </ul>
            </section>

            {/* Section 1: Problem Story -> Before Code */}
            <section className="space-y-4">
              <h3 className="flex items-center gap-2 text-xl font-extrabold tracking-tight text-[var(--text-primary)]">
                <Flame className="h-5 w-5 text-rose-500" />
                1. The Problem Statement: What Breaks in Real Clusters
              </h3>
              <RichProseBlocks text={blogSpec.problemStory} />
              {cornerData && (
                <div className="rounded-xl border border-rose-500/25 bg-rose-500/[0.04] p-4 text-sm leading-relaxed text-[var(--text-secondary)]">
                  <strong className="text-rose-700 dark:text-rose-300">Core Engine Risk: </strong>
                  <RichInlineText text={cornerData.problemStatement} />
                </div>
              )}

              <div className="grid gap-4 md:grid-cols-2 pt-2">
                {/* Before Anti-Pattern */}
                <div className="flex min-w-0 flex-col justify-between rounded-2xl border border-rose-500/35 bg-rose-500/6 p-4 space-y-3">
                  <div className="min-w-0 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase text-rose-600 dark:text-rose-300">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                        Problem Pattern: {blogSpec.beforeCode.title}
                      </span>
                      <button
                        type="button"
                        onClick={() => copyText('before', blogSpec.beforeCode.code)}
                        className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-rose-500/40 bg-[var(--bg-surface)] px-2 py-1 font-mono text-[10px] font-bold text-rose-700 dark:text-rose-300"
                      >
                        {copiedId === 'before' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                        {copiedId === 'before' ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                    <pre className="overflow-x-auto rounded-xl bg-[#090d16] p-3.5 font-mono text-[11px] leading-relaxed text-rose-200">
                      <code>{blogSpec.beforeCode.code}</code>
                    </pre>
                  </div>
                  <p className="text-xs leading-relaxed text-rose-700 dark:text-rose-200">
                    <strong>Why it fails:</strong> <RichInlineText text={blogSpec.beforeCode.issue} />
                  </p>
                </div>

                {/* After Optimal Pattern */}
                <div className="flex min-w-0 flex-col justify-between rounded-2xl border border-emerald-500/40 bg-emerald-500/8 p-4 space-y-3">
                  <div className="min-w-0 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Production Solution: {blogSpec.afterCode.title}
                      </span>
                      <button
                        type="button"
                        onClick={() => copyText('after', blogSpec.afterCode.code)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-emerald-500/40 bg-[var(--bg-surface)] px-2 py-1 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300"
                      >
                        {copiedId === 'after' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                        {copiedId === 'after' ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                    <pre className="overflow-x-auto rounded-xl bg-[#090d16] p-3.5 font-mono text-[11px] leading-relaxed text-emerald-300">
                      <code>{blogSpec.afterCode.code}</code>
                    </pre>
                  </div>
                  <p className="text-xs leading-relaxed text-emerald-800 dark:text-emerald-200">
                    <strong>Why it wins:</strong> <RichInlineText text={blogSpec.afterCode.benefit} />
                  </p>
                </div>
              </div>
            </section>

            {/* Section 2: How This Function Solves It + Expected Output */}
            <section className="space-y-4">
              <h3 className="flex items-center gap-2 text-xl font-extrabold tracking-tight text-[var(--text-primary)]">
                <Compass className="h-5 w-5 text-indigo-500" />
                2. How <code className="font-mono text-indigo-600 dark:text-indigo-300">{activeFn.name.split('(')[0]}()</code> Solves It Internally
              </h3>
              <RichProseBlocks text={blogSpec.solutionNarrative} />

              {fnMeta && (
                <div className="grid gap-3 md:grid-cols-2">
                  <div className="rounded-xl border border-indigo-500/25 bg-[var(--bg-stage)] p-4 space-y-1">
                    <div className="font-mono text-[10.5px] font-bold uppercase text-indigo-600 dark:text-indigo-300">
                      Exact Production Use Case
                    </div>
                    <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                      <RichInlineText text={fnMeta.useCaseWhereAndWhy} />
                    </p>
                  </div>
                  <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/[0.04] p-4 space-y-1">
                    <div className="font-mono text-[10.5px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
                      Cluster &amp; Latency Impact
                    </div>
                    <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                      <RichInlineText text={fnMeta.productionImpact} />
                    </p>
                  </div>
                </div>
              )}
            </section>

            {/* Section 3: Interactive Line-by-Line Code X-Ray + Call Scope + Real Spark UI Simulator */}
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-xl font-extrabold tracking-tight text-[var(--text-primary)]">
                    3. Interactive Line-by-Line Simulator &amp; Spark UI Flow
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)]">
                    <RichInlineText text={blogSpec.backendFlowSummary} />
                  </p>
                </div>
              </div>

              <div className="grid gap-5 lg:grid-cols-12 items-start">
                {/* Left: Clickable Code Stepper (Sticky alongside Call Scope so zero blank void!) */}
                <div className="min-w-0 lg:col-span-5 lg:sticky lg:top-20 overflow-hidden rounded-2xl border border-slate-800 bg-[var(--bg-code)] shadow-lg">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-white/5 px-3.5 py-2.5">
                    <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold text-slate-200">
                      <Code2 className="h-3.5 w-3.5 text-indigo-400" />
                      Click Any Code Line
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setPlaying(false);
                          setActiveLineIdx((i) => Math.max(0, i - 1));
                        }}
                        disabled={safeLineIdx === 0}
                        className="cursor-pointer rounded-lg border border-white/10 bg-white/5 p-1 text-slate-300 hover:bg-white/10 disabled:opacity-35"
                      >
                        <SkipBack className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setPlaying((p) => !p)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 font-mono text-[10.5px] font-semibold text-white hover:bg-indigo-500"
                      >
                        {playing ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                        {playing ? 'Pause' : 'Step All'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPlaying(false);
                          setActiveLineIdx((i) => (i + 1) % activeFn.lines.length);
                        }}
                        className="cursor-pointer rounded-lg border border-white/10 bg-white/5 p-1 text-slate-300 hover:bg-white/10"
                      >
                        <SkipForward className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="divide-y divide-white/5 p-2 space-y-1">
                    {activeFn.lines.map((ln, idx) => {
                      const isCur = idx === safeLineIdx;
                      return (
                        <button
                          key={ln.lineNumber}
                          type="button"
                          onClick={() => {
                            setPlaying(false);
                            setActiveLineIdx(idx);
                          }}
                          className={`group flex w-full cursor-pointer flex-col gap-1.5 rounded-xl px-3 py-2.5 text-left transition ${
                            isCur ? 'bg-indigo-500/20 ring-1 ring-indigo-400/70' : 'hover:bg-white/5'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                            <span className={isCur ? 'font-bold text-indigo-300' : 'text-slate-500'}>
                              LINE {String(ln.lineNumber).padStart(2, '0')}
                            </span>
                            <span
                              className={`rounded border px-1.5 py-[1px] text-[9px] font-bold ${STAGE_TAG_STYLE[ln.stageTag]}`}
                            >
                              {ln.stageTag}
                            </span>
                          </div>
                          <pre className="whitespace-pre-wrap break-all font-mono text-[11px] leading-relaxed text-slate-100">
                            <code>{ln.code}</code>
                          </pre>
                        </button>
                      );
                    })}
                  </div>

                  <div className="border-t border-white/10 bg-black/40 p-3.5 space-y-1.5">
                    <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                      <Terminal className="h-3 w-3" />
                      Expected Output / Physical Plan
                    </div>
                    <pre className="overflow-x-auto font-mono text-[10.5px] leading-snug text-emerald-200">
                      <code>{activeFn.sampleOutput}</code>
                    </pre>
                  </div>
                </div>

                {/* Right: Active Step Explanation + Live Spark UI + Call Scope Hops */}
                <div className="min-w-0 lg:col-span-7 space-y-4">
                  <div className="rounded-2xl border border-indigo-500/35 bg-indigo-500/8 p-4 space-y-1.5">
                    <div className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
                      LINE {String(currentLine.lineNumber).padStart(2, '0')} ({currentLine.stageTag}) — Plain-English Execution
                    </div>
                    <p className="text-sm font-semibold leading-relaxed text-[var(--text-primary)]">
                      <RichInlineText text={currentLine.whatHappensSimple} />
                    </p>
                    <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                      <RichInlineText text={currentLine.driverAndCatalyst} />{' '}
                      <RichInlineText text={currentLine.executorBackend} />
                    </p>
                  </div>

                  {fnMeta && (
                    <SparkSessionCallScopeVisualizer
                      stageTag={currentLine.stageTag}
                      callBoundarySummary={fnMeta.callBoundarySummary}
                      sparkSessionScopeNote={fnMeta.sparkSessionScopeNote}
                    />
                  )}
                </div>
              </div>

              {/* Full-Width Authentic Spark Web UI Emulator (zero horizontal clipping!) */}
              <RealSparkUiFunctionEmulator
                functionName={activeFn.name}
                activeLineCode={currentLine.code}
                stageTag={currentLine.stageTag}
                dagKind={dagKind}
                sparkUiAppearanceWhy={fnMeta?.sparkUiAppearanceWhy || currentLine.executorBackend}
                dagReadingGuide={fnMeta?.dagReadingGuide || currentLine.driverAndCatalyst}
                memory={mem}
              />

              <StepDagGraph
                spec={getFunctionLineDag(
                  activeFn.id,
                  currentLine.lineNumber,
                  currentLine.stageTag,
                  currentLine.code
                )}
              />
            </section>

            {/* Section 4: Deep Backend Side: How Driver Memory & Executor Memory Work */}
            <section className="space-y-5">
              <div className="space-y-1">
                <h3 className="flex items-center gap-2 text-xl font-extrabold tracking-tight text-[var(--text-primary)]">
                  <HardDrive className="h-5 w-5 text-violet-500" />
                  4. Backend Memory Internals: How Driver Memory &amp; Executor Memory Work Here
                </h3>
                <p className="text-xs text-[var(--text-secondary)]">
                  Click any code line in Section 3 above to watch live allocation percentages shift between Driver Heap, Executor JVM Heap, Tungsten Off-Heap, and Python Overhead below.
                </p>
              </div>

              {/* Driver vs Executor Step-by-Step Deep Breakdown Cards */}
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl border border-amber-500/35 bg-amber-500/6 p-5 space-y-3">
                  <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                    <Server className="h-4 w-4" />
                    On the Driver Host (<code className="lowercase">spark.driver.memory</code>)
                  </div>
                  <ul className="space-y-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {blogSpec.driverMemoryBreakdown.map((item, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                        <span><RichInlineText text={item} /></span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-2xl border border-indigo-500/35 bg-indigo-500/6 p-5 space-y-3">
                  <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                    <Cpu className="h-4 w-4" />
                    Inside Cluster Executors (Heap + Off-Heap + Overhead)
                  </div>
                  <ul className="space-y-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {blogSpec.executorMemoryBreakdown.map((item, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                        <span><RichInlineText text={item} /></span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Visual Memory Map + Per-Line Live Request Telemetry */}
              {fnMeta && (
                <MemoryArchitectureDeepDive
                  driverMemoryDepth={fnMeta.driverMemoryDepth}
                  executorMemoryDepth={fnMeta.executorMemoryDepth}
                  memory={mem}
                />
              )}

              <LiveMemoryRequestFlow
                stepLabel={`LINE ${String(currentLine.lineNumber).padStart(2, '0')} OF ${activeFn.lines.length}`}
                stageTag={currentLine.stageTag}
                requestSummary={currentLine.memoryAndHeapDeepDive}
                memory={mem}
              />
            </section>

            {/* Section 5: Rule-of-Thumb, Production Failure Trap & Corner Cases */}
            <section className="space-y-4">
              <h3 className="flex items-center gap-2 text-xl font-extrabold tracking-tight text-[var(--text-primary)]">
                <Lightbulb className="h-5 w-5 text-amber-500" />
                5. Rule-of-Thumb Heuristic &amp; Production Corner Cases
              </h3>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl border border-amber-500/35 bg-amber-500/8 p-4 space-y-1.5">
                  <div className="font-mono text-[11px] font-bold uppercase text-amber-700 dark:text-amber-300">
                    Production Rule of Thumb
                  </div>
                  <p className="text-sm font-medium leading-relaxed text-[var(--text-primary)]">
                    <RichInlineText text={blogSpec.ruleOfThumb} />
                  </p>
                </div>

                <div className="flex gap-3 rounded-2xl border border-rose-500/35 bg-rose-500/8 p-4 text-xs leading-relaxed">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                  <div>
                    <div className="font-mono text-[11px] font-bold uppercase text-rose-700 dark:text-rose-300">
                      10 TB+ Production Failure Trap
                    </div>
                    <p className="mt-1 text-[var(--text-secondary)]">
                      <RichInlineText text={activeFn.trapWarning} />
                    </p>
                  </div>
                </div>
              </div>

              {cornerData && cornerData.cornerCases.length > 0 && (
                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-4 sm:p-5 space-y-3">
                  <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-300">
                    Edge Cases &amp; Subtle Behaviors ({cornerData.cornerCases.length})
                  </div>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {cornerData.cornerCases.map((cc, idx) => (
                      <div
                        key={cc.caseName}
                        className="flex items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-3"
                      >
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded bg-amber-500/15 font-mono text-[10px] font-bold text-amber-700 dark:text-amber-300">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="text-xs font-bold text-[var(--text-primary)] leading-snug">
                            <RichInlineText text={cc.caseName} />
                          </div>
                          <div className="text-[12px] leading-relaxed text-[var(--text-secondary)]">
                            <RichInlineText text={cc.behavior} />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          </article>

          {/* Next / Previous Function Blog Navigation */}
          <div className="grid gap-3 sm:grid-cols-2">
            {prevFn ? (
              <button
                type="button"
                onClick={() => selectFunction(prevFn.id)}
                className="flex cursor-pointer items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-left transition hover:border-indigo-500/50"
              >
                <div className="min-w-0 pr-3">
                  <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
                    ← Previous Function Deep-Dive
                  </div>
                  <div className="mt-0.5 truncate font-mono text-xs font-bold text-[var(--text-primary)]">
                    {prevFn.name}
                  </div>
                </div>
                <ArrowLeft className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
              </button>
            ) : (
              <div />
            )}

            {nextFn && (
              <button
                type="button"
                onClick={() => selectFunction(nextFn.id)}
                className="flex cursor-pointer items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-right transition hover:border-indigo-500/50"
              >
                <ArrowRight className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                <div className="min-w-0 pl-3 flex-1">
                  <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
                    Next Function Deep-Dive →
                  </div>
                  <div className="mt-0.5 truncate font-mono text-xs font-bold text-[var(--text-primary)]">
                    {nextFn.name}
                  </div>
                </div>
              </button>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODE 2: COMPACT IDE SPLIT X-RAY WORKBENCH (Optional Switcher)         */}
      {/* ===================================================================== */}
      {viewMode === 'ide' && (
        <section className="grid gap-5 xl:grid-cols-12 items-start">
          {/* LEFT COLUMN (5/12) */}
          <div className="min-w-0 xl:col-span-5 space-y-4">
            <div className="elevated-card rounded-2xl border border-[var(--border-subtle)] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-md bg-indigo-500/12 px-2 py-0.5 font-mono text-[10px] font-bold text-indigo-700 dark:text-indigo-300">
                  {activeFn.categoryLabel}
                </span>
                <span className="font-mono text-[10px] text-[var(--text-muted)]">
                  {activeFn.sparkVersion} · {activeFn.complexityBadge}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                <RichInlineText text={activeFn.summary} />
              </p>
              <div className="flex items-center justify-between gap-2 rounded-xl bg-[var(--bg-code)] px-3 py-2 font-mono text-[11px] text-cyan-200">
                <code className="overflow-x-auto whitespace-nowrap">{activeFn.signature}</code>
                <button
                  type="button"
                  onClick={() => copyText('ide-sig', activeFn.signature)}
                  className="shrink-0 cursor-pointer rounded p-1 text-slate-300 hover:bg-white/10"
                >
                  {copiedId === 'ide-sig' ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-slate-800 bg-[var(--bg-code)] shadow-lg">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-white/5 px-3.5 py-2.5">
                <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold text-slate-200">
                  <Code2 className="h-3.5 w-3.5 text-indigo-400" />
                  Click Any Code Line
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setPlaying(false);
                      setActiveLineIdx((i) => Math.max(0, i - 1));
                    }}
                    disabled={safeLineIdx === 0}
                    className="rounded-lg border border-white/10 bg-white/5 p-1 text-slate-300 hover:bg-white/10 disabled:opacity-35"
                  >
                    <SkipBack className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlaying((p) => !p)}
                    className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 font-mono text-[10.5px] font-semibold text-white hover:bg-indigo-500"
                  >
                    {playing ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                    {playing ? 'Pause' : 'Step All'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPlaying(false);
                      setActiveLineIdx((i) => (i + 1) % activeFn.lines.length);
                    }}
                    className="rounded-lg border border-white/10 bg-white/5 p-1 text-slate-300 hover:bg-white/10"
                  >
                    <SkipForward className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="divide-y divide-white/5 p-2 space-y-1">
                {activeFn.lines.map((ln, idx) => {
                  const isCur = idx === safeLineIdx;
                  return (
                    <button
                      key={ln.lineNumber}
                      type="button"
                      onClick={() => {
                        setPlaying(false);
                        setActiveLineIdx(idx);
                      }}
                      className={`group flex w-full flex-col gap-1.5 rounded-xl px-3 py-2.5 text-left transition ${
                        isCur ? 'bg-indigo-500/20 ring-1 ring-indigo-400/70' : 'hover:bg-white/5'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                        <span className={isCur ? 'font-bold text-indigo-300' : 'text-slate-500'}>
                          LINE {String(ln.lineNumber).padStart(2, '0')}
                        </span>
                        <span
                          className={`rounded border px-1.5 py-[1px] text-[9px] font-bold ${STAGE_TAG_STYLE[ln.stageTag]}`}
                        >
                          {ln.stageTag}
                        </span>
                      </div>
                      <pre className="whitespace-pre-wrap break-all font-mono text-[11.5px] leading-relaxed text-slate-100">
                        <code>{ln.code}</code>
                      </pre>
                    </button>
                  );
                })}
              </div>

              <div className="border-t border-white/10 bg-black/40 p-3.5 space-y-1.5">
                <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                  <Terminal className="h-3 w-3" />
                  Expected Output / Physical Plan
                </div>
                <pre className="overflow-x-auto font-mono text-[10.5px] leading-snug text-emerald-200">
                  <code>{activeFn.sampleOutput}</code>
                </pre>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN (7/12) */}
          <div className="min-w-0 xl:col-span-7 space-y-4 xl:sticky xl:top-16">
            <div className="elevated-card rounded-2xl border border-indigo-500/35 bg-gradient-to-br from-indigo-500/8 to-cyan-500/5 p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
                  <Layers className="h-3.5 w-3.5" />
                  Line {String(currentLine.lineNumber).padStart(2, '0')} · What Happens Here
                </div>
                <div className="inline-flex flex-wrap gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 font-mono text-[10.5px]">
                  {(
                    [
                      ['spark-ui', 'Spark UI + DAG', Monitor],
                      ['call-scope', 'Call Scope (Driver → Exec)', Network],
                      ['memory', 'Driver & Exec Memory', HardDrive],
                      ['all', 'All Internals', Layers],
                    ] as const
                  ).map(([id, label, Icon]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setRightFocus(id)}
                      className={`inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 font-semibold transition ${
                        rightFocus === id
                          ? 'bg-indigo-600 text-white shadow-2xs'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <Icon className="h-3 w-3" />
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <p className="text-[15px] font-medium leading-relaxed text-[var(--text-primary)]">
                <RichInlineText text={currentLine.whatHappensSimple} />
              </p>
            </div>

            {(rightFocus === 'spark-ui' || rightFocus === 'all') && (
              <div className="space-y-4">
                <RealSparkUiFunctionEmulator
                  functionName={activeFn.name}
                  activeLineCode={currentLine.code}
                  stageTag={currentLine.stageTag}
                  dagKind={dagKind}
                  sparkUiAppearanceWhy={fnMeta?.sparkUiAppearanceWhy || currentLine.executorBackend}
                  dagReadingGuide={fnMeta?.dagReadingGuide || currentLine.driverAndCatalyst}
                  memory={mem}
                />
                <StepDagGraph
                  spec={getFunctionLineDag(
                    activeFn.id,
                    currentLine.lineNumber,
                    currentLine.stageTag,
                    currentLine.code
                  )}
                />
              </div>
            )}

            {(rightFocus === 'call-scope' || rightFocus === 'all') && fnMeta && (
              <SparkSessionCallScopeVisualizer
                stageTag={currentLine.stageTag}
                callBoundarySummary={fnMeta.callBoundarySummary}
                sparkSessionScopeNote={fnMeta.sparkSessionScopeNote}
              />
            )}

            {(rightFocus === 'memory' || rightFocus === 'all') && (
              <div className="space-y-4">
                {fnMeta && (
                  <MemoryArchitectureDeepDive
                    driverMemoryDepth={fnMeta.driverMemoryDepth}
                    executorMemoryDepth={fnMeta.executorMemoryDepth}
                    memory={mem}
                  />
                )}
                <LiveMemoryRequestFlow
                  stepLabel={`LINE ${String(currentLine.lineNumber).padStart(2, '0')} OF ${activeFn.lines.length}`}
                  stageTag={currentLine.stageTag}
                  requestSummary={currentLine.driverAndCatalyst}
                  memory={mem}
                />
              </div>
            )}

            <div className="grid gap-3.5">
              <div className="elevated-card rounded-2xl border border-[var(--border-subtle)] p-4">
                <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                  <Cpu className="h-3.5 w-3.5" />
                  Line {String(currentLine.lineNumber).padStart(2, '0')} · Driver JVM &amp; Catalyst Internals
                </div>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                  <RichInlineText text={currentLine.driverAndCatalyst} />
                </p>
              </div>

              <div className="elevated-card rounded-2xl border border-[var(--border-subtle)] p-4">
                <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  <Database className="h-3.5 w-3.5" />
                  Line {String(currentLine.lineNumber).padStart(2, '0')} · Executor Threads &amp; Engine Backend
                </div>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                  <RichInlineText text={currentLine.executorBackend} />
                </p>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};

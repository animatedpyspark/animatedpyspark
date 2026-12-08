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
  Zap,
  Compass,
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
import { RichInlineText } from './RichInlineText';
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

export const FunctionsLabView: React.FC<{ initialFunctionId?: string | null }> = ({
  initialFunctionId,
}) => {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<FunctionCategoryId | 'all'>('all');
  const [selectedId, setSelectedId] = useState<string>(() => {
    if (initialFunctionId && ALL_FUNCTIONS.some((f) => f.id === initialFunctionId)) {
      return initialFunctionId;
    }
    return ALL_FUNCTIONS[0].id;
  });
  const [activeLineIdx, setActiveLineIdx] = useState<number>(0);
  const [playing, setPlaying] = useState<boolean>(false);
  const [copiedSig, setCopiedSig] = useState<boolean>(false);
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

  const safeLineIdx = Math.min(activeLineIdx, activeFn.lines.length - 1);
  const currentLine = activeFn.lines[safeLineIdx] || activeFn.lines[0];
  const mem = currentLine.memorySnapshot;
  const fnMeta = FUNCTIONS_INTERNALS_META[activeFn.id];
  const cornerData = FUNCTIONS_CORNER_CASES[activeFn.id];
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
  };

  const copySignature = () => {
    navigator.clipboard.writeText(activeFn.signature).catch(() => {});
    setCopiedSig(true);
    setTimeout(() => setCopiedSig(false), 1400);
  };

  return (
    <div className="animate-view-enter space-y-6 pb-20">
      {/* Studio Hero Header — Visually Distinct Lab Layout */}
      <header className="elevated-card rounded-2xl border border-[var(--border-strong)] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-0.5 font-mono text-[10.5px] font-bold text-indigo-700 dark:text-indigo-300">
              <Sparkles className="h-3 w-3" />
              LINE-BY-LINE BACKEND X-RAY · DRIVER · EXECUTOR · HEAP · TUNGSTEN
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-2xl">
              PySpark Functions Deep Internals Workbench
            </h1>
            <p className="max-w-3xl text-xs sm:text-sm text-[var(--text-secondary)]">
              Pick any PySpark function below and click each individual line of code to inspect exact Driver AST rules, Executor CPU work, JVM Heap vs Off-Heap Tungsten bytes, Python worker RAM, and Spill risk.
            </p>
          </div>

          {/* Search Input */}
          <div className="relative w-full sm:w-80">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search any function (e.g. approx_count, explode, window, merge)..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] py-2 pl-9 pr-3 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        {/* Category Filter Strip */}
        <div className="flex flex-wrap gap-1.5 pt-1 border-t border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={() => setCatFilter('all')}
            className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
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
              className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                catFilter === c.id
                  ? 'bg-indigo-600 text-white'
                  : 'bg-[var(--bg-stage)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        {/* Function Selector Strip */}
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
                  className={`rounded-xl border px-3 py-1.5 text-left font-mono text-[11px] font-semibold transition ${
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

      {/* Main Split IDE Debugger Workbench */}
      <section className="grid gap-5 xl:grid-cols-12 items-start">
        {/* LEFT COLUMN (5/12): Signature, Line-by-Line Code Stepper & Console Output */}
        <div className="xl:col-span-5 space-y-4">
          {/* Function Signature & Covered APIs */}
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
                onClick={copySignature}
                className="shrink-0 rounded p-1 text-slate-300 hover:bg-white/10"
                title="Copy signature"
              >
                {copiedSig ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {activeFn.coveredApiList.map((api) => (
                <span
                  key={api}
                  className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-stage)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-secondary)]"
                >
                  {api}
                </span>
              ))}
            </div>

            {fnMeta && (
              <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-3">
                {cornerData && (
                  <div className="rounded-xl border border-rose-500/25 bg-rose-500/[0.04] p-3 space-y-1">
                    <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      Problem Statement (What Breaks Without This)
                    </div>
                    <p className="text-[12.5px] leading-relaxed text-[var(--text-secondary)]">
                      <RichInlineText text={cornerData.problemStatement} />
                    </p>
                  </div>
                )}

                <div className="rounded-xl border border-indigo-500/25 bg-[var(--bg-stage)] p-3 space-y-1">
                  <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
                    <Compass className="h-3.5 w-3.5" />
                    Why &amp; Where to Use (Use Case)
                  </div>
                  <p className="text-[12.5px] leading-relaxed text-[var(--text-secondary)]">
                    <RichInlineText text={fnMeta.useCaseWhereAndWhy} />
                  </p>
                </div>

                <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/[0.04] p-3 space-y-1">
                  <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                    <Zap className="h-3.5 w-3.5" />
                    Impact &amp; Execution Effect
                  </div>
                  <p className="text-[12.5px] leading-relaxed text-[var(--text-secondary)]">
                    <RichInlineText text={fnMeta.productionImpact} />
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Interactive Line-by-Line Code Panel */}
          <div className="overflow-hidden rounded-2xl border border-slate-800 bg-[var(--bg-code)] shadow-lg">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-white/5 px-3.5 py-2.5">
              <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold text-slate-200">
                <Code2 className="h-3.5 w-3.5 text-indigo-400" />
                Click Any Code Line to Trace Backend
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

            {/* Interactive Lines List */}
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
                      isCur
                        ? 'bg-indigo-500/20 ring-1 ring-indigo-400/70'
                        : 'hover:bg-white/5'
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

            {/* Console Output / Plan Preview */}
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

          {/* Production Trap Box */}
          <div className="flex gap-3 rounded-2xl border border-rose-500/35 bg-rose-500/8 p-4 text-xs leading-relaxed">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
            <div>
              <div className="font-bold text-rose-700 dark:text-rose-300">
                Production Failure Trap (10TB+ Scale)
              </div>
              <p className="mt-1 text-[var(--text-secondary)]">
                <RichInlineText text={activeFn.trapWarning} />
              </p>
            </div>
          </div>

          {/* All Corner Cases Matrix for Active Function */}
          {cornerData && cornerData.cornerCases.length > 0 && (
            <div className="elevated-card rounded-2xl border border-[var(--border-subtle)] p-4 space-y-2.5">
              <div className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-300">
                All Corner Cases &amp; Gotchas ({cornerData.cornerCases.length})
              </div>
              <div className="space-y-2">
                {cornerData.cornerCases.map((cc, idx) => (
                  <div
                    key={cc.caseName}
                    className="flex items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] px-3 py-2.5"
                  >
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded bg-amber-500/15 font-mono text-[10px] font-bold text-amber-700 dark:text-amber-300">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div className="min-w-0 flex-1 space-y-0.5">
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
        </div>

        {/* RIGHT COLUMN (7/12): Code Opposite Real Spark UI Emulator, DAG, Call Scope & Memory Depth */}
        <div className="xl:col-span-7 space-y-4 xl:sticky xl:top-16">
          {/* Plain-English Takeaway First + Interactive Inspector Switcher */}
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

          {/* PANEL 1: Real Apache Spark Web UI Emulator + What DAG Shows */}
          {(rightFocus === 'spark-ui' || rightFocus === 'all') && (
            <div className="space-y-4">
              <RealSparkUiFunctionEmulator
                functionName={activeFn.name}
                activeLineCode={currentLine.code}
                stageTag={currentLine.stageTag}
                dagKind={dagKind}
                sparkUiAppearanceWhy={
                  fnMeta?.sparkUiAppearanceWhy || currentLine.executorBackend
                }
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

          {/* PANEL 2: SparkSession Driver -> Executor Call Reach & Scope */}
          {(rightFocus === 'call-scope' || rightFocus === 'all') && fnMeta && (
            <SparkSessionCallScopeVisualizer
              stageTag={currentLine.stageTag}
              callBoundarySummary={fnMeta.callBoundarySummary}
              sparkSessionScopeNote={fnMeta.sparkSessionScopeNote}
            />
          )}

          {/* PANEL 3: Driver & Executor Memory Depth + Live Flow */}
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

          {/* Line-Specific Internals Strip (shown inside Spark UI + All modes) */}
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

            <div className="elevated-card rounded-2xl border border-indigo-500/30 bg-indigo-50/45 p-4 dark:bg-indigo-500/8">
              <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-violet-700 dark:text-violet-300">
                <HardDrive className="h-3.5 w-3.5" />
                Line {String(currentLine.lineNumber).padStart(2, '0')} · Memory Internals (Heap vs Off-Heap vs Spill)
              </div>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--text-primary)]">
                <RichInlineText text={currentLine.memoryAndHeapDeepDive} />
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

import React, { useState, useEffect } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Play,
  Cpu,
  Database,
  GitBranch,
  Layers,
  Monitor,
  Sliders,
  Sparkles,
} from 'lucide-react';
import { Topic, Track, TrackId } from '../types/curriculum';
import { RichInlineText } from './RichInlineText';

interface CurriculumAtlasProps {
  tracks: Track[];
  topics: Topic[];
  completedIds: Set<string>;
  onSelectTopic: (topicId: string) => void;
  onOpenFunctionsLab: () => void;
  onOpenSqlFunctions: () => void;
}

const HERO_STEPS = [
  {
    badge: '1 · FileScan Parquet',
    caption: 'Spark splits 200 GB into 128 MB partitions and reads only needed columns.',
    rows: [
      { id: 1, country: 'JP', amt: '$240', keep: true },
      { id: 2, country: 'US', amt: '$15', keep: false },
      { id: 3, country: 'JP', amt: '$180', keep: true },
      { id: 4, country: 'IN', amt: '$90', keep: false },
    ],
  },
  {
    badge: '2 · Catalyst Filter Pushdown',
    caption: 'Predicate (country == "JP") drops non-matching rows before shuffling.',
    rows: [
      { id: 1, country: 'JP', amt: '$240', keep: true },
      { id: 2, country: 'US', amt: '$15', keep: false },
      { id: 3, country: 'JP', amt: '$180', keep: true },
      { id: 4, country: 'IN', amt: '$90', keep: false },
    ],
  },
  {
    badge: '3 · Tungsten CodeGen Combine',
    caption: 'Rows pack into off-heap UnsafeRow bytes inside one fused Java loop.',
    rows: [{ id: 1, country: 'JP', amt: 'partial_sum($420)', keep: true }],
  },
  {
    badge: '4 · Atomic Delta Commit',
    caption: 'Final output commits atomically to _delta_log/000001.json with Time Travel.',
    rows: [{ id: 1, country: 'JP', amt: 'TOTAL = $420', keep: true }],
  },
];

interface ArchNode {
  id: string;
  label: string;
  sub: string;
  iconBg: string;
  icon: React.FC<{ className?: string }>;
  topicIds: string[];
}

const ARCH_NODES: ArchNode[] = [
  {
    id: 'zero',
    label: 'Foundations & DataFrames',
    sub: 'Partitions, Immutability, RDD vs SQL',
    iconBg: 'bg-amber-500/12 text-amber-600 dark:text-amber-400',
    icon: Layers,
    topicIds: ['single-vs-distributed', 'rdd-vs-dataframe'],
  },
  {
    id: 'driver',
    label: 'Driver, DAG & Spark Connect',
    sub: 'Py4J, Stage Cuts, Lineage, gRPC',
    iconBg: 'bg-orange-500/12 text-orange-600 dark:text-orange-400',
    icon: Cpu,
    topicIds: ['cluster-anatomy', 'dag-lineage', 'spark-connect'],
  },
  {
    id: 'catalyst',
    label: 'Catalyst & Tungsten Engine',
    sub: 'AST Rewrites, UnsafeRow, CodeGen, HOFs',
    iconBg: 'bg-indigo-500/12 text-indigo-600 dark:text-indigo-400',
    icon: GitBranch,
    topicIds: ['catalyst-optimizer', 'tungsten-codegen', 'complex-types'],
  },
  {
    id: 'shuffle',
    label: 'Shuffles, Joins & AQE',
    sub: 'SortShuffle, Key Salting, BHJ/SMJ, AQE',
    iconBg: 'bg-violet-500/12 text-violet-600 dark:text-violet-400',
    icon: Sparkles,
    topicIds: ['shuffle-mechanics', 'partition-salting', 'join-strategies', 'aqe-runtime'],
  },
  {
    id: 'storage',
    label: 'Memory, Parquet & Lakehouse',
    sub: 'Spill, Cache, Nulls, Arrow, Delta MVCC',
    iconBg: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400',
    icon: Database,
    topicIds: [
      'memory-spill',
      'caching-checkpoint',
      'null-logic',
      'arrow-udf',
      'window-frames',
      'parquet-pruning',
      'lakehouse-acid',
    ],
  },
  {
    id: 'ui',
    label: 'Streaming & Spark UI (:4040)',
    sub: 'Watermarks, 8 UI Tabs, G1GC Forensics',
    iconBg: 'bg-sky-500/12 text-sky-600 dark:text-sky-400',
    icon: Monitor,
    topicIds: ['structured-streaming', 'spark-ui-anatomy', 'spark-ui-forensics'],
  },
];

export const CurriculumAtlas: React.FC<CurriculumAtlasProps> = ({
  tracks,
  topics,
  completedIds,
  onSelectTopic,
  onOpenFunctionsLab,
  onOpenSqlFunctions,
}) => {
  const [heroStep, setHeroStep] = useState(0);
  const [activeArchId, setActiveArchId] = useState<string>('catalyst');
  const [trackFilter, setTrackFilter] = useState<TrackId | 'all'>('all');
  const [showCalc, setShowCalc] = useState(false);
  const [dataGb, setDataGb] = useState(500);
  const [totalCores, setTotalCores] = useState(64);

  useEffect(() => {
    const id = window.setInterval(() => {
      setHeroStep((s) => (s + 1) % HERO_STEPS.length);
    }, 2400);
    return () => window.clearInterval(id);
  }, []);

  const currentHero = HERO_STEPS[heroStep];
  const selectedArch = ARCH_NODES.find((a) => a.id === activeArchId) || ARCH_NODES[2];
  const archTopics = selectedArch.topicIds
    .map((id) => topics.find((t) => t.id === id))
    .filter((t): t is Topic => Boolean(t));

  const nextTopic = topics.find((t) => !completedIds.has(t.id)) || topics[0];
  const recShuffleParts = Math.max(totalCores * 2, Math.ceil((dataGb * 1024) / 128));
  const visibleTracks =
    trackFilter === 'all' ? tracks : tracks.filter((t) => t.id === trackFilter);

  return (
    <div className="animate-view-enter relative space-y-16 pb-24">
      {/* Subtle Ambient Hero Glow */}
      <div className="pointer-events-none absolute -top-24 left-1/2 h-80 w-[44rem] -translate-x-1/2 rounded-full bg-gradient-to-r from-indigo-500/10 via-purple-500/8 to-orange-500/10 blur-3xl" />

      {/* HERO: Bright, Harmonious Split Showcase */}
      <section className="relative grid gap-10 pt-4 lg:grid-cols-12 lg:items-center">
        <div className="space-y-5 lg:col-span-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/25 bg-indigo-50 px-3.5 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
            <Sparkles className="h-3.5 w-3.5" />
            Zero to 40-Year Principal · {topics.length} Visual Lessons
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-5xl leading-[1.1]">
            Learn Apache Spark{' '}
            <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-orange-500 dark:from-indigo-400 dark:via-violet-400 dark:to-orange-400 bg-clip-text text-transparent">
              Row by Animated Row.
            </span>
          </h1>

          <p className="text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
            Watch real data rows split across partitions, filter inside Catalyst, pack into Tungsten bytes, shuffle across executors, and light up every tab of Spark UI.
          </p>

          <div className="space-y-3 pt-1">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onSelectTopic(nextTopic.id)}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 transition hover:brightness-110 active:scale-[0.98]"
              >
                <Play className="h-4 w-4" />
                {completedIds.size > 0
                  ? `Resume #${String(nextTopic.number).padStart(2, '0')} ${nextTopic.shortTitle}`
                  : 'Start From Zero (Lesson 01)'}
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={onOpenSqlFunctions}
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/45 bg-emerald-500/12 px-4 py-2.5 text-sm font-semibold text-emerald-700 shadow-xs transition hover:bg-emerald-500/20 dark:text-emerald-300"
              >
                <Sparkles className="h-4 w-4" />
                36 SQL Functions · 288 Qs
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-medium text-[var(--text-muted)]">
              <button
                type="button"
                onClick={onOpenFunctionsLab}
                className="inline-flex items-center gap-1.5 text-indigo-600 hover:underline dark:text-indigo-400"
              >
                <Cpu className="h-3.5 w-3.5" />
                Functions Line-by-Line X-Ray
              </button>
              <span className="opacity-35">·</span>
              <button
                type="button"
                onClick={() => onSelectTopic('spark-ui-anatomy')}
                className="inline-flex items-center gap-1.5 hover:text-[var(--text-primary)] hover:underline"
              >
                <Monitor className="h-3.5 w-3.5 text-indigo-500" />
                Spark UI Blueprint Simulator
              </button>
              <span className="opacity-35">·</span>
              <button
                type="button"
                onClick={() => setShowCalc((v) => !v)}
                className="inline-flex items-center gap-1.5 hover:text-[var(--text-primary)] hover:underline"
              >
                <Sliders className="h-3.5 w-3.5" />
                {showCalc ? 'Hide Sizing Calc' : 'Cluster Sizing Calc'}
              </button>
            </div>
          </div>
        </div>

        {/* Crisp Theme-Unified Pipeline Showcase Card */}
        <div className="lg:col-span-6">
          <div className="elevated-card stage-dots overflow-hidden rounded-2xl border border-[var(--border-subtle)] p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
              <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-400">
                {currentHero.badge}
              </span>
              <div className="flex gap-1.5">
                {HERO_STEPS.map((st, idx) => (
                  <button
                    key={st.badge}
                    type="button"
                    onClick={() => setHeroStep(idx)}
                    aria-label={st.badge}
                    className={`h-2 rounded-full transition-all duration-300 ${
                      idx === heroStep
                        ? 'w-6 bg-indigo-600 dark:bg-indigo-400'
                        : 'w-2 bg-slate-300 dark:bg-slate-700 hover:bg-slate-400'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="my-5 grid grid-cols-3 items-center gap-3">
              <div className="col-span-2 space-y-2">
                {currentHero.rows.map((r) => {
                  const dropped = heroStep >= 1 && !r.keep;
                  return (
                    <div
                      key={r.id}
                      className={`flex items-center justify-between rounded-xl border px-3.5 py-2 font-mono text-xs transition-all duration-500 ${
                        dropped
                          ? 'translate-x-2 scale-95 border-rose-300/60 bg-rose-50 text-rose-500/70 line-through opacity-55 dark:border-rose-500/30 dark:bg-rose-950/25 dark:text-rose-400/60'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                      }`}
                    >
                      <span>
                        Row({r.id},{' '}
                        <strong className="text-indigo-600 dark:text-indigo-400">
                          "{r.country}"
                        </strong>
                        )
                      </span>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">
                        {r.amt}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-col items-center justify-center space-y-3">
                <svg className="h-10 w-full" viewBox="0 0 120 32">
                  <line
                    x1="6"
                    y1="16"
                    x2="110"
                    y2="16"
                    stroke="#6366f1"
                    strokeWidth="2.5"
                    className="animate-flow"
                  />
                  <polygon points="106,11 116,16 106,21" fill="#6366f1" />
                </svg>

                <div className="w-full rounded-xl border border-indigo-500/25 bg-indigo-50/70 p-3 text-center font-mono text-[11px] dark:bg-indigo-500/10">
                  <div className="font-bold text-indigo-700 dark:text-indigo-300">
                    {heroStep === 0
                      ? 'Parquet Read'
                      : heroStep === 1
                        ? 'Filter Gate'
                        : heroStep === 2
                          ? 'Tungsten *(1)'
                          : '_delta_log v1'}
                  </div>
                  <div className="mt-1 text-[10px] text-[var(--text-muted)]">
                    {heroStep === 0
                      ? '4 rows loaded'
                      : heroStep === 1
                        ? '2 rows pruned'
                        : heroStep === 2
                          ? '0 Heap allocs'
                          : 'ACID Committed'}
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-[var(--bg-elevated)]/75 px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
              {currentHero.caption}
            </div>
          </div>
        </div>
      </section>

      {/* 3 Clear Study Workspaces */}
      <section className="grid gap-4 md:grid-cols-3">
        <button
          type="button"
          onClick={() => onSelectTopic(nextTopic.id)}
          className="elevated-card group flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] p-5 text-left transition hover:-translate-y-0.5 hover:border-indigo-500/50"
        >
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-500/12 px-2.5 py-1 font-mono text-[11px] font-bold text-indigo-600 dark:text-indigo-300">
              <Layers className="h-3.5 w-3.5" />
              WORKSPACE 01 · {topics.length} TOPICS
            </div>
            <h2 className="text-base font-bold text-[var(--text-primary)] group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
              Visual Engine &amp; Architecture Course
            </h2>
            <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
              Go from zero to internals: step through interactive code + animations for partitions, Catalyst, Tungsten, Parquet encryption, and Spark UI.
            </p>
          </div>
          <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
            Browse 22 Lessons <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenFunctionsLab}
          className="elevated-card group flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] p-5 text-left transition hover:-translate-y-0.5 hover:border-cyan-500/50"
        >
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500/12 px-2.5 py-1 font-mono text-[11px] font-bold text-cyan-700 dark:text-cyan-300">
              <Cpu className="h-3.5 w-3.5" />
              WORKSPACE 02 · BACKEND X-RAY
            </div>
            <h2 className="text-base font-bold text-[var(--text-primary)] group-hover:text-cyan-600 dark:group-hover:text-cyan-400">
              Functions Line-by-Line Memory X-Ray
            </h2>
            <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
              Click any PySpark code line to trace what the Driver requests, how DAG stages split, and exact JVM Heap vs Tungsten Off-Heap usage.
            </p>
          </div>
          <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-cyan-700 dark:text-cyan-400">
            Open Code X-Ray Lab <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenSqlFunctions}
          className="elevated-card group flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] p-5 text-left transition hover:-translate-y-0.5 hover:border-emerald-500/50"
        >
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/12 px-2.5 py-1 font-mono text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" />
              WORKSPACE 03 · 36 FUNCTIONS · 288 Qs
            </div>
            <h2 className="text-base font-bold text-[var(--text-primary)] group-hover:text-emerald-600 dark:group-hover:text-emerald-400">
              36 SQL Functions Practice Arena
            </h2>
            <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
              <RichInlineText text="Drill all 28 core + 8 popular extras (`fillna`, `dropDuplicates`, `substring`, `round`, `collect_list`, `ntile`, `posexplode`, `create_map`) with live traces & Spark UI." />
            </p>
          </div>
          <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            Practice 288 Problems <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
          </div>
        </button>
      </section>

      {/* Optional Cluster Sizing Calculator */}
      {showCalc && (
        <section className="animate-view-enter elevated-card rounded-2xl border border-[var(--border-subtle)] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
            <h2 className="text-sm font-bold text-[var(--text-primary)]">
              Spark Cluster &amp; Shuffle Calculator
            </h2>
            <span className="text-xs text-[var(--text-muted)]">
              Targets ~128 MB/partition &amp; &lt;31 GB JVM heap for Compressed Oops
            </span>
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <label className="space-y-1.5 text-xs">
              <div className="flex justify-between font-mono">
                <span>Shuffle / Input Volume</span>
                <strong className="text-indigo-600 dark:text-indigo-400">{dataGb} GB</strong>
              </div>
              <input
                type="range"
                min={10}
                max={5000}
                step={10}
                value={dataGb}
                onChange={(e) => setDataGb(Number(e.target.value))}
                className="w-full accent-indigo-600"
              />
            </label>
            <label className="space-y-1.5 text-xs">
              <div className="flex justify-between font-mono">
                <span>Cluster Total Cores</span>
                <strong className="text-orange-500">{totalCores} cores</strong>
              </div>
              <input
                type="range"
                min={8}
                max={512}
                step={4}
                value={totalCores}
                onChange={(e) => setTotalCores(Number(e.target.value))}
                className="w-full accent-orange-500"
              />
            </label>
          </div>
          <div className="mt-4 grid gap-3 border-t border-[var(--border-subtle)] pt-3 font-mono text-xs sm:grid-cols-4">
            <div>
              <div className="text-[10px] text-[var(--text-muted)]">executor.cores</div>
              <div className="font-bold text-emerald-600 dark:text-emerald-400">4–5 cores</div>
            </div>
            <div>
              <div className="text-[10px] text-[var(--text-muted)]">executor.memory</div>
              <div className="font-bold text-indigo-600 dark:text-indigo-400">16–24 GB</div>
            </div>
            <div>
              <div className="text-[10px] text-[var(--text-muted)]">shuffle.partitions</div>
              <div className="font-bold text-orange-500">{recShuffleParts}</div>
            </div>
            <div>
              <div className="text-[10px] text-[var(--text-muted)]">adaptive.enabled</div>
              <div className="font-bold text-violet-600 dark:text-violet-400">true</div>
            </div>
          </div>
        </section>
      )}

      {/* Interactive Spark Architecture Explorer */}
      <section className="space-y-5">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
            Interactive Spark Architecture Explorer
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Select any layer of the Spark engine to explore its animated lessons
          </p>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {ARCH_NODES.map((node) => {
            const Icon = node.icon;
            const selected = activeArchId === node.id;
            return (
              <button
                key={node.id}
                type="button"
                onClick={() => setActiveArchId(node.id)}
                className={`elevated-card flex items-start gap-3.5 rounded-2xl border p-4 text-left transition-all ${
                  selected
                    ? 'border-indigo-500 ring-2 ring-indigo-500/20'
                    : 'border-[var(--border-subtle)] hover:border-indigo-500/35'
                }`}
              >
                <div className={`mt-0.5 rounded-xl p-2.5 ${node.iconBg}`}>
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-[var(--text-primary)]">
                    {node.label}
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--text-muted)]">{node.sub}</p>
                  <div className="mt-2 font-mono text-[10px] font-semibold text-indigo-600 dark:text-indigo-400">
                    {node.topicIds.length} lessons
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Quick Launch Tray */}
        <div className="elevated-card flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border-subtle)] px-4 py-3">
          <span className="mr-2 text-xs font-bold text-[var(--text-primary)]">
            {selectedArch.label}:
          </span>
          {archTopics.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onSelectTopic(t.id)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition hover:border-indigo-500/50 hover:text-indigo-600 dark:hover:text-indigo-300"
            >
              <span className="font-mono text-[10px] text-[var(--text-muted)]">
                #{String(t.number).padStart(2, '0')}
              </span>
              {t.shortTitle}
              <ArrowRight className="h-3 w-3 opacity-60" />
            </button>
          ))}
        </div>
      </section>

      {/* Track-by-Track Visual Syllabus */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
          <h2 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
            All {topics.length} Animated Lessons
          </h2>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setTrackFilter('all')}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                trackFilter === 'all'
                  ? 'bg-indigo-600 text-white'
                  : 'text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
              }`}
            >
              All Chapters
            </button>
            {tracks.map((tr) => (
              <button
                key={tr.id}
                type="button"
                onClick={() => setTrackFilter(tr.id)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  trackFilter === tr.id
                    ? 'bg-indigo-600 text-white'
                    : 'text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                }`}
              >
                {tr.badgeText}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-10">
          {visibleTracks.map((track) => {
            const trackTopics = topics.filter((t) => t.trackId === track.id);

            return (
              <div key={track.id} className="space-y-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="flex items-baseline gap-2.5">
                    <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-xs font-bold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                      {track.badgeText}
                    </span>
                    <h3 className="text-base font-bold text-[var(--text-primary)]">
                      {track.title}
                    </h3>
                  </div>
                  <span className="font-mono text-xs text-[var(--text-muted)]">
                    {track.experienceRange}
                  </span>
                </div>

                <div className="grid gap-3.5 md:grid-cols-2 xl:grid-cols-3">
                  {trackTopics.map((topic) => {
                    const isDone = completedIds.has(topic.id);

                    return (
                      <button
                        key={topic.id}
                        type="button"
                        onClick={() => onSelectTopic(topic.id)}
                        className="elevated-card group flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-500/50"
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between font-mono text-[11px]">
                            <span className="font-bold text-indigo-600 dark:text-indigo-400">
                              LESSON {String(topic.number).padStart(2, '0')}
                            </span>
                            <span className="flex items-center gap-1.5 text-[var(--text-muted)]">
                              {topic.readMinutes}m
                              {isDone && (
                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                              )}
                            </span>
                          </div>

                          <h4 className="text-sm font-bold leading-snug text-[var(--text-primary)] transition group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                            <RichInlineText text={topic.title} />
                          </h4>

                          <p className="text-xs leading-relaxed text-[var(--text-muted)] line-clamp-2">
                            <RichInlineText text={topic.tagline} />
                          </p>
                        </div>

                        <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-[11px] text-[var(--text-muted)]">
                          <span>{topic.difficulty}</span>
                          <span className="inline-flex items-center gap-1 font-semibold text-indigo-600 dark:text-indigo-400">
                            Open{' '}
                            <ArrowRight className="h-3 w-3 transition group-hover:translate-x-0.5" />
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};

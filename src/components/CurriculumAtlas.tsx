import React, { useState, useEffect } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Play,
  Cpu,
  Database,
  GitBranch,
  Layers,
  Activity,
  Monitor,
  Sliders,
  Sparkles,
} from 'lucide-react';
import { Topic, Track, TrackId } from '../types/curriculum';

interface CurriculumAtlasProps {
  tracks: Track[];
  topics: Topic[];
  completedIds: Set<string>;
  onSelectTopic: (topicId: string) => void;
}

const HERO_STEPS = [
  {
    badge: '1. FileScan Parquet',
    caption: 'Spark splits 200 GB into 128 MB partitions and reads only needed columns.',
    rows: [
      { id: 1, country: 'JP', amt: '$240', keep: true },
      { id: 2, country: 'US', amt: '$15', keep: false },
      { id: 3, country: 'JP', amt: '$180', keep: true },
      { id: 4, country: 'IN', amt: '$90', keep: false },
    ],
  },
  {
    badge: '2. Catalyst Filter Pushdown',
    caption: 'Predicate (country == "JP") drops non-matching rows BEFORE shuffling!',
    rows: [
      { id: 1, country: 'JP', amt: '$240', keep: true },
      { id: 2, country: 'US', amt: '$15', keep: false },
      { id: 3, country: 'JP', amt: '$180', keep: true },
      { id: 4, country: 'IN', amt: '$90', keep: false },
    ],
  },
  {
    badge: '3. Tungsten CodeGen & Combine',
    caption: 'Rows pack into UnsafeRow bytes & combine locally inside one fused Java loop.',
    rows: [
      { id: 1, country: 'JP', amt: 'partial_sum($420)', keep: true },
    ],
  },
  {
    badge: '4. Atomic Delta Commit',
    caption: 'Final result commits atomically to _delta_log/000001.json with Time Travel.',
    rows: [
      { id: 1, country: 'JP', amt: 'TOTAL = $420', keep: true },
    ],
  },
];

interface ArchNode {
  id: string;
  label: string;
  sub: string;
  accent: string;
  icon: React.FC<{ className?: string }>;
  topicIds: string[];
}

const ARCH_NODES: ArchNode[] = [
  {
    id: 'zero',
    label: 'Foundations & RDD/SQL',
    sub: 'Partitions, Immutability, RDD vs DataFrame',
    accent: 'border-amber-500/40 text-amber-400',
    icon: Layers,
    topicIds: ['single-vs-distributed', 'rdd-vs-dataframe'],
  },
  {
    id: 'driver',
    label: 'Driver, DAG & Connect',
    sub: 'Py4J, Stages, Lineage, gRPC',
    accent: 'border-orange-500/40 text-orange-400',
    icon: Cpu,
    topicIds: ['cluster-anatomy', 'dag-lineage', 'spark-connect'],
  },
  {
    id: 'catalyst',
    label: 'Catalyst & Tungsten',
    sub: 'AST Rules, UnsafeRow, CodeGen, HOFs',
    accent: 'border-cyan-500/40 text-cyan-400',
    icon: GitBranch,
    topicIds: ['catalyst-optimizer', 'tungsten-codegen', 'complex-types'],
  },
  {
    id: 'shuffle',
    label: 'Shuffles, Joins & AQE',
    sub: 'SortShuffle, Salting, BHJ/SMJ, AQE',
    accent: 'border-violet-500/40 text-violet-400',
    icon: Sparkles,
    topicIds: ['shuffle-mechanics', 'partition-salting', 'join-strategies', 'aqe-runtime'],
  },
  {
    id: 'storage',
    label: 'Memory, Parquet & Delta',
    sub: 'Spill, Cache, Nulls, Arrow, MERGE',
    accent: 'border-emerald-500/40 text-emerald-400',
    icon: Database,
    topicIds: ['memory-spill', 'caching-checkpoint', 'null-logic', 'arrow-udf', 'window-frames', 'parquet-pruning', 'lakehouse-acid'],
  },
  {
    id: 'ui',
    label: 'Streaming & Spark UI',
    sub: 'Watermarks, 8 UI Tabs, G1GC Tuning',
    accent: 'border-rose-500/40 text-rose-400',
    icon: Monitor,
    topicIds: ['structured-streaming', 'spark-ui-anatomy', 'spark-ui-forensics'],
  },
];

export const CurriculumAtlas: React.FC<CurriculumAtlasProps> = ({
  tracks,
  topics,
  completedIds,
  onSelectTopic,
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
    <div className="animate-view-enter space-y-14 pb-24">
      {/* HERO: Clean Split Showcase (Editorial Left + Crisp Live Animated Data-Row Pipeline Right) */}
      <section className="grid gap-8 pt-2 lg:grid-cols-12 lg:items-center">
        <div className="space-y-5 lg:col-span-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-orange-500/30 bg-orange-500/10 px-3 py-1 text-xs font-semibold text-orange-500">
            Zero to 40-Year Principal Mastery · {topics.length} Animated Lessons
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-5xl leading-[1.1]">
            Learn Apache Spark{' '}
            <span className="bg-gradient-to-r from-orange-500 to-cyan-500 bg-clip-text text-transparent">
              Row by Animated Row.
            </span>
          </h1>

          <p className="text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
            Stop reading dry documentation. Watch actual data rows split across partitions, filter inside Catalyst, pack into Tungsten bytes, shuffle across executors, and light up every tab of Spark UI.
          </p>

          {/* Quick Role Entry Points */}
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => onSelectTopic(nextTopic.id)}
              className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-orange-500/20 transition hover:bg-orange-400 active:scale-[0.98]"
            >
              <Play className="h-4 w-4" />
              {completedIds.size > 0
                ? `Resume #${String(nextTopic.number).padStart(2, '0')} ${nextTopic.shortTitle}`
                : 'Start From Zero (Lesson 01)'}
              <ArrowRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => onSelectTopic('spark-ui-anatomy')}
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)] transition hover:border-cyan-500/50"
            >
              <Monitor className="h-3.5 w-3.5 text-cyan-500" />
              Explore 8-Tab Spark UI
            </button>

            <button
              type="button"
              onClick={() => setShowCalc((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-3.5 py-2.5 text-xs font-medium text-[var(--text-muted)] transition hover:text-[var(--text-primary)]"
            >
              <Sliders className="h-3.5 w-3.5" />
              Sizing Calc
            </button>
          </div>
        </div>

        {/* Crisp Animated Live Pipeline Demo (Zero blurry canvas!) */}
        <div className="lg:col-span-6">
          <div className="stage-dots overflow-hidden rounded-2xl border border-slate-800 bg-[#080e1c] p-5 text-slate-100 shadow-xl">
            {/* Step Progress Pills */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
              <span className="font-mono text-xs font-bold text-cyan-400">
                {currentHero.badge}
              </span>
              <div className="flex gap-1.5">
                {HERO_STEPS.map((st, idx) => (
                  <button
                    key={st.badge}
                    type="button"
                    onClick={() => setHeroStep(idx)}
                    className={`h-2 rounded-full transition-all duration-300 ${
                      idx === heroStep ? 'w-6 bg-orange-500' : 'w-2 bg-slate-700 hover:bg-slate-500'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Visual Stage Flow */}
            <div className="my-5 grid grid-cols-3 items-center gap-3">
              {/* Left: Animated Row Chips */}
              <div className="col-span-2 space-y-2">
                {currentHero.rows.map((r) => {
                  const dropped = heroStep >= 1 && !r.keep;
                  return (
                    <div
                      key={r.id}
                      className={`flex items-center justify-between rounded-lg border px-3 py-2 font-mono text-xs transition-all duration-500 ${
                        dropped
                          ? 'translate-x-2 scale-95 border-rose-500/30 bg-rose-950/20 text-rose-400/50 line-through opacity-40'
                          : 'border-cyan-500/40 bg-slate-900/90 text-slate-100 shadow-sm'
                      }`}
                    >
                      <span>
                        Row({r.id}, <strong className="text-amber-300">"{r.country}"</strong>)
                      </span>
                      <span className="font-bold text-emerald-400">{r.amt}</span>
                    </div>
                  );
                })}
              </div>

              {/* Right: Animated SVG Connector + Engine Stage Node */}
              <div className="flex flex-col items-center justify-center space-y-3">
                <svg className="h-10 w-full" viewBox="0 0 120 32">
                  <line
                    x1="6"
                    y1="16"
                    x2="114"
                    y2="16"
                    stroke="#06b6d4"
                    strokeWidth="2.5"
                    className="animate-flow"
                  />
                  <polygon points="108,11 118,16 108,21" fill="#06b6d4" />
                </svg>

                <div className="w-full rounded-xl border border-orange-500/50 bg-orange-500/10 p-3 text-center font-mono text-[11px]">
                  <div className="font-bold text-orange-300">
                    {heroStep === 0
                      ? 'Parquet Read'
                      : heroStep === 1
                        ? 'Filter Gate'
                        : heroStep === 2
                          ? 'Tungsten *(1)'
                          : '_delta_log v1'}
                  </div>
                  <div className="mt-1 text-[10px] text-slate-300">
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

            <div className="rounded-lg border border-slate-800 bg-slate-950/70 px-3.5 py-2.5 text-xs text-slate-300">
              {currentHero.caption}
            </div>
          </div>
        </div>
      </section>

      {/* Optional Cluster Sizing Calculator */}
      {showCalc && (
        <section className="animate-view-enter rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
            <h2 className="text-sm font-bold text-[var(--text-primary)]">
              Spark Cluster &amp; Shuffle Calculator
            </h2>
            <span className="text-xs text-[var(--text-muted)]">
              Targets ~128 MB/partition &amp; &lt;31 GB JVM heap for Compressed Oops
            </span>
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <label className="text-xs space-y-1.5">
              <div className="flex justify-between font-mono">
                <span>Shuffle / Input Volume</span>
                <strong className="text-cyan-500">{dataGb} GB</strong>
              </div>
              <input
                type="range"
                min={10}
                max={5000}
                step={10}
                value={dataGb}
                onChange={(e) => setDataGb(Number(e.target.value))}
                className="w-full accent-orange-500"
              />
            </label>
            <label className="text-xs space-y-1.5">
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
                className="w-full accent-cyan-500"
              />
            </label>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-4 font-mono text-xs pt-3 border-t border-[var(--border-subtle)]">
            <div>
              <div className="text-[10px] text-[var(--text-muted)]">executor.cores</div>
              <div className="font-bold text-emerald-500">4–5 cores</div>
            </div>
            <div>
              <div className="text-[10px] text-[var(--text-muted)]">executor.memory</div>
              <div className="font-bold text-cyan-500">16–24 GB</div>
            </div>
            <div>
              <div className="text-[10px] text-[var(--text-muted)]">shuffle.partitions</div>
              <div className="font-bold text-orange-500">{recShuffleParts}</div>
            </div>
            <div>
              <div className="text-[10px] text-[var(--text-muted)]">adaptive.enabled</div>
              <div className="font-bold text-violet-500">true</div>
            </div>
          </div>
        </section>
      )}

      {/* Interactive Spark Architecture Map (Crisp Vector Cards Connected by Flow!) */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
              Interactive Spark Architecture Explorer
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Click any engine component to preview and launch its interactive visual lessons
            </p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ARCH_NODES.map((node) => {
            const Icon = node.icon;
            const selected = activeArchId === node.id;
            return (
              <button
                key={node.id}
                type="button"
                onClick={() => setActiveArchId(node.id)}
                className={`flex items-start gap-3.5 rounded-2xl border p-4 text-left transition-all ${
                  selected
                    ? `${node.accent} bg-[var(--bg-surface)] shadow-md ring-1 ring-current/30`
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="mt-0.5 rounded-lg bg-[var(--bg-elevated)] p-2">
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-[var(--text-primary)]">
                    {node.label}
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--text-muted)]">{node.sub}</p>
                  <div className="mt-2 font-mono text-[10px] font-semibold opacity-80">
                    {node.topicIds.length} interactive lessons
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Subsystem Quick-Launch Tray */}
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3">
          <span className="mr-2 text-xs font-bold text-[var(--text-primary)]">
            {selectedArch.label}:
          </span>
          {archTopics.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onSelectTopic(t.id)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition hover:border-orange-500/50 hover:text-orange-500"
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
          <div>
            <h2 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
              All {topics.length} Visual Lessons (Zero → 40-Year Principal)
            </h2>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setTrackFilter('all')}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                trackFilter === 'all'
                  ? 'bg-[var(--text-primary)] text-[var(--bg-canvas)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              All Tracks
            </button>
            {tracks.map((tr) => (
              <button
                key={tr.id}
                type="button"
                onClick={() => setTrackFilter(tr.id)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                  trackFilter === tr.id
                    ? 'bg-[var(--text-primary)] text-[var(--bg-canvas)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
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
                    <span className="font-mono text-xs font-bold text-orange-500">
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

                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                  {trackTopics.map((topic) => {
                    const isDone = completedIds.has(topic.id);

                    return (
                      <button
                        key={topic.id}
                        type="button"
                        onClick={() => onSelectTopic(topic.id)}
                        className="group flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-orange-500/45 hover:shadow-md"
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between font-mono text-[11px]">
                            <span className="font-bold text-orange-500">
                              LESSON {String(topic.number).padStart(2, '0')}
                            </span>
                            <span className="flex items-center gap-1.5 text-[var(--text-muted)]">
                              <Activity className="h-3 w-3 text-cyan-500" />
                              Animated
                              {isDone && (
                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                              )}
                            </span>
                          </div>

                          <h4 className="text-sm font-bold leading-snug text-[var(--text-primary)] group-hover:text-orange-500 transition">
                            {topic.title}
                          </h4>

                          <p className="text-xs leading-relaxed text-[var(--text-muted)] line-clamp-2">
                            {topic.tagline}
                          </p>
                        </div>

                        <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-[11px] text-[var(--text-muted)]">
                          <span>{topic.difficulty} · {topic.readMinutes}m</span>
                          <span className="inline-flex items-center gap-1 font-semibold text-cyan-500">
                            Open <ArrowRight className="h-3 w-3 transition group-hover:translate-x-0.5" />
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

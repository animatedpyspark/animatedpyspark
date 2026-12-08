import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Code2,
  Cpu,
  Layers,
  Monitor,
  Play,
  Search,
  Sliders,
  Sparkles,
  Table2,
} from 'lucide-react';
import { Topic, Track, TrackId } from '../types/curriculum';
import { RichInlineText } from './RichInlineText';

interface CurriculumAtlasProps {
  tracks: Track[];
  topics: Topic[];
  completedIds: Set<string>;
  onSelectTopic: (topicId: string) => void;
  onOpenFunctionsLab: (fnId?: string) => void;
  onOpenSqlFunctions: (targetId?: string) => void;
}

type HomeSectionFilter = 'overview' | 'sql' | 'engine' | 'xray';

const SQL_CATEGORY_CARDS = [
  {
    category: 'Columns & Conditions',
    eyebrow: 'SQL FUNCTIONS · 8 FUNCTIONS · 64 Qs',
    title: 'Columns, Nulls & Conditions',
    desc: 'Select columns safely, apply SQL IF/ELSE chains, replace nulls cleanly, and deduplicate partition keys.',
    chips: ['col', 'lit', 'when', 'coalesce', 'concat', 'concat_ws', 'fillna', 'dropDuplicates'],
    kind: 'narrow' as const,
  },
  {
    category: 'Strings & Regex',
    eyebrow: 'SQL FUNCTIONS · 6 FUNCTIONS · 48 Qs',
    title: 'Strings, Slices & Regex',
    desc: 'Clean whitespace, swap regex matches, split delimited fields into arrays, and slice UTF-8 substrings.',
    chips: ['trim', 'regexp_replace', 'split', 'upper', 'lower', 'length', 'substring'],
    kind: 'transform' as const,
  },
  {
    category: 'Casting & Dates',
    eyebrow: 'SQL FUNCTIONS · 5 FUNCTIONS · 40 Qs',
    title: 'Types, Rounding & Dates',
    desc: 'Parse ISO strings cleanly into 4-byte Spark Dates, shift deadlines safely, and avoid float drift.',
    chips: ['cast', 'to_date', 'date_add', 'datediff', 'round'],
    kind: 'clock' as const,
  },
  {
    category: 'Aggregations',
    eyebrow: 'SQL FUNCTIONS · 5 FUNCTIONS · 40 Qs',
    title: 'Group Aggregations & Collect',
    desc: 'See map-side partial combining before shuffle exchanges, null-skipping rules, and list collection.',
    chips: ['sum', 'avg', 'count', 'countDistinct', 'collect_list'],
    kind: 'shuffle' as const,
  },
  {
    category: 'Window & Ranking',
    eyebrow: 'SQL FUNCTIONS · 6 FUNCTIONS · 48 Qs',
    title: 'Window Frames & Ranking',
    desc: 'Compare unique row numbers vs gapped/dense ties, step backward/forward, and slice quartiles.',
    chips: ['row_number', 'rank', 'dense_rank', 'lag', 'lead', 'ntile'],
    kind: 'window' as const,
  },
  {
    category: 'Arrays & JSON',
    eyebrow: 'SQL FUNCTIONS · 6 FUNCTIONS · 48 Qs',
    title: 'Arrays, Maps & JSON',
    desc: 'Unnest elements into rows with positional indices, probe arrays fast, and parse nested JSON keys.',
    chips: ['explode', 'posexplode', 'array_contains', 'get_json_object', 'create_map'],
    kind: 'explode' as const,
  },
];

const FEATURED_XRAY_CARDS = [
  {
    id: 'fn-read-scan',
    eyebrow: 'X-RAY · STORAGE SCAN',
    title: 'spark.read.parquet() / csv() / json()',
    desc: 'Trace FileIndex heap listing on Driver, EOF-8B seeks, and 4,096-row vectorized Off-Heap decode.',
    badge: 'No Shuffle',
  },
  {
    id: 'fn-joins-union',
    eyebrow: 'X-RAY · JOINS & MEMORY',
    title: 'join() / broadcast() vs SortMergeJoin',
    desc: 'Compare Broadcast HashedRelation collection on Driver RAM vs 2-sided Exchange SortMerge shuffles.',
    badge: 'Driver + Shuffle',
  },
  {
    id: 'fn-window-ranking-frames',
    eyebrow: 'X-RAY · WINDOW ENGINE',
    title: 'Window (row_number / lag / rowsBetween)',
    desc: 'See Exchange -> TimSort -> WindowExec spill buffers and why missing partitionBy() breaks jobs.',
    badge: 'Sort + Spill',
  },
  {
    id: 'fn-udf-arrow-ipc',
    eyebrow: 'X-RAY · PYTHON IPC',
    title: '@udf vs @pandas_udf vs mapInPandas()',
    desc: 'Trace loopback socket serialization to python3 workers inside container memoryOverhead (Exit 137).',
    badge: 'Arrow IPC',
  },
  {
    id: 'fn-na-handling',
    eyebrow: 'X-RAY · NULL SAFETY',
    title: 'fillna() / dropna() & isnan vs isNull',
    desc: 'Clean NULL and IEEE NaN values in one Catalyst Project pass while pushing IsNotNull to Parquet.',
    badge: 'Map-Only',
  },
  {
    id: 'fn-tempview-sql',
    eyebrow: 'X-RAY · CALL SCOPE',
    title: 'createOrReplaceTempView() & spark.sql(args={})',
    desc: 'See exact SparkSession SessionCatalog scope vs SparkContext and safe parameterized queries.',
    badge: 'Session Scope',
  },
];

/** Crisp minimal AlgoMaster-style micro-diagram SVG for visual category recognition */
const CardVisualGlyph: React.FC<{
  kind: 'narrow' | 'transform' | 'clock' | 'shuffle' | 'window' | 'explode';
}> = ({ kind }) => {
  if (kind === 'shuffle' || kind === 'window') {
    return (
      <svg viewBox="0 0 96 28" className="h-6 w-20 shrink-0" aria-hidden="true">
        <rect x="2" y="4" width="20" height="8" rx="2" fill="#818cf8" opacity="0.85" />
        <rect x="2" y="16" width="20" height="8" rx="2" fill="#38bdf8" opacity="0.85" />
        <path d="M 24 8 C 42 8, 42 20, 62 20" stroke="#a855f7" strokeWidth="1.8" fill="none" />
        <path d="M 24 20 C 42 20, 42 8, 62 8" stroke="#6366f1" strokeWidth="1.8" fill="none" />
        <rect x="64" y="4" width="28" height="20" rx="3" fill="#10b981" opacity="0.22" stroke="#10b981" strokeWidth="1.4" />
        <circle cx="78" cy="14" r="3.5" fill="#10b981" />
      </svg>
    );
  }
  if (kind === 'explode') {
    return (
      <svg viewBox="0 0 96 28" className="h-6 w-20 shrink-0" aria-hidden="true">
        <rect x="4" y="8" width="24" height="12" rx="3" fill="#0ea5e9" opacity="0.25" stroke="#0ea5e9" strokeWidth="1.4" />
        <line x1="30" y1="14" x2="54" y2="6" stroke="#0ea5e9" strokeWidth="1.6" />
        <line x1="30" y1="14" x2="54" y2="22" stroke="#0ea5e9" strokeWidth="1.6" />
        <rect x="56" y="2" width="34" height="9" rx="2" fill="#10b981" opacity="0.75" />
        <rect x="56" y="17" width="34" height="9" rx="2" fill="#10b981" opacity="0.75" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 96 28" className="h-6 w-20 shrink-0" aria-hidden="true">
      <rect x="2" y="5" width="26" height="18" rx="3" fill="#6366f1" opacity="0.2" stroke="#6366f1" strokeWidth="1.4" />
      <line x1="32" y1="14" x2="56" y2="14" stroke="#6366f1" strokeWidth="2" strokeDasharray="3 2" />
      <polygon points="55,10 62,14 55,18" fill="#6366f1" />
      <rect x="65" y="5" width="26" height="18" rx="3" fill="#10b981" opacity="0.22" stroke="#10b981" strokeWidth="1.4" />
    </svg>
  );
};

export const CurriculumAtlas: React.FC<CurriculumAtlasProps> = ({
  tracks,
  topics,
  completedIds,
  onSelectTopic,
  onOpenFunctionsLab,
  onOpenSqlFunctions,
}) => {
  const [sectionFilter, setSectionFilter] = useState<HomeSectionFilter>('overview');
  const [trackFilter, setTrackFilter] = useState<TrackId | 'all'>('all');
  const [search, setSearch] = useState('');
  const [showCalc, setShowCalc] = useState(false);
  const [dataGb, setDataGb] = useState(500);
  const [totalCores, setTotalCores] = useState(64);

  const nextTopic = topics.find((t) => !completedIds.has(t.id)) || topics[0];
  const recShuffleParts = Math.max(totalCores * 2, Math.ceil((dataGb * 1024) / 128));

  const query = search.trim().toLowerCase();

  const filteredSqlCategories = useMemo(() => {
    if (!query) return SQL_CATEGORY_CARDS;
    return SQL_CATEGORY_CARDS.filter(
      (c) =>
        c.title.toLowerCase().includes(query) ||
        c.desc.toLowerCase().includes(query) ||
        c.chips.some((ch) => ch.toLowerCase().includes(query))
    );
  }, [query]);

  const filteredTracksAndTopics = useMemo(() => {
    const baseTracks =
      trackFilter === 'all' ? tracks : tracks.filter((t) => t.id === trackFilter);
    return baseTracks
      .map((tr) => ({
        track: tr,
        items: topics.filter((t) => {
          if (t.trackId !== tr.id) return false;
          if (!query) return true;
          return (
            t.title.toLowerCase().includes(query) ||
            t.shortTitle.toLowerCase().includes(query) ||
            t.tagline.toLowerCase().includes(query)
          );
        }),
      }))
      .filter((group) => group.items.length > 0);
  }, [tracks, topics, trackFilter, query]);

  const filteredXrayCards = useMemo(() => {
    if (!query) return FEATURED_XRAY_CARDS;
    return FEATURED_XRAY_CARDS.filter(
      (x) =>
        x.title.toLowerCase().includes(query) ||
        x.desc.toLowerCase().includes(query) ||
        x.eyebrow.toLowerCase().includes(query)
    );
  }, [query]);

  return (
    <div className="animate-view-enter space-y-12 pb-24">
      {/* Clean, Centered AlgoMaster-Style Header */}
      <header className="mx-auto max-w-3xl pt-4 text-center space-y-5">
        <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/25 bg-indigo-500/10 px-3.5 py-1 font-mono text-[11px] font-bold text-indigo-700 dark:text-indigo-300">
          <Sparkles className="h-3.5 w-3.5" />
          VISUAL ANIMATIONS · APACHE SPARK &amp; PYSPARK
        </div>

        <h1 className="text-3xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-5xl leading-[1.12]">
          Understand{' '}
          <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-emerald-600 dark:from-indigo-400 dark:via-violet-400 dark:to-emerald-400 bg-clip-text text-transparent">
            Apache Spark &amp; PySpark
          </span>{' '}
          Through Animations
        </h1>

        <p className="mx-auto max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
          Explore step-by-step interactive animations of how Spark plans queries, executes DAG stages, manages Driver &amp; Executor memory, renders Spark UI, and runs 36 PySpark SQL functions.
        </p>

        {/* Primary Action Bar + Quiet Quick Links */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => onSelectTopic(nextTopic.id)}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500"
          >
            <Play className="h-4 w-4" />
            {completedIds.size > 0
              ? `Resume Lesson #${String(nextTopic.number).padStart(2, '0')}`
              : 'Start Lesson 01'}
            <ArrowRight className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => onOpenSqlFunctions()}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-500/18 dark:text-emerald-300"
          >
            <Table2 className="h-4 w-4" />
            36 SQL Functions (288 Qs)
          </button>

          <button
            type="button"
            onClick={() => onOpenFunctionsLab()}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)] transition hover:border-indigo-500/45"
          >
            <Code2 className="h-4 w-4 text-indigo-500" />
            Code X-Ray Lab
          </button>
        </div>

        {/* Clean Centered Filter & Search Control Bar */}
        <div className="mx-auto max-w-2xl space-y-3 pt-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter any topic or function (e.g. coalesce, window, parquet, shuffle, spark ui)..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-2.5 pl-10 pr-4 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] shadow-2xs focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {(
              [
                ['overview', 'All Topics Overview'],
                ['sql', 'SQL Functions (36)'],
                ['engine', `Core Engine (${topics.length})`],
                ['xray', 'Memory X-Ray (26)'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setSectionFilter(id)}
                className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                  sectionFilter === id
                    ? 'border-indigo-600 bg-indigo-600 text-white'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-indigo-500/40'
                }`}
              >
                {label}
              </button>
            ))}

            <button
              type="button"
              onClick={() => onSelectTopic('spark-ui-anatomy')}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:border-sky-500/45 hover:text-sky-600 dark:hover:text-sky-300"
            >
              <Monitor className="h-3.5 w-3.5 text-sky-500" />
              Real Spark UI
            </button>

            <button
              type="button"
              onClick={() => setShowCalc((v) => !v)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              <Sliders className="h-3.5 w-3.5" />
              Sizing Calc
            </button>
          </div>
        </div>
      </header>

      {/* Optional Cluster Sizing Calculator (Only Shown When Toggled) */}
      {showCalc && (
        <section className="mx-auto max-w-4xl elevated-card rounded-2xl border border-[var(--border-subtle)] p-5 sm:p-6">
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

      {/* SECTION 1: PySpark SQL Functions Animations (AlgoMaster Clean Grid) */}
      {(sectionFilter === 'overview' || sectionFilter === 'sql') &&
        filteredSqlCategories.length > 0 && (
          <section className="space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  <Table2 className="h-3.5 w-3.5" />
                  Part 1 · PySpark SQL Function Animations
                </div>
                <h2 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
                  36 SQL Functions · 288 Animated Problems
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Pick any category to study plain-English behavior, null traps, live row animations, and Spark UI DAGs.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenSqlFunctions()}
                className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-emerald-600 hover:underline dark:text-emerald-400"
              >
                Open Full 36-Function Practice Arena <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredSqlCategories.map((card) => (
                <div
                  key={card.category}
                  className="elevated-card group flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] p-5 transition duration-200 hover:-translate-y-0.5 hover:border-emerald-500/45"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                        {card.eyebrow}
                      </span>
                      <CardVisualGlyph kind={card.kind} />
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        onOpenSqlFunctions(`cat:${encodeURIComponent(card.category)}`)
                      }
                      className="block cursor-pointer text-left"
                    >
                      <h3 className="text-[16px] font-bold text-[var(--text-primary)] transition group-hover:text-emerald-600 dark:group-hover:text-emerald-400">
                        {card.title}
                      </h3>
                      <p className="mt-1 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                        {card.desc}
                      </p>
                    </button>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {card.chips.map((fnChip) => {
                        const slug = fnChip
                          .replace(/([a-z])([A-Z])/g, '$1-$2')
                          .replace(/_/g, '-')
                          .toLowerCase();
                        return (
                          <button
                            key={fnChip}
                            type="button"
                            onClick={() => onOpenSqlFunctions(`fn-${slug}`)}
                            className="cursor-pointer rounded-md border border-[var(--border-subtle)] bg-[var(--bg-stage)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--text-primary)] transition hover:border-emerald-500/55 hover:text-emerald-700 dark:hover:text-emerald-300"
                          >
                            {fnChip}()
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onOpenSqlFunctions(`cat:${encodeURIComponent(card.category)}`)
                    }
                    className="mt-4 inline-flex cursor-pointer items-center gap-1 pt-3 border-t border-[var(--border-subtle)] text-xs font-semibold text-emerald-600 dark:text-emerald-400"
                  >
                    Animate {card.title} <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

      {/* SECTION 2: Code-Line Memory X-Ray & Real Spark UI (26 Deep APIs) */}
      {(sectionFilter === 'overview' || sectionFilter === 'xray') &&
        filteredXrayCards.length > 0 && (
          <section className="space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  <Cpu className="h-3.5 w-3.5" />
                  Part 2 · Code-Line X-Ray &amp; Real Spark UI
                </div>
                <h2 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
                  Driver ↔ Executor Calls, Memory Depth &amp; Live Spark UI
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Click any code line on the left to inspect its Real Spark UI appearance, DAG, SparkSession boundary, and Heap/Off-Heap impact on the right.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenFunctionsLab()}
                className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
              >
                Explore All 26 X-Ray Labs <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredXrayCards.map((card) => (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => onOpenFunctionsLab(card.id)}
                  className="elevated-card group flex cursor-pointer flex-col justify-between rounded-2xl border border-[var(--border-subtle)] p-5 text-left transition duration-200 hover:-translate-y-0.5 hover:border-indigo-500/45"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                      <span className="font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
                        {card.eyebrow}
                      </span>
                      <span className="rounded bg-[var(--bg-stage)] px-2 py-0.5 font-semibold text-[var(--text-muted)]">
                        {card.badge}
                      </span>
                    </div>

                    <h3 className="font-mono text-[14.5px] font-bold text-[var(--text-primary)] transition group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                      {card.title}
                    </h3>

                    <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
                      {card.desc}
                    </p>
                  </div>

                  <div className="mt-4 inline-flex items-center gap-1 border-t border-[var(--border-subtle)] pt-3 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                    Open Line-by-Line X-Ray{' '}
                    <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

      {/* SECTION 3: 22 Core Spark Engine & Architecture Lessons */}
      {(sectionFilter === 'overview' || sectionFilter === 'engine') && (
        <section className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400">
                <Layers className="h-3.5 w-3.5" />
                Part 3 · Visual Engine Course
              </div>
              <h2 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
                All {topics.length} Core Apache Spark Lessons
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Master partitions, Catalyst, Tungsten Off-Heap, Shuffles, Joins, Parquet encryption, and Spark UI forensics step by step.
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setTrackFilter('all')}
                className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  trackFilter === 'all'
                    ? 'bg-indigo-600 text-white'
                    : 'text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                }`}
              >
                All Tracks
              </button>
              {tracks.map((tr) => (
                <button
                  key={tr.id}
                  type="button"
                  onClick={() => setTrackFilter(tr.id)}
                  className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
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

          {filteredTracksAndTopics.length === 0 ? (
            <div className="elevated-card rounded-2xl border border-[var(--border-subtle)] p-8 text-center text-sm text-[var(--text-muted)]">
              No lessons matched &ldquo;{search}&rdquo;.{' '}
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setTrackFilter('all');
                }}
                className="cursor-pointer font-semibold text-indigo-600 underline dark:text-indigo-400"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="space-y-10">
              {filteredTracksAndTopics.map(({ track, items }) => (
                <div key={track.id} className="space-y-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="flex flex-wrap items-baseline gap-2.5">
                      <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-xs font-bold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                        {track.badgeText}
                      </span>
                      <h3 className="text-base font-bold text-[var(--text-primary)]">
                        {track.title}
                      </h3>
                      <span className="text-xs text-[var(--text-muted)] hidden sm:inline">
                        — {track.subtitle}
                      </span>
                    </div>
                    <span className="font-mono text-xs text-[var(--text-muted)]">
                      {track.experienceRange}
                    </span>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {items.map((topic) => {
                      const isDone = completedIds.has(topic.id);
                      const isShuffleTrack =
                        topic.trackId === 'shuffles-joins' || topic.id.includes('window');
                      return (
                        <button
                          key={topic.id}
                          type="button"
                          onClick={() => onSelectTopic(topic.id)}
                          className="elevated-card group flex cursor-pointer flex-col justify-between rounded-2xl border border-[var(--border-subtle)] p-5 text-left transition duration-200 hover:-translate-y-0.5 hover:border-indigo-500/45"
                        >
                          <div className="space-y-2.5">
                            <div className="flex items-center justify-between font-mono text-[10.5px]">
                              <span className="font-bold uppercase text-indigo-600 dark:text-indigo-400">
                                LESSON {String(topic.number).padStart(2, '0')}
                              </span>
                              <div className="flex items-center gap-2">
                                <CardVisualGlyph kind={isShuffleTrack ? 'shuffle' : 'narrow'} />
                                {isDone && (
                                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                                )}
                              </div>
                            </div>

                            <h4 className="text-[15px] font-bold leading-snug text-[var(--text-primary)] transition group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                              <RichInlineText text={topic.title} />
                            </h4>

                            <p className="text-[13px] leading-relaxed text-[var(--text-secondary)] line-clamp-2">
                              <RichInlineText text={topic.tagline} />
                            </p>
                          </div>

                          <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-muted)]">
                            <span className="font-mono text-[11px]">
                              {topic.readMinutes}m · {topic.difficulty}
                            </span>
                            <span className="inline-flex items-center gap-1 font-semibold text-indigo-600 dark:text-indigo-400">
                              Animate{' '}
                              <ArrowRight className="h-3 w-3 transition group-hover:translate-x-0.5" />
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};

import React, { Suspense, lazy, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Cpu,
  Flame,
  Layers,
  Lock,
  Search,
  Settings2,
  Sliders,
  Sparkles,
  Wrench,
  Zap,
} from 'lucide-react';
import {
  CONF_CATEGORIES,
  CONF_PRECEDENCE_RULES,
  CONF_PRODUCTION_BUNDLES,
  SPARK_CONF_ENTRIES,
  SparkConfCategoryId,
  SparkConfEntry,
} from '../data/sparkConfData';
import { SparkConfBlogReader } from './SparkConfBlogReader';
import { RichInlineText } from './RichInlineText';

const LazyOfficialDirectory = lazy(() =>
  import('./SparkConfOfficialDirectory').then((m) => ({
    default: m.SparkConfOfficialDirectory,
  }))
);

const LazyOfficialConfBlogPage = lazy(() =>
  import('./OfficialConfBlogPage').then((m) => ({
    default: m.OfficialConfBlogPage,
  }))
);

interface SparkConfViewProps {
  embedded?: boolean;
  initialConfId?: string | null;
  onSelectConf?: (confId?: string) => void;
  onOpenFullGuide?: (confId?: string) => void;
  onOpenCalculator?: () => void;
  onSelectTopic: (topicId: string) => void;
}

const ACCENT_PILL: Record<string, string> = {
  emerald: 'border-emerald-500/40 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
  indigo: 'border-indigo-500/40 bg-indigo-500/12 text-indigo-700 dark:text-indigo-300',
  amber: 'border-amber-500/40 bg-amber-500/12 text-amber-700 dark:text-amber-300',
  sky: 'border-sky-500/40 bg-sky-500/12 text-sky-700 dark:text-sky-300',
  violet: 'border-violet-500/40 bg-violet-500/12 text-violet-700 dark:text-violet-300',
  teal: 'border-teal-500/40 bg-teal-500/12 text-teal-700 dark:text-teal-300',
  rose: 'border-rose-500/40 bg-rose-500/12 text-rose-700 dark:text-rose-300',
};

export const SparkConfView: React.FC<SparkConfViewProps> = ({
  embedded = false,
  initialConfId = null,
  onSelectConf,
  onOpenFullGuide,
  onOpenCalculator,
  onSelectTopic,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<SparkConfCategoryId | 'all'>(
    embedded ? 'executor-compute' : 'all'
  );
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showAllEmbedded, setShowAllEmbedded] = useState(false);
  const [viewTab, setViewTab] = useState<'deep-dives' | 'official-ref'>('deep-dives');

  const activeConfEntry =
    !embedded && initialConfId
      ? SPARK_CONF_ENTRIES.find((c) => c.id === initialConfId) || null
      : null;

  const q = search.trim().toLowerCase();

  const filteredConfs = useMemo(() => {
    return SPARK_CONF_ENTRIES.filter((entry) => {
      if (selectedCategory !== 'all' && entry.category !== selectedCategory) return false;
      if (!q) return true;
      return [
        entry.key,
        entry.categoryLabel,
        entry.whyImportant,
        entry.useCase,
        entry.problemStatement,
        entry.solution,
        entry.realWorldScenario.title,
        entry.realWorldScenario.howItHelped,
        entry.gotcha,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [selectedCategory, q]);

  const displayedConfs =
    embedded && !showAllEmbedded && !q ? filteredConfs.slice(0, 2) : filteredConfs;

  if (activeConfEntry) {
    return (
      <SparkConfBlogReader
        key={activeConfEntry.id}
        entry={activeConfEntry}
        onBack={() => (onSelectConf ? onSelectConf(undefined) : onOpenFullGuide?.())}
        onSelectConf={(id) => (onSelectConf ? onSelectConf(id) : onOpenFullGuide?.(id))}
        onSelectTopic={onSelectTopic}
        onOpenCalculator={onOpenCalculator}
      />
    );
  }

  if (!embedded && initialConfId) {
    return (
      <Suspense
        fallback={
          <div className="flex h-48 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] font-mono text-xs text-sky-600 dark:text-sky-400">
            Loading Spark Configuration Deep-Dive Blog...
          </div>
        }
      >
        <LazyOfficialConfBlogPage
          propSubId={initialConfId}
          onBack={() => (onSelectConf ? onSelectConf(undefined) : onOpenFullGuide?.())}
          onSelectConf={(id) => (onSelectConf ? onSelectConf(id) : onOpenFullGuide?.(id))}
          onSelectTopic={onSelectTopic}
          onOpenCalculator={onOpenCalculator}
        />
      </Suspense>
    );
  }

  const handleOpenBlog = (confId: string) => {
    if (onSelectConf) onSelectConf(confId);
    else if (onOpenFullGuide) onOpenFullGuide(confId);
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
  };

  return (
    <div className={embedded ? 'space-y-6' : 'animate-view-enter space-y-8 pb-14'}>
      {/* Standalone Header */}
      {!embedded && (
        <header className="space-y-4 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-sky-700 dark:text-sky-300">
              <Settings2 className="h-3.5 w-3.5" />
              Production Spark Configuration Atlas
            </span>
            {onOpenCalculator && (
              <button
                type="button"
                onClick={onOpenCalculator}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/12 px-3.5 py-2 text-xs font-bold text-emerald-700 transition hover:bg-emerald-500/20 dark:text-emerald-300"
              >
                <Sliders className="h-3.5 w-3.5" />
                Calculate Exact Numbers Live
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-4xl">
            Spark Configurations (<code className="text-sky-600 dark:text-sky-400">spark.*</code>) Explained
          </h1>
          <p className="max-w-3xl text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
            Every high-impact Apache Spark 4.x &amp; PySpark configuration organized by{' '}
            <strong>Precedence</strong>, <strong>Runtime vs Static Scope</strong>,{' '}
            <strong>Problem → Solution</strong>, <strong>Live Simulators</strong>, plus a full{' '}
            <strong>Searchable Official Property Directory</strong>.
          </p>

          {/* Top Mode Switcher: Practitioner Deep-Dives vs Complete Official Reference */}
          <div className="flex flex-wrap items-center gap-2 pt-2">
            <button
              type="button"
              onClick={() => setViewTab('deep-dives')}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2 text-xs font-bold transition ${
                viewTab === 'deep-dives'
                  ? 'border-sky-600 bg-sky-600 text-white shadow-sm'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-stage)] text-[var(--text-secondary)] hover:border-sky-500/45'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              {SPARK_CONF_ENTRIES.length} Deep-Dive Blogs + Simulators
            </button>
            <button
              type="button"
              onClick={() => setViewTab('official-ref')}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border px-4 py-2 text-xs font-bold transition ${
                viewTab === 'official-ref'
                  ? 'border-sky-600 bg-sky-600 text-white shadow-sm'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-stage)] text-[var(--text-secondary)] hover:border-sky-500/45'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              Complete Official Reference (All 22 Sections · 700 Keys)
            </button>
          </div>
        </header>
      )}

      {/* 1. Precedence & Static vs Runtime Architecture Fundamentals */}
      <section className="grid gap-4 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-8 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
              <Layers className="h-4 w-4 text-sky-500" />
              Precedence Order: Which Config Wins? (Highest → Lowest)
            </h3>
            <span className="font-mono text-[10.5px] font-semibold text-[var(--text-muted)]">
              Higher rank ALWAYS overrides lower
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
            {CONF_PRECEDENCE_RULES.map((rule) => (
              <div
                key={rule.rank}
                className="min-w-0 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3 space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-sky-500/15 font-mono text-[11px] font-extrabold text-sky-600 dark:text-sky-300">
                    #{rule.rank}
                  </span>
                  <span className="font-mono text-[9.5px] uppercase text-[var(--text-muted)]">
                    Priority {rule.rank}
                  </span>
                </div>
                <div className="text-xs font-bold text-[var(--text-primary)] leading-snug">
                  {rule.method}
                </div>
                <div className="rounded bg-[#090d16] px-2.5 py-1.5 font-mono text-[10px] leading-relaxed text-emerald-300 whitespace-pre-wrap break-words">
                  {rule.example}
                </div>
                <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
                  <RichInlineText text={rule.note} />
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Critical Static vs Runtime Distinction */}
        <div className="min-w-0 lg:col-span-4 rounded-2xl border border-amber-500/35 bg-amber-500/8 p-5 flex flex-col justify-between space-y-3">
          <div className="space-y-2">
            <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
              <Lock className="h-4 w-4" />
              Static vs Runtime &amp; Unit Syntax
            </div>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              Not every key works with <code className="font-mono font-semibold text-amber-700 dark:text-amber-300">spark.conf.set()</code> once JVMs start (and Static SQL keys cannot mutate mid-app).
            </p>
            <div className="space-y-1.5 text-[11px]">
              <div className="rounded-lg border border-amber-500/30 bg-[var(--bg-surface)] px-2.5 py-2">
                <strong className="text-rose-600 dark:text-rose-300">JVM / Static (Boot Only):</strong>{' '}
                <span className="text-[var(--text-secondary)]">
                  <code className="font-mono">executor.cores</code>,{' '}
                  <code className="font-mono">executor.memory</code>,{' '}
                  <code className="font-mono">memoryOverhead</code>,{' '}
                  <code className="font-mono">serializer</code>,{' '}
                  <code className="font-mono">sql.extensions</code>
                </span>
              </div>
              <div className="rounded-lg border border-emerald-500/30 bg-[var(--bg-surface)] px-2.5 py-2">
                <strong className="text-emerald-600 dark:text-emerald-300">Runtime SQL Mutable:</strong>{' '}
                <span className="text-[var(--text-secondary)]">
                  <code className="font-mono">shuffle.partitions</code>,{' '}
                  <code className="font-mono">adaptive.*</code>,{' '}
                  <code className="font-mono">autoBroadcastJoinThreshold</code>,{' '}
                  <code className="font-mono">files.maxPartitionBytes</code>
                </span>
              </div>
              <div className="rounded-lg border border-sky-500/30 bg-[var(--bg-surface)] px-2.5 py-2 space-y-1">
                <div className="flex items-center gap-1 font-mono font-bold text-sky-700 dark:text-sky-300">
                  <Clock className="h-3 w-3" />
                  Official Time &amp; Byte Units (Always Specify!)
                </div>
                <div className="text-[var(--text-secondary)] font-mono text-[10.5px]">
                  Time: <code>25ms, 5s, 10m, 3h, 5d, 1y</code> · Bytes (base-1024):{' '}
                  <code>b, k/kb, m/mb, g/gb, t/tb, p/pb</code>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {!embedded && viewTab === 'official-ref' ? (
        <Suspense
          fallback={
            <div className="flex h-48 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] font-mono text-xs text-sky-600 dark:text-sky-400">
              Loading Complete Official Apache Spark Property Reference...
            </div>
          }
        >
          <LazyOfficialDirectory onOpenBlog={handleOpenBlog} />
        </Suspense>
      ) : (
        <>
          {/* 2. Category ("Type of Conf") Filter Strip + Live Search */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">
              Filter by Configuration Type ({SPARK_CONF_ENTRIES.length} Deep Guides)
            </div>
            <h3 className="text-base font-bold text-[var(--text-primary)]">
              Browse Types of Spark Configs &amp; Real-World Fixes
            </h3>
          </div>

          <div className="relative w-full sm:w-80">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search key or symptom (OOM, Exit 137, skew)..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] py-2 pl-9 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-sky-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              selectedCategory === 'all'
                ? 'border-sky-600 bg-sky-600 text-white shadow-2xs'
                : 'border-[var(--border-subtle)] bg-[var(--bg-stage)] text-[var(--text-secondary)] hover:border-sky-500/45'
            }`}
          >
            All Types ({SPARK_CONF_ENTRIES.length})
          </button>

          {CONF_CATEGORIES.map((cat) => {
            const count = SPARK_CONF_ENTRIES.filter((c) => c.category === cat.id).length;
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'border-sky-600 bg-sky-600 text-white shadow-2xs'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-stage)] text-[var(--text-secondary)] hover:border-sky-500/45 hover:text-[var(--text-primary)]'
                }`}
              >
                {cat.title} <span className="ml-1 font-mono opacity-75">({count})</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Rich Spark Config Cards */}
      {displayedConfs.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center text-sm text-[var(--text-muted)]">
          No Spark config entries matched &ldquo;{search}&rdquo;.{' '}
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setSelectedCategory('all');
            }}
            className="cursor-pointer font-semibold text-sky-600 underline dark:text-sky-400"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {displayedConfs.map((entry) => (
            <SparkConfCard
              key={entry.id}
              entry={entry}
              copied={copiedId === entry.id}
              onCopy={() => handleCopy(entry.id, entry.snippet)}
              onReadBlog={() => handleOpenBlog(entry.id)}
              onSelectTopic={onSelectTopic}
            />
          ))}
        </div>
      )}

      {/* Embedded Footer / Show More + Open Full Page */}
      {embedded && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] px-5 py-4">
          <div className="text-xs text-[var(--text-secondary)]">
            Showing <strong className="text-[var(--text-primary)]">{displayedConfs.length}</strong> of{' '}
            <strong className="text-[var(--text-primary)]">{SPARK_CONF_ENTRIES.length}</strong> production configs +{' '}
            <strong>{CONF_PRODUCTION_BUNDLES.length}</strong> copy-ready bundles.
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {filteredConfs.length > 2 && !q && (
              <button
                type="button"
                onClick={() => setShowAllEmbedded((v) => !v)}
                className="cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] transition hover:border-sky-500/45"
              >
                {showAllEmbedded ? 'Collapse Extra Cards' : `Show All ${filteredConfs.length} in Category`}
              </button>
            )}
            {onOpenFullGuide && (
              <button
                type="button"
                onClick={() => onOpenFullGuide()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-sky-500"
              >
                Open Full Spark Conf Playbook &amp; Bundles
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* 4. Production Ready Copy Bundles (Full Page Mode) */}
      {!embedded && (
        <section className="space-y-4 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                <Sparkles className="h-3.5 w-3.5" />
                Copy-Ready Workload Profiles
              </div>
              <h2 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
                Starter Production Spark Conf Bundles
              </h2>
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            {CONF_PRODUCTION_BUNDLES.map((bundle) => (
              <div
                key={bundle.id}
                className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-4 space-y-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-[9.5px] font-bold text-emerald-700 dark:text-emerald-300">
                      {bundle.badge}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(bundle.id, bundle.code)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 font-mono text-[10px] font-semibold text-[var(--text-secondary)] hover:border-emerald-500/45"
                    >
                      {copiedId === bundle.id ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-500" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                  <h3 className="text-sm font-bold text-[var(--text-primary)]">{bundle.title}</h3>
                  <p className="text-xs text-[var(--text-secondary)]">{bundle.whenToUse}</p>
                </div>

                <pre className="overflow-x-auto rounded-xl bg-[#090d16] p-3 font-mono text-[10.5px] leading-relaxed text-emerald-300">
                  {bundle.code}
                </pre>
              </div>
            ))}
          </div>
        </section>
      )}
        </>
      )}
    </div>
  );
};

interface SparkConfCardProps {
  entry: SparkConfEntry;
  copied: boolean;
  onCopy: () => void;
  onReadBlog: () => void;
  onSelectTopic: (topicId: string) => void;
}

const SparkConfCard: React.FC<SparkConfCardProps> = ({
  entry,
  copied,
  onCopy,
  onReadBlog,
  onSelectTopic,
}) => {
  const catMeta = CONF_CATEGORIES.find((c) => c.id === entry.category);
  const pillCls = ACCENT_PILL[catMeta?.accent || 'sky'];
  const isStatic = entry.mutability.startsWith('Static');

  return (
    <article className="elevated-card overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6 space-y-5 shadow-xs">
      {/* Header Row: Key + Type Badge + Mutability + Defaults */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-lg border px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${pillCls}`}>
              Type: {entry.categoryLabel}
            </span>
            <span
              className={`rounded-lg border px-2 py-0.5 font-mono text-[10px] font-bold ${
                isStatic
                  ? 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                  : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
              }`}
            >
              {entry.mutability}
            </span>
          </div>

          <h3 className="font-mono text-base font-extrabold text-[var(--text-primary)] sm:text-lg break-all">
            {entry.key}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-stage)] px-2.5 py-1.5">
            <span className="text-[var(--text-muted)]">Default: </span>
            <strong className="text-[var(--text-primary)]">{entry.defaultVal}</strong>
          </div>
          <div className="rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1.5">
            <span className="text-emerald-700 dark:text-emerald-300">Prod: </span>
            <strong className="text-emerald-700 dark:text-emerald-200">{entry.recommended}</strong>
          </div>
        </div>
      </div>

      {/* 1 & 2: Why Very Important + Use Case */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-indigo-500/25 bg-indigo-500/6 p-4 space-y-1.5">
          <div className="flex items-center gap-1.5 font-mono text-[10.5px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
            <Flame className="h-3.5 w-3.5" />
            Why This Is Very Important
          </div>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            <RichInlineText text={entry.whyImportant} />
          </p>
        </div>

        <div className="rounded-xl border border-sky-500/25 bg-sky-500/6 p-4 space-y-1.5">
          <div className="flex items-center gap-1.5 font-mono text-[10.5px] font-bold uppercase tracking-wider text-sky-700 dark:text-sky-300">
            <Cpu className="h-3.5 w-3.5" />
            When / Use Case
          </div>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            <RichInlineText text={entry.useCase} />
          </p>
        </div>
      </div>

      {/* 3: Problem Statement -> Exact Solution */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/7 p-4 space-y-1.5">
          <div className="flex items-center gap-1.5 font-mono text-[10.5px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-300">
            <AlertTriangle className="h-3.5 w-3.5" />
            Problem Statement
          </div>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            <RichInlineText text={entry.problemStatement} />
          </p>
        </div>

        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/7 p-4 space-y-1.5">
          <div className="flex items-center gap-1.5 font-mono text-[10.5px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Exact Solution
          </div>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            <RichInlineText text={entry.solution} />
          </p>
        </div>
      </div>

      {/* 4: Real-World Production Incident & How This Conf Solved It */}
      <div className="rounded-xl border border-violet-500/30 bg-violet-500/8 p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 font-mono text-[10.5px] font-bold uppercase tracking-wider text-violet-700 dark:text-violet-300">
            <Wrench className="h-3.5 w-3.5" />
            Real-World Case Study: {entry.realWorldScenario.title}
          </div>
        </div>

        <div className="grid gap-2 sm:grid-cols-2 font-mono text-[11px]">
          <div className="rounded-lg border border-rose-500/30 bg-[var(--bg-surface)] px-3 py-2 text-rose-700 dark:text-rose-300">
            <strong>Before:</strong> <RichInlineText text={entry.realWorldScenario.beforeMetrics} />
          </div>
          <div className="rounded-lg border border-emerald-500/35 bg-[var(--bg-surface)] px-3 py-2 text-emerald-700 dark:text-emerald-300">
            <strong>After Conf Fix:</strong> <RichInlineText text={entry.realWorldScenario.afterMetrics} />
          </div>
        </div>

        <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
          <strong className="text-[var(--text-primary)]">How it helped internally:</strong>{' '}
          <RichInlineText text={entry.realWorldScenario.howItHelped} />
        </p>
      </div>

      {/* 5: Snippet + Gotcha + Interactive Lesson Jump */}
      <div className="space-y-3">
        <div className="relative rounded-xl bg-[#090d16] p-3.5 pr-20 font-mono text-[11px] text-emerald-300 overflow-x-auto">
          <pre className="whitespace-pre-wrap break-all">{entry.snippet}</pre>
          <button
            type="button"
            onClick={onCopy}
            className="absolute top-2.5 right-2.5 inline-flex cursor-pointer items-center gap-1 rounded-lg border border-white/15 bg-white/10 px-2 py-1 text-[10px] font-semibold text-white transition hover:bg-white/20"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-emerald-400" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" />
                Copy
              </>
            )}
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-start gap-1.5 text-[var(--text-muted)] max-w-2xl">
            <Zap className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
            <span>
              <strong className="text-[var(--text-secondary)]">Gotcha / Rule:</strong>{' '}
              <RichInlineText text={entry.gotcha} />
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onReadBlog}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 font-semibold text-white shadow-xs transition hover:bg-sky-500"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Read Deep Dive Blog
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onSelectTopic(entry.linkedTopicId)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-indigo-500/35 bg-indigo-500/10 px-3 py-2 font-semibold text-indigo-700 transition hover:bg-indigo-500/20 dark:text-indigo-300"
            >
              <BookOpen className="h-3.5 w-3.5" />
              Lesson Simulator
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};

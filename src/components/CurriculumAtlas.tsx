import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUp,
  BookMarked,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Code2,
  Cpu,
  Layers,
  Monitor,
  Play,
  Search,
  Settings2,
  Sliders,
  Sparkles,
  Table2,
  Wrench,
} from 'lucide-react';
import { Topic, Track, TrackId } from '../types/curriculum';
import { RichInlineText } from './RichInlineText';
import { CourseArtwork, CourseArtKind } from './home/CourseArtworks';
import { LearningExperiencePreview } from './home/LearningExperiencePreview';
import { ClusterCalculatorView } from './ClusterCalculatorView';
import { SparkConfView } from './SparkConfView';
import { CHEAT_SHEET_CARDS, INTERVIEW_QA_BANK, TROUBLESHOOTING_ROWS } from '../data/studyHubData';

interface CurriculumAtlasProps {
  tracks: Track[];
  topics: Topic[];
  completedIds: Set<string>;
  onSelectTopic: (topicId: string) => void;
  onOpenFunctionsLab: (fnId?: string) => void;
  onOpenSqlFunctions: (targetId?: string) => void;
  onOpenStudyHub: (tab?: 'sheets' | 'triage' | 'qa') => void;
  onOpenCalculator: () => void;
  onOpenSparkConf: (confId?: string) => void;
}

interface CourseCardSpec {
  id: string;
  art: CourseArtKind;
  title: string;
  desc: string;
  ribbon?: string;
  meta: string;
  onOpen: () => void;
}

const SPARK_ECOSYSTEM_TAGS = [
  'Apache Spark 4.0',
  'PySpark DataFrames',
  'Catalyst Optimizer',
  'Tungsten Off-Heap',
  'Adaptive AQE',
  'Delta Lake MVCC',
  'Apache Arrow IPC',
  'Structured Streaming',
  'Spark UI Forensics',
  'Databricks 1 TB',
];

const SQL_PATTERN_CHIPS = [
  { label: 'Columns & col()', id: 'fn-col' },
  { label: 'When / Otherwise', id: 'fn-when' },
  { label: 'Null Coalesce', id: 'fn-coalesce' },
  { label: 'Safe fillna()', id: 'fn-fillna' },
  { label: 'Drop Duplicates', id: 'fn-drop-duplicates' },
  { label: 'Regex Replace', id: 'fn-regexp-replace' },
  { label: 'Date Parsing', id: 'fn-to-date' },
  { label: 'Count Distinct', id: 'fn-count-distinct' },
  { label: 'row_number()', id: 'fn-row-number' },
  { label: 'LAG / LEAD', id: 'fn-lag' },
  { label: 'Array explode()', id: 'fn-explode' },
  { label: 'JSON Extract', id: 'fn-get-json-object' },
];

const ENGINE_PATTERN_CHIPS = [
  { label: 'Why Spark & History', id: 'what-is-spark-and-history' },
  { label: 'Cluster & Py4J', id: 'cluster-anatomy' },
  { label: 'DAG Stage Cuts', id: 'dag-lineage' },
  { label: 'Catalyst AST', id: 'catalyst-optimizer' },
  { label: 'Catalog & Bucketing', id: 'spark-sql-catalog-tables' },
  { label: 'Tungsten Bytes', id: 'tungsten-codegen' },
  { label: '2-Phase Salting', id: 'partition-salting' },
  { label: 'Broadcast Join', id: 'join-strategies' },
  { label: 'AQE Coalesce', id: 'aqe-runtime' },
  { label: 'Parquet Pruning', id: 'parquet-pruning' },
  { label: '1 TB Wave Math', id: 'databricks-1tb-playbook' },
  { label: 'GraphFrames', id: 'graph-analytics-spark' },
];

const FAQ_ITEMS = [
  {
    q: 'Where should I start if I am new to Apache Spark and PySpark?',
    a: 'Start with Lesson 01 ("What Is Apache Spark & PySpark? History, Hadoop Problem & Why Spark Exists") right below. Keep every lesson on the "Zero" depth tab for plain-English analogies before moving up to Practitioner, Internals, and Principal depths.',
  },
  {
    q: 'How are Engine Lessons, 36 SQL Functions, Code X-Ray Lab, and Study Hub different?',
    a: 'The 29 Core Lessons teach distributed Spark fundamentals, history, engine architecture, and Graph/MLlib with interactive simulators. The 36 SQL Functions Arena lets you step through 288 input/output table problems. Code X-Ray Lab shows line-by-line Driver vs Executor memory impact. Study Hub gives 60-second Cheat Sheets, a Spark UI Symptom-to-Fix matrix, and 30 scenario Q&As.',
  },
  {
    q: 'Can I practice SQL transformations like row_number(), lag(), and coalesce() interactively?',
    a: 'Yes — open 36 SQL Functions (288 Qs) from the top navigation or hero bar. Every function includes 8 Easy, Medium, and Hard table challenges with step-by-step row animations and Spark UI execution plans.',
  },
  {
    q: 'Where do I debug Spark UI problems like skew, Disk Spill, Red GC, or Exit 137 OOMKill?',
    a: 'Jump to the Spark UI Symptom -> Fix Matrix inside Cheat Sheets & Q&A, or inspect Lessons 21 and 22 for live Spark UI stage and executor forensics.',
  },
  {
    q: 'Are lesson completion progress, SQL practice solves, and Dark/Light theme saved automatically?',
    a: 'Yes — your completed lesson checkmarks, solved SQL practice items, and Light/Dark preference are stored locally in your browser so you can resume anytime.',
  },
];

export const CurriculumAtlas: React.FC<CurriculumAtlasProps> = ({
  tracks,
  topics,
  completedIds,
  onSelectTopic,
  onOpenFunctionsLab,
  onOpenSqlFunctions,
  onOpenStudyHub,
  onOpenCalculator,
  onOpenSparkConf,
}) => {
  const [selectedSyllabusTrack, setSelectedSyllabusTrack] = useState<TrackId | 'all'>(
    tracks[0]?.id ?? 'zero-foundations'
  );
  const [syllabusQuery, setSyllabusQuery] = useState('');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const nextTopic = topics.find((t) => !completedIds.has(t.id)) || topics[0];

  const showcaseCourses: CourseCardSpec[] = [
    {
      id: 'course-core-dag',
      art: 'core-dag',
      ribbon: 'START HERE',
      title: 'Spark History, PySpark & Core DAG Architecture',
      desc: 'Start from zero: why Hadoop MapReduce was slow, how Spark & PySpark work, partitions, Driver/Executors, and Spark Connect.',
      meta: 'Tracks 0–1 · Lessons 01–06',
      onOpen: () => onSelectTopic('what-is-spark-and-history'),
    },
    {
      id: 'course-catalyst-shuffle',
      art: 'catalyst-shuffle',
      title: 'Catalyst, Catalogs, Joins & Shuffle Mechanics',
      desc: 'Trace AST rewrites, Managed vs External tables, bucketing, Tungsten bytes, 2-phase skew salting, joins, and AQE.',
      meta: 'Tracks 2–3 · Lessons 07–14',
      onOpen: () => onSelectTopic('catalyst-optimizer'),
    },
    {
      id: 'course-memory-lakehouse',
      art: 'memory-lakehouse',
      title: 'Memory Spill, Parquet & Lakehouse ACID',
      desc: 'Master unified memory eviction, storage levels, Arrow Pandas UDFs, window frames, Parquet pruning, and Delta/Iceberg MVCC.',
      meta: 'Tracks 4–5 · Lessons 15–21',
      onOpen: () => onSelectTopic('memory-spill'),
    },
    {
      id: 'course-streaming-1tb',
      art: 'streaming-1tb',
      title: 'Streaming, Spark UI, 1 TB, MLlib & GraphFrames',
      desc: 'Operate Kafka watermarks, Spark UI forensics, parallel JDBC, 1 TB cluster sizing, MLlib pipelines, and GraphFrames.',
      meta: 'Tracks 6–7 · Lessons 22–29',
      onOpen: () => onSelectTopic('databricks-1tb-playbook'),
    },
    {
      id: 'course-sql-arena',
      art: 'sql-arena',
      title: '36 PySpark SQL Functions Arena',
      desc: 'Practice 288 animated problems covering Nulls, Regex, Dates, Group Aggs, Windows (rank/lag/ntile), and Arrays/JSON.',
      meta: '36 Functions · 288 Problems',
      onOpen: () => onOpenSqlFunctions(),
    },
    {
      id: 'course-xray-study',
      art: 'xray-study',
      title: 'Code X-Ray Lab & Cheat Sheets',
      desc: `Click any line of PySpark code to inspect Driver RPC vs Off-Heap RAM, plus ${CHEAT_SHEET_CARDS.length} visual cheat sheets and ${INTERVIEW_QA_BANK.length} Q&As.`,
      meta: `26 APIs · ${CHEAT_SHEET_CARDS.length} Sheets · ${INTERVIEW_QA_BANK.length} Q&As`,
      onOpen: () => onOpenFunctionsLab(),
    },
  ];

  const normalizedQuery = syllabusQuery.trim().toLowerCase();

  const syllabusGroups = useMemo(() => {
    const baseTracks =
      normalizedQuery || selectedSyllabusTrack === 'all'
        ? tracks
        : tracks.filter((tr) => tr.id === selectedSyllabusTrack);

    return baseTracks
      .map((tr) => ({
        track: tr,
        items: topics.filter((t) => {
          if (t.trackId !== tr.id) return false;
          if (!normalizedQuery) return true;
          return (
            t.title.toLowerCase().includes(normalizedQuery) ||
            t.shortTitle.toLowerCase().includes(normalizedQuery) ||
            t.tagline.toLowerCase().includes(normalizedQuery)
          );
        }),
      }))
      .filter((g) => g.items.length > 0);
  }, [tracks, topics, selectedSyllabusTrack, normalizedQuery]);

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="animate-view-enter space-y-20 pb-16 sm:space-y-28">
      {/* ===================================================================== */}
      {/* SECTION 1: HERO (Clean Centered Landing Above the Fold)               */}
      {/* ===================================================================== */}
      <section className="hero-grid relative overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-14 text-center sm:px-10 sm:py-20">
        {/* Ambient radial mint & sky corner glows */}
        <div className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-emerald-500/12 blur-3xl" />
        <div className="pointer-events-none absolute -right-24 -bottom-24 h-72 w-72 rounded-full bg-sky-500/12 blur-3xl" />

        <div className="relative mx-auto max-w-4xl space-y-6">
          {/* Clean Home Eyebrow */}
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
            <Sparkles className="h-3.5 w-3.5" />
            Animated Apache Spark &amp; PySpark Atlas
          </div>

          {/* Signature AlgoMaster Highlight Block Headline */}
          <h1 className="mx-auto max-w-3xl text-4xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-5xl lg:text-[54px] lg:leading-[1.15]">
            Master{' '}
            <span className="inline-block rounded-xl bg-emerald-300 px-3 py-0.5 text-slate-950 shadow-2xs dark:bg-emerald-400">
              PySpark &amp; Spark
            </span>
            <br className="hidden sm:inline" /> Internals Visually
          </h1>

          {/* Focused 2-line Value Proposition */}
          <p className="mx-auto max-w-2xl text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
            The clearest way to master distributed Spark engineering with{' '}
            <span className="font-semibold text-[var(--text-primary)] underline decoration-emerald-500 decoration-2 underline-offset-4">
              step-by-step animations
            </span>{' '}
            and{' '}
            <span className="font-semibold text-[var(--text-primary)] underline decoration-sky-500 decoration-2 underline-offset-4">
              interactive Spark UI labs
            </span>
            .
          </p>

          {/* Compact Platform Scope Summary Row */}
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs font-medium text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--text-secondary)]">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
              {topics.length} Visual Engine Lessons
            </span>
            <span>·</span>
            <span>36 SQL Functions (288 Qs)</span>
            <span>·</span>
            <span>26 Line-by-Line X-Ray APIs</span>
            <span>·</span>
            <span>{INTERVIEW_QA_BANK.length} Scenario Q&amp;As</span>
          </div>

          {/* Signature Action Bar — balanced wrap with no orphan divider */}
          <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-center gap-2.5 pt-2">
            <span className="w-full text-center text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] sm:w-auto">
              Start with
            </span>

            <button
              type="button"
              onClick={() => onSelectTopic(nextTopic.id)}
              className="relative inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-emerald-400/60 bg-emerald-400 px-3.5 py-2 text-[13px] font-bold text-slate-950 shadow-xs transition hover:-translate-y-0.5 hover:bg-emerald-300"
            >
              <span className="absolute -top-2.5 right-2 rounded-md bg-slate-950 px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-wider text-emerald-300">
                {completedIds.size > 0 ? 'RESUME' : 'FREE'}
              </span>
              <Play className="h-3.5 w-3.5 fill-current" />
              {completedIds.size > 0
                ? `Lesson #${String(nextTopic.number).padStart(2, '0')}`
                : 'Core Spark'}
            </button>

            <button
              type="button"
              onClick={() => onOpenSqlFunctions()}
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-sky-400/50 bg-sky-400/90 px-3.5 py-2 text-[13px] font-bold text-slate-950 shadow-xs transition hover:-translate-y-0.5 hover:bg-sky-300"
            >
              <Table2 className="h-3.5 w-3.5" />
              36 SQL Functions
            </button>

            <button
              type="button"
              onClick={() => onOpenFunctionsLab()}
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-amber-400/50 bg-amber-300 px-3.5 py-2 text-[13px] font-bold text-slate-950 shadow-xs transition hover:-translate-y-0.5 hover:bg-amber-200"
            >
              <Code2 className="h-3.5 w-3.5" />
              Code X-Ray
            </button>

            <button
              type="button"
              onClick={() => scrollToSection('cluster-calculator')}
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-violet-400/50 bg-violet-300 px-3.5 py-2 text-[13px] font-bold text-slate-950 shadow-xs transition hover:-translate-y-0.5 hover:bg-violet-200"
            >
              <Sliders className="h-3.5 w-3.5" />
              Cluster Calculator
            </button>

            <button
              type="button"
              onClick={() => scrollToSection('spark-conf-atlas')}
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-teal-400/50 bg-teal-300 px-3.5 py-2 text-[13px] font-bold text-slate-950 shadow-xs transition hover:-translate-y-0.5 hover:bg-teal-200"
            >
              <Settings2 className="h-3.5 w-3.5" />
              Spark Confs
            </button>

            <button
              type="button"
              onClick={() => onOpenStudyHub('sheets')}
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl bg-emerald-600 px-4 py-2 text-[13px] font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-emerald-500"
            >
              <BookMarked className="h-4 w-4" />
              Explore Cheat Sheets
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {/* Ecosystem & Stack Strip */}
          <div className="pt-6">
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-widest text-[var(--text-muted)]">
              Built around real production Spark engines &amp; lakehouse internals
            </p>
            <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-semibold text-[var(--text-secondary)] opacity-85">
              {SPARK_ECOSYSTEM_TAGS.map((tag) => (
                <span key={tag} className="whitespace-nowrap">
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* SECTION 2: EXPLORE COURSES & LABS (Containment Panel + 3x2 Grid)      */}
      {/* ===================================================================== */}
      <section className="hero-grid relative overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-12 sm:px-10 sm:py-16">
        <div className="pointer-events-none absolute -top-24 -left-20 h-64 w-64 rounded-full bg-emerald-500/10 blur-3xl" />

        <div className="relative space-y-10">
          <div className="mx-auto max-w-2xl text-center space-y-3">
            <h2 className="text-3xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-4xl">
              Explore Courses &amp; Interactive Labs
            </h2>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
              Pick a learning path below — from distributed fundamentals and Catalyst tuning to 288 animated SQL drills and 1 TB Databricks playbooks.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {showcaseCourses.map((course) => (
              <button
                key={course.id}
                type="button"
                onClick={course.onOpen}
                className="elevated-card group relative flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] text-left transition duration-200 hover:-translate-y-1 hover:border-emerald-500/50"
              >
                {course.ribbon && (
                  <span className="absolute top-3 right-3 z-10 rounded-full bg-emerald-400 px-2.5 py-0.5 font-mono text-[10px] font-extrabold uppercase tracking-wider text-slate-950 shadow-sm">
                    {course.ribbon}
                  </span>
                )}

                <CourseArtwork kind={course.art} />

                <div className="flex flex-1 flex-col justify-between p-5 space-y-3">
                  <div className="space-y-1.5">
                    <div className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                      {course.meta}
                    </div>
                    <h3 className="text-[17px] font-bold leading-snug text-[var(--text-primary)] transition group-hover:text-emerald-600 dark:group-hover:text-emerald-400">
                      {course.title}
                    </h3>
                    <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
                      {course.desc}
                    </p>
                  </div>

                  <div className="inline-flex items-center gap-1 pt-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    Open track <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                  </div>
                </div>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => scrollToSection('syllabus-directory')}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] px-5 py-2.5 text-sm font-semibold text-[var(--text-primary)] transition hover:border-emerald-500/50"
            >
              Browse All {topics.length} Lessons <ChevronDown className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onOpenSqlFunctions()}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] px-5 py-2.5 text-sm font-semibold text-[var(--text-primary)] transition hover:border-sky-500/50"
            >
              Browse 36 SQL Functions <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* SECTION 2B: SPARK CLUSTER & SHUFFLE CALCULATOR (Visible Anytime)       */}
      {/* ===================================================================== */}
      <section
        id="cluster-calculator"
        className="scroll-mt-24 rounded-3xl border border-emerald-500/25 bg-[var(--bg-surface)] px-5 py-10 shadow-sm sm:px-10 sm:py-12"
      >
        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
              <Sliders className="h-3.5 w-3.5" />
              Production Sizing Utility
            </span>
            <h2 className="text-3xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-4xl">
              Spark Cluster &amp; Shuffle Calculator
            </h2>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              Enter real shuffle volume (like <code className="font-mono text-emerald-600 dark:text-emerald-300">4850 GB</code>) and cluster cores (<code className="font-mono text-emerald-600 dark:text-emerald-300">312 cores</code>) to compute exact executor count, Compressed Oops heap bounds (&lt;32 GB), off-heap overhead, wave scheduling, and AQE-safe shuffle partitions.
            </p>
          </div>
        </div>

        <ClusterCalculatorView
          embedded
          onOpenFullCalculator={onOpenCalculator}
          onOpenLesson1Tb={() => onSelectTopic('databricks-1tb-playbook')}
        />
      </section>

      {/* ===================================================================== */}
      {/* SECTION 2C: SPARK CONFIGURATIONS (Types, Importance & Case Studies)   */}
      {/* ===================================================================== */}
      <section
        id="spark-conf-atlas"
        className="scroll-mt-24 rounded-3xl border border-sky-500/25 bg-[var(--bg-surface)] px-5 py-10 shadow-sm sm:px-10 sm:py-12"
      >
        <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2 max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-sky-700 dark:text-sky-300">
              <Settings2 className="h-3.5 w-3.5" />
              Configuration Playbook
            </span>
            <h2 className="text-3xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-4xl">
              Spark Configurations (<code className="text-sky-600 dark:text-sky-400">spark.*</code>) Atlas
            </h2>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              Master every configuration type, CLI vs <code className="font-mono">spark.conf.set()</code> rules, why each property critically impacts OOM/skew/cost, exact use cases, and real-world incidents solved in production.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenSparkConf()}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-sky-500"
          >
            Open Dedicated Spark Conf Page <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <SparkConfView
          embedded
          onOpenFullGuide={onOpenSparkConf}
          onOpenCalculator={onOpenCalculator}
          onSelectTopic={onSelectTopic}
        />
      </section>

      {/* ===================================================================== */}
      {/* SECTION 3: MASTER INTERNALS, NOT JUST SYNTAX (Asymmetric 2-Col Split) */}
      {/* ===================================================================== */}
      <section className="stage-dots relative overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-12 sm:px-10 sm:py-16">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
          {/* Left Sticky Editorial Headline */}
          <div className="space-y-4 lg:col-span-5">
            <span className="inline-flex items-center rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-sky-700 dark:text-sky-300">
              Pattern-First Learning
            </span>
            <h2 className="text-3xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-4xl leading-[1.18]">
              Master{' '}
              <span className="inline-block rounded-xl bg-sky-300 px-2.5 py-0.5 text-slate-950 dark:bg-sky-400">
                Internals
              </span>
              <span className="text-[var(--text-primary)]">,</span>
              <br />
              Not Just Syntax
            </h2>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
              Memorizing isolated PySpark methods breaks the moment data hits 1 TB. Click any core pattern on the right to see the exact engine behavior underneath.
            </p>
          </div>

          {/* Right Stacked Pattern Cards */}
          <div className="space-y-5 lg:col-span-7">
            {/* Card 1: SQL & DataFrame Patterns */}
            <div className="elevated-card rounded-2xl border border-emerald-500/30 bg-[var(--bg-surface)] p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
                    <Table2 className="h-4 w-4" />
                  </div>
                  <h3 className="text-base font-bold text-[var(--text-primary)]">
                    SQL &amp; DataFrame Patterns
                  </h3>
                </div>
                <span className="rounded-full bg-emerald-500/12 px-2.5 py-1 font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                  36 functions · 288 problems
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {SQL_PATTERN_CHIPS.map((chip) => (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => onOpenSqlFunctions(chip.id)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-stage)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] transition hover:border-emerald-500/50 hover:text-emerald-700 dark:hover:text-emerald-300"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    {chip.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Card 2: Spark Engine & Tuning Patterns */}
            <div className="elevated-card rounded-2xl border border-sky-500/30 bg-[var(--bg-surface)] p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-300">
                    <Cpu className="h-4 w-4" />
                  </div>
                  <h3 className="text-base font-bold text-[var(--text-primary)]">
                    Engine &amp; 1 TB Tuning Patterns
                  </h3>
                </div>
                <span className="rounded-full bg-sky-500/12 px-2.5 py-1 font-mono text-[11px] font-semibold text-sky-700 dark:text-sky-300">
                  {topics.length} lessons · live simulators
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {ENGINE_PATTERN_CHIPS.map((chip) => (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => onSelectTopic(chip.id)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-stage)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] transition hover:border-sky-500/50 hover:text-sky-700 dark:hover:text-sky-300"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-sky-500" />
                    {chip.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* SECTION 4: BUILT FOR VISUAL & INTERACTIVE LEARNING (Tabbed Preview)   */}
      {/* ===================================================================== */}
      <section className="space-y-10">
        <div className="mx-auto max-w-2xl text-center space-y-3">
          <h2 className="text-3xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-4xl leading-[1.2]">
            Built for{' '}
            <span className="inline-block rounded-xl bg-emerald-300 px-2.5 py-0.5 text-slate-950 dark:bg-emerald-400">
              Visual
            </span>{' '}
            and{' '}
            <span className="inline-block rounded-xl bg-amber-300 px-2.5 py-0.5 text-slate-950 dark:bg-amber-400">
              Interactive
            </span>{' '}
            Learning
          </h2>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
            Switch tabs on the left to preview how AnimatedPySpark combines animated simulators, memory X-rays, Spark UI traces, and live 1 TB sizing math.
          </p>
        </div>

        <LearningExperiencePreview
          onSelectTopic={onSelectTopic}
          onOpenFunctionsLab={onOpenFunctionsLab}
          onOpenSqlFunctions={onOpenSqlFunctions}
          onOpenStudyHub={onOpenStudyHub}
          onOpenCalculator={onOpenCalculator}
        />
      </section>

      {/* ===================================================================== */}
      {/* SECTION 5: PRACTICE WORKBENCHES VS DIAGNOSTICS (2 Side-by-Side Cards) */}
      {/* ===================================================================== */}
      <section className="space-y-10">
        <div className="mx-auto max-w-2xl text-center space-y-3">
          <h2 className="text-3xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-4xl leading-[1.2]">
            Practice PySpark.{' '}
            <span className="inline-block rounded-xl bg-sky-300 px-2.5 py-0.5 text-slate-950 dark:bg-sky-400">
              Debug Real Jobs
            </span>{' '}
            When Ready.
          </h2>
          <p className="text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
            Move directly from hands-on coding exercises to real Spark UI incident diagnostics and interview readiness.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Left Card: PRACTICE & WORKBENCHES */}
          <div className="elevated-card rounded-3xl border border-emerald-500/25 bg-[var(--bg-surface)] p-6 sm:p-7 space-y-5">
            <div className="space-y-1.5">
              <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
                Practice &amp; Workbenches
              </span>
              <h3 className="text-xl font-bold text-[var(--text-primary)]">
                Write transforms &amp; trace execution
              </h3>
            </div>

            <div className="space-y-2.5">
              {[
                {
                  label: '36 SQL Functions Arena',
                  meta: '288 animated problems',
                  onClick: () => onOpenSqlFunctions(),
                },
                {
                  label: 'Code-Line Memory X-Ray Lab',
                  meta: '26 PySpark APIs',
                  onClick: () => onOpenFunctionsLab(),
                },
                {
                  label: 'Visual Spark Engine Simulators',
                  meta: `${topics.length} deep lessons`,
                  onClick: () => onSelectTopic('cluster-anatomy'),
                },
                {
                  label: 'Ingestion, 1 TB, MLlib & Graph Track',
                  meta: 'Track 7 · 5 playbooks',
                  onClick: () => onSelectTopic('data-ingestion-sources'),
                },
              ].map((row) => (
                <button
                  key={row.label}
                  type="button"
                  onClick={row.onClick}
                  className="group flex w-full cursor-pointer items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] px-4 py-3 text-left transition hover:border-emerald-500/50 hover:bg-[var(--bg-elevated)]/60"
                >
                  <div>
                    <div className="text-sm font-semibold text-[var(--text-primary)]">
                      {row.label}
                    </div>
                    <div className="font-mono text-[11px] text-[var(--text-muted)]">
                      {row.meta}
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-[var(--text-muted)] transition group-hover:translate-x-0.5 group-hover:text-emerald-500" />
                </button>
              ))}
            </div>
          </div>

          {/* Right Card: DEBUGGING & INTERVIEWS */}
          <div className="elevated-card rounded-3xl border border-sky-500/25 bg-[var(--bg-surface)] p-6 sm:p-7 space-y-5">
            <div className="space-y-1.5">
              <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-sky-600 dark:text-sky-400">
                Diagnostics &amp; Interview Hub
              </span>
              <h3 className="text-xl font-bold text-[var(--text-primary)]">
                Fix Spark UI bottlenecks &amp; master interviews
              </h3>
            </div>

            <div className="space-y-2.5">
              {[
                {
                  label: 'Spark UI Symptom → Fix Matrix',
                  meta: `${TROUBLESHOOTING_ROWS.length} critical failures & fixes`,
                  onClick: () => onOpenStudyHub('triage'),
                },
                {
                  label: 'Scenario & Interview Q&A Bank',
                  meta: `${INTERVIEW_QA_BANK.length} Q&As + self-test mode`,
                  onClick: () => onOpenStudyHub('qa'),
                },
                {
                  label: 'Plain-English 60s Cheat Sheets',
                  meta: `${CHEAT_SHEET_CARDS.length} visual cheat sheets`,
                  onClick: () => onOpenStudyHub('sheets'),
                },
                {
                  label: 'Live Spark UI Forensics Lesson',
                  meta: 'Stages, Skew, GC & Spill tabs',
                  onClick: () => onSelectTopic('spark-ui-anatomy'),
                },
              ].map((row) => (
                <button
                  key={row.label}
                  type="button"
                  onClick={row.onClick}
                  className="group flex w-full cursor-pointer items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] px-4 py-3 text-left transition hover:border-sky-500/50 hover:bg-[var(--bg-elevated)]/60"
                >
                  <div>
                    <div className="text-sm font-semibold text-[var(--text-primary)]">
                      {row.label}
                    </div>
                    <div className="font-mono text-[11px] text-[var(--text-muted)]">
                      {row.meta}
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-[var(--text-muted)] transition group-hover:translate-x-0.5 group-hover:text-sky-500" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* SECTION 6: PLATFORM METRICS STRIP (5 Clean Accent-Top Cards)          */}
      {/* ===================================================================== */}
      <section className="space-y-8">
        <div className="mx-auto max-w-2xl text-center space-y-3">
          <span className="inline-flex items-center rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-cyan-700 dark:text-cyan-300">
            Complete Curriculum Scope
          </span>
          <h2 className="text-3xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-4xl">
            Everything Inside{' '}
            <span className="inline-block rounded-xl bg-emerald-300 px-2.5 py-0.5 text-slate-950 dark:bg-emerald-400">
              One Atlas
            </span>
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {[
            {
              value: `${topics.length}`,
              label: 'ENGINE LESSONS',
              sub: `${tracks.length} structured tracks`,
              bar: 'border-t-emerald-500',
            },
            {
              value: '36',
              label: 'SQL FUNCTIONS',
              sub: '6 function categories',
              bar: 'border-t-sky-500',
            },
            {
              value: '288',
              label: 'PRACTICE PROBLEMS',
              sub: 'Step-by-step animations',
              bar: 'border-t-amber-500',
            },
            {
              value: '26',
              label: 'X-RAY LAB APIS',
              sub: 'Line-by-line JVM trace',
              bar: 'border-t-indigo-500',
            },
            {
              value: `${INTERVIEW_QA_BANK.length}`,
              label: 'SCENARIO Q&AS',
              sub: `${CHEAT_SHEET_CARDS.length} visual cheat sheets`,
              bar: 'border-t-teal-500',
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className={`elevated-card rounded-2xl border border-[var(--border-subtle)] border-t-4 ${stat.bar} p-5 text-center space-y-1`}
            >
              <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                {stat.label}
              </div>
              <div className="text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
                {stat.value}
              </div>
              <div className="text-xs text-[var(--text-secondary)]">{stat.sub}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ===================================================================== */}
      {/* SECTION 7: CLEAN SYLLABUS DIRECTORY (Track-by-Track / Searchable)     */}
      {/* ===================================================================== */}
      <section
        id="syllabus-directory"
        className="scroll-mt-20 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-8 space-y-6"
      >
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              <Layers className="h-3.5 w-3.5" />
              Complete Curriculum Syllabus
            </div>
            <h2 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
              Browse All {topics.length} Visual Engine Lessons
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Pick a track below or filter by keyword to open any simulator directly.
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={syllabusQuery}
              onChange={(e) => setSyllabusQuery(e.target.value)}
              placeholder="Filter syllabus topics..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] py-2 pl-9 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-emerald-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Clean Track Filter Pills */}
        <div className="flex flex-wrap gap-1.5">
          {tracks.map((tr) => {
            const count = topics.filter((t) => t.trackId === tr.id).length;
            const active = !normalizedQuery && selectedSyllabusTrack === tr.id;
            return (
              <button
                key={tr.id}
                type="button"
                onClick={() => {
                  setSyllabusQuery('');
                  setSelectedSyllabusTrack(tr.id);
                }}
                className={`cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'border-emerald-600 bg-emerald-600 text-white shadow-2xs'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-stage)] text-[var(--text-secondary)] hover:border-emerald-500/45 hover:text-[var(--text-primary)]'
                }`}
              >
                {tr.badgeText}{' '}
                <span className="ml-1 font-mono opacity-75">({count})</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              setSyllabusQuery('');
              setSelectedSyllabusTrack('all');
            }}
            className={`cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              !normalizedQuery && selectedSyllabusTrack === 'all'
                ? 'border-emerald-600 bg-emerald-600 text-white shadow-2xs'
                : 'border-[var(--border-subtle)] bg-[var(--bg-stage)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            All Tracks ({topics.length})
          </button>
        </div>

        {/* Filtered Lesson Cards */}
        {syllabusGroups.length === 0 ? (
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-8 text-center text-sm text-[var(--text-muted)]">
            No lessons matched &ldquo;{syllabusQuery}&rdquo;.{' '}
            <button
              type="button"
              onClick={() => setSyllabusQuery('')}
              className="cursor-pointer font-semibold text-emerald-600 underline dark:text-emerald-400"
            >
              Reset search
            </button>
          </div>
        ) : (
          <div className="space-y-8">
            {syllabusGroups.map(({ track, items }) => (
              <div key={track.id} className="space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="rounded-md bg-emerald-500/12 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                      Track {track.order} · {track.badgeText}
                    </span>
                    <h3 className="text-base font-bold text-[var(--text-primary)]">
                      {track.title}
                    </h3>
                  </div>
                  <span className="font-mono text-xs text-[var(--text-muted)]">
                    {track.experienceRange}
                  </span>
                </div>

                <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map((topic) => {
                    const isDone = completedIds.has(topic.id);
                    return (
                      <button
                        key={topic.id}
                        type="button"
                        onClick={() => onSelectTopic(topic.id)}
                        className="group flex cursor-pointer flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-4 text-left transition hover:-translate-y-0.5 hover:border-emerald-500/50 hover:bg-[var(--bg-surface)]"
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between font-mono text-[10.5px]">
                            <span className="font-bold text-emerald-600 dark:text-emerald-400">
                              LESSON {String(topic.number).padStart(2, '0')}
                            </span>
                            <div className="flex items-center gap-1.5 text-[var(--text-muted)]">
                              <span>{topic.readMinutes}m</span>
                              {isDone && (
                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                              )}
                            </div>
                          </div>

                          <h4 className="text-[14.5px] font-bold leading-snug text-[var(--text-primary)] group-hover:text-emerald-600 dark:group-hover:text-emerald-400">
                            <RichInlineText text={topic.title} />
                          </h4>

                          <p className="text-xs leading-relaxed text-[var(--text-secondary)] line-clamp-2">
                            <RichInlineText text={topic.tagline} />
                          </p>
                        </div>

                        <div className="mt-3 flex items-center justify-between border-t border-[var(--border-subtle)] pt-2.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                          <span className="font-mono text-[var(--text-muted)] font-normal">
                            {topic.difficulty}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            Open lesson <ArrowRight className="h-3 w-3 transition group-hover:translate-x-0.5" />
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

      {/* ===================================================================== */}
      {/* SECTION 8: FREQUENTLY ASKED QUESTIONS (Numbered Accordion Rows)       */}
      {/* ===================================================================== */}
      <section className="mx-auto max-w-3xl space-y-6">
        <div className="text-center space-y-2">
          <h2 className="text-3xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-4xl">
            Frequently Asked Questions
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            Quick guidance on how to get the most out of this Spark learning platform.
          </p>
        </div>

        <div className="space-y-3">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openFaqIdx === idx;
            return (
              <div
                key={item.q}
                className="elevated-card overflow-hidden rounded-2xl border border-[var(--border-subtle)] transition"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                  className="flex w-full cursor-pointer items-center justify-between gap-3 px-5 py-4 text-left"
                >
                  <div className="flex items-center gap-3.5">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300">
                      {idx + 1}
                    </span>
                    <span className="text-sm font-bold text-[var(--text-primary)] sm:text-[15px]">
                      {item.q}
                    </span>
                  </div>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform ${
                      isOpen ? 'rotate-180 text-emerald-500' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-stage)] px-5 py-4 pl-[60px] text-sm leading-relaxed text-[var(--text-secondary)]">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* ===================================================================== */}
      {/* SECTION 9: CLEAN HOME PAGE FOOTER                                     */}
      {/* ===================================================================== */}
      <footer className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-10 sm:px-10">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
          <div className="space-y-3 lg:col-span-2">
            <div className="text-base font-extrabold tracking-tight text-[var(--text-primary)]">
              Animated<span className="text-emerald-600 dark:text-emerald-400">PySpark</span>
            </div>
            <p className="max-w-xs text-xs leading-relaxed text-[var(--text-secondary)]">
              Interactive visual guide to Apache Spark, PySpark SQL, Databricks 1 TB capacity math, and real Spark UI troubleshooting.
            </p>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="font-bold uppercase tracking-wider text-[var(--text-primary)]">Learn</div>
            <div className="flex flex-col gap-1.5 text-[var(--text-secondary)]">
              <button type="button" onClick={() => onSelectTopic('what-is-spark-and-history')} className="cursor-pointer text-left hover:text-emerald-500">
                What Is Spark &amp; History
              </button>
              <button type="button" onClick={() => onSelectTopic('catalyst-optimizer')} className="cursor-pointer text-left hover:text-emerald-500">
                Catalyst &amp; Tungsten
              </button>
              <button type="button" onClick={() => onSelectTopic('join-strategies')} className="cursor-pointer text-left hover:text-emerald-500">
                Joins, Shuffles &amp; AQE
              </button>
              <button type="button" onClick={() => onSelectTopic('databricks-1tb-playbook')} className="cursor-pointer text-left hover:text-emerald-500">
                Databricks 1 TB Playbook
              </button>
            </div>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="font-bold uppercase tracking-wider text-[var(--text-primary)]">Practice</div>
            <div className="flex flex-col gap-1.5 text-[var(--text-secondary)]">
              <button type="button" onClick={() => onOpenSqlFunctions()} className="inline-flex cursor-pointer items-center gap-1.5 text-left hover:text-emerald-500">
                <Table2 className="h-3.5 w-3.5 shrink-0" /> 36 SQL Functions (288 Qs)
              </button>
              <button type="button" onClick={() => onOpenFunctionsLab()} className="inline-flex cursor-pointer items-center gap-1.5 text-left hover:text-emerald-500">
                <Code2 className="h-3.5 w-3.5 shrink-0" /> Code-Line Memory X-Ray
              </button>
              <button type="button" onClick={() => onSelectTopic('spark-ui-anatomy')} className="inline-flex cursor-pointer items-center gap-1.5 text-left hover:text-emerald-500">
                <Monitor className="h-3.5 w-3.5 shrink-0" /> Real Spark UI Emulator
              </button>
              <button type="button" onClick={onOpenCalculator} className="inline-flex cursor-pointer items-center gap-1.5 text-left hover:text-emerald-500">
                <Sliders className="h-3.5 w-3.5 shrink-0" /> Cluster &amp; Shuffle Calculator
              </button>
              <button type="button" onClick={() => onOpenSparkConf()} className="inline-flex cursor-pointer items-center gap-1.5 text-left hover:text-emerald-500">
                <Settings2 className="h-3.5 w-3.5 shrink-0" /> Spark Configurations Playbook
              </button>
            </div>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="font-bold uppercase tracking-wider text-[var(--text-primary)]">Study Hub</div>
            <div className="flex flex-col gap-1.5 text-[var(--text-secondary)]">
              <button type="button" onClick={() => onOpenStudyHub('sheets')} className="inline-flex cursor-pointer items-center gap-1.5 text-left hover:text-emerald-500">
                <BookOpen className="h-3.5 w-3.5" /> {CHEAT_SHEET_CARDS.length} Visual Cheat Sheets
              </button>
              <button type="button" onClick={() => onOpenStudyHub('triage')} className="inline-flex cursor-pointer items-center gap-1.5 text-left hover:text-emerald-500">
                <Wrench className="h-3.5 w-3.5" /> Symptom → Fix Matrix
              </button>
              <button type="button" onClick={() => onOpenStudyHub('qa')} className="inline-flex cursor-pointer items-center gap-1.5 text-left hover:text-emerald-500">
                <Monitor className="h-3.5 w-3.5" /> {INTERVIEW_QA_BANK.length} Interview Q&amp;As
              </button>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-5 text-xs text-[var(--text-muted)]">
          <span>
            AnimatedPySpark · {topics.length} Engine Lessons · 36 SQL Functions · {INTERVIEW_QA_BANK.length} Q&amp;As
          </span>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-stage)] px-3 py-1.5 font-semibold text-[var(--text-primary)] transition hover:border-emerald-500/50"
          >
            Back to top <ArrowUp className="h-3.5 w-3.5" />
          </button>
        </div>
      </footer>
    </div>
  );
};

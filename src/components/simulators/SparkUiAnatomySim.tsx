import React, { useState } from 'react';
import {
  AlertTriangle,
  Map as MapIcon,
  ArrowRight,
  CheckCircle2,
  Terminal,
  Copy,
  Check,
  Tag,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  HelpCircle,
} from 'lucide-react';
import './sparkUiBlueprint.css';
import { RichInlineText } from '../RichInlineText';
import {
  SPARK_UI_POINTS,
  SPARK_UI_POINT_MAP,
  SPARK_UI_TAB_SUMMARY,
  SparkUiPointSpec,
  SparkUiTab,
} from '../../data/sparkUiBlueprintCatalog';

const NODE_KIND_META = {
  code: {
    dot: 'bg-amber-500',
    badge: 'text-amber-700 dark:text-amber-300 bg-amber-500/10 border-amber-500/25',
  },
  engine: {
    dot: 'bg-indigo-500',
    badge: 'text-indigo-700 dark:text-indigo-300 bg-indigo-500/10 border-indigo-500/25',
  },
  listener: {
    dot: 'bg-violet-500',
    badge: 'text-violet-700 dark:text-violet-300 bg-violet-500/10 border-violet-500/25',
  },
  ui: {
    dot: 'bg-emerald-500',
    badge: 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border-emerald-500/25',
  },
};

const TIMELINE_SEGMENTS = [
  { id: 'tl-scheduler-delay', name: 'Scheduler Delay', color: '#428bca', pctHealthy: 4, pctSick: 14 },
  { id: 'tl-task-deser', name: 'Task Deserialization Time', color: '#777777', pctHealthy: 3, pctSick: 12 },
  { id: 'tl-shuffle-read-blocked', name: 'Shuffle Read Blocked Time', color: '#f0ad4e', pctHealthy: 8, pctSick: 26 },
  { id: 'tl-exec-compute', name: 'Executor Computing Time', color: '#5cb85c', pctHealthy: 80, pctSick: 18 },
  { id: 'tl-gc-time', name: 'GC Time', color: '#d9534f', pctHealthy: 2, pctSick: 24 },
  { id: 'tl-shuffle-write-result', name: 'Shuffle Write Time', color: '#8e44ad', pctHealthy: 3, pctSick: 6 },
];

/** Authentic Apache Spark Star SVG emblem matching classic Spark UI navbar */
const SparkRealLogo: React.FC = () => (
  <svg viewBox="0 0 110 42" className="h-7 w-auto shrink-0" aria-label="Apache Spark Logo">
    <text
      x="6"
      y="10"
      fill="#777777"
      fontSize="7.5"
      fontWeight="600"
      fontFamily="Arial, sans-serif"
      letterSpacing="0.5"
    >
      APACHE
    </text>
    <text
      x="6"
      y="33"
      fill="#212529"
      fontSize="24"
      fontWeight="700"
      fontFamily="Arial, sans-serif"
      letterSpacing="-0.5"
    >
      Spark
    </text>
    <polygon
      points="88,4 92,13 102,11 94,18 99,27 90,22 83,29 85,20 77,15 86,14"
      fill="#e25a1c"
    />
  </svg>
);

/** Clean scalable SVG Bezier curve bridge merging Left & Right DAG branches */
const SvgDagMergeBridge: React.FC<{ leftLabel?: string; rightLabel?: string }> = ({
  leftLabel,
  rightLabel,
}) => (
  <div className="relative mx-auto w-full max-w-md py-0.5">
    {(leftLabel || rightLabel) && (
      <div className="grid grid-cols-2 px-4 text-center font-mono text-[9.5px] font-semibold text-[#0088cc]">
        <span>{leftLabel}</span>
        <span>{rightLabel}</span>
      </div>
    )}
    <svg
      viewBox="0 0 400 42"
      className="h-9 w-full overflow-visible"
      aria-hidden="true"
      preserveAspectRatio="none"
    >
      <path
        d="M 100 2 C 100 24, 200 18, 200 38"
        fill="none"
        stroke="#0088cc"
        strokeWidth="2"
        className="svg-dag-flow opacity-80"
      />
      <path
        d="M 300 2 C 300 24, 200 18, 200 38"
        fill="none"
        stroke="#0088cc"
        strokeWidth="2"
        className="svg-dag-flow opacity-80"
      />
      <polygon points="195,34 205,34 200,42" fill="#0088cc" />
    </svg>
  </div>
);

interface HotspotProps {
  pointId: string;
  activeId: string;
  showPins: boolean;
  onSelect: (id: string) => void;
  className?: string;
  children: React.ReactNode;
}

const BlueprintHotspot: React.FC<HotspotProps> = ({
  pointId,
  activeId,
  showPins,
  onSelect,
  className = '',
  children,
}) => {
  const spec = SPARK_UI_POINT_MAP[pointId];
  const isActive = activeId === pointId;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(pointId);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          e.stopPropagation();
          onSelect(pointId);
        }
      }}
      title={spec ? `${spec.pin} · Click to inspect Spark architecture wiring` : undefined}
      className={`ui-bp-target ${isActive ? 'ui-bp-target-active' : ''} ${className}`}
    >
      {showPins && spec && <span className="ui-bp-badge mr-1">{spec.pin}</span>}
      {children}
    </div>
  );
};

interface BlueprintPanelProps {
  spec: SparkUiPointSpec;
  sickMode: boolean;
  onJumpTab: (tab: SparkUiTab, pointId: string) => void;
}

const BlueprintInspectorPane: React.FC<BlueprintPanelProps> = ({
  spec,
  sickMode,
  onJumpTab,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(spec.fixSnippet).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };

  return (
    <aside
      key={spec.id}
      className="elevated-card bp-reveal overflow-hidden rounded-2xl border border-[var(--border-strong)]"
    >
      {/* Blueprint Inspector Header */}
      <div className="blueprint-grid-subtle border-b border-[var(--border-subtle)] bg-[var(--bg-stage)] px-4 py-3.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-mono text-[10px]">
            <span className="rounded-md bg-indigo-600 px-2 py-0.5 font-bold text-white">
              {spec.pin}
            </span>
            <span className="font-semibold text-indigo-600 dark:text-indigo-300">
              {spec.groupLabel}
            </span>
          </div>

          {spec.connectedTab && (
            <button
              type="button"
              onClick={() => onJumpTab(spec.connectedTab!.tab, spec.connectedTab!.targetPointId)}
              className="inline-flex items-center gap-1 rounded-lg border border-indigo-500/35 bg-[var(--bg-surface)] px-2.5 py-1 font-mono text-[10px] font-semibold text-indigo-600 dark:text-indigo-300 transition hover:border-indigo-500"
            >
              {spec.connectedTab.label}
              <ArrowRight className="h-3 w-3" />
            </button>
          )}
        </div>

        <h4 className="text-sm font-extrabold leading-snug text-[var(--text-primary)]">
          <RichInlineText text={spec.title} />
        </h4>

        <div className="font-mono text-[10px] text-[var(--text-muted)]">
          <RichInlineText text={spec.uiPath} />
        </div>
      </div>

      {/* Inspector Body */}
      <div className="p-4 space-y-4">
        <div className="space-y-1">
          <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            Plain-English Meaning
          </div>
          <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
            <RichInlineText text={spec.simpleMeaning} />
          </p>
        </div>

        {/* 4-Step Vertical Architectural Signal Chain */}
        <div className="blueprint-grid-subtle rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)]/70 p-3 space-y-1">
          <div className="mb-2 flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            <span>Architecture Connection Wiring</span>
            <span>Code → Engine → UI</span>
          </div>

          {spec.chain.map((step, idx) => {
            const meta = NODE_KIND_META[step.kind];
            return (
              <React.Fragment key={step.layer + step.component}>
                <div className="flex items-start gap-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-2 shadow-2xs">
                  <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${meta.dot}`} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <span
                        className={`rounded border px-1.5 py-[1px] font-mono text-[9px] font-bold uppercase ${meta.badge}`}
                      >
                        {idx + 1}. {step.layer}
                      </span>
                      <span className="truncate font-mono text-[10.5px] font-bold text-[var(--text-primary)]">
                        {step.component}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11.5px] leading-snug text-[var(--text-muted)]">
                      <RichInlineText text={step.detail} />
                    </p>
                  </div>
                </div>
                {idx < spec.chain.length - 1 && <div className="bp-wire-v" />}
              </React.Fragment>
            );
          })}
        </div>

        {/* Healthy vs Incident Benchmarks */}
        <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
          <div
            className={`rounded-xl border p-2.5 text-[11.5px] leading-relaxed ${
              !sickMode
                ? 'border-emerald-500/40 bg-emerald-500/8'
                : 'border-[var(--border-subtle)] bg-[var(--bg-stage)]'
            }`}
          >
            <div className="flex items-center gap-1 font-mono text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="h-3 w-3" />
              Healthy Target
            </div>
            <div className="mt-1 text-[var(--text-secondary)]">
              <RichInlineText text={spec.healthyBenchmark} />
            </div>
          </div>

          <div
            className={`rounded-xl border p-2.5 text-[11.5px] leading-relaxed ${
              sickMode
                ? 'border-rose-500/45 bg-rose-500/10'
                : 'border-[var(--border-subtle)] bg-[var(--bg-stage)]'
            }`}
          >
            <div className="flex items-center gap-1 font-mono text-[10px] font-bold uppercase text-rose-700 dark:text-rose-400">
              <AlertTriangle className="h-3 w-3" />
              Incident Signal
            </div>
            <div className="mt-1 text-[var(--text-secondary)]">
              <RichInlineText text={spec.incidentWarning} />
            </div>
          </div>
        </div>

        {/* Copyable Config / Code Fix */}
        <div className="overflow-hidden rounded-xl border border-slate-800 bg-[var(--bg-code)]">
          <div className="flex items-center justify-between border-b border-white/10 px-3 py-1.5 font-mono text-[10px] text-slate-300">
            <span className="inline-flex items-center gap-1.5 font-semibold text-cyan-300">
              <Terminal className="h-3 w-3" />
              Recommended Fix / Command
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] text-slate-300 hover:bg-white/10"
            >
              {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          <pre className="overflow-x-auto px-3 py-2.5 font-mono text-[10.5px] leading-relaxed text-slate-100">
            <code>{spec.fixSnippet}</code>
          </pre>
        </div>
      </div>
    </aside>
  );
};

interface RealJobRow {
  jobId: number;
  title: string;
  linkText: string;
  submitted: string;
  duration: string;
  stagesText: string;
  tasksText: string;
  pointId: string;
  isSkewRow?: boolean;
}

const HEALTHY_JOBS: RealJobRow[] = [
  {
    jobId: 10,
    title: 'save at orders_etl.py:68',
    linkText: 'save at orders_etl.py:68',
    submitted: '2026/12/08 20:09:41',
    duration: '4.2 s',
    stagesText: '2/2 (1 skipped)',
    tasksText: '200/200 (100 skipped)',
    pointId: 'jobs-skipped-stage',
  },
  {
    jobId: 9,
    title: '$anonfun$withThreadLocalCaptured$1 at CompletableFuture.java:1768',
    linkText: '$anonfun$withThreadLocalCaptured$1 at CompletableFuture.java:1768',
    submitted: '2026/12/08 20:09:38',
    duration: '0.2 s',
    stagesText: '1/1',
    tasksText: '4/4',
    pointId: 'jobs-progress-bar',
  },
  {
    jobId: 8,
    title: 'parquet at orders_etl.py:42',
    linkText: 'parquet at orders_etl.py:42',
    submitted: '2026/12/08 20:09:36',
    duration: '1.8 s',
    stagesText: '1/1',
    tasksText: '8/8',
    pointId: 'jobs-job0-aqe',
  },
  {
    jobId: 7,
    title: '$anonfun$withThreadLocalCaptured$1 at CompletableFuture.java:1768',
    linkText: '$anonfun$withThreadLocalCaptured$1 at CompletableFuture.java:1768',
    submitted: '2026/12/08 20:09:34',
    duration: '98 ms',
    stagesText: '1/1 (1 skipped)',
    tasksText: '1/1 (4 skipped)',
    pointId: 'jobs-skipped-stage',
  },
  {
    jobId: 1,
    title: 'count at NativeMethodAccessorImpl.java:0',
    linkText: 'count at NativeMethodAccessorImpl.java:0',
    submitted: '2026/12/08 20:09:30',
    duration: '0.2 s',
    stagesText: '1/1',
    tasksText: '4/4',
    pointId: 'jobs-progress-bar',
  },
  {
    jobId: 0,
    title: 'count at /tmp/web-ui-docs-demo.py:25',
    linkText: 'count at /tmp/web-ui-docs-demo.py:25',
    submitted: '2026/12/08 20:09:27',
    duration: '1 s',
    stagesText: '1/1',
    tasksText: '5/5',
    pointId: 'jobs-summary-kpis',
  },
];

export const SparkUiAnatomySim: React.FC = () => {
  const [tab, setTab] = useState<SparkUiTab>('jobs');
  const [stageSubView, setStageSubView] = useState<'list' | 'detail'>('detail');
  const [sickMode, setSickMode] = useState(false);
  const [showPins, setShowPins] = useState(false);
  const [showFullMap, setShowFullMap] = useState(false);
  const [showJobsTimeline, setShowJobsTimeline] = useState(true);
  const [showJobsDag, setShowJobsDag] = useState(true);
  const [showCompletedJobs, setShowCompletedJobs] = useState(true);
  const [showThreadDump, setShowThreadDump] = useState(false);
  const [showSqlDetails, setShowSqlDetails] = useState(true);
  const [selectedPointId, setSelectedPointId] = useState<string>('jobs-progress-bar');

  const activeSpec =
    SPARK_UI_POINT_MAP[selectedPointId] || SPARK_UI_POINT_MAP['jobs-progress-bar'];

  const handleSelectPoint = (id: string) => {
    setSelectedPointId(id);
  };

  const handleTabSwitch = (nextTab: SparkUiTab) => {
    setTab(nextTab);
    const firstInTab = SPARK_UI_POINTS.find((p) => p.tab === nextTab);
    if (firstInTab) {
      setSelectedPointId(firstInTab.id);
    }
  };

  const handleJumpConnection = (nextTab: SparkUiTab, pointId: string) => {
    setTab(nextTab);
    if (nextTab === 'stages' && pointId !== 'stages-list-table') {
      setStageSubView('detail');
    }
    setSelectedPointId(pointId);
    setShowFullMap(false);
  };

  return (
    <div className="space-y-4">
      {/* Studio Simulator Control Strip (Outside Authentic Spark UI Frame) */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
          <span className="inline-flex h-2 w-2 rounded-full bg-[#0088cc]" />
          <span>
            Authentic Apache Spark Web UI replica — click any tab, link, DAG node, or blue progress bar to inspect backend wiring →
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowFullMap((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 font-mono text-[11px] font-semibold transition ${
              showFullMap
                ? 'border-indigo-500/50 bg-indigo-500/12 text-indigo-700 dark:text-indigo-300'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-indigo-500/35'
            }`}
          >
            <MapIcon className="h-3.5 w-3.5" />
            All {SPARK_UI_POINTS.length} UI Parts
            {showFullMap ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          </button>

          <button
            type="button"
            onClick={() => setShowPins((v) => !v)}
            title="Show optional reference ID badges inside Spark UI"
            className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 font-mono text-[11px] font-semibold transition ${
              showPins
                ? 'border-indigo-500/50 bg-indigo-500/12 text-indigo-700 dark:text-indigo-300'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Tag className="h-3 w-3" />
            IDs {showPins ? 'On' : 'Off'}
          </button>

          <button
            type="button"
            onClick={() => setSickMode((v) => !v)}
            className={`rounded-xl border px-3 py-1.5 font-mono text-[11px] font-semibold transition ${
              sickMode
                ? 'border-rose-500/50 bg-rose-500/15 text-rose-700 dark:text-rose-300'
                : 'border-emerald-500/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
            }`}
          >
            {sickMode ? 'Incident: Skew + GC + Spill' : 'Cluster: Healthy Run'}
          </button>
        </div>
      </div>

      {/* Expandable 47-Element Complete Index */}
      {showFullMap && (
        <div className="bp-reveal elevated-card rounded-2xl border border-indigo-500/25 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2">
            <div className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-300">
              Complete Spark Web UI Directory ({SPARK_UI_POINTS.length} Elements)
            </div>
            <span className="font-mono text-[10px] text-[var(--text-muted)]">
              Click any entry to jump straight to that UI section &amp; inspect its wiring
            </span>
          </div>

          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {[
              { id: 'global' as const, label: 'Global Header', urlPath: ':4040' },
              ...SPARK_UI_TAB_SUMMARY,
            ].map((section) => {
              const items = SPARK_UI_POINTS.filter((p) => p.tab === section.id);
              return (
                <div
                  key={section.id}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-2.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between font-mono text-[10px] font-bold">
                    <span className="text-indigo-600 dark:text-indigo-300">
                      {section.label} ({items.length})
                    </span>
                    <span className="text-[var(--text-muted)]">{section.urlPath}</span>
                  </div>
                  <div className="space-y-0.5">
                    {items.map((item) => {
                      const active = item.id === selectedPointId;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            if (item.tab !== 'global') {
                              handleJumpConnection(item.tab, item.id);
                            } else {
                              setSelectedPointId(item.id);
                              setShowFullMap(false);
                            }
                          }}
                          className={`flex w-full items-center gap-1.5 rounded-md px-1.5 py-1 text-left font-mono text-[10px] transition ${
                            active
                              ? 'bg-indigo-600 font-semibold text-white'
                              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]'
                          }`}
                        >
                          <span className="shrink-0 opacity-75">{item.pin}</span>
                          <span className="truncate">
                            <RichInlineText text={item.title} />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Side-by-Side Workspace: REAL Apache Spark Web UI (Left) + Architectural Blueprint Inspector (Right) */}
      <div className="grid gap-5 xl:grid-cols-12 items-start">
        {/* LEFT COLUMN (7/12): Faithful Real Apache Spark Web UI Window */}
        <div className="xl:col-span-7 real-spark-window">
          {/* Authentic Top Spark Navbar (#f8f9fa) */}
          <div className="real-spark-navbar px-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center">
              <BlueprintHotspot
                pointId="global-app-header"
                activeId={selectedPointId}
                showPins={showPins}
                onSelect={handleSelectPoint}
                className="mr-3 py-1 px-1"
              >
                <SparkRealLogo />
              </BlueprintHotspot>

              <nav className="flex flex-wrap items-center" aria-label="Spark Web UI Navigation">
                {SPARK_UI_TAB_SUMMARY.map((t) => {
                  const active = tab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => handleTabSwitch(t.id)}
                      className={`real-spark-nav-tab cursor-pointer ${
                        active ? 'real-spark-nav-tab-active' : ''
                      }`}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="flex items-center gap-1.5 py-1 text-[12px]">
              <BlueprintHotspot
                pointId="global-port-4040"
                activeId={selectedPointId}
                showPins={showPins}
                onSelect={handleSelectPoint}
                className="px-1.5 py-0.5 flex items-center gap-1.5"
              >
                <strong className="text-[#212529]">OrdersETL_Prod</strong>
                <span className="text-[#555555]">application UI</span>
                <HelpCircle className="h-3.5 w-3.5 text-[#0088cc]" />
              </BlueprintHotspot>
            </div>
          </div>

          {/* Authentic Spark Web UI Viewport */}
          <div className="p-4 sm:p-5 space-y-4 text-[13px] bg-white text-[#212529]">
            {/* ================= 1. JOBS TAB (Authentic Spark Web UI Layout) ================= */}
            {tab === 'jobs' && (
              <div className="space-y-3.5">
                {/* Page Heading */}
                <div className="flex items-baseline gap-1.5">
                  <h3 className="text-[20px] font-bold tracking-tight text-[#212529]">
                    Spark Jobs
                  </h3>
                  <sup className="text-[11px] font-semibold real-spark-link cursor-pointer">(?)</sup>
                </div>

                {/* Classic Bullet Status Summary */}
                <ul className="space-y-1 text-[12.5px] leading-snug">
                  <li>
                    <BlueprintHotspot
                      pointId="global-pool-user"
                      activeId={selectedPointId}
                      showPins={showPins}
                      onSelect={handleSelectPoint}
                      className="inline-block px-1 py-0.5"
                    >
                      <strong>Scheduling Mode:</strong>{' '}
                      <span>{sickMode ? 'FIFO' : 'FAIR'}</span>
                    </BlueprintHotspot>
                  </li>
                  <li>
                    <BlueprintHotspot
                      pointId="jobs-summary-kpis"
                      activeId={selectedPointId}
                      showPins={showPins}
                      onSelect={handleSelectPoint}
                      className="inline-block px-1 py-0.5"
                    >
                      <span className="real-spark-link font-bold">
                        Completed Jobs:
                      </span>{' '}
                      <span>{sickMode ? '10 (1 Active Skewed)' : '11'}</span>
                    </BlueprintHotspot>
                  </li>
                </ul>

                {/* Collapsible Event Timeline */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowJobsTimeline((v) => !v);
                        handleSelectPoint('jobs-event-timeline');
                      }}
                      className="inline-flex items-center gap-1 real-spark-link text-[13px] font-semibold cursor-pointer"
                    >
                      {showJobsTimeline ? (
                        <ChevronDown className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronRight className="h-3.5 w-3.5" />
                      )}
                      Event Timeline
                    </button>
                  </div>

                  {showJobsTimeline && (
                    <BlueprintHotspot
                      pointId="jobs-event-timeline"
                      activeId={selectedPointId}
                      showPins={showPins}
                      onSelect={handleSelectPoint}
                      className="rounded border border-[#dee2e6] bg-[#f8f9fa] p-2.5 space-y-1.5 text-[11px]"
                    >
                      <div className="flex items-center justify-between text-[#495057]">
                        <span className="font-semibold">
                          Timeline — Executors &amp; Jobs Execution
                        </span>
                        <span>{sickMode ? 'Driver White Gap Visible' : 'Healthy Execution'}</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="w-12 shrink-0 text-[#6c757d]">Jobs</span>
                        <div className="flex h-6 flex-1 items-center gap-1 rounded border border-[#ced4da] bg-white px-1.5">
                          <div className="h-4 w-[18%] rounded-xs bg-[#5bc0de] text-center text-[10px] font-semibold text-[#0f293a] leading-4">
                            Job 8
                          </div>
                          {sickMode && (
                            <div className="flex h-4 w-[32%] items-center justify-center rounded-xs border border-dashed border-[#d9534f] bg-[#fdf2f2] text-[10px] font-bold text-[#c9302c]">
                              DRIVER STALL GAP
                            </div>
                          )}
                          <div
                            className={`h-4 rounded-xs text-center text-[10px] font-semibold text-white leading-4 ${
                              sickMode ? 'w-[48%] bg-[#d9534f]' : 'w-[80%] bg-[#428bca]'
                            }`}
                          >
                            Job 10 {sickMode ? '(1999/2000 Straggler)' : '(save at orders_etl.py)'}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 text-[10.5px]">
                        <span className="w-12 shrink-0 text-[#6c757d]">Nodes</span>
                        <div className="flex flex-1 justify-between rounded border border-[#dee2e6] bg-white px-2 py-0.5">
                          <span className="text-[#2e7d32]">
                            ▲ Executor 1 Added · ▲ Executor 2 Added
                          </span>
                          {sickMode && (
                            <span className="font-bold text-[#c9302c]">
                              ▼ Executor 2 Removed (Exit 137)
                            </span>
                          )}
                        </div>
                      </div>
                    </BlueprintHotspot>
                  )}
                </div>

                {/* Expandable DAG Visualization (Matches Real Spark Stage DAG) */}
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowJobsDag((v) => !v);
                      handleSelectPoint('jobs-stage-dag');
                    }}
                    className="inline-flex items-center gap-1 real-spark-link text-[13px] font-semibold cursor-pointer"
                  >
                    {showJobsDag ? (
                      <ChevronDown className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5" />
                    )}
                    Job #10 DAG Visualization
                  </button>

                  {showJobsDag && (
                    <BlueprintHotspot
                      pointId="jobs-stage-dag"
                      activeId={selectedPointId}
                      showPins={showPins}
                      onSelect={handleSelectPoint}
                      className="rounded border border-[#dee2e6] bg-[#f8f9fa] p-3 space-y-2 font-mono text-[11px]"
                    >
                      <div className="flex items-center justify-between text-[#212529]">
                        <span className="font-bold">
                          Job #10 Stages DAG (Action → Shuffle Boundary → Write)
                        </span>
                        <span className="text-[10px] text-[#6c757d]">Stages 14, 15 → 16</span>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="rounded border border-[#84c5e8] bg-[#e3f3fc] p-2 text-center text-[#0f293a]">
                          <div className="font-bold">Stage 14 (1.8 s)</div>
                          <div className="mt-0.5 text-[10px] text-[#3a5a70]">
                            parquet Scan customers → BroadcastExchange
                          </div>
                        </div>

                        <div className="rounded border border-dashed border-[#d99b26] bg-[#fff8e6] p-2 text-center text-[#664d03]">
                          <div className="font-bold">Stage 15 (SKIPPED — Reused)</div>
                          <div className="mt-0.5 text-[10px]">
                            Scan orders → Cached Shuffle Partition Files
                          </div>
                        </div>
                      </div>

                      <div className="spark-dag-shuffle-cut">
                        <span className="relative z-10 rounded border border-[#ced4da] bg-white px-2.5 py-0.5 text-[10px] font-semibold text-[#6f42c1]">
                          Shuffle Dependency Cut
                        </span>
                      </div>

                      <SvgDagMergeBridge />

                      <div
                        className={`mx-auto max-w-md rounded border-2 p-2 text-center ${
                          sickMode
                            ? 'border-[#d9534f] bg-[#fdf2f2] text-[#842029]'
                            : 'border-[#5bc0de] bg-[#e6f7fc] text-[#0f293a]'
                        }`}
                      >
                        <div className="font-bold">
                          Stage 16 · {sickMode ? 'Active Straggler 199/200 (44m)' : 'Completed (200/200)'}
                        </div>
                        <div className="mt-0.5 text-[10px]">
                          WholeStageCodegen *(2): BroadcastHashJoin + HashAggregate → Save Parquet
                        </div>
                      </div>
                    </BlueprintHotspot>
                  )}
                </div>

                {/* Classic Completed Jobs (11) Table + Pagination Bar */}
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => setShowCompletedJobs((v) => !v)}
                    className="inline-flex items-center gap-1 text-[14px] font-bold real-spark-link cursor-pointer"
                  >
                    {showCompletedJobs ? (
                      <ChevronDown className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5" />
                    )}
                    Completed Jobs (11)
                  </button>

                  {showCompletedJobs && (
                    <div className="space-y-2">
                      {/* Pagination Top Bar */}
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[#333333]">
                        <div>
                          Page: <span className="real-spark-page-box font-semibold">1</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1">
                          <span>1 Pages. Jump to</span>
                          <span className="real-spark-page-box">1</span>
                          <span>. Show</span>
                          <span className="real-spark-page-box">100</span>
                          <span>items in a page.</span>
                          <span className="real-spark-btn cursor-default">Go</span>
                        </div>
                      </div>

                      {/* Real Apache Spark Data Table */}
                      <div className="overflow-x-auto">
                        <table className="real-spark-table min-w-[600px]">
                          <thead>
                            <tr>
                              <th>Job Id ▾</th>
                              <th>Description</th>
                              <th>Submitted</th>
                              <th>Duration</th>
                              <th>Stages: Succeeded/Total</th>
                              <th>Tasks (for all stages): Succeeded/Total</th>
                            </tr>
                          </thead>
                          <tbody>
                            {HEALTHY_JOBS.map((row) => {
                              const isJob10Sick = sickMode && row.jobId === 10;
                              return (
                                <tr key={row.jobId}>
                                  <td className="font-medium text-[#212529]">{row.jobId}</td>
                                  <td>
                                    <BlueprintHotspot
                                      pointId={row.pointId}
                                      activeId={selectedPointId}
                                      showPins={showPins}
                                      onSelect={handleSelectPoint}
                                      className="px-1 py-0.5 leading-tight"
                                    >
                                      <div className="font-semibold text-[#212529]">{row.title}</div>
                                      <div className="real-spark-link text-[11.5px]">
                                        {row.linkText}
                                      </div>
                                    </BlueprintHotspot>
                                  </td>
                                  <td className="whitespace-nowrap text-[11.5px] leading-tight">
                                    {row.submitted.split(' ').map((part, i) => (
                                      <div key={i}>{part}</div>
                                    ))}
                                  </td>
                                  <td
                                    className={`whitespace-nowrap ${
                                      isJob10Sick ? 'font-bold text-[#c9302c]' : ''
                                    }`}
                                  >
                                    {isJob10Sick ? '44 min' : row.duration}
                                  </td>
                                  <td className="whitespace-nowrap">
                                    <BlueprintHotspot
                                      pointId="jobs-skipped-stage"
                                      activeId={selectedPointId}
                                      showPins={showPins}
                                      onSelect={handleSelectPoint}
                                      className="inline-block px-1 py-0.5"
                                    >
                                      {row.stagesText}
                                    </BlueprintHotspot>
                                  </td>
                                  <td>
                                    <BlueprintHotspot
                                      pointId="jobs-progress-bar"
                                      activeId={selectedPointId}
                                      showPins={showPins}
                                      onSelect={handleSelectPoint}
                                      className="p-0.5"
                                    >
                                      <div className="real-spark-progress">
                                        {isJob10Sick ? (
                                          <>
                                            <div
                                              className="real-spark-progress-blue"
                                              style={{ width: '90%' }}
                                            >
                                              199/200
                                            </div>
                                            <div
                                              className="real-spark-progress-red"
                                              style={{ width: '10%' }}
                                            >
                                              1
                                            </div>
                                          </>
                                        ) : (
                                          <div
                                            className="real-spark-progress-blue"
                                            style={{ width: '100%' }}
                                          >
                                            {row.tasksText}
                                          </div>
                                        )}
                                      </div>
                                    </BlueprintHotspot>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      {/* Pagination Bottom Bar */}
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[#333333]">
                        <div>
                          Page: <span className="real-spark-page-box font-semibold">1</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1">
                          <span>1 Pages. Jump to</span>
                          <span className="real-spark-page-box">1</span>
                          <span>. Show</span>
                          <span className="real-spark-page-box">100</span>
                          <span>items in a page.</span>
                          <span className="real-spark-btn cursor-default">Go</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ================= 2. STAGES TAB & DETAIL ================= */}
            {tab === 'stages' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#dee2e6] pb-2">
                  <div>
                    <h3 className="text-[19px] font-bold text-[#212529]">
                      {stageSubView === 'detail'
                        ? 'Details for Stage 2 (Attempt 0)'
                        : 'Stages for All Jobs'}
                    </h3>
                  </div>

                  <div className="inline-flex rounded border border-[#ced4da] bg-[#f8f9fa] p-0.5 text-[11.5px]">
                    <button
                      type="button"
                      onClick={() => {
                        setStageSubView('list');
                        setSelectedPointId('stages-list-table');
                      }}
                      className={`rounded-xs px-2.5 py-1 font-medium cursor-pointer ${
                        stageSubView === 'list'
                          ? 'bg-[#e7e7e7] font-bold text-[#212529]'
                          : 'text-[#555555]'
                      }`}
                    >
                      All Stages
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setStageSubView('detail');
                        setSelectedPointId('dag-dark-blue-codegen');
                      }}
                      className={`rounded-xs px-2.5 py-1 font-medium cursor-pointer ${
                        stageSubView === 'detail'
                          ? 'bg-[#e7e7e7] font-bold text-[#212529]'
                          : 'text-[#555555]'
                      }`}
                    >
                      Stage 2 Detail
                    </button>
                  </div>
                </div>

                {stageSubView === 'list' ? (
                  <BlueprintHotspot
                    pointId="stages-list-table"
                    activeId={selectedPointId}
                    showPins={showPins}
                    onSelect={handleSelectPoint}
                    className="space-y-3"
                  >
                    <ul className="space-y-1 text-[12.5px]">
                      <li>
                        <strong className="real-spark-link">Active Stages:</strong>{' '}
                        {sickMode ? '1' : '0'}
                      </li>
                      <li>
                        <strong className="real-spark-link">Completed Stages:</strong>{' '}
                        {sickMode ? '2' : '3'}
                      </li>
                      <li>
                        <strong className="real-spark-link">Skipped Stages:</strong> 1
                      </li>
                    </ul>

                    <div className="overflow-x-auto">
                      <table className="real-spark-table min-w-[520px]">
                        <thead>
                          <tr>
                            <th>Stage Id</th>
                            <th>Pool Name</th>
                            <th>Description</th>
                            <th>Duration</th>
                            <th>Tasks: Succeeded/Total</th>
                            <th>Shuffle Read / Write</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr>
                            <td>1 (Skipped)</td>
                            <td>fast_lane</td>
                            <td>parquet scan orders</td>
                            <td>Skipped</td>
                            <td>
                              <div className="real-spark-progress">
                                <div className="real-spark-progress-blue w-full">0/200 (200 skipped)</div>
                              </div>
                            </td>
                            <td>0 B / 1.8 GB</td>
                          </tr>
                          <tr
                            onClick={(e) => {
                              e.stopPropagation();
                              setStageSubView('detail');
                              setSelectedPointId('dag-dark-blue-codegen');
                            }}
                            className="cursor-pointer"
                          >
                            <td className="real-spark-link font-bold">2</td>
                            <td>fast_lane</td>
                            <td className="real-spark-link font-semibold">
                              save at orders_etl.py:68
                            </td>
                            <td className={sickMode ? 'font-bold text-[#c9302c]' : ''}>
                              {sickMode ? '44 min' : '4.2 s'}
                            </td>
                            <td>
                              <div className="real-spark-progress">
                                <div
                                  className="real-spark-progress-blue"
                                  style={{ width: sickMode ? '92%' : '100%' }}
                                >
                                  {sickMode ? '199/200' : '200/200'}
                                </div>
                                {sickMode && (
                                  <div className="real-spark-progress-red" style={{ width: '8%' }}>
                                    1
                                  </div>
                                )}
                              </div>
                            </td>
                            <td>{sickMode ? '38.4 GB' : '1.8 GB'} / 420 MB</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </BlueprintHotspot>
                ) : (
                  <div className="space-y-4">
                    {/* Classic Spark Stage #2 DAG Visualization */}
                    <div className="rounded border border-[#dee2e6] bg-[#f8f9fa] p-3.5 space-y-2 font-mono text-[11px]">
                      <div className="flex items-center justify-between text-[#212529]">
                        <span className="font-bold">DAG Visualization — Stage 2</span>
                        <span className="text-[10px] text-[#6c757d]">
                          Click scope boxes or green cached node
                        </span>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2 items-stretch">
                        <BlueprintHotspot
                          pointId="dag-light-blue-rdd"
                          activeId={selectedPointId}
                          showPins={showPins}
                          onSelect={handleSelectPoint}
                          className="rounded border-2 border-[#3cb4e5] bg-[#dff3fc] p-2.5 text-center space-y-1"
                        >
                          <div className="font-bold text-[#0c5460]">
                            Light Blue Scope (Scan / Shuffle)
                          </div>
                          <div className="rounded border border-[#bee5eb] bg-white px-2 py-1 text-[10px]">
                            Scan parquet orders → AQEShuffleRead
                          </div>
                        </BlueprintHotspot>

                        <BlueprintHotspot
                          pointId="dag-green-cache-dot"
                          activeId={selectedPointId}
                          showPins={showPins}
                          onSelect={handleSelectPoint}
                          className="flex flex-col items-center justify-center gap-1.5 rounded border-2 border-[#5cb85c] bg-[#eaf7ea] p-2.5 text-center"
                        >
                          <div className="flex items-center gap-1.5">
                            <span className="h-3.5 w-3.5 rounded-full bg-[#449d44] ring-2 ring-[#a3d7a3]" />
                            <span className="font-bold text-[#1e5c1e]">Cached RDD Shortcut</span>
                          </div>
                          <div className="rounded border border-[#c3e6cb] bg-white px-2 py-1 text-[10px]">
                            InMemoryTableScan customers
                          </div>
                        </BlueprintHotspot>
                      </div>

                      <SvgDagMergeBridge />

                      <BlueprintHotspot
                        pointId="dag-dark-blue-codegen"
                        activeId={selectedPointId}
                        showPins={showPins}
                        onSelect={handleSelectPoint}
                        className="spark-dag-codegen-box mx-auto max-w-md text-center space-y-1.5"
                      >
                        <div className="font-bold text-[#1d4ed8]">WholeStageCodegen *(2)</div>
                        <div className="rounded border border-[#bfdbfe] bg-white px-2 py-1 text-[10px]">
                          Filter → Project → BroadcastHashJoin
                        </div>
                        <div className="spark-dag-arrow" />
                        <div className="rounded border border-[#bfdbfe] bg-white px-2 py-1 text-[10px]">
                          HashAggregate → Write Parquet
                        </div>
                      </BlueprintHotspot>
                    </div>

                    {/* Event Timeline Color Bar */}
                    <div className="space-y-2">
                      <div className="font-bold text-[#212529] text-[13px]">
                        Event Timeline (200 Tasks Breakdown)
                      </div>

                      <div className="flex h-8 w-full overflow-hidden rounded border border-[#ced4da] bg-[#f8f9fa] p-0.5 gap-0.5">
                        {TIMELINE_SEGMENTS.map((seg) => {
                          const pct = sickMode ? seg.pctSick : seg.pctHealthy;
                          const active = selectedPointId === seg.id;
                          return (
                            <button
                              key={seg.id}
                              type="button"
                              onClick={() => handleSelectPoint(seg.id)}
                              style={{ width: `${pct}%`, backgroundColor: seg.color }}
                              className={`flex items-center justify-center rounded-xs text-[10px] font-bold text-white cursor-pointer hover:brightness-110 ${
                                active ? 'ring-2 ring-[#212529]' : ''
                              }`}
                            >
                              {pct >= 9 ? `${pct}%` : ''}
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {TIMELINE_SEGMENTS.map((seg) => {
                          const pct = sickMode ? seg.pctSick : seg.pctHealthy;
                          const active = selectedPointId === seg.id;
                          return (
                            <button
                              key={seg.id}
                              type="button"
                              onClick={() => handleSelectPoint(seg.id)}
                              className={`inline-flex items-center gap-1.5 rounded border px-2 py-1 text-[11px] cursor-pointer ${
                                active
                                  ? 'border-[#0088cc] bg-[#e7f4fc] font-bold text-[#212529]'
                                  : 'border-[#dee2e6] bg-[#f8f9fa] text-[#495057]'
                              }`}
                            >
                              <span
                                className="h-2.5 w-2.5 rounded-xs"
                                style={{ backgroundColor: seg.color }}
                              />
                              {seg.name} ({pct}%)
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Summary Metrics Percentiles */}
                    <div className="space-y-1.5">
                      <BlueprintHotspot
                        pointId="stages-percentiles"
                        activeId={selectedPointId}
                        showPins={showPins}
                        onSelect={handleSelectPoint}
                        className="inline-block px-1 py-0.5 font-bold text-[13px]"
                      >
                        Summary Metrics for 200 Completed Tasks
                      </BlueprintHotspot>

                      <div className="overflow-x-auto">
                        <table className="real-spark-table min-w-[460px]">
                          <thead>
                            <tr>
                              <th>Metric</th>
                              <th>Min</th>
                              <th>Median</th>
                              <th>75th percentile</th>
                              <th>Max</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr
                              onClick={() => handleSelectPoint('stages-percentiles')}
                              className="cursor-pointer"
                            >
                              <td className="font-semibold">Duration</td>
                              <td>1.2 s</td>
                              <td className="font-bold text-[#0088cc]">2.4 s</td>
                              <td>3.1 s</td>
                              <td
                                className={`font-bold ${
                                  sickMode ? 'text-[#c9302c]' : 'text-[#2e7d32]'
                                }`}
                              >
                                {sickMode ? '44 min (SKEW!)' : '4.2 s'}
                              </td>
                            </tr>
                            <tr
                              onClick={() => handleSelectPoint('tl-gc-time')}
                              className="cursor-pointer"
                            >
                              <td className="font-semibold">GC Time</td>
                              <td>0 ms</td>
                              <td>45 ms</td>
                              <td>80 ms</td>
                              <td className={sickMode ? 'font-bold text-[#c9302c]' : ''}>
                                {sickMode ? '9.8 min (RED!)' : '140 ms'}
                              </td>
                            </tr>
                            <tr
                              onClick={() => handleSelectPoint('stages-spill-metrics')}
                              className="cursor-pointer"
                            >
                              <td className="font-semibold">Spill (Memory / Disk)</td>
                              <td>0 B</td>
                              <td>0 B</td>
                              <td>0 B</td>
                              <td
                                className={`font-bold ${
                                  sickMode ? 'text-[#b45309]' : 'text-[#2e7d32]'
                                }`}
                              >
                                {sickMode ? '72 GB / 29 GB Disk' : '0 B / 0 B'}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Tasks Table */}
                    <BlueprintHotspot
                      pointId="stages-tasks-table"
                      activeId={selectedPointId}
                      showPins={showPins}
                      onSelect={handleSelectPoint}
                      className="space-y-1.5 p-1"
                    >
                      <div className="font-bold text-[13px]">Tasks (Sample 2 of 200)</div>
                      <div className="overflow-x-auto">
                        <table className="real-spark-table min-w-[460px]">
                          <thead>
                            <tr>
                              <th>Index</th>
                              <th>Attempt</th>
                              <th>Status</th>
                              <th>Locality Level</th>
                              <th>Executor ID</th>
                              <th>Duration</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr>
                              <td>47</td>
                              <td>0</td>
                              <td className="font-bold text-[#2e7d32]">SUCCESS</td>
                              <td className="text-[#0088cc]">PROCESS_LOCAL</td>
                              <td>1</td>
                              <td>2.1 s</td>
                            </tr>
                            <tr>
                              <td>187</td>
                              <td className={sickMode ? 'font-bold text-[#c9302c]' : ''}>
                                {sickMode ? '1 (Retry)' : '0'}
                              </td>
                              <td
                                className={`font-bold ${
                                  sickMode ? 'text-[#c9302c]' : 'text-[#2e7d32]'
                                }`}
                              >
                                {sickMode ? 'KILLED / SKEW' : 'SUCCESS'}
                              </td>
                              <td>{sickMode ? 'ANY' : 'NODE_LOCAL'}</td>
                              <td>2</td>
                              <td className={sickMode ? 'font-bold text-[#c9302c]' : ''}>
                                {sickMode ? '44 min' : '3.9 s'}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </BlueprintHotspot>
                  </div>
                )}
              </div>
            )}

            {/* ================= 3. STORAGE TAB ================= */}
            {tab === 'storage' && (
              <div className="space-y-3">
                <h3 className="text-[20px] font-bold text-[#212529]">Storage</h3>
                <div className="overflow-x-auto">
                  <table className="real-spark-table min-w-[540px]">
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>RDD Name</th>
                        <th>Storage Level</th>
                        <th>Cached Partitions</th>
                        <th>Fraction Cached</th>
                        <th>Size in Memory / Disk</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td>12</td>
                        <td>
                          <BlueprintHotspot
                            pointId="storage-rdd-name"
                            activeId={selectedPointId}
                            showPins={showPins}
                            onSelect={handleSelectPoint}
                            className="px-1 py-0.5 real-spark-link font-semibold"
                          >
                            InMemoryTableScan orders_filtered
                          </BlueprintHotspot>
                        </td>
                        <td>
                          <BlueprintHotspot
                            pointId="storage-level-badge"
                            activeId={selectedPointId}
                            showPins={showPins}
                            onSelect={handleSelectPoint}
                            className="px-1 py-0.5"
                          >
                            Disk Memory Deserialized 1x Replicated
                          </BlueprintHotspot>
                        </td>
                        <td>{sickMode ? '142 / 200' : '200 / 200'}</td>
                        <td>
                          <BlueprintHotspot
                            pointId="storage-fraction-bar"
                            activeId={selectedPointId}
                            showPins={showPins}
                            onSelect={handleSelectPoint}
                            className="p-0.5"
                          >
                            <div className="real-spark-progress">
                              <div
                                className={
                                  sickMode ? 'real-spark-progress-red' : 'real-spark-progress-blue'
                                }
                                style={{ width: sickMode ? '71%' : '100%' }}
                              >
                                {sickMode ? '71% (58 evicted)' : '100%'}
                              </div>
                            </div>
                          </BlueprintHotspot>
                        </td>
                        <td>
                          <BlueprintHotspot
                            pointId="storage-mem-vs-disk"
                            activeId={selectedPointId}
                            showPins={showPins}
                            onSelect={handleSelectPoint}
                            className="px-1 py-0.5"
                          >
                            8.4 GB / {sickMode ? '3.1 GB SSD' : '0 B'}
                          </BlueprintHotspot>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ================= 4. ENVIRONMENT TAB ================= */}
            {tab === 'environment' && (
              <div className="space-y-3">
                <h3 className="text-[20px] font-bold text-[#212529]">Environment</h3>
                <table className="real-spark-table">
                  <thead>
                    <tr>
                      <th>Section</th>
                      <th>Active Configuration Values</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="font-bold">Runtime Information</td>
                      <td>
                        <BlueprintHotspot
                          pointId="env-runtime-info"
                          activeId={selectedPointId}
                          showPins={showPins}
                          onSelect={handleSelectPoint}
                          className="px-1 py-0.5"
                        >
                          Java 17.0.12 · Scala 2.13.14 · Python 3.11
                        </BlueprintHotspot>
                      </td>
                    </tr>
                    <tr>
                      <td className="font-bold">Spark Properties</td>
                      <td>
                        <BlueprintHotspot
                          pointId="env-spark-props"
                          activeId={selectedPointId}
                          showPins={showPins}
                          onSelect={handleSelectPoint}
                          className="px-1 py-0.5 font-mono text-[11px]"
                        >
                          spark.sql.adaptive.enabled=true · spark.sql.shuffle.partitions=2000
                        </BlueprintHotspot>
                      </td>
                    </tr>
                    <tr>
                      <td className="font-bold">Hadoop &amp; JVM Flags</td>
                      <td>
                        <BlueprintHotspot
                          pointId="env-hadoop-sys"
                          activeId={selectedPointId}
                          showPins={showPins}
                          onSelect={handleSelectPoint}
                          className="px-1 py-0.5 font-mono text-[11px]"
                        >
                          -XX:+UseG1GC · fs.s3a.connection.maximum=200
                        </BlueprintHotspot>
                      </td>
                    </tr>
                    <tr>
                      <td className="font-bold">Classpath Entries</td>
                      <td>
                        <BlueprintHotspot
                          pointId="env-classpath"
                          activeId={selectedPointId}
                          showPins={showPins}
                          onSelect={handleSelectPoint}
                          className="px-1 py-0.5 font-mono text-[11px]"
                        >
                          delta-spark_2.13-3.2.0.jar · hadoop-aws-3.3.4.jar
                        </BlueprintHotspot>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}

            {/* ================= 5. EXECUTORS TAB ================= */}
            {tab === 'executors' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-[20px] font-bold text-[#212529]">Executors</h3>
                  <BlueprintHotspot
                    pointId="exec-thread-dump"
                    activeId={selectedPointId}
                    showPins={showPins}
                    onSelect={(id) => {
                      handleSelectPoint(id);
                      setShowThreadDump((v) => !v);
                    }}
                    className="real-spark-link px-1.5 py-0.5 font-semibold text-[12px]"
                  >
                    {showThreadDump ? 'Hide Executor #2 Thread Dump' : 'Thread Dump (Executor #2)'}
                  </BlueprintHotspot>
                </div>

                <div className="overflow-x-auto">
                  <table className="real-spark-table min-w-[560px]">
                    <thead>
                      <tr>
                        <th>Executor ID</th>
                        <th>Status</th>
                        <th>Storage / Peak Exec Mem</th>
                        <th>Completed / Failed Tasks</th>
                        <th>Task Time (GC Time)</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td>
                          <BlueprintHotspot
                            pointId="exec-driver-row"
                            activeId={selectedPointId}
                            showPins={showPins}
                            onSelect={handleSelectPoint}
                            className="inline-block px-1 py-0.5 font-bold"
                          >
                            driver
                          </BlueprintHotspot>
                        </td>
                        <td className="font-semibold text-[#2e7d32]">Active</td>
                        <td>0 B / 612 MB</td>
                        <td>0 (0)</td>
                        <td>0 ms</td>
                      </tr>
                      <tr>
                        <td className="font-bold">1</td>
                        <td className="font-semibold text-[#2e7d32]">Active</td>
                        <td>
                          <BlueprintHotspot
                            pointId="exec-memory-pool"
                            activeId={selectedPointId}
                            showPins={showPins}
                            onSelect={handleSelectPoint}
                            className="inline-block px-1 py-0.5"
                          >
                            4.2 GB / 3.8 GB Peak
                          </BlueprintHotspot>
                        </td>
                        <td>500 (0)</td>
                        <td>42m (1.1m)</td>
                      </tr>
                      <tr className={sickMode ? '!bg-[#fdf2f2]' : ''}>
                        <td className="font-bold">2</td>
                        <td>
                          <BlueprintHotspot
                            pointId="exec-status-dead"
                            activeId={selectedPointId}
                            showPins={showPins}
                            onSelect={handleSelectPoint}
                            className={`inline-block px-1 py-0.5 font-bold ${
                              sickMode ? 'text-[#c9302c]' : 'text-[#2e7d32]'
                            }`}
                          >
                            {sickMode ? 'DEAD (Exit 137)' : 'Active'}
                          </BlueprintHotspot>
                        </td>
                        <td>
                          {sickMode ? '11.4 / 11.4 GB MAX' : '4.1 GB / 3.9 GB Peak'}
                        </td>
                        <td>{sickMode ? '124 (4 failed)' : '500 (0)'}</td>
                        <td>
                          <BlueprintHotspot
                            pointId="exec-gc-red"
                            activeId={selectedPointId}
                            showPins={showPins}
                            onSelect={handleSelectPoint}
                            className={`inline-block px-1 py-0.5 font-bold ${
                              sickMode ? 'bg-[#f8d7da] text-[#842029]' : ''
                            }`}
                          >
                            {sickMode ? '44m (12.4m GC!)' : '41m (1.2m)'}
                          </BlueprintHotspot>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {showThreadDump && (
                  <pre className="bp-reveal overflow-x-auto rounded border border-[#dee2e6] bg-[#1e293b] p-3 font-mono text-[10.5px] text-amber-200">
{`"Executor task launch worker for task 187.0 in stage 2.0"
  at org.apache.spark.util.collection.unsafe.sort.UnsafeExternalSorter.spill(UnsafeExternalSorter.java:244)
  at org.apache.spark.sql.execution.UnsafeExternalRowSorter.sort(UnsafeExternalRowSorter.java:218)`}
                  </pre>
                )}
              </div>
            )}

            {/* ================= 6. SQL / DATAFRAME TAB ================= */}
            {tab === 'sql' && (
              <div className="space-y-4">
                <h3 className="text-[20px] font-bold text-[#212529]">SQL / DataFrame</h3>

                <BlueprintHotspot
                  pointId="sql-row-link"
                  activeId={selectedPointId}
                  showPins={showPins}
                  onSelect={handleSelectPoint}
                  className="rounded border border-[#dee2e6] bg-[#f8f9fa] px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[12.5px]"
                >
                  <span>
                    <strong className="real-spark-link">Execution #4:</strong>{' '}
                    save at orders_etl.py:68
                  </span>
                  <span>
                    Job IDs: <strong className="real-spark-link">8, 10</strong>
                  </span>
                </BlueprintHotspot>

                {/* Two-Branch Classic Spark SQL Physical Operator Graph */}
                <div className="rounded border border-[#dee2e6] bg-[#f8f9fa] p-3.5 space-y-2 font-mono text-[11px]">
                  <div className="font-bold text-[#212529]">
                    SQL Physical Operator DAG (Click any Operator Box)
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 items-start">
                    <div className="space-y-1">
                      <BlueprintHotspot
                        pointId="sql-filescan-pruning"
                        activeId={selectedPointId}
                        showPins={showPins}
                        onSelect={handleSelectPoint}
                        className="rounded border border-[#84c5e8] bg-[#e3f3fc] p-2.5 text-[#0f293a]"
                      >
                        <div className="font-bold">Scan parquet orders</div>
                        <div className="mt-0.5 text-[10px]">files read: 312 · 42.1M rows</div>
                        <div className="text-[10px] font-bold text-[#2e7d32]">
                          files pruned: 4,188 (93%)
                        </div>
                      </BlueprintHotspot>

                      <div className="spark-dag-arrow" />

                      <BlueprintHotspot
                        pointId="sql-exchange-aqe"
                        activeId={selectedPointId}
                        showPins={showPins}
                        onSelect={handleSelectPoint}
                        className="rounded border border-[#c5b3e6] bg-[#f3effc] p-2.5 text-[#3b1c6d]"
                      >
                        <div className="font-bold">Exchange + AQEShuffleRead</div>
                        <div className="mt-0.5 text-[10px]">shuffle written: 1.8 GB</div>
                        <div className="text-[10px] font-bold text-[#0088cc]">
                          AQE Coalesced: 2000 → 28
                        </div>
                      </BlueprintHotspot>
                    </div>

                    <div className="space-y-1">
                      <div className="rounded border border-[#84c5e8] bg-[#e3f3fc] p-2.5 text-[#0f293a]">
                        <div className="font-bold">Scan delta customers</div>
                        <div className="mt-0.5 text-[10px]">output rows: 48,000</div>
                      </div>

                      <div className="spark-dag-arrow" />

                      <div className="rounded border border-[#84c5e8] bg-[#e3f3fc] p-2.5 text-[#0f293a]">
                        <div className="font-bold">BroadcastExchange</div>
                        <div className="mt-0.5 text-[10px]">hash build: 4.8 MB · 180 ms</div>
                      </div>
                    </div>
                  </div>

                  <SvgDagMergeBridge leftLabel="18.45M rows" rightLabel="4.8 MB hash" />

                  <BlueprintHotspot
                    pointId="sql-join-codegen"
                    activeId={selectedPointId}
                    showPins={showPins}
                    onSelect={handleSelectPoint}
                    className="spark-dag-codegen-box mx-auto max-w-md text-center"
                  >
                    <div className="font-bold text-[#1d4ed8]">
                      WholeStageCodegen *(2): BroadcastHashJoin
                    </div>
                    <div className="mt-0.5 text-[10px]">
                      output rows: 18,450,000 · isFinalPlan=true
                    </div>
                  </BlueprintHotspot>
                </div>

                <BlueprintHotspot
                  pointId="sql-details-plan"
                  activeId={selectedPointId}
                  showPins={showPins}
                  onSelect={(id) => {
                    handleSelectPoint(id);
                    setShowSqlDetails((v) => !v);
                  }}
                  className="rounded border border-[#dee2e6] bg-[#f8f9fa] p-3 space-y-2"
                >
                  <div className="flex items-center justify-between font-bold real-spark-link text-[12.5px]">
                    <span>+ Details (Parsed → Analyzed → Optimized → Physical Plan)</span>
                    <span className="text-[11px]">{showSqlDetails ? 'Hide' : 'Show'}</span>
                  </div>
                  {showSqlDetails && (
                    <pre className="overflow-x-auto rounded bg-[#1e293b] p-2.5 font-mono text-[10.5px] text-cyan-200">
{`AdaptiveSparkPlan isFinalPlan=true
+- *(2) BroadcastHashJoin [cust_id#1L], [cust_id#10L], Inner, BuildRight
   :- AQEShuffleRead coalesced (2000 -> 28 partitions)
   +- FileScan parquet [cust_id#1L,amount#2] PushedFilters: [IsNotNull(cust_id)]`}
                    </pre>
                  )}
                </BlueprintHotspot>
              </div>
            )}

            {/* ================= 7. STREAMING TAB ================= */}
            {tab === 'streaming' && (
              <div className="space-y-3">
                <h3 className="text-[20px] font-bold text-[#212529]">Structured Streaming</h3>

                <BlueprintHotspot
                  pointId="stream-input-process"
                  activeId={selectedPointId}
                  showPins={showPins}
                  onSelect={handleSelectPoint}
                  className="rounded border border-[#dee2e6] bg-[#f8f9fa] p-3 space-y-2"
                >
                  <div className="flex justify-between font-bold">
                    <span>Input Rate vs Process Rate</span>
                    <span className={sickMode ? 'text-[#c9302c]' : 'text-[#2e7d32]'}>
                      {sickMode ? 'Backlog Growing' : 'Stable Latency'}
                    </span>
                  </div>
                  <div className="space-y-2 text-[11.5px]">
                    <div>
                      <div className="flex justify-between">
                        <span>Input Rate</span>
                        <strong>45,000 rows/sec</strong>
                      </div>
                      <div className="real-spark-progress mt-1">
                        <div className="real-spark-progress-blue" style={{ width: '68%' }}>
                          45k/s
                        </div>
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between">
                        <span>Process Rate</span>
                        <strong className={sickMode ? 'text-[#c9302c]' : 'text-[#2e7d32]'}>
                          {sickMode ? '22,000 rows/sec' : '62,000 rows/sec'}
                        </strong>
                      </div>
                      <div className="real-spark-progress mt-1">
                        <div
                          className={
                            sickMode ? 'real-spark-progress-red' : 'real-spark-progress-green'
                          }
                          style={{ width: sickMode ? '34%' : '92%' }}
                        >
                          {sickMode ? '22k/s' : '62k/s'}
                        </div>
                      </div>
                    </div>
                  </div>
                </BlueprintHotspot>

                <div className="grid gap-3 sm:grid-cols-2">
                  <BlueprintHotspot
                    pointId="stream-batch-duration"
                    activeId={selectedPointId}
                    showPins={showPins}
                    onSelect={handleSelectPoint}
                    className="rounded border border-[#dee2e6] bg-[#f8f9fa] p-3 space-y-1.5"
                  >
                    <div className="font-bold">Batch &amp; Operation Duration</div>
                    <div className={`text-sm font-bold ${sickMode ? 'text-[#c9302c]' : ''}`}>
                      {sickMode ? '61.4 s (> 30s trigger)' : '18.2 s (Trigger 30s)'}
                    </div>
                    <div className="flex h-3 w-full overflow-hidden rounded">
                      <div className="w-[10%] bg-[#5bc0de]" />
                      <div className="w-[25%] bg-[#f0ad4e]" />
                      <div className="w-[55%] bg-[#5cb85c]" />
                      <div className="w-[10%] bg-[#8e44ad]" />
                    </div>
                  </BlueprintHotspot>

                  <BlueprintHotspot
                    pointId="stream-rocksdb-state"
                    activeId={selectedPointId}
                    showPins={showPins}
                    onSelect={handleSelectPoint}
                    className="rounded border border-[#dee2e6] bg-[#f8f9fa] p-3 space-y-1"
                  >
                    <div className="font-bold">State Store (RocksDB)</div>
                    <div
                      className={`text-sm font-bold ${
                        sickMode ? 'text-[#b45309]' : 'text-[#2e7d32]'
                      }`}
                    >
                      {sickMode ? '148M Rows (Leak!)' : '4.2M Rows (Bounded)'}
                    </div>
                    <div className="text-[11px] text-[#6c757d]">
                      {sickMode ? 'No Watermark eviction' : 'Watermark active'}
                    </div>
                  </BlueprintHotspot>
                </div>
              </div>
            )}

            {/* ================= 8. HISTORY & REST TAB ================= */}
            {tab === 'history' && (
              <div className="space-y-3">
                <h3 className="text-[20px] font-bold text-[#212529]">History Server &amp; REST API</h3>
                <table className="real-spark-table">
                  <thead>
                    <tr>
                      <th>Service Endpoint</th>
                      <th>Retention &amp; Behavior</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="font-bold real-spark-link">History Server (:18080)</td>
                      <td>
                        <BlueprintHotspot
                          pointId="hist-server-18080"
                          activeId={selectedPointId}
                          showPins={showPins}
                          onSelect={handleSelectPoint}
                          className="px-1 py-0.5"
                        >
                          Replays zstd rolling event logs from <code>spark.eventLog.dir</code> after :4040 closes.
                        </BlueprintHotspot>
                      </td>
                    </tr>
                    <tr>
                      <td className="font-bold">LiveListenerBus</td>
                      <td>
                        <BlueprintHotspot
                          pointId="hist-listener-drop"
                          activeId={selectedPointId}
                          showPins={showPins}
                          onSelect={handleSelectPoint}
                          className="px-1 py-0.5"
                        >
                          Retains 1000 jobs / 1000 stages / 100k tasks in AsyncEventQueue.
                        </BlueprintHotspot>
                      </td>
                    </tr>
                    <tr>
                      <td className="font-bold real-spark-link">/api/v1 &amp; Connect</td>
                      <td>
                        <BlueprintHotspot
                          pointId="hist-rest-api"
                          activeId={selectedPointId}
                          showPins={showPins}
                          onSelect={handleSelectPoint}
                          className="px-1 py-0.5"
                        >
                          Exposes JSON REST endpoints alongside gRPC Spark Connect &amp; Thrift Server metrics.
                        </BlueprintHotspot>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Authentic Bottom Spark Web UI Status Bar */}
          <div className="real-spark-footer px-4 py-2 flex flex-wrap items-center justify-between gap-2">
            <span>3.5.3 · 5.0.0-SNAPSHOT</span>
            <span>Started: 2026/12/08 20:09:20</span>
            <span>Uptime: {sickMode ? '48 min' : '0h 2m'}</span>
            <span>spark_user</span>
          </div>
        </div>

        {/* RIGHT COLUMN (5/12): Sticky Live Blueprint Connection Inspector */}
        <div className="xl:col-span-5 xl:sticky xl:top-16">
          <BlueprintInspectorPane
            spec={activeSpec}
            sickMode={sickMode}
            onJumpTab={handleJumpConnection}
          />
        </div>
      </div>
    </div>
  );
};

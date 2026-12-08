import React, { useState } from 'react';
import {
  Briefcase,
  Layers,
  HardDrive,
  Settings,
  Cpu,
  Database,
  Activity,
  History,
  AlertTriangle,
  Map as MapIcon,
  ArrowRight,
  CheckCircle2,
  Terminal,
  Copy,
  Check,
  Tag,
  GitBranch,
  ChevronDown,
  ChevronUp,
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

const TAB_ICONS: Record<SparkUiTab, React.FC<{ className?: string }>> = {
  jobs: Briefcase,
  stages: Layers,
  storage: HardDrive,
  environment: Settings,
  executors: Cpu,
  sql: Database,
  streaming: Activity,
  history: History,
};

const DAG_TABS: Set<SparkUiTab> = new Set(['jobs', 'stages', 'sql']);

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
  { id: 'tl-scheduler-delay', name: 'Scheduler Delay', color: '#3b82f6', pctHealthy: 4, pctSick: 14 },
  { id: 'tl-task-deser', name: 'Task Deser', color: '#64748b', pctHealthy: 3, pctSick: 12 },
  { id: 'tl-shuffle-read-blocked', name: 'Shuffle Wait', color: '#f59e0b', pctHealthy: 8, pctSick: 26 },
  { id: 'tl-exec-compute', name: 'Computing', color: '#10b981', pctHealthy: 80, pctSick: 18 },
  { id: 'tl-gc-time', name: 'GC Time', color: '#f43f5e', pctHealthy: 2, pctSick: 24 },
  { id: 'tl-shuffle-write-result', name: 'Shuffle Write', color: '#8b5cf6', pctHealthy: 3, pctSick: 6 },
];

/** Clean scalable SVG Bezier curve bridge merging Left & Right DAG branches into a center target */
const SvgDagMergeBridge: React.FC<{ leftLabel?: string; rightLabel?: string }> = ({
  leftLabel,
  rightLabel,
}) => (
  <div className="relative mx-auto w-full max-w-md py-0.5">
    {(leftLabel || rightLabel) && (
      <div className="grid grid-cols-2 px-4 text-center font-mono text-[9.5px] font-semibold text-indigo-600 dark:text-indigo-300">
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
        stroke="#6366f1"
        strokeWidth="2"
        className="svg-dag-flow opacity-75"
      />
      <path
        d="M 300 2 C 300 24, 200 18, 200 38"
        fill="none"
        stroke="#6366f1"
        strokeWidth="2"
        className="svg-dag-flow opacity-75"
      />
      <polygon points="195,34 205,34 200,42" fill="#6366f1" />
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
      title={spec ? `${spec.pin} · Click to inspect architectural blueprint` : undefined}
      className={`ui-bp-target ${isActive ? 'ui-bp-target-active' : ''} ${className}`}
    >
      {showPins && spec && <span className="ui-bp-badge mr-1.5">{spec.pin}</span>}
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
        {/* Plain-English Meaning */}
        <div className="space-y-1">
          <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            Plain-English Meaning
          </div>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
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
                      <span className="font-mono text-[10.5px] font-bold text-[var(--text-primary)] truncate">
                        {step.component}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] leading-snug text-[var(--text-muted)]">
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
            className={`rounded-xl border p-2.5 text-[11px] leading-relaxed ${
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
            className={`rounded-xl border p-2.5 text-[11px] leading-relaxed ${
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

export const SparkUiAnatomySim: React.FC = () => {
  const [tab, setTab] = useState<SparkUiTab>('jobs');
  const [stageSubView, setStageSubView] = useState<'list' | 'detail'>('detail');
  const [sickMode, setSickMode] = useState(false);
  const [showPins, setShowPins] = useState(false);
  const [showFullMap, setShowFullMap] = useState(false);
  const [showThreadDump, setShowThreadDump] = useState(false);
  const [showSqlDetails, setShowSqlDetails] = useState(true);
  const [selectedPointId, setSelectedPointId] = useState<string>('jobs-stage-dag');

  const activeSpec =
    SPARK_UI_POINT_MAP[selectedPointId] || SPARK_UI_POINT_MAP['jobs-stage-dag'];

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
      {/* Compact Studio Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
          <span className="inline-flex h-2 w-2 rounded-full bg-indigo-500" />
          <span>
            Click any Spark UI tab, DAG node, timeline bar, or metric cell to inspect its live engine wiring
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

      {/* Side-by-Side Workspace: Real Spark UI (Left) + Live Blueprint Inspector (Right) */}
      <div className="grid gap-5 xl:grid-cols-12 items-start">
        {/* LEFT COLUMN (7/12): Authentic Apache Spark Web UI Window */}
        <div className="xl:col-span-7 elevated-card overflow-hidden rounded-2xl border border-[var(--border-subtle)] text-[var(--text-primary)]">
          {/* Authentic Spark UI Navigation Bar */}
          <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/80 px-3.5 py-2.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs">
                <BlueprintHotspot
                  pointId="global-app-header"
                  activeId={selectedPointId}
                  showPins={showPins}
                  onSelect={handleSelectPoint}
                  className="inline-flex items-center gap-2 px-1.5 py-0.5"
                >
                  <span className="spark-star-emblem" aria-hidden="true" />
                  <span className="font-extrabold tracking-tight">Apache Spark</span>
                  <span className="rounded bg-slate-200/80 px-1.5 py-0.5 text-[10px] text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                    3.5.3
                  </span>
                  <span className="font-semibold text-indigo-700 dark:text-indigo-300">
                    OrdersETL_Prod
                  </span>
                </BlueprintHotspot>

                <BlueprintHotspot
                  pointId="global-port-4040"
                  activeId={selectedPointId}
                  showPins={showPins}
                  onSelect={handleSelectPoint}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-[10px]"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span>:4040</span>
                </BlueprintHotspot>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
                <BlueprintHotspot
                  pointId="global-pool-user"
                  activeId={selectedPointId}
                  showPins={showPins}
                  onSelect={handleSelectPoint}
                  className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5"
                >
                  <span className="text-[var(--text-muted)]">Pool:</span>
                  <strong className="text-indigo-600 dark:text-indigo-300">FAIR</strong>
                </BlueprintHotspot>

                <BlueprintHotspot
                  pointId="global-rest-api"
                  activeId={selectedPointId}
                  showPins={showPins}
                  onSelect={handleSelectPoint}
                  className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-indigo-700 dark:text-indigo-300"
                >
                  <span>/api/v1</span>
                </BlueprintHotspot>
              </div>
            </div>

            {/* Clean 8-Tab Spark Navigation Strip */}
            <div className="flex flex-wrap gap-1">
              {SPARK_UI_TAB_SUMMARY.map((t) => {
                const Icon = TAB_ICONS[t.id];
                const active = tab === t.id;
                const hasDag = DAG_TABS.has(t.id);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => handleTabSwitch(t.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition ${
                      active
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]'
                    }`}
                  >
                    <Icon className="h-3 w-3" />
                    <span>{t.label}</span>
                    {hasDag && (
                      <GitBranch
                        className={`h-2.5 w-2.5 ${active ? 'text-cyan-200' : 'text-indigo-400'}`}
                        aria-label="Contains DAG visualization"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Spark UI Tab Viewport */}
          <div className="p-4 text-xs space-y-4">
            {/* ================= 1. JOBS TAB ================= */}
            {tab === 'jobs' && (
              <div className="space-y-4">
                <BlueprintHotspot
                  pointId="jobs-summary-kpis"
                  activeId={selectedPointId}
                  showPins={showPins}
                  onSelect={handleSelectPoint}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3 font-mono text-[11px]"
                >
                  <div className="flex flex-wrap items-center gap-4">
                    <span>
                      <span className="text-[var(--text-muted)]">Uptime:</span>{' '}
                      <strong>{sickMode ? '48 min' : '31 s'}</strong>
                    </span>
                    <span>
                      <span className="text-[var(--text-muted)]">Active:</span>{' '}
                      <strong className="text-sky-600 dark:text-sky-400">
                        {sickMode ? '1' : '0'}
                      </strong>
                    </span>
                    <span>
                      <span className="text-[var(--text-muted)]">Completed:</span>{' '}
                      <strong className="text-emerald-600 dark:text-emerald-400">
                        {sickMode ? '1' : '2'}
                      </strong>
                    </span>
                    <span>
                      <span className="text-[var(--text-muted)]">Failed:</span> <strong>0</strong>
                    </span>
                  </div>
                </BlueprintHotspot>

                {/* Job #1 Multi-Stage DAG Visualization */}
                <BlueprintHotspot
                  pointId="jobs-stage-dag"
                  activeId={selectedPointId}
                  showPins={showPins}
                  onSelect={handleSelectPoint}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3.5 space-y-2 font-mono text-[11px]"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-indigo-600 dark:text-indigo-300">
                      Job #1 DAG Visualization (Action → Shuffle Cut → Stages)
                    </span>
                    <span className="text-[10px] text-[var(--text-muted)]">Stages 0, 1 → 2</span>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-lg border border-sky-400/50 bg-[var(--bg-surface)] p-2.5 text-center">
                      <div className="font-bold text-sky-700 dark:text-sky-300">
                        Stage 0 · Completed (1.8 s)
                      </div>
                      <div className="mt-0.5 text-[10px] text-[var(--text-muted)]">
                        Scan customers → BroadcastExchange
                      </div>
                    </div>

                    <div className="rounded-lg border border-dashed border-amber-500/60 bg-amber-50/50 p-2.5 text-center dark:bg-amber-950/20">
                      <div className="font-bold text-amber-700 dark:text-amber-300">
                        Stage 1 · SKIPPED (Reused)
                      </div>
                      <div className="mt-0.5 text-[10px] text-[var(--text-muted)]">
                        Scan orders → Cached Shuffle Blocks
                      </div>
                    </div>
                  </div>

                  <div className="spark-dag-shuffle-cut">
                    <span className="relative z-10 rounded-full border border-violet-400/45 bg-[var(--bg-surface)] px-2.5 py-0.5 text-[9.5px] font-semibold text-violet-700 dark:text-violet-300">
                      Wide Dependency Shuffle Boundary
                    </span>
                  </div>

                  <SvgDagMergeBridge />

                  <div
                    className={`mx-auto max-w-md rounded-lg border-2 p-2.5 text-center ${
                      sickMode
                        ? 'border-rose-500/60 bg-rose-50/75 dark:bg-rose-950/25'
                        : 'border-emerald-500/50 bg-emerald-50/65 dark:bg-emerald-950/20'
                    }`}
                  >
                    <div
                      className={`font-bold ${
                        sickMode
                          ? 'text-rose-700 dark:text-rose-300'
                          : 'text-emerald-700 dark:text-emerald-300'
                      }`}
                    >
                      Stage 2 · {sickMode ? 'Straggler 1999/2000 (44m)' : 'Completed (200/200)'}
                    </div>
                    <div className="mt-0.5 text-[10px] text-[var(--text-secondary)]">
                      WholeStageCodegen *(2): Join + HashAggregate → Save Parquet
                    </div>
                  </div>
                </BlueprintHotspot>

                {/* Event Timeline */}
                <BlueprintHotspot
                  pointId="jobs-event-timeline"
                  activeId={selectedPointId}
                  showPins={showPins}
                  onSelect={handleSelectPoint}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3 space-y-2 font-mono text-[10.5px]"
                >
                  <div className="flex items-center justify-between font-bold">
                    <span>Event Timeline (Driver · Executors · Jobs)</span>
                    <span className="text-[10px] font-normal text-[var(--text-muted)]">
                      {sickMode ? 'Driver White Gap Visible' : 'Healthy Execution'}
                    </span>
                  </div>

                  <div className="space-y-1.5 text-[10px]">
                    <div className="flex items-center gap-2">
                      <span className="w-16 shrink-0 text-[var(--text-muted)]">Jobs</span>
                      <div className="flex h-6 flex-1 items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5">
                        <div className="h-4 w-[18%] rounded-xs bg-sky-500 text-center text-[9px] text-white leading-4">
                          Job 0
                        </div>
                        {sickMode && (
                          <div className="flex h-4 w-[32%] items-center justify-center rounded-xs border border-dashed border-rose-400 bg-rose-50/70 text-[9px] font-bold text-rose-600 dark:bg-rose-950/30 dark:text-rose-300">
                            DRIVER STALL GAP
                          </div>
                        )}
                        <div
                          className={`h-4 rounded-xs text-center text-[9px] text-white leading-4 ${
                            sickMode ? 'w-[48%] bg-amber-500' : 'w-[80%] bg-indigo-500'
                          }`}
                        >
                          Job 1 {sickMode ? '(1999/2000)' : '(Silver Merge)'}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="w-16 shrink-0 text-[var(--text-muted)]">Nodes</span>
                      <div className="flex h-5 flex-1 items-center justify-between rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 text-[9px]">
                        <span className="text-emerald-600 dark:text-emerald-400">
                          ▲ Exec #1 Added · ▲ Exec #2 Added
                        </span>
                        {sickMode && (
                          <span className="font-bold text-rose-600 dark:text-rose-400">
                            ▼ Exec #2 Removed (Exit 137)
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </BlueprintHotspot>

                {/* Spark Jobs Table */}
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[520px] border-collapse text-left font-mono text-[11px]">
                    <thead>
                      <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                        <th className="py-2 pr-2">Id</th>
                        <th className="py-2 pr-2">Description</th>
                        <th className="py-2 pr-2">Duration</th>
                        <th className="py-2 pr-2">Stages</th>
                        <th className="py-2">Tasks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      <tr>
                        <td className="py-2 pr-2 font-bold text-indigo-600 dark:text-indigo-400">0</td>
                        <td className="py-2 pr-2">
                          <BlueprintHotspot
                            pointId="jobs-job0-aqe"
                            activeId={selectedPointId}
                            showPins={showPins}
                            onSelect={handleSelectPoint}
                            className="inline-block px-1.5 py-0.5"
                          >
                            parquet at orders_etl.py:42
                          </BlueprintHotspot>
                        </td>
                        <td className="py-2 pr-2">1.8 s</td>
                        <td className="py-2 pr-2 text-emerald-600 dark:text-emerald-400">1 / 1</td>
                        <td className="py-2">
                          <div className="spark-progress-track">
                            <div className="w-full bg-sky-500 text-center text-white leading-[14px]">
                              200 / 200
                            </div>
                          </div>
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-2 font-bold text-indigo-600 dark:text-indigo-400">1</td>
                        <td className="py-2 pr-2">save at orders_etl.py:68</td>
                        <td
                          className={`py-2 pr-2 ${
                            sickMode ? 'font-bold text-rose-600 dark:text-rose-400' : ''
                          }`}
                        >
                          {sickMode ? '44 min' : '28 s'}
                        </td>
                        <td className="py-2 pr-2">
                          <BlueprintHotspot
                            pointId="jobs-skipped-stage"
                            activeId={selectedPointId}
                            showPins={showPins}
                            onSelect={handleSelectPoint}
                            className="inline-flex items-center gap-1 px-1 py-0.5"
                          >
                            <span className="text-emerald-600 dark:text-emerald-400">2/3</span>
                            <span className="rounded bg-amber-500/15 px-1 text-[9.5px] font-bold text-amber-700 dark:text-amber-300">
                              1 skipped
                            </span>
                          </BlueprintHotspot>
                        </td>
                        <td className="py-2">
                          <BlueprintHotspot
                            pointId="jobs-progress-bar"
                            activeId={selectedPointId}
                            showPins={showPins}
                            onSelect={handleSelectPoint}
                            className="p-0.5"
                          >
                            <div className="spark-progress-track">
                              <div
                                className="bg-sky-500 text-white text-center leading-[14px]"
                                style={{ width: sickMode ? '92%' : '100%' }}
                              >
                                {sickMode ? '1999' : '600 / 600'}
                              </div>
                              {sickMode && (
                                <div className="w-[8%] bg-rose-500 text-center text-white leading-[14px]">
                                  1
                                </div>
                              )}
                            </div>
                          </BlueprintHotspot>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ================= 2. STAGES TAB & DETAIL ================= */}
            {tab === 'stages' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2">
                  <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-300">
                    {stageSubView === 'detail' ? 'Stage #2 Detail Inspector' : 'All Stages'}
                  </span>

                  <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-0.5 font-mono text-[10px]">
                    <button
                      type="button"
                      onClick={() => {
                        setStageSubView('list');
                        setSelectedPointId('stages-list-table');
                      }}
                      className={`rounded-md px-2.5 py-1 font-semibold transition ${
                        stageSubView === 'list'
                          ? 'bg-indigo-600 text-white'
                          : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      Stages List
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setStageSubView('detail');
                        setSelectedPointId('dag-dark-blue-codegen');
                      }}
                      className={`rounded-md px-2.5 py-1 font-semibold transition ${
                        stageSubView === 'detail'
                          ? 'bg-indigo-600 text-white'
                          : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      Stage #2 Detail
                    </button>
                  </div>
                </div>

                {stageSubView === 'list' ? (
                  <BlueprintHotspot
                    pointId="stages-list-table"
                    activeId={selectedPointId}
                    showPins={showPins}
                    onSelect={handleSelectPoint}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3 space-y-3"
                  >
                    <div className="flex flex-wrap gap-2 font-mono text-[10.5px]">
                      <span className="rounded bg-sky-500/15 px-2 py-0.5 text-sky-700 dark:text-sky-300 font-bold">
                        Active: {sickMode ? '1' : '0'}
                      </span>
                      <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-emerald-700 dark:text-emerald-300 font-bold">
                        Completed: {sickMode ? '2' : '3'}
                      </span>
                      <span className="rounded bg-amber-500/15 px-2 py-0.5 text-amber-700 dark:text-amber-300 font-bold">
                        Skipped: 1
                      </span>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[480px] border-collapse text-left font-mono text-[11px]">
                        <thead>
                          <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                            <th className="py-1.5 pr-2">Stage</th>
                            <th className="py-1.5 pr-2">Pool</th>
                            <th className="py-1.5 pr-2">Description</th>
                            <th className="py-1.5 pr-2">Duration</th>
                            <th className="py-1.5">Shuffle R/W</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--border-subtle)]">
                          <tr>
                            <td className="py-2 pr-2 font-bold">0 (Skipped)</td>
                            <td className="py-2 pr-2">fast_lane</td>
                            <td className="py-2 pr-2">parquet scan orders</td>
                            <td className="py-2 pr-2 text-amber-600 dark:text-amber-300">Skipped</td>
                            <td className="py-2">0 B / 1.8 GB</td>
                          </tr>
                          <tr
                            onClick={(e) => {
                              e.stopPropagation();
                              setStageSubView('detail');
                              setSelectedPointId('dag-dark-blue-codegen');
                            }}
                            className="cursor-pointer hover:bg-indigo-500/10"
                          >
                            <td className="py-2 pr-2 font-bold text-indigo-600 dark:text-indigo-300 underline">
                              2 → Detail
                            </td>
                            <td className="py-2 pr-2">fast_lane</td>
                            <td className="py-2 pr-2">Join + HashAggregate</td>
                            <td className={`py-2 pr-2 ${sickMode ? 'font-bold text-rose-500' : ''}`}>
                              {sickMode ? '44 min' : '4.2 s'}
                            </td>
                            <td className="py-2">{sickMode ? '38.4 GB' : '1.8 GB'} / 420 MB</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </BlueprintHotspot>
                ) : (
                  <div className="space-y-4">
                    {/* Stage #2 Operator DAG Visualization */}
                    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3.5 space-y-2 font-mono text-[11px]">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-indigo-600 dark:text-indigo-300">
                          Stage #2 DAG Visualization
                        </span>
                        <span className="text-[10px] text-[var(--text-muted)]">
                          Click any box or green cache node
                        </span>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2 items-stretch">
                        <BlueprintHotspot
                          pointId="dag-light-blue-rdd"
                          activeId={selectedPointId}
                          showPins={showPins}
                          onSelect={handleSelectPoint}
                          className="rounded-lg border-2 border-sky-400 bg-sky-50/75 p-2.5 text-center dark:bg-sky-950/30 space-y-1"
                        >
                          <div className="font-bold text-sky-700 dark:text-sky-300">
                            Light Blue Scope (Scan / Shuffle)
                          </div>
                          <div className="rounded bg-[var(--bg-surface)] px-2 py-1 text-[10px]">
                            Scan parquet orders → AQEShuffleRead
                          </div>
                        </BlueprintHotspot>

                        <BlueprintHotspot
                          pointId="dag-green-cache-dot"
                          activeId={selectedPointId}
                          showPins={showPins}
                          onSelect={handleSelectPoint}
                          className="flex flex-col items-center justify-center gap-1.5 rounded-lg border-2 border-emerald-500/45 bg-emerald-50/75 p-2.5 text-center dark:bg-emerald-950/25"
                        >
                          <div className="flex items-center gap-1.5">
                            <span className="h-3.5 w-3.5 rounded-full bg-emerald-500 ring-2 ring-emerald-300" />
                            <span className="font-bold text-emerald-700 dark:text-emerald-300">
                              Cached RDD Shortcut
                            </span>
                          </div>
                          <div className="rounded bg-[var(--bg-surface)] px-2 py-1 text-[10px]">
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
                        <div className="font-bold text-blue-800 dark:text-blue-200">
                          WholeStageCodegen *(2)
                        </div>
                        <div className="rounded bg-[var(--bg-surface)] px-2 py-1 text-[10px]">
                          Filter → Project → BroadcastHashJoin
                        </div>
                        <div className="spark-dag-arrow" />
                        <div className="rounded bg-[var(--bg-surface)] px-2 py-1 text-[10px]">
                          HashAggregate → Write Parquet
                        </div>
                      </BlueprintHotspot>
                    </div>

                    {/* Task Event Timeline Breakdown */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between font-mono text-[11px]">
                        <span className="font-bold">Task Event Timeline Phases</span>
                        <span className="text-[10px] text-[var(--text-muted)]">200 Tasks</span>
                      </div>

                      <div className="flex h-9 w-full overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-0.5 gap-0.5">
                        {TIMELINE_SEGMENTS.map((seg) => {
                          const pct = sickMode ? seg.pctSick : seg.pctHealthy;
                          const active = selectedPointId === seg.id;
                          return (
                            <button
                              key={seg.id}
                              type="button"
                              onClick={() => handleSelectPoint(seg.id)}
                              style={{ width: `${pct}%`, backgroundColor: seg.color }}
                              className={`flex items-center justify-center rounded-md text-[10px] font-mono font-bold text-white transition hover:brightness-110 ${
                                active ? 'ring-2 ring-slate-900 dark:ring-white' : ''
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
                              className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 font-mono text-[10px] transition ${
                                active
                                  ? 'border-indigo-500 bg-indigo-500/12 font-bold text-[var(--text-primary)]'
                                  : 'border-[var(--border-subtle)] bg-[var(--bg-stage)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                              }`}
                            >
                              <span
                                className="h-2 w-2 rounded-xs"
                                style={{ backgroundColor: seg.color }}
                              />
                              {seg.name} ({pct}%)
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Percentile Metrics Table */}
                    <div className="overflow-x-auto space-y-1.5">
                      <BlueprintHotspot
                        pointId="stages-percentiles"
                        activeId={selectedPointId}
                        showPins={showPins}
                        onSelect={handleSelectPoint}
                        className="inline-block px-1.5 py-0.5 font-mono text-[11px] font-bold"
                      >
                        Summary Metrics Percentiles
                      </BlueprintHotspot>

                      <table className="w-full min-w-[460px] border-collapse text-left font-mono text-[10.5px]">
                        <thead>
                          <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                            <th className="py-1.5 pr-2">Metric</th>
                            <th className="py-1.5 pr-2">Min</th>
                            <th className="py-1.5 pr-2">Median</th>
                            <th className="py-1.5 pr-2">75th</th>
                            <th className="py-1.5">Max</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--border-subtle)]">
                          <tr
                            onClick={() => handleSelectPoint('stages-percentiles')}
                            className={`cursor-pointer hover:bg-indigo-500/8 ${
                              selectedPointId === 'stages-percentiles' ? 'bg-indigo-500/8' : ''
                            }`}
                          >
                            <td className="py-2 pr-2 font-medium">Duration</td>
                            <td className="py-2 pr-2">1.2 s</td>
                            <td className="py-2 pr-2 font-bold text-indigo-600 dark:text-indigo-300">
                              2.4 s
                            </td>
                            <td className="py-2 pr-2">3.1 s</td>
                            <td
                              className={`py-2 font-bold ${
                                sickMode
                                  ? 'text-rose-600 dark:text-rose-400'
                                  : 'text-emerald-600 dark:text-emerald-400'
                              }`}
                            >
                              {sickMode ? '44 min (SKEW!)' : '4.2 s'}
                            </td>
                          </tr>
                          <tr
                            onClick={() => handleSelectPoint('tl-gc-time')}
                            className={`cursor-pointer hover:bg-indigo-500/8 ${
                              selectedPointId === 'tl-gc-time' ? 'bg-indigo-500/8' : ''
                            }`}
                          >
                            <td className="py-2 pr-2 font-medium">GC Time</td>
                            <td className="py-2 pr-2">0 ms</td>
                            <td className="py-2 pr-2">45 ms</td>
                            <td className="py-2 pr-2">80 ms</td>
                            <td
                              className={`py-2 font-bold ${
                                sickMode ? 'text-rose-600 dark:text-rose-400' : ''
                              }`}
                            >
                              {sickMode ? '9.8 min (RED!)' : '140 ms'}
                            </td>
                          </tr>
                          <tr
                            onClick={() => handleSelectPoint('stages-spill-metrics')}
                            className={`cursor-pointer hover:bg-indigo-500/8 ${
                              selectedPointId === 'stages-spill-metrics' ? 'bg-indigo-500/8' : ''
                            }`}
                          >
                            <td className="py-2 pr-2 font-medium">Spill (Mem / Disk)</td>
                            <td className="py-2 pr-2">0 B</td>
                            <td className="py-2 pr-2">0 B</td>
                            <td className="py-2 pr-2">0 B</td>
                            <td
                              className={`py-2 font-bold ${
                                sickMode
                                  ? 'text-amber-600 dark:text-amber-400'
                                  : 'text-emerald-600 dark:text-emerald-400'
                              }`}
                            >
                              {sickMode ? '72 GB / 29 GB Disk' : '0 B / 0 B'}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>

                    {/* Tasks Table */}
                    <BlueprintHotspot
                      pointId="stages-tasks-table"
                      activeId={selectedPointId}
                      showPins={showPins}
                      onSelect={handleSelectPoint}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3 space-y-2"
                    >
                      <div className="font-mono text-[11px] font-bold">
                        Tasks Sample (Attempts &amp; Locality)
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[440px] border-collapse text-left font-mono text-[10.5px]">
                          <thead>
                            <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                              <th className="py-1 pr-2">Index</th>
                              <th className="py-1 pr-2">Attempt</th>
                              <th className="py-1 pr-2">Status</th>
                              <th className="py-1 pr-2">Locality</th>
                              <th className="py-1">Duration</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[var(--border-subtle)]">
                            <tr>
                              <td className="py-1.5 pr-2">47</td>
                              <td className="py-1.5 pr-2">0</td>
                              <td className="py-1.5 pr-2 font-bold text-emerald-600 dark:text-emerald-400">
                                SUCCESS
                              </td>
                              <td className="py-1.5 pr-2 text-indigo-600 dark:text-indigo-300">
                                PROCESS_LOCAL
                              </td>
                              <td className="py-1.5">2.1 s</td>
                            </tr>
                            <tr>
                              <td className="py-1.5 pr-2">187</td>
                              <td className={`py-1.5 pr-2 ${sickMode ? 'font-bold text-rose-500' : ''}`}>
                                {sickMode ? '1 (Retry)' : '0'}
                              </td>
                              <td
                                className={`py-1.5 pr-2 font-bold ${
                                  sickMode ? 'text-rose-500' : 'text-emerald-600 dark:text-emerald-400'
                                }`}
                              >
                                {sickMode ? 'KILLED / SKEW' : 'SUCCESS'}
                              </td>
                              <td className="py-1.5 pr-2">{sickMode ? 'ANY' : 'NODE_LOCAL'}</td>
                              <td className={`py-1.5 ${sickMode ? 'font-bold text-rose-500' : ''}`}>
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
              <div className="grid gap-3 sm:grid-cols-2 font-mono text-[11px]">
                <BlueprintHotspot
                  pointId="storage-rdd-name"
                  activeId={selectedPointId}
                  showPins={showPins}
                  onSelect={handleSelectPoint}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3 space-y-1"
                >
                  <div className="text-[10px] text-[var(--text-muted)]">RDD / Table Name</div>
                  <div className="font-bold text-indigo-600 dark:text-indigo-300">
                    InMemoryTableScan orders_filtered
                  </div>
                </BlueprintHotspot>

                <BlueprintHotspot
                  pointId="storage-level-badge"
                  activeId={selectedPointId}
                  showPins={showPins}
                  onSelect={handleSelectPoint}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3 space-y-1"
                >
                  <div className="text-[10px] text-[var(--text-muted)]">Storage Level</div>
                  <div className="font-bold">Disk Memory Deserialized 1x</div>
                </BlueprintHotspot>

                <BlueprintHotspot
                  pointId="storage-fraction-bar"
                  activeId={selectedPointId}
                  showPins={showPins}
                  onSelect={handleSelectPoint}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3 space-y-1.5"
                >
                  <div className="text-[10px] text-[var(--text-muted)]">
                    Cached Partitions &amp; Fraction
                  </div>
                  <div
                    className={`font-bold ${
                      sickMode ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {sickMode ? '142 / 200 (71% — 58 Evicted)' : '200 / 200 (100%)'}
                  </div>
                  <div className="spark-progress-track">
                    <div
                      className={sickMode ? 'bg-amber-500 text-white' : 'bg-emerald-500 text-white'}
                      style={{ width: sickMode ? '71%' : '100%' }}
                    />
                  </div>
                </BlueprintHotspot>

                <BlueprintHotspot
                  pointId="storage-mem-vs-disk"
                  activeId={selectedPointId}
                  showPins={showPins}
                  onSelect={handleSelectPoint}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3 space-y-1"
                >
                  <div className="text-[10px] text-[var(--text-muted)]">
                    Size in Memory / Disk
                  </div>
                  <div className="font-bold">
                    8.4 GB RAM ·{' '}
                    <span className={sickMode ? 'text-amber-500' : 'text-[var(--text-muted)]'}>
                      {sickMode ? '3.1 GB Evicted to SSD' : '0 B Disk'}
                    </span>
                  </div>
                </BlueprintHotspot>
              </div>
            )}

            {/* ================= 4. ENVIRONMENT TAB ================= */}
            {tab === 'environment' && (
              <div className="grid gap-3 sm:grid-cols-2 font-mono text-[11px]">
                <BlueprintHotspot
                  pointId="env-runtime-info"
                  activeId={selectedPointId}
                  showPins={showPins}
                  onSelect={handleSelectPoint}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3 space-y-1"
                >
                  <div className="font-bold text-indigo-600 dark:text-indigo-300">
                    Runtime Information
                  </div>
                  <div>Java 17.0.12 · Scala 2.13.14 · Python 3.11</div>
                </BlueprintHotspot>

                <BlueprintHotspot
                  pointId="env-spark-props"
                  activeId={selectedPointId}
                  showPins={showPins}
                  onSelect={handleSelectPoint}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3 space-y-1"
                >
                  <div className="font-bold text-indigo-600 dark:text-indigo-300">
                    Spark Properties
                  </div>
                  <div>adaptive.enabled = true · shuffle.partitions = 2000</div>
                </BlueprintHotspot>

                <BlueprintHotspot
                  pointId="env-hadoop-sys"
                  activeId={selectedPointId}
                  showPins={showPins}
                  onSelect={handleSelectPoint}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3 space-y-1"
                >
                  <div className="font-bold text-amber-600 dark:text-amber-300">
                    Hadoop &amp; JVM Flags
                  </div>
                  <div>-XX:+UseG1GC · fs.s3a.connection.maximum = 200</div>
                </BlueprintHotspot>

                <BlueprintHotspot
                  pointId="env-classpath"
                  activeId={selectedPointId}
                  showPins={showPins}
                  onSelect={handleSelectPoint}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3 space-y-1"
                >
                  <div className="font-bold text-emerald-700 dark:text-emerald-300">
                    Classpath Entries
                  </div>
                  <div>delta-spark_2.13-3.2.0.jar · hadoop-aws-3.3.4.jar</div>
                </BlueprintHotspot>
              </div>
            )}

            {/* ================= 5. EXECUTORS TAB ================= */}
            {tab === 'executors' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-300">
                    Executors Health, Memory &amp; Thread Dumps
                  </span>
                  <BlueprintHotspot
                    pointId="exec-thread-dump"
                    activeId={selectedPointId}
                    showPins={showPins}
                    onSelect={(id) => {
                      handleSelectPoint(id);
                      setShowThreadDump((v) => !v);
                    }}
                    className="rounded-lg border border-indigo-500/35 bg-indigo-50 px-2.5 py-1 font-mono text-[10px] font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300"
                  >
                    {showThreadDump ? 'Hide Thread Dump' : 'Inspect Executor #2 Thread Dump'}
                  </BlueprintHotspot>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[500px] border-collapse text-left font-mono text-[10.5px]">
                    <thead>
                      <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                        <th className="py-2 pr-2">ID</th>
                        <th className="py-2 pr-2">Status</th>
                        <th className="py-2 pr-2">Storage / Peak Exec Mem</th>
                        <th className="py-2 pr-2">Tasks</th>
                        <th className="py-2">Task Time (GC)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      <tr>
                        <td className="py-2 pr-2">
                          <BlueprintHotspot
                            pointId="exec-driver-row"
                            activeId={selectedPointId}
                            showPins={showPins}
                            onSelect={handleSelectPoint}
                            className="inline-block px-1 py-0.5 font-bold text-orange-600 dark:text-orange-300"
                          >
                            driver
                          </BlueprintHotspot>
                        </td>
                        <td className="py-2 pr-2 text-emerald-600 dark:text-emerald-400">Active</td>
                        <td className="py-2 pr-2">0 B / 612 MB</td>
                        <td className="py-2 pr-2">0</td>
                        <td className="py-2">0 ms</td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-2 font-bold text-indigo-600 dark:text-indigo-300">1</td>
                        <td className="py-2 pr-2 text-emerald-600 dark:text-emerald-400">Active</td>
                        <td className="py-2 pr-2">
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
                        <td className="py-2 pr-2">500 (0)</td>
                        <td className="py-2">42m (1.1m)</td>
                      </tr>
                      <tr className={sickMode ? 'bg-rose-500/8' : ''}>
                        <td className="py-2 pr-2 font-bold text-indigo-600 dark:text-indigo-300">2</td>
                        <td className="py-2 pr-2">
                          <BlueprintHotspot
                            pointId="exec-status-dead"
                            activeId={selectedPointId}
                            showPins={showPins}
                            onSelect={handleSelectPoint}
                            className={`inline-block px-1 py-0.5 font-bold ${
                              sickMode
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-emerald-600 dark:text-emerald-400'
                            }`}
                          >
                            {sickMode ? 'DEAD (Exit 137!)' : 'Active'}
                          </BlueprintHotspot>
                        </td>
                        <td className="py-2 pr-2">
                          {sickMode ? '11.4 / 11.4 GB MAX' : '4.1 GB / 3.9 GB Peak'}
                        </td>
                        <td className="py-2 pr-2">{sickMode ? '124 (4 fail)' : '500 (0)'}</td>
                        <td className="py-2">
                          <BlueprintHotspot
                            pointId="exec-gc-red"
                            activeId={selectedPointId}
                            showPins={showPins}
                            onSelect={handleSelectPoint}
                            className={`inline-block px-1 py-0.5 font-bold ${
                              sickMode ? 'bg-rose-500/20 text-rose-600 dark:text-rose-300' : ''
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
                  <pre className="bp-reveal overflow-x-auto rounded-lg border border-slate-700 bg-[var(--bg-code)] p-3 font-mono text-[10px] text-amber-200">
{`"Executor task launch worker for task 187.0 in stage 2.0"
  at org.apache.spark.util.collection.unsafe.sort.UnsafeExternalSorter.spill(UnsafeExternalSorter.java:244)
  at org.apache.spark.sql.execution.UnsafeExternalRowSorter.sort(UnsafeExternalRowSorter.java:218)`}
                  </pre>
                )}
              </div>
            )}

            {/* ================= 6. SQL / DATAFRAME TAB ================= */}
            {tab === 'sql' && (
              <div className="space-y-4 font-mono text-[11px]">
                <BlueprintHotspot
                  pointId="sql-row-link"
                  activeId={selectedPointId}
                  showPins={showPins}
                  onSelect={handleSelectPoint}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3"
                >
                  <span>
                    <strong className="text-indigo-600 dark:text-indigo-300">SQL #4:</strong> save
                    at orders_etl.py:68
                  </span>
                  <span className="text-[10px]">
                    Jobs: <strong className="text-indigo-600 dark:text-indigo-300">0, 1</strong>
                  </span>
                </BlueprintHotspot>

                {/* Two-Branch Diamond SQL Operator Graph */}
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3.5 space-y-2">
                  <div className="font-bold text-indigo-600 dark:text-indigo-300">
                    SQL Physical Operator DAG (Click any Operator Box)
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 items-start">
                    <div className="space-y-1">
                      <BlueprintHotspot
                        pointId="sql-filescan-pruning"
                        activeId={selectedPointId}
                        showPins={showPins}
                        onSelect={handleSelectPoint}
                        className="rounded-xl border border-amber-500/40 bg-amber-50/75 p-2.5 dark:bg-amber-500/10"
                      >
                        <div className="font-bold text-amber-700 dark:text-amber-300">
                          Scan parquet orders
                        </div>
                        <div className="mt-0.5 text-[10px]">files read: 312 · 42.1M rows</div>
                        <div className="text-[10px] text-emerald-700 dark:text-emerald-300">
                          files pruned: 4,188 (93%)
                        </div>
                      </BlueprintHotspot>

                      <div className="spark-dag-arrow" />

                      <BlueprintHotspot
                        pointId="sql-exchange-aqe"
                        activeId={selectedPointId}
                        showPins={showPins}
                        onSelect={handleSelectPoint}
                        className="rounded-xl border border-violet-500/40 bg-violet-50/75 p-2.5 dark:bg-violet-500/10"
                      >
                        <div className="font-bold text-violet-700 dark:text-violet-300">
                          Exchange + AQEShuffleRead
                        </div>
                        <div className="mt-0.5 text-[10px]">shuffle written: 1.8 GB</div>
                        <div className="text-[10px] font-bold text-indigo-600 dark:text-indigo-300">
                          AQE Coalesced: 2000 → 28
                        </div>
                      </BlueprintHotspot>
                    </div>

                    <div className="space-y-1">
                      <div className="rounded-xl border border-sky-500/35 bg-sky-50/75 p-2.5 dark:bg-sky-500/10">
                        <div className="font-bold text-sky-700 dark:text-sky-300">
                          Scan delta customers
                        </div>
                        <div className="mt-0.5 text-[10px]">output rows: 48,000</div>
                      </div>

                      <div className="spark-dag-arrow" />

                      <div className="rounded-xl border border-sky-500/35 bg-sky-50/75 p-2.5 dark:bg-sky-500/10">
                        <div className="font-bold text-sky-700 dark:text-sky-300">
                          BroadcastExchange
                        </div>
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
                    className="mx-auto max-w-md rounded-xl border border-emerald-500/45 bg-emerald-50/75 p-2.5 text-center dark:bg-emerald-500/10"
                  >
                    <div className="font-bold text-emerald-700 dark:text-emerald-300">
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
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3 space-y-2"
                >
                  <div className="flex items-center justify-between font-bold text-indigo-600 dark:text-indigo-300">
                    <span>Details (Parsed → Analyzed → Optimized → Physical Plan)</span>
                    <span className="text-[10px]">{showSqlDetails ? 'Hide' : 'Show'}</span>
                  </div>
                  {showSqlDetails && (
                    <pre className="overflow-x-auto rounded-lg bg-[var(--bg-code)] p-2.5 text-[10px] text-cyan-200">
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
              <div className="grid gap-3 font-mono text-[11px]">
                <BlueprintHotspot
                  pointId="stream-input-process"
                  activeId={selectedPointId}
                  showPins={showPins}
                  onSelect={handleSelectPoint}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3 space-y-2"
                >
                  <div className="flex justify-between font-bold text-indigo-600 dark:text-indigo-300">
                    <span>Input Rate vs Process Rate</span>
                    <span className={sickMode ? 'text-rose-500' : 'text-emerald-500'}>
                      {sickMode ? 'Backlog Growing' : 'Stable Latency'}
                    </span>
                  </div>
                  <div className="space-y-1.5 text-[10px]">
                    <div>
                      <div className="flex justify-between">
                        <span>Input Rate</span>
                        <span>45,000 rows/s</span>
                      </div>
                      <div className="mt-0.5 h-2 rounded bg-slate-200 dark:bg-slate-800 overflow-hidden">
                        <div className="h-full w-[68%] bg-indigo-500" />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between">
                        <span>Process Rate</span>
                        <span className={sickMode ? 'text-rose-500 font-bold' : 'text-emerald-500 font-bold'}>
                          {sickMode ? '22,000 rows/s' : '62,000 rows/s'}
                        </span>
                      </div>
                      <div className="mt-0.5 h-2 rounded bg-slate-200 dark:bg-slate-800 overflow-hidden">
                        <div
                          className={
                            sickMode ? 'h-full w-[34%] bg-rose-500' : 'h-full w-[92%] bg-emerald-500'
                          }
                        />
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
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3 space-y-1.5"
                  >
                    <div className="font-bold text-indigo-600 dark:text-indigo-300">
                      Batch &amp; Operation Duration
                    </div>
                    <div className={`text-sm font-bold ${sickMode ? 'text-rose-500' : ''}`}>
                      {sickMode ? '61.4 s (> 30s!)' : '18.2 s (Trigger 30s)'}
                    </div>
                    <div className="flex h-2.5 w-full overflow-hidden rounded">
                      <div className="w-[10%] bg-sky-500" />
                      <div className="w-[25%] bg-amber-500" />
                      <div className="w-[55%] bg-emerald-500" />
                      <div className="w-[10%] bg-violet-500" />
                    </div>
                  </BlueprintHotspot>

                  <BlueprintHotspot
                    pointId="stream-rocksdb-state"
                    activeId={selectedPointId}
                    showPins={showPins}
                    onSelect={handleSelectPoint}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3 space-y-1"
                  >
                    <div className="font-bold text-indigo-600 dark:text-indigo-300">
                      State Store (RocksDB)
                    </div>
                    <div
                      className={`text-sm font-bold ${
                        sickMode ? 'text-amber-500' : 'text-emerald-600 dark:text-emerald-300'
                      }`}
                    >
                      {sickMode ? '148M Rows (Leak!)' : '4.2M Rows (Bounded)'}
                    </div>
                    <div className="text-[10px] text-[var(--text-muted)]">
                      {sickMode ? 'No Watermark eviction' : 'Watermark active'}
                    </div>
                  </BlueprintHotspot>
                </div>
              </div>
            )}

            {/* ================= 8. HISTORY & REST TAB ================= */}
            {tab === 'history' && (
              <div className="grid gap-3 font-mono text-[11px]">
                <BlueprintHotspot
                  pointId="hist-server-18080"
                  activeId={selectedPointId}
                  showPins={showPins}
                  onSelect={handleSelectPoint}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3 space-y-1"
                >
                  <div className="font-bold text-emerald-700 dark:text-emerald-300">
                    Spark History Server (:18080)
                  </div>
                  <div className="text-[10.5px] text-[var(--text-secondary)]">
                    Replays zstd rolling event logs from eventLog.dir after Port :4040 closes.
                  </div>
                </BlueprintHotspot>

                <BlueprintHotspot
                  pointId="hist-listener-drop"
                  activeId={selectedPointId}
                  showPins={showPins}
                  onSelect={handleSelectPoint}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3 space-y-1"
                >
                  <div className="font-bold text-amber-600 dark:text-amber-300">
                    LiveListenerBus &amp; UI Store Retention Limits
                  </div>
                  <div className="text-[10.5px] text-[var(--text-secondary)]">
                    Retains 1000 jobs / 1000 stages / 100k tasks in AsyncEventQueue.
                  </div>
                </BlueprintHotspot>

                <BlueprintHotspot
                  pointId="hist-rest-api"
                  activeId={selectedPointId}
                  showPins={showPins}
                  onSelect={handleSelectPoint}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3 space-y-1"
                >
                  <div className="font-bold text-indigo-600 dark:text-indigo-300">
                    REST API (/api/v1) · Spark Connect · JDBC/ODBC Thrift
                  </div>
                  <div className="text-[10.5px] text-[var(--text-secondary)]">
                    Exposes every UI metric as JSON alongside gRPC Connect &amp; Thrift BI tabs.
                  </div>
                </BlueprintHotspot>
              </div>
            )}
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

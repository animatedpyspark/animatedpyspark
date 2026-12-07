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
  Info,
  Crosshair,
  Map as MapIcon,
  ArrowRight,
  CheckCircle2,
  Terminal,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import './sparkUiBlueprint.css';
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

const NODE_KIND_STYLES = {
  code: {
    border: 'border-amber-400/50 bg-amber-950/35',
    tag: 'text-amber-300',
  },
  engine: {
    border: 'border-cyan-400/55 bg-cyan-950/35',
    tag: 'text-cyan-300',
  },
  listener: {
    border: 'border-violet-400/55 bg-violet-950/35',
    tag: 'text-violet-300',
  },
  ui: {
    border: 'border-emerald-400/60 bg-emerald-950/40',
    tag: 'text-emerald-300',
  },
};

const TIMELINE_SEGMENTS = [
  {
    id: 'tl-scheduler-delay',
    name: 'Scheduler Delay',
    color: '#3b82f6',
    pctHealthy: 4,
    pctSick: 14,
  },
  {
    id: 'tl-task-deser',
    name: 'Task Deser',
    color: '#64748b',
    pctHealthy: 3,
    pctSick: 12,
  },
  {
    id: 'tl-shuffle-read-blocked',
    name: 'Shuffle Blocked',
    color: '#f59e0b',
    pctHealthy: 8,
    pctSick: 26,
  },
  {
    id: 'tl-exec-compute',
    name: 'Executor Computing',
    color: '#10b981',
    pctHealthy: 80,
    pctSick: 18,
  },
  {
    id: 'tl-gc-time',
    name: 'GC Time (Red)',
    color: '#f43f5e',
    pctHealthy: 2,
    pctSick: 24,
  },
  {
    id: 'tl-shuffle-write-result',
    name: 'Shuffle Write / Result',
    color: '#8b5cf6',
    pctHealthy: 3,
    pctSick: 6,
  },
];

interface HotspotProps {
  pointId: string;
  activeId: string;
  showPins: boolean;
  onSelect: (id: string) => void;
  className?: string;
  pinClassName?: string;
  children: React.ReactNode;
}

const BlueprintHotspot: React.FC<HotspotProps> = ({
  pointId,
  activeId,
  showPins,
  onSelect,
  className = '',
  pinClassName = '',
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
      title={spec ? `${spec.pin}: Click to inspect ${spec.title}` : undefined}
      className={`ui-bp-target ${isActive ? 'ui-bp-target-active' : ''} ${className}`}
    >
      {(showPins || isActive) && spec && (
        <span className={`ui-bp-badge ${pinClassName}`}>{spec.pin}</span>
      )}
      {children}
    </div>
  );
};

interface BlueprintPanelProps {
  spec: SparkUiPointSpec;
  sickMode: boolean;
  onJumpTab: (tab: SparkUiTab, pointId: string) => void;
}

const BlueprintConnectionPanel: React.FC<BlueprintPanelProps> = ({
  spec,
  sickMode,
  onJumpTab,
}) => {
  return (
    <div
      key={spec.id}
      className="blueprint-schematic blueprint-corner bp-reveal rounded-2xl p-4 sm:p-5 space-y-4"
    >
      {/* Blueprint Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-cyan-400/20 pb-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-wider">
            <span className="rounded bg-cyan-500/25 px-2 py-0.5 font-bold text-cyan-200 ring-1 ring-cyan-400/50">
              BLUEPRINT {spec.pin}
            </span>
            <span className="text-cyan-300/80">{spec.groupLabel}</span>
            <span className="text-cyan-500">•</span>
            <span className="text-sky-200/90">{spec.uiPath}</span>
          </div>
          <h4 className="text-sm sm:text-base font-bold text-white tracking-tight">
            {spec.title}
          </h4>
        </div>

        {spec.connectedTab && (
          <button
            type="button"
            onClick={() => onJumpTab(spec.connectedTab!.tab, spec.connectedTab!.targetPointId)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/50 bg-cyan-500/20 px-3 py-1.5 font-mono text-[11px] font-semibold text-cyan-100 transition hover:bg-cyan-500/35"
          >
            {spec.connectedTab.label}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Animated 4-Stage CSS Architectural Wiring Schematic */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-cyan-300/80">
          <span>Architecture Signal Connection Path (How This UI Point Is Wired)</span>
          <span className="hidden sm:inline text-cyan-400/75">Code → Engine → Listener → UI</span>
        </div>

        <div className="flex flex-col md:flex-row md:items-stretch gap-1.5 md:gap-0">
          {spec.chain.map((step, idx) => {
            const st = NODE_KIND_STYLES[step.kind];
            return (
              <React.Fragment key={step.layer + step.component}>
                <div
                  className={`flex-1 rounded-xl border p-2.5 font-mono text-[11px] transition ${st.border}`}
                >
                  <div className={`text-[9px] font-bold uppercase tracking-wider ${st.tag}`}>
                    {idx + 1}. {step.layer}
                  </div>
                  <div className="mt-0.5 font-bold text-white">{step.component}</div>
                  <div className="mt-1 font-sans text-[11px] leading-snug text-sky-100/85">
                    {step.detail}
                  </div>
                </div>

                {idx < spec.chain.length - 1 && (
                  <div className="flex items-center justify-center px-1.5">
                    <div className="bp-wire-h hidden md:block w-6" />
                    <div className="bp-wire-v md:hidden" />
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Plain-English + Benchmarks + Fix Grid */}
      <div className="grid gap-3 md:grid-cols-3 text-xs">
        <div className="rounded-xl border border-cyan-400/25 bg-slate-950/45 p-3">
          <div className="font-mono text-[10px] font-bold uppercase text-cyan-300">
            What This Means (Plain English)
          </div>
          <p className="mt-1.5 leading-relaxed text-sky-100/95">{spec.simpleMeaning}</p>
        </div>

        <div
          className={`rounded-xl border p-3 ${
            sickMode
              ? 'border-rose-400/45 bg-rose-950/30'
              : 'border-emerald-400/35 bg-emerald-950/25'
          }`}
        >
          <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-emerald-300">
            <CheckCircle2 className="h-3 w-3" />
            Healthy vs Incident Signal
          </div>
          <div className="mt-1.5 space-y-1.5 text-[11px] leading-snug">
            <div className="text-emerald-200">
              <strong>Healthy:</strong> {spec.healthyBenchmark}
            </div>
            <div className="text-rose-200">
              <strong>Red Flag:</strong> {spec.incidentWarning}
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-indigo-400/30 bg-slate-950/60 p-3">
          <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-indigo-300">
            <Terminal className="h-3 w-3" />
            Exact Tuning / Fix Command
          </div>
          <pre className="mt-1.5 whitespace-pre-wrap break-all font-mono text-[10.5px] leading-relaxed text-cyan-200">
            {spec.fixSnippet}
          </pre>
        </div>
      </div>
    </div>
  );
};

export const SparkUiAnatomySim: React.FC = () => {
  const [tab, setTab] = useState<SparkUiTab>('stages');
  const [stageSubView, setStageSubView] = useState<'list' | 'detail'>('detail');
  const [sickMode, setSickMode] = useState(false);
  const [showPins, setShowPins] = useState(true);
  const [showFullMap, setShowFullMap] = useState(false);
  const [showThreadDump, setShowThreadDump] = useState(false);
  const [showSqlDetails, setShowSqlDetails] = useState(true);
  const [selectedPointId, setSelectedPointId] = useState<string>('tl-exec-compute');

  const activeSpec =
    SPARK_UI_POINT_MAP[selectedPointId] || SPARK_UI_POINT_MAP['tl-exec-compute'];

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
  };

  return (
    <div className="space-y-4">
      {/* Top Educational Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500/15 px-2.5 py-1 font-bold text-cyan-700 dark:text-cyan-300">
            <Crosshair className="h-3.5 w-3.5" />
            {SPARK_UI_POINTS.length} Clickable UI Parts · 8 Tabs
          </span>
          <span className="text-[var(--text-muted)]">
            Click any Spark UI element below to light up its live architectural blueprint!
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowPins((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 font-mono text-[11px] font-semibold transition ${
              showPins
                ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
            }`}
          >
            <Crosshair className="h-3 w-3" />
            Pins: {showPins ? 'ON' : 'OFF'}
          </button>

          <button
            type="button"
            onClick={() => setShowFullMap((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 font-mono text-[11px] font-semibold transition ${
              showFullMap
                ? 'border-indigo-500/50 bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
            }`}
          >
            <MapIcon className="h-3 w-3" />
            Complete Map ({SPARK_UI_POINTS.length})
            {showFullMap ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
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
            {sickMode ? 'Incident Mode: Skew + GC + Spill' : 'Cluster State: Healthy Run'}
          </button>
        </div>

        {/* Direct DAG Quick-Jump Bar */}
        <div className="flex w-full flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-2 font-mono text-[10.5px]">
          <span className="font-bold text-indigo-600 dark:text-indigo-300">
            Jump directly to Spark UI DAGs:
          </span>
          <button
            type="button"
            onClick={() => handleJumpConnection('jobs', 'jobs-stage-dag')}
            className={`rounded-lg border px-2.5 py-1 font-semibold transition ${
              tab === 'jobs' && selectedPointId === 'jobs-stage-dag'
                ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-indigo-500/40'
            }`}
          >
            1. Jobs Stage DAG
          </button>
          <button
            type="button"
            onClick={() => handleJumpConnection('stages', 'dag-dark-blue-codegen')}
            className={`rounded-lg border px-2.5 py-1 font-semibold transition ${
              tab === 'stages' && selectedPointId.startsWith('dag-')
                ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-indigo-500/40'
            }`}
          >
            2. Stage #2 Codegen &amp; Cache DAG
          </button>
          <button
            type="button"
            onClick={() => handleJumpConnection('sql', 'sql-join-codegen')}
            className={`rounded-lg border px-2.5 py-1 font-semibold transition ${
              tab === 'sql'
                ? 'border-cyan-500 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-indigo-500/40'
            }`}
          >
            3. SQL Operator Tree DAG
          </button>
        </div>
      </div>

      {/* Expandable Full Spark UI Map Index */}
      {showFullMap && (
        <div className="bp-reveal elevated-card rounded-2xl border border-indigo-500/25 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2">
            <div className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-300">
              Complete Apache Spark UI Directory ({SPARK_UI_POINTS.length} Elements Across Global Header &amp; 8 Tabs)
            </div>
            <span className="font-mono text-[10px] text-[var(--text-muted)]">
              Click any item to jump to its tab &amp; blueprint trace
            </span>
          </div>

          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {[
              { id: 'global' as const, label: 'Global Chrome & Port Header', urlPath: ':4040 / :18080' },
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
                  <div className="space-y-1">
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
                            }
                          }}
                          className={`flex w-full items-center gap-1.5 rounded-md px-1.5 py-1 text-left font-mono text-[10px] transition ${
                            active
                              ? 'bg-cyan-500/20 font-bold text-cyan-800 dark:text-cyan-200 ring-1 ring-cyan-500/50'
                              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]'
                          }`}
                        >
                          <span className="shrink-0 text-cyan-600 dark:text-cyan-400 font-bold">
                            {item.pin}
                          </span>
                          <span className="truncate">{item.title}</span>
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

      {/* Authentic CSS-Built Apache Spark Web UI Browser Frame */}
      <div className="elevated-card overflow-hidden rounded-2xl border border-[var(--border-subtle)] text-[var(--text-primary)]">
        {/* Global Spark UI Top Navigation Chrome */}
        <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/85 px-3.5 py-2.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
              <BlueprintHotspot
                pointId="global-app-header"
                activeId={selectedPointId}
                showPins={showPins}
                onSelect={handleSelectPoint}
                className="inline-flex items-center gap-2 px-1.5 py-1"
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
                className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-[10px]"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span>:4040 Live</span>
              </BlueprintHotspot>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
              <BlueprintHotspot
                pointId="global-pool-user"
                activeId={selectedPointId}
                showPins={showPins}
                onSelect={handleSelectPoint}
                className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5"
              >
                <span className="text-[var(--text-muted)]">Mode:</span>
                <strong className="text-indigo-600 dark:text-indigo-300">FAIR (fast_lane)</strong>
              </BlueprintHotspot>

              <BlueprintHotspot
                pointId="global-rest-api"
                activeId={selectedPointId}
                showPins={showPins}
                onSelect={handleSelectPoint}
                className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-cyan-700 dark:text-cyan-300"
              >
                <span>/api/v1</span>
              </BlueprintHotspot>
            </div>
          </div>

          {/* 8 Spark UI Tabs Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1">
              {SPARK_UI_TAB_SUMMARY.map((t) => {
                const Icon = TAB_ICONS[t.id];
                const active = tab === t.id;
                const count = SPARK_UI_POINTS.filter((p) => p.tab === t.id).length;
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
                    <Icon className="h-3.5 w-3.5" />
                    <span>{t.label}</span>
                    <span
                      className={`rounded px-1 text-[9px] font-mono ${
                        active
                          ? 'bg-white/20 text-white'
                          : 'bg-[var(--bg-surface)] text-[var(--text-muted)]'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            <span className="hidden xl:inline font-mono text-[10px] text-[var(--text-muted)]">
              http://driver{SPARK_UI_TAB_SUMMARY.find((t) => t.id === tab)?.urlPath}
            </span>
          </div>
        </div>

        {/* Active Tab Workspace */}
        <div className="p-4 sm:p-5 text-xs space-y-4">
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
                    <strong className="text-[var(--text-muted)]">Total Uptime:</strong>{' '}
                    {sickMode ? '48 min' : '31 s'}
                  </span>
                  <span>
                    <strong className="text-[var(--text-muted)]">Active:</strong>{' '}
                    <span className="text-sky-600 dark:text-sky-400 font-bold">
                      {sickMode ? '1' : '0'}
                    </span>
                  </span>
                  <span>
                    <strong className="text-[var(--text-muted)]">Completed:</strong>{' '}
                    <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                      {sickMode ? '1' : '2'}
                    </span>
                  </span>
                  <span>
                    <strong className="text-[var(--text-muted)]">Failed:</strong>{' '}
                    <span className="font-bold">0</span>
                  </span>
                </div>
                <span className="text-[10px] text-[var(--text-muted)]">1 Action = 1+ Jobs</span>
              </BlueprintHotspot>

              {/* CSS Jobs Event Timeline */}
              <BlueprintHotspot
                pointId="jobs-event-timeline"
                activeId={selectedPointId}
                showPins={showPins}
                onSelect={handleSelectPoint}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3 space-y-2"
              >
                <div className="flex items-center justify-between font-mono text-[11px] font-bold">
                  <span>Event Timeline (Driver · Executors · Jobs)</span>
                  <span className="text-[10px] text-[var(--text-muted)]">
                    {sickMode ? 'White Gap + Executor Loss Visible!' : 'Tight Active Execution'}
                  </span>
                </div>

                <div className="space-y-1.5 font-mono text-[10px]">
                  <div className="flex items-center gap-2">
                    <span className="w-20 shrink-0 text-[var(--text-muted)]">Jobs</span>
                    <div className="flex h-6 flex-1 items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5">
                      <div className="h-4 w-[18%] rounded-xs bg-sky-500 text-center text-[9px] text-white leading-4">
                        Job 0
                      </div>
                      {sickMode ? (
                        <div className="flex h-4 w-[30%] items-center justify-center rounded-xs border border-dashed border-rose-400 bg-white text-[9px] font-bold text-rose-600">
                          DRIVER WHITE GAP
                        </div>
                      ) : null}
                      <div
                        className={`h-4 rounded-xs text-center text-[9px] text-white leading-4 ${
                          sickMode ? 'w-[50%] bg-amber-500' : 'w-[78%] bg-indigo-500'
                        }`}
                      >
                        Job 1 {sickMode ? '(1999/2000 stuck!)' : '(Silver Merge)'}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="w-20 shrink-0 text-[var(--text-muted)]">Executors</span>
                    <div className="flex h-5 flex-1 items-center justify-between rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 text-[9px]">
                      <span className="text-emerald-600 dark:text-emerald-400">
                        ▲ Exec #1 Added · ▲ Exec #2 Added
                      </span>
                      {sickMode && (
                        <span className="font-bold text-rose-600 dark:text-rose-400">
                          ▼ Exec #2 Removed (Exit 137!)
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </BlueprintHotspot>

              {/* Spark Jobs Table */}
              <div className="overflow-x-auto">
                <table className="w-full min-w-[660px] border-collapse text-left font-mono text-[11px]">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                      <th className="py-2 pr-3">Job Id</th>
                      <th className="py-2 pr-3">Description (setJobGroup / callSite)</th>
                      <th className="py-2 pr-3">Duration</th>
                      <th className="py-2 pr-3">Stages: Succeeded / Total</th>
                      <th className="py-2">Tasks Progress</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    <tr>
                      <td className="py-2.5 pr-3 font-bold text-indigo-600 dark:text-indigo-400">
                        0
                      </td>
                      <td className="py-2.5 pr-3">
                        <BlueprintHotspot
                          pointId="jobs-job0-aqe"
                          activeId={selectedPointId}
                          showPins={showPins}
                          onSelect={handleSelectPoint}
                          className="inline-flex items-center gap-1.5 px-1.5 py-0.5"
                        >
                          <span>parquet at orders_etl.py:42 (AQE Broadcast Stats)</span>
                        </BlueprintHotspot>
                      </td>
                      <td className="py-2.5 pr-3">1.8 s</td>
                      <td className="py-2.5 pr-3 text-emerald-600 dark:text-emerald-400">1 / 1</td>
                      <td className="py-2.5">
                        <div className="spark-progress-track">
                          <div className="w-full bg-sky-500 text-center text-white leading-[16px]">
                            200 / 200
                          </div>
                        </div>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-3 font-bold text-indigo-600 dark:text-indigo-400">
                        1
                      </td>
                      <td className="py-2.5 pr-3">
                        <span className="font-semibold">[silver_orders]</span> save at
                        orders_etl.py:68
                      </td>
                      <td
                        className={`py-2.5 pr-3 ${
                          sickMode ? 'font-bold text-rose-600 dark:text-rose-400' : ''
                        }`}
                      >
                        {sickMode ? '44 min' : '28 s'}
                      </td>
                      <td className="py-2.5 pr-3">
                        <BlueprintHotspot
                          pointId="jobs-skipped-stage"
                          activeId={selectedPointId}
                          showPins={showPins}
                          onSelect={handleSelectPoint}
                          className="inline-flex items-center gap-1.5 px-1.5 py-0.5"
                        >
                          <span className="text-emerald-600 dark:text-emerald-400">2</span> / 3{' '}
                          <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                            (1 skipped!)
                          </span>
                        </BlueprintHotspot>
                      </td>
                      <td className="py-2.5">
                        <BlueprintHotspot
                          pointId="jobs-progress-bar"
                          activeId={selectedPointId}
                          showPins={showPins}
                          onSelect={handleSelectPoint}
                          className="inline-flex w-full items-center gap-1.5 p-0.5"
                        >
                          <div className="spark-progress-track">
                            <div
                              className="bg-sky-500 text-white text-center leading-[16px]"
                              style={{ width: sickMode ? '94%' : '100%' }}
                            >
                              {sickMode ? '1999' : '600 / 600'}
                            </div>
                            {sickMode && (
                              <div className="w-[6%] bg-rose-500 text-center text-white leading-[16px]">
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

              {/* Multi-Stage Job #1 DAG Visualization */}
              <BlueprintHotspot
                pointId="jobs-stage-dag"
                activeId={selectedPointId}
                showPins={showPins}
                onSelect={handleSelectPoint}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3.5 space-y-2.5 font-mono text-[11px]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-indigo-600 dark:text-indigo-300">
                    DAG Visualization — Job #1 (Stages 0, 1 → Shuffle Cut → Stage 2)
                  </span>
                  <span className="text-[10px] text-[var(--text-muted)]">
                    Click any stage or shuffle boundary to trace blueprint wiring
                  </span>
                </div>

                <div className="grid gap-3 md:grid-cols-2">
                  <div className="rounded-lg border border-sky-400/50 bg-sky-50/75 p-2.5 text-center dark:bg-sky-950/25">
                    <div className="font-bold text-sky-700 dark:text-sky-300">
                      Stage 0 (Completed · 1.8 s)
                    </div>
                    <div className="mt-0.5 text-[10px] text-[var(--text-secondary)]">
                      Scan parquet customers → BroadcastExchange
                    </div>
                  </div>

                  <div className="rounded-lg border-2 border-dashed border-amber-500/50 bg-amber-50/70 p-2.5 text-center dark:bg-amber-950/20">
                    <div className="font-bold text-amber-700 dark:text-amber-300">
                      Stage 1 (SKIPPED · Blocks Reused!)
                    </div>
                    <div className="mt-0.5 text-[10px] text-[var(--text-secondary)]">
                      Scan orders → Saved Shuffle Write / InMemory Cache
                    </div>
                  </div>
                </div>

                <div className="spark-dag-shuffle-cut">
                  <span className="relative z-10 rounded-full border border-violet-400/50 bg-[var(--bg-surface)] px-3 py-0.5 text-[9.5px] font-bold text-violet-700 dark:text-violet-300">
                    Shuffle Dependency Boundary (Network Exchange)
                  </span>
                </div>

                <div className="spark-dag-merge-top" />
                <div className="spark-dag-arrow" />

                <div
                  className={`mx-auto max-w-lg rounded-lg border-2 p-2.5 text-center ${
                    sickMode
                      ? 'border-rose-500/60 bg-rose-50/80 dark:bg-rose-950/25'
                      : 'border-emerald-500/50 bg-emerald-50/75 dark:bg-emerald-950/25'
                  }`}
                >
                  <div
                    className={`font-bold ${
                      sickMode
                        ? 'text-rose-700 dark:text-rose-300'
                        : 'text-emerald-700 dark:text-emerald-300'
                    }`}
                  >
                    Stage 2 ({sickMode ? 'Active Straggler 1999/2000 · 44m' : 'ResultStage Completed · 200/200'})
                  </div>
                  <div className="mt-0.5 text-[10px] text-[var(--text-secondary)]">
                    WholeStageCodegen *(2): BroadcastHashJoin + HashAggregate → Save Parquet
                  </div>
                </div>
              </BlueprintHotspot>
            </div>
          )}

          {/* ================= 2. STAGES TAB & DETAIL ================= */}
          {tab === 'stages' && (
            <div className="space-y-4">
              {/* Sub-view switcher: Stages Overview vs Stage #2 Detail */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
                <div className="flex items-center gap-2 font-mono text-xs font-bold text-indigo-600 dark:text-indigo-300">
                  <span>
                    {stageSubView === 'detail'
                      ? 'Stages / Stage #2 Detail (DAG + 8 Timeline Colors + Percentiles + Tasks)'
                      : 'All Stages Overview (Active / Pending / Completed / Skipped)'}
                  </span>
                </div>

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
                      setSelectedPointId('tl-exec-compute');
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
                  <div className="flex flex-wrap gap-3 font-mono text-[11px]">
                    <span className="rounded bg-sky-500/15 px-2 py-0.5 text-sky-700 dark:text-sky-300 font-bold">
                      Active: {sickMode ? '1' : '0'}
                    </span>
                    <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-emerald-700 dark:text-emerald-300 font-bold">
                      Completed: {sickMode ? '2' : '3'}
                    </span>
                    <span className="rounded bg-amber-500/15 px-2 py-0.5 text-amber-700 dark:text-amber-300 font-bold">
                      Skipped: 1
                    </span>
                    <span className="rounded bg-slate-500/15 px-2 py-0.5 text-[var(--text-muted)] font-bold">
                      Failed: 0
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[620px] border-collapse text-left font-mono text-[11px]">
                      <thead>
                        <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                          <th className="py-1.5 pr-3">Stage Id</th>
                          <th className="py-1.5 pr-3">Pool Name</th>
                          <th className="py-1.5 pr-3">Description</th>
                          <th className="py-1.5 pr-3">Duration</th>
                          <th className="py-1.5 pr-3">Shuffle Read</th>
                          <th className="py-1.5">Shuffle Write</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-subtle)]">
                        <tr>
                          <td className="py-2 pr-3 font-bold">0 (Skipped)</td>
                          <td className="py-2 pr-3">fast_lane</td>
                          <td className="py-2 pr-3">parquet scan orders (reused shuffle)</td>
                          <td className="py-2 pr-3 text-amber-600 dark:text-amber-300">Skipped</td>
                          <td className="py-2 pr-3">0 B</td>
                          <td className="py-2">1.8 GB</td>
                        </tr>
                        <tr
                          onClick={(e) => {
                            e.stopPropagation();
                            setStageSubView('detail');
                            setSelectedPointId('tl-exec-compute');
                          }}
                          className="cursor-pointer hover:bg-indigo-500/10"
                        >
                          <td className="py-2 pr-3 font-bold text-indigo-600 dark:text-indigo-300 underline">
                            2 (Click Detail →)
                          </td>
                          <td className="py-2 pr-3">fast_lane</td>
                          <td className="py-2 pr-3">SortMergeJoin + HashAggregate</td>
                          <td className={`py-2 pr-3 ${sickMode ? 'font-bold text-rose-500' : ''}`}>
                            {sickMode ? '44 min' : '4.2 s'}
                          </td>
                          <td className="py-2 pr-3">{sickMode ? '38.4 GB' : '1.8 GB'}</td>
                          <td className="py-2">420 MB</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </BlueprintHotspot>
              ) : (
                <div className="space-y-4">
                  {/* Stage #2 DAG Visualization Panel (Connected Parent Branches -> WholeStageCodegen) */}
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3.5 space-y-2 font-mono text-[11px]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-indigo-600 dark:text-indigo-300">
                        DAG Visualization — Stage #2 Internal Operator Graph
                      </span>
                      <span className="text-[10px] text-[var(--text-muted)]">
                        Click Light Blue Box, Green Cache Circle, or Dark Blue Codegen Box
                      </span>
                    </div>

                    {/* Top Two Converging Parent Lineage Paths */}
                    <div className="grid gap-3 md:grid-cols-2 items-stretch">
                      <BlueprintHotspot
                        pointId="dag-light-blue-rdd"
                        activeId={selectedPointId}
                        showPins={showPins}
                        onSelect={handleSelectPoint}
                        className="rounded-lg border-2 border-sky-400 bg-sky-50/85 p-2.5 text-center dark:bg-sky-950/30 space-y-1.5"
                      >
                        <div className="font-bold text-sky-700 dark:text-sky-300">
                          Light Blue RDD Scope (Parent Shuffle Read)
                        </div>
                        <div className="rounded bg-white/85 px-2 py-1 text-[10px] dark:bg-slate-900/70">
                          Scan parquet orders
                        </div>
                        <div className="spark-dag-arrow" />
                        <div className="rounded bg-white/85 px-2 py-1 text-[10px] dark:bg-slate-900/70">
                          Exchange → AQEShuffleRead (2000 → 28)
                        </div>
                      </BlueprintHotspot>

                      <BlueprintHotspot
                        pointId="dag-green-cache-dot"
                        activeId={selectedPointId}
                        showPins={showPins}
                        onSelect={handleSelectPoint}
                        className="flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-emerald-500/45 bg-emerald-50/80 p-2.5 text-center dark:bg-emerald-950/25"
                      >
                        <div className="flex items-center gap-2">
                          <span className="h-4 w-4 shrink-0 rounded-full bg-emerald-500 ring-2 ring-emerald-300" />
                          <span className="font-bold text-emerald-700 dark:text-emerald-300">
                            Green Cache Shortcut Node
                          </span>
                        </div>
                        <div className="rounded bg-white/85 px-2.5 py-1 text-[10px] dark:bg-slate-900/70">
                          InMemoryTableScan customers (RAM Hit)
                        </div>
                      </BlueprintHotspot>
                    </div>

                    <div className="spark-dag-merge-top" />
                    <div className="spark-dag-arrow" />

                    {/* Fused Downstream WholeStageCodegen *(2) Container */}
                    <BlueprintHotspot
                      pointId="dag-dark-blue-codegen"
                      activeId={selectedPointId}
                      showPins={showPins}
                      onSelect={handleSelectPoint}
                      className="spark-dag-codegen-box mx-auto max-w-xl text-center space-y-1.5"
                    >
                      <div className="font-bold text-blue-800 dark:text-blue-200">
                        Dark Blue Scope: WholeStageCodegen *(2) (Fused Bytecode Pipeline)
                      </div>
                      <div className="mx-auto max-w-sm rounded border border-blue-400/40 bg-white/90 px-2.5 py-1 text-[10px] text-slate-800 dark:bg-slate-900/80 dark:text-slate-200">
                        Filter → Project → BroadcastHashJoin
                      </div>
                      <div className="spark-dag-arrow" />
                      <div className="mx-auto max-w-sm rounded border border-blue-400/40 bg-white/90 px-2.5 py-1 text-[10px] text-slate-800 dark:bg-slate-900/80 dark:text-slate-200">
                        HashAggregate (sum(amount)) → Write Parquet
                      </div>
                    </BlueprintHotspot>
                  </div>

                  {/* Interactive 8-Color Task Event Timeline Breakdown */}
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                      <span className="font-bold">
                        Task Event Timeline Colors — click any colored slice or legend pill
                      </span>
                      <span className="text-[10px] text-[var(--text-muted)]">
                        Stage #2 · 200 Tasks Completed
                      </span>
                    </div>

                    <div className="flex h-11 w-full overflow-hidden rounded-xl border border-[var(--border-subtle)] p-0.5 bg-[var(--bg-stage)] gap-0.5">
                      {TIMELINE_SEGMENTS.map((seg) => {
                        const pct = sickMode ? seg.pctSick : seg.pctHealthy;
                        const active = selectedPointId === seg.id;
                        return (
                          <button
                            key={seg.id}
                            type="button"
                            onClick={() => handleSelectPoint(seg.id)}
                            style={{ width: `${pct}%`, backgroundColor: seg.color }}
                            title={`${seg.name}: ${pct}%`}
                            className={`flex items-center justify-center rounded-md text-[10px] font-mono font-bold text-white transition hover:brightness-110 ${
                              active ? 'ring-2 ring-cyan-300 ring-offset-1 ring-offset-slate-900' : ''
                            }`}
                          >
                            {pct >= 7 ? `${pct}%` : ''}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {TIMELINE_SEGMENTS.map((seg) => {
                        const pct = sickMode ? seg.pctSick : seg.pctHealthy;
                        const spec = SPARK_UI_POINT_MAP[seg.id];
                        const active = selectedPointId === seg.id;
                        return (
                          <button
                            key={seg.id}
                            type="button"
                            onClick={() => handleSelectPoint(seg.id)}
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 font-mono text-[10px] transition ${
                              active
                                ? 'border-cyan-500 bg-cyan-500/15 font-bold text-[var(--text-primary)]'
                                : 'border-[var(--border-subtle)] bg-[var(--bg-stage)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            {showPins && spec && (
                              <span className="text-[9px] font-bold text-cyan-600 dark:text-cyan-400">
                                {spec.pin}
                              </span>
                            )}
                            <span
                              className="h-2.5 w-2.5 rounded-xs"
                              style={{ backgroundColor: seg.color }}
                            />
                            <span>
                              {seg.name} ({pct}%)
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Summary Metrics Percentile Table */}
                  <div className="overflow-x-auto space-y-2">
                    <BlueprintHotspot
                      pointId="stages-percentiles"
                      activeId={selectedPointId}
                      showPins={showPins}
                      onSelect={handleSelectPoint}
                      className="inline-flex items-center gap-2 px-2 py-1 font-mono text-[11px] font-bold"
                    >
                      <span>Summary Metrics Percentiles (Min → Median → Max Skew Detector)</span>
                    </BlueprintHotspot>

                    <table className="w-full min-w-[600px] border-collapse text-left font-mono text-[11px]">
                      <thead>
                        <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                          <th className="py-1.5 pr-3">Metric</th>
                          <th className="py-1.5 pr-3">Min</th>
                          <th className="py-1.5 pr-3">25th</th>
                          <th className="py-1.5 pr-3">Median</th>
                          <th className="py-1.5 pr-3">75th</th>
                          <th className="py-1.5">Max</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-subtle)]">
                        <tr
                          onClick={() => handleSelectPoint('stages-percentiles')}
                          className="cursor-pointer hover:bg-cyan-500/10"
                        >
                          <td className="py-2 pr-3 font-medium">Duration</td>
                          <td className="py-2 pr-3">1.2 s</td>
                          <td className="py-2 pr-3">1.9 s</td>
                          <td className="py-2 pr-3 font-bold text-indigo-600 dark:text-indigo-300">
                            2.4 s
                          </td>
                          <td className="py-2 pr-3">3.1 s</td>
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
                          className="cursor-pointer hover:bg-cyan-500/10"
                        >
                          <td className="py-2 pr-3 font-medium">GC Time</td>
                          <td className="py-2 pr-3">0 ms</td>
                          <td className="py-2 pr-3">20 ms</td>
                          <td className="py-2 pr-3">45 ms</td>
                          <td className="py-2 pr-3">80 ms</td>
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
                          className={`cursor-pointer hover:bg-cyan-500/10 ${
                            selectedPointId === 'stages-spill-metrics' ? 'bg-cyan-500/10' : ''
                          }`}
                        >
                          <td className="py-2 pr-3 font-medium flex items-center gap-1.5">
                            {(showPins || selectedPointId === 'stages-spill-metrics') && (
                              <span className="ui-bp-badge">
                                {SPARK_UI_POINT_MAP['stages-spill-metrics']?.pin}
                              </span>
                            )}
                            <span>Spill (Memory / Disk)</span>
                          </td>
                          <td className="py-2 pr-3">0 B</td>
                          <td className="py-2 pr-3">0 B</td>
                          <td className="py-2 pr-3">0 B</td>
                          <td className="py-2 pr-3">0 B</td>
                          <td
                            className={`py-2 font-bold ${
                              sickMode
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-emerald-600 dark:text-emerald-400'
                            }`}
                          >
                            {sickMode ? '72 GB Mem / 29 GB Disk' : '0 B / 0 B'}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {/* Tasks Table Sample (Attempt + Locality Level) */}
                  <BlueprintHotspot
                    pointId="stages-tasks-table"
                    activeId={selectedPointId}
                    showPins={showPins}
                    onSelect={handleSelectPoint}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3 space-y-2"
                  >
                    <div className="font-mono text-[11px] font-bold">
                      Tasks Table Sample (Attempts · Status · Locality Level)
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[580px] border-collapse text-left font-mono text-[10.5px]">
                        <thead>
                          <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                            <th className="py-1 pr-2">Index</th>
                            <th className="py-1 pr-2">Attempt</th>
                            <th className="py-1 pr-2">Status</th>
                            <th className="py-1 pr-2">Locality Level</th>
                            <th className="py-1 pr-2">Executor</th>
                            <th className="py-1">Duration</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--border-subtle)]">
                          <tr>
                            <td className="py-1.5 pr-2">47</td>
                            <td className="py-1.5 pr-2">0</td>
                            <td className="py-1.5 pr-2 text-emerald-600 dark:text-emerald-400 font-bold">
                              SUCCESS
                            </td>
                            <td className="py-1.5 pr-2 text-indigo-600 dark:text-indigo-300">
                              PROCESS_LOCAL
                            </td>
                            <td className="py-1.5 pr-2">1</td>
                            <td className="py-1.5">2.1 s</td>
                          </tr>
                          {sickMode ? (
                            <tr className="bg-rose-500/10">
                              <td className="py-1.5 pr-2 font-bold">187</td>
                              <td className="py-1.5 pr-2 font-bold text-rose-500">1 (Retry)</td>
                              <td className="py-1.5 pr-2 font-bold text-rose-500">
                                KILLED / RUNNING
                              </td>
                              <td className="py-1.5 pr-2">ANY</td>
                              <td className="py-1.5 pr-2">2</td>
                              <td className="py-1.5 font-bold text-rose-500">44 min (Skew!)</td>
                            </tr>
                          ) : (
                            <tr>
                              <td className="py-1.5 pr-2">187</td>
                              <td className="py-1.5 pr-2">0</td>
                              <td className="py-1.5 pr-2 text-emerald-600 dark:text-emerald-400 font-bold">
                                SUCCESS
                              </td>
                              <td className="py-1.5 pr-2">NODE_LOCAL</td>
                              <td className="py-1.5 pr-2">2</td>
                              <td className="py-1.5">3.9 s</td>
                            </tr>
                          )}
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
              <div className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-300">
                Storage Tab — Cached RDDs &amp; InMemoryTableScan Partition Telemetry
              </div>
              <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4 font-mono text-[11px]">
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
                      sickMode
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-emerald-600 dark:text-emerald-400'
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
                    Size in Memory / Size on Disk
                  </div>
                  <div className="font-bold">8.4 GB RAM</div>
                  <div className={sickMode ? 'font-bold text-amber-500' : 'text-[var(--text-muted)]'}>
                    {sickMode ? '3.1 GB Evicted to NVMe SSD!' : '0 B on Disk'}
                  </div>
                </BlueprintHotspot>
              </div>
            </div>
          )}

          {/* ================= 4. ENVIRONMENT TAB ================= */}
          {tab === 'environment' && (
            <div className="grid gap-3 md:grid-cols-2 font-mono text-[11px]">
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
                <div>Java Version: 17.0.12 (Eclipse Temurin)</div>
                <div>Scala Version: 2.13.14</div>
                <div>Python Version: 3.11.9</div>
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
                <div>spark.sql.adaptive.enabled = true</div>
                <div>spark.sql.shuffle.partitions = 2000</div>
                <div>spark.executor.memory = 20g · cores = 4</div>
              </BlueprintHotspot>

              <BlueprintHotspot
                pointId="env-hadoop-sys"
                activeId={selectedPointId}
                showPins={showPins}
                onSelect={handleSelectPoint}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3 space-y-1"
              >
                <div className="font-bold text-amber-600 dark:text-amber-300">
                  Hadoop &amp; JVM System Properties
                </div>
                <div>-XX:+UseG1GC -XX:InitiatingHeapOccupancyPercent=35</div>
                <div>fs.s3a.connection.maximum = 200</div>
              </BlueprintHotspot>

              <BlueprintHotspot
                pointId="env-classpath"
                activeId={selectedPointId}
                showPins={showPins}
                onSelect={handleSelectPoint}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3 space-y-1"
              >
                <div className="font-bold text-emerald-700 dark:text-emerald-300">
                  Classpath Entries (JAR Audit)
                </div>
                <div>delta-spark_2.13-3.2.0.jar (User Added)</div>
                <div>hadoop-aws-3.3.4.jar (System Classpath)</div>
              </BlueprintHotspot>
            </div>
          )}

          {/* ================= 5. EXECUTORS TAB ================= */}
          {tab === 'executors' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-300">
                  Executors Tab — Hardware, Memory Pools, GC Red Thresholds &amp; Thread Dumps
                </div>
                <BlueprintHotspot
                  pointId="exec-thread-dump"
                  activeId={selectedPointId}
                  showPins={showPins}
                  onSelect={(id) => {
                    handleSelectPoint(id);
                    setShowThreadDump((v) => !v);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-50 px-2.5 py-1 font-mono text-[10px] font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300"
                >
                  <span>{showThreadDump ? 'Hide Thread Dump' : 'Inspect Executor #2 Thread Dump'}</span>
                </BlueprintHotspot>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[660px] border-collapse text-left font-mono text-[11px]">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                      <th className="py-2 pr-3">Exec ID</th>
                      <th className="py-2 pr-3">Status</th>
                      <th className="py-2 pr-3">Storage / Peak Exec Mem</th>
                      <th className="py-2 pr-3">Cores</th>
                      <th className="py-2 pr-3">Tasks (Fail)</th>
                      <th className="py-2">Task Time (GC Time)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    <tr>
                      <td className="py-2 pr-3">
                        <BlueprintHotspot
                          pointId="exec-driver-row"
                          activeId={selectedPointId}
                          showPins={showPins}
                          onSelect={handleSelectPoint}
                          className="inline-flex items-center gap-1.5 px-1.5 py-0.5 font-bold text-orange-600 dark:text-orange-300"
                        >
                          <span>driver</span>
                        </BlueprintHotspot>
                      </td>
                      <td className="py-2 pr-3 text-emerald-600 dark:text-emerald-400">Active</td>
                      <td className="py-2 pr-3">0 B / 612 MB</td>
                      <td className="py-2 pr-3">0</td>
                      <td className="py-2 pr-3">0</td>
                      <td className="py-2">0 ms</td>
                    </tr>
                    <tr>
                      <td className="py-2 pr-3 font-bold text-indigo-600 dark:text-indigo-300">1</td>
                      <td className="py-2 pr-3 text-emerald-600 dark:text-emerald-400">Active</td>
                      <td className="py-2 pr-3">
                        <BlueprintHotspot
                          pointId="exec-memory-pool"
                          activeId={selectedPointId}
                          showPins={showPins}
                          onSelect={handleSelectPoint}
                          className="inline-flex items-center gap-1.5 px-1.5 py-0.5"
                        >
                          <span>4.2 GB Storage / 3.8 GB Peak</span>
                        </BlueprintHotspot>
                      </td>
                      <td className="py-2 pr-3">4</td>
                      <td className="py-2 pr-3">500 (0)</td>
                      <td className="py-2">42m (1.1m)</td>
                    </tr>
                    <tr className={sickMode ? 'bg-rose-500/10' : ''}>
                      <td className="py-2 pr-3 font-bold text-indigo-600 dark:text-indigo-300">2</td>
                      <td className="py-2 pr-3">
                        <BlueprintHotspot
                          pointId="exec-status-dead"
                          activeId={selectedPointId}
                          showPins={showPins}
                          onSelect={handleSelectPoint}
                          className={`inline-flex items-center gap-1.5 px-1.5 py-0.5 font-bold ${
                            sickMode
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          <span>{sickMode ? 'DEAD (Exit 137!)' : 'Active'}</span>
                        </BlueprintHotspot>
                      </td>
                      <td className="py-2 pr-3">
                        {sickMode ? '11.4 GB / 11.4 GB (MAX!)' : '4.1 GB / 3.9 GB Peak'}
                      </td>
                      <td className="py-2 pr-3">4</td>
                      <td className="py-2 pr-3">{sickMode ? '124 (4 failed)' : '500 (0)'}</td>
                      <td className="py-2">
                        <BlueprintHotspot
                          pointId="exec-gc-red"
                          activeId={selectedPointId}
                          showPins={showPins}
                          onSelect={handleSelectPoint}
                          className={`inline-flex items-center gap-1.5 px-1.5 py-0.5 font-bold ${
                            sickMode ? 'bg-rose-500/20 text-rose-600 dark:text-rose-300' : ''
                          }`}
                        >
                          <span>{sickMode ? '44m (12.4m GC!)' : '41m (1.2m)'}</span>
                        </BlueprintHotspot>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {showThreadDump && (
                <pre className="bp-reveal overflow-x-auto rounded-lg border border-slate-700 bg-[var(--bg-code)] p-3 font-mono text-[10.5px] text-amber-200">
{`"Executor task launch worker for task 187.0 in stage 2.0" #94 daemon prio=5
  at org.apache.spark.util.collection.unsafe.sort.UnsafeExternalSorter.spill(UnsafeExternalSorter.java:244)
  at org.apache.spark.sql.execution.UnsafeExternalRowSorter.sort(UnsafeExternalRowSorter.java:218)
  -> Forensics: Task 187 is actively spilling skewed partition rows to local NVMe SSD!`}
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
                <div>
                  <span className="font-bold text-indigo-600 dark:text-indigo-300">SQL #4:</span>{' '}
                  save at orders_etl.py:68
                </div>
                <div className="text-[10px]">
                  Succeeded Jobs: <strong className="text-indigo-600 dark:text-indigo-300">0, 1</strong>
                </div>
              </BlueprintHotspot>

              {/* Connected Two-Branch Spark SQL Physical Operator DAG */}
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3.5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-indigo-600 dark:text-indigo-300">
                    SQL Execution Graph DAG (Left Fact Branch + Right Broadcast Branch → Join)
                  </span>
                  <span className="text-[10px] text-[var(--text-muted)]">
                    Live accumulator numbers along DAG edges
                  </span>
                </div>

                <div className="grid gap-3 md:grid-cols-2 items-start">
                  {/* Left Fact Branch: Scan parquet -> Filter -> Exchange AQE */}
                  <div className="space-y-1">
                    <BlueprintHotspot
                      pointId="sql-filescan-pruning"
                      activeId={selectedPointId}
                      showPins={showPins}
                      onSelect={handleSelectPoint}
                      className="rounded-xl border border-amber-500/40 bg-amber-50/75 p-3 dark:bg-amber-500/10"
                    >
                      <div className="font-bold text-amber-700 dark:text-amber-300">
                        Scan parquet orders
                      </div>
                      <div className="mt-1">files read: 312 · output: 42,100,000 rows</div>
                      <div className="text-emerald-700 dark:text-emerald-300">
                        files pruned: 4,188 (93%!)
                      </div>
                    </BlueprintHotspot>

                    <div className="text-center text-[9.5px] text-indigo-600 dark:text-indigo-300 font-bold">
                      42.1M rows
                    </div>
                    <div className="spark-dag-arrow" />

                    <BlueprintHotspot
                      pointId="sql-exchange-aqe"
                      activeId={selectedPointId}
                      showPins={showPins}
                      onSelect={handleSelectPoint}
                      className="rounded-xl border border-violet-500/40 bg-violet-50/75 p-3 dark:bg-violet-500/10"
                    >
                      <div className="font-bold text-violet-700 dark:text-violet-300">
                        Filter *(1) → Exchange + AQEShuffleRead
                      </div>
                      <div className="mt-1">shuffle written: 1.8 GB · write time: 4.2 s</div>
                      <div className="text-indigo-600 dark:text-indigo-300 font-bold">
                        AQE Coalesced: 2000 → 28 partitions
                      </div>
                    </BlueprintHotspot>
                  </div>

                  {/* Right Lookup Branch: Scan delta -> BroadcastExchange */}
                  <div className="space-y-1">
                    <div className="rounded-xl border border-sky-500/35 bg-sky-50/75 p-3 dark:bg-sky-500/10">
                      <div className="font-bold text-sky-700 dark:text-sky-300">
                        Scan delta customers
                      </div>
                      <div className="mt-1">output rows: 48,000 rows</div>
                      <div className="text-[10px] text-[var(--text-muted)]">
                        Small lookup table selected by AQE
                      </div>
                    </div>

                    <div className="text-center text-[9.5px] text-indigo-600 dark:text-indigo-300 font-bold">
                      4.8 MB hash input
                    </div>
                    <div className="spark-dag-arrow" />

                    <div className="rounded-xl border border-sky-500/35 bg-sky-50/75 p-3 dark:bg-sky-500/10">
                      <div className="font-bold text-sky-700 dark:text-sky-300">
                        BroadcastExchange (BuildRight)
                      </div>
                      <div className="mt-1">data size: 4.8 MB · build time: 180 ms</div>
                      <div className="text-[10px] text-[var(--text-muted)]">
                        Sent to all Executors via Netty RPC
                      </div>
                    </div>
                  </div>
                </div>

                <div className="spark-dag-merge-top" />
                <div className="spark-dag-arrow" />

                <BlueprintHotspot
                  pointId="sql-join-codegen"
                  activeId={selectedPointId}
                  showPins={showPins}
                  onSelect={handleSelectPoint}
                  className="mx-auto max-w-lg rounded-xl border border-emerald-500/45 bg-emerald-50/80 p-3 text-center dark:bg-emerald-500/10"
                >
                  <div className="font-bold text-emerald-700 dark:text-emerald-300">
                    WholeStageCodegen *(2): BroadcastHashJoin → HashAggregate
                  </div>
                  <div className="mt-1">
                    output rows: 18,450,000 · hash size: 4.8 MB · isFinalPlan=true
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
                  <span className="text-[10px]">
                    {showSqlDetails ? 'Click to toggle' : 'Collapsed'}
                  </span>
                </div>
                {showSqlDetails && (
                  <pre className="overflow-x-auto rounded-lg bg-[var(--bg-code)] p-2.5 text-[10px] text-cyan-200">
{`== Physical Plan ==
AdaptiveSparkPlan isFinalPlan=true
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
            <div className="grid gap-3 md:grid-cols-3 font-mono text-[11px]">
              <BlueprintHotspot
                pointId="stream-input-process"
                activeId={selectedPointId}
                showPins={showPins}
                onSelect={handleSelectPoint}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3 space-y-2"
              >
                <div className="font-bold text-indigo-600 dark:text-indigo-300">
                  Input Rate vs Process Rate
                </div>
                <div className="space-y-1.5">
                  <div>
                    <div className="flex justify-between text-[10px]">
                      <span>Input Rate</span>
                      <span>45,000 rows/s</span>
                    </div>
                    <div className="h-2 rounded bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div className="h-full w-[68%] bg-indigo-500" />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-[10px]">
                      <span>Process Rate</span>
                      <span className={sickMode ? 'text-rose-500 font-bold' : 'text-emerald-500 font-bold'}>
                        {sickMode ? '22,000 rows/s (BACKLOG!)' : '62,000 rows/s'}
                      </span>
                    </div>
                    <div className="h-2 rounded bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={sickMode ? 'h-full w-[34%] bg-rose-500' : 'h-full w-[94%] bg-emerald-500'}
                      />
                    </div>
                  </div>
                </div>
              </BlueprintHotspot>

              <BlueprintHotspot
                pointId="stream-batch-duration"
                activeId={selectedPointId}
                showPins={showPins}
                onSelect={handleSelectPoint}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3 space-y-2"
              >
                <div className="font-bold text-indigo-600 dark:text-indigo-300">
                  Batch &amp; Operation Duration
                </div>
                <div className={`text-base font-bold ${sickMode ? 'text-rose-500' : ''}`}>
                  {sickMode ? '61.4 s (> 30s trigger!)' : '18.2 s (Trigger 30s)'}
                </div>
                <div className="flex h-3 w-full overflow-hidden rounded">
                  <div className="w-[10%] bg-sky-500" title="getOffset" />
                  <div className="w-[25%] bg-amber-500" title="walCommit" />
                  <div className="w-[55%] bg-emerald-500" title="addBatch" />
                  <div className="w-[10%] bg-violet-500" title="commitOffsets" />
                </div>
                <div className="text-[9.5px] text-[var(--text-muted)]">
                  getOffset · walCommit · addBatch · commitOffsets
                </div>
              </BlueprintHotspot>

              <BlueprintHotspot
                pointId="stream-rocksdb-state"
                activeId={selectedPointId}
                showPins={showPins}
                onSelect={handleSelectPoint}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3 space-y-1.5"
              >
                <div className="font-bold text-indigo-600 dark:text-indigo-300">
                  State Store (RocksDB)
                </div>
                <div
                  className={`text-base font-bold ${
                    sickMode ? 'text-amber-500' : 'text-emerald-600 dark:text-emerald-300'
                  }`}
                >
                  {sickMode ? '148M Rows (OOM Leak!)' : '4.2M Rows (Bounded)'}
                </div>
                <div className="text-[10px] text-[var(--text-muted)]">
                  {sickMode
                    ? 'Missing .withWatermark() eviction!'
                    : 'Watermark evicting expired windows cleanly'}
                </div>
              </BlueprintHotspot>
            </div>
          )}

          {/* ================= 8. HISTORY & REST TAB ================= */}
          {tab === 'history' && (
            <div className="grid gap-3 md:grid-cols-3 font-mono text-[11px]">
              <BlueprintHotspot
                pointId="hist-server-18080"
                activeId={selectedPointId}
                showPins={showPins}
                onSelect={handleSelectPoint}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3 space-y-1.5"
              >
                <div className="font-bold text-emerald-700 dark:text-emerald-300">
                  Spark History Server (:18080)
                </div>
                <div>Replays compressed `zstd` rolling logs from `spark.eventLog.dir`.</div>
                <div className="text-[10px] text-[var(--text-muted)]">
                  Survives Driver exit &amp; 3 AM crashes!
                </div>
              </BlueprintHotspot>

              <BlueprintHotspot
                pointId="hist-listener-drop"
                activeId={selectedPointId}
                showPins={showPins}
                onSelect={handleSelectPoint}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3 space-y-1.5"
              >
                <div className="font-bold text-amber-600 dark:text-amber-300">
                  LiveListenerBus &amp; Retained Caps
                </div>
                <div>Default keeps 1000 jobs, 1000 stages, 100k tasks in UI store.</div>
                <div className="text-[10px] text-[var(--text-muted)]">
                  Protects Driver heap via bounded AsyncEventQueue!
                </div>
              </BlueprintHotspot>

              <BlueprintHotspot
                pointId="hist-rest-api"
                activeId={selectedPointId}
                showPins={showPins}
                onSelect={handleSelectPoint}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3 space-y-1.5"
              >
                <div className="font-bold text-indigo-600 dark:text-indigo-300">
                  REST JSON (/api/v1) · Connect · Thrift
                </div>
                <div>Every UI screen exposes `/api/v1/applications` JSON endpoints.</div>
                <div className="text-[10px] text-[var(--text-muted)]">
                  Plus optional Spark Connect &amp; JDBC/ODBC tabs!
                </div>
              </BlueprintHotspot>
            </div>
          )}
        </div>
      </div>

      {/* Live Engineering Blueprint Schematic Panel for the Clicked UI Point */}
      <BlueprintConnectionPanel
        spec={activeSpec}
        sickMode={sickMode}
        onJumpTab={handleJumpConnection}
      />

      {/* Footer Status Callout */}
      {sickMode ? (
        <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-700 dark:text-rose-300">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>
            <strong>Incident Mode Active:</strong> Click glowing red/amber cells across{' '}
            <em>Jobs</em>, <em>Stages</em>, <em>Executors</em>, <em>Storage</em>, and{' '}
            <em>Streaming</em> to trace each root-cause connection wire above.
          </span>
        </div>
      ) : (
        <div className="flex items-center gap-2 rounded-xl border border-indigo-500/20 bg-indigo-50/70 px-4 py-2.5 text-xs text-[var(--text-secondary)] dark:bg-indigo-500/10">
          <Info className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
          <span>
            Toggle <strong>Incident Mode</strong> or click <strong>Complete Map ({SPARK_UI_POINTS.length})</strong> above to jump across every single button, color, metric, and diagram in Apache Spark UI.
          </span>
        </div>
      )}
    </div>
  );
};

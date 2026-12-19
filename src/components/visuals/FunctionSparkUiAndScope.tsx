import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Cpu,
  Database,
  GitBranch,
  HardDrive,
  Layers,
  Lock,
  Network,
  Server,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import '../simulators/sparkUiBlueprint.css';
import type { LineStageTag, MemoryTelemetrySnapshot } from '../../types/functionsLab';
import { RichInlineText } from '../RichInlineText';

export interface SparkUiEmulatorInput {
  functionName: string;
  activeLineCode: string;
  stageTag: LineStageTag;
  dagKind: 'narrow' | 'shuffle' | 'window' | 'explode' | 'distinct' | 'broadcast' | 'python' | 'expand' | 'lazy';
  sparkUiAppearanceWhy: string;
  dagReadingGuide: string;
  sampleOutput?: string;
  memory: MemoryTelemetrySnapshot;
}

const SparkMiniLogo: React.FC = () => (
  <svg viewBox="0 0 110 42" className="h-6 w-auto shrink-0" aria-label="Apache Spark Logo">
    <text x="6" y="10" fill="#777777" fontSize="7.5" fontWeight="600" fontFamily="Arial, sans-serif">
      APACHE
    </text>
    <text x="6" y="33" fill="#212529" fontSize="24" fontWeight="700" fontFamily="Arial, sans-serif">
      Spark
    </text>
    <polygon
      points="88,4 92,13 102,11 94,18 99,27 90,22 83,29 85,20 77,15 86,14"
      fill="#e25a1c"
    />
  </svg>
);

export const RealSparkUiFunctionEmulator: React.FC<SparkUiEmulatorInput> = ({
  functionName,
  activeLineCode,
  stageTag,
  dagKind,
  sparkUiAppearanceWhy,
  dagReadingGuide,
  memory,
}) => {
  const [uiTab, setUiTab] = useState<'jobs' | 'stages' | 'executors' | 'sql'>('jobs');

  const isLazy =
    dagKind === 'lazy' ||
    stageTag === 'DRIVER PLAN' ||
    stageTag === 'PY4J RPC' ||
    stageTag === 'CATALYST RULE';

  const hasShuffle =
    !isLazy &&
    (dagKind === 'shuffle' ||
      dagKind === 'window' ||
      dagKind === 'distinct' ||
      dagKind === 'expand' ||
      memory.networkShufflePct >= 20);

  const isRed = stageTag === 'HEAP DANGER' || memory.diskSpillRisk === 'HIGH / SPILL';
  const isPython = dagKind === 'python' || stageTag === 'PYTHON WORKER' || memory.pythonOverheadPct >= 30;
  const isBroadcast = dagKind === 'broadcast';

  const shortFn = functionName.split('(')[0].slice(0, 32);

  return (
    <div className="min-w-0 space-y-3">
      {/* Authentic Light-Chrome Apache Spark Web UI Window */}
      <div className="real-spark-window min-w-0 max-w-full overflow-hidden">
        {/* Spark Navbar (#f8f9fa) */}
        <div className="real-spark-navbar px-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center">
            <div className="mr-3 py-1">
              <SparkMiniLogo />
            </div>
            {(
              [
                ['jobs', 'Jobs'],
                ['stages', 'Stages'],
                ['executors', 'Executors'],
                ['sql', 'SQL / DataFrame'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setUiTab(id)}
                className={`real-spark-nav-tab cursor-pointer ${
                  uiTab === id ? 'real-spark-nav-tab-active' : ''
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="py-1 text-[11.5px] text-[#495057]">
            <strong className="text-[#212529]">FunctionTrace_App</strong> application UI
          </div>
        </div>

        {/* White Spark Web UI Viewport */}
        <div className="min-w-0 bg-white p-4 text-[12.5px] text-[#212529] space-y-3">
          {uiTab === 'jobs' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-[18px] font-bold text-[#212529]">Spark Jobs</h4>
                <span
                  className={`rounded px-2 py-0.5 font-mono text-[10.5px] font-bold ${
                    isLazy
                      ? 'bg-[#fff3cd] text-[#664d03] border border-[#ffecb5]'
                      : isRed
                        ? 'bg-[#f8d7da] text-[#842029] border border-[#f5c2c7]'
                        : 'bg-[#d1e7dd] text-[#0f5132] border border-[#badbcc]'
                  }`}
                >
                  {isLazy
                    ? '0 JOBS TRIGGERED YET (LAZY PLAN)'
                    : isRed
                      ? 'ACTIVE BOTTLENECK / SKEW / SPILL'
                      : hasShuffle
                        ? '2 STAGES · SHUFFLE EXCHANGE'
                        : '1 STAGE · NARROW PIPELINED'}
                </span>
              </div>

              <ul className="space-y-0.5 text-[12px]">
                <li>
                  <strong>Scheduling Mode:</strong> FAIR
                </li>
                <li>
                  <span className="real-spark-link font-bold">Completed Jobs:</span>{' '}
                  {isLazy ? '0 (Waiting for Action like .show() / .write())' : hasShuffle ? '1' : '1'}
                </li>
              </ul>

              {isLazy ? (
                <div className="rounded border border-dashed border-[#adb5bd] bg-[#f8f9fa] p-4 text-center space-y-1.5">
                  <div className="font-bold text-[#495057]">
                    No Jobs Submitted Yet for: <code className="text-[#0088cc]">{activeLineCode}</code>
                  </div>
                  <p className="text-[11.5px] text-[#6c757d]">
                    Because this line is a <strong>lazy transformation / planning step</strong>, Spark UI stays empty until an Action (.show(), .count(), .write(), .collect()) triggers Job scheduling!
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="real-spark-table min-w-[500px]">
                    <thead>
                      <tr>
                        <th>Job Id ▾</th>
                        <th>Description</th>
                        <th>Duration</th>
                        <th>Stages: Succeeded/Total</th>
                        <th>Tasks (for all stages)</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td>{hasShuffle ? 1 : 0}</td>
                        <td>
                          <div className="font-semibold">{shortFn} pipeline</div>
                          <div className="real-spark-link text-[11px] font-mono">
                            {activeLineCode.slice(0, 56)}
                          </div>
                        </td>
                        <td className={isRed ? 'font-bold text-[#c9302c]' : ''}>
                          {isRed ? '38 min (SKEW!)' : hasShuffle ? '4.8 s' : '0.4 s'}
                        </td>
                        <td>{isBroadcast ? '2/2 (Broadcast + Join)' : hasShuffle ? '2/2' : '1/1'}</td>
                        <td>
                          <div className="real-spark-progress">
                            {isRed ? (
                              <>
                                <div className="real-spark-progress-blue" style={{ width: '88%' }}>
                                  199/200
                                </div>
                                <div className="real-spark-progress-red" style={{ width: '12%' }}>
                                  1
                                </div>
                              </>
                            ) : (
                              <div className="real-spark-progress-blue" style={{ width: '100%' }}>
                                {hasShuffle ? '400/400' : '200/200'}
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {uiTab === 'stages' && (
            <div className="space-y-3">
              <h4 className="text-[18px] font-bold text-[#212529]">
                {isLazy ? 'Stages (Empty Until Action)' : 'Stages for Active Job'}
              </h4>
              {isLazy ? (
                <div className="rounded border border-dashed border-[#adb5bd] bg-[#f8f9fa] p-4 text-center text-[11.5px] text-[#6c757d]">
                  Zero active Stages. DAGScheduler cuts Stage boundaries only when an Action compiles the Physical Plan.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="real-spark-table min-w-[520px]">
                    <thead>
                      <tr>
                        <th>Stage Id</th>
                        <th>Description</th>
                        <th>Tasks</th>
                        <th>Shuffle Read</th>
                        <th>Shuffle Write</th>
                        <th>Spill (Mem / Disk)</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className="real-spark-link font-bold">0</td>
                        <td>
                          {hasShuffle
                            ? `Stage 0 Map (${shortFn} pre-shuffle)`
                            : `Map-only WholeStageCodegen *(1)`}
                        </td>
                        <td>
                          <div className="real-spark-progress">
                            <div className="real-spark-progress-blue w-full">200/200</div>
                          </div>
                        </td>
                        <td>0 B</td>
                        <td className={hasShuffle ? 'font-bold text-[#0088cc]' : ''}>
                          {hasShuffle ? `${memory.networkShufflePct * 40} MB` : '0 B'}
                        </td>
                        <td>0 B / 0 B</td>
                      </tr>
                      {hasShuffle && (
                        <tr>
                          <td className="real-spark-link font-bold">1</td>
                          <td>Stage 1 Reduce ({dagKind === 'window' ? 'Sort + WindowExec' : 'Merge Final'})</td>
                          <td>
                            <div className="real-spark-progress">
                              {isRed ? (
                                <>
                                  <div className="real-spark-progress-blue" style={{ width: '90%' }}>
                                    199/200
                                  </div>
                                  <div className="real-spark-progress-red" style={{ width: '10%' }}>
                                    1
                                  </div>
                                </>
                              ) : (
                                <div className="real-spark-progress-blue w-full">200/200</div>
                              )}
                            </div>
                          </td>
                          <td className="font-bold text-[#0088cc]">
                            {memory.networkShufflePct * 40} MB
                          </td>
                          <td>0 B</td>
                          <td className={isRed ? 'font-bold text-[#c9302c]' : ''}>
                            {isRed ? '48 GB / 14 GB Spill!' : '0 B / 0 B'}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {uiTab === 'executors' && (
            <div className="space-y-3">
              <h4 className="text-[18px] font-bold text-[#212529]">Executors</h4>
              <div className="overflow-x-auto">
                <table className="real-spark-table min-w-[500px]">
                  <thead>
                    <tr>
                      <th>Executor ID</th>
                      <th>Status</th>
                      <th>Storage / Exec Mem</th>
                      <th>Task Time (GC Time)</th>
                      <th>Python Worker Overhead</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="font-bold">driver</td>
                      <td className="text-[#2e7d32] font-semibold">Active</td>
                      <td>Driver Heap: {memory.driverHeapPct}% used</td>
                      <td>Planning / Collect</td>
                      <td>Py4J Client Proxy</td>
                    </tr>
                    <tr className={isRed ? '!bg-[#fdf2f2]' : ''}>
                      <td className="font-bold">1</td>
                      <td className={isRed ? 'font-bold text-[#c9302c]' : 'font-semibold text-[#2e7d32]'}>
                        {isRed ? 'HIGH PRESSURE' : 'Active'}
                      </td>
                      <td>
                        JVM {memory.executorJvmHeapPct}% · Tungsten {memory.tungstenOffHeapPct}%
                      </td>
                      <td className={isRed ? 'font-bold text-[#c9302c]' : ''}>
                        GC: {memory.gcPressure}
                      </td>
                      <td>
                        {isPython ? (
                          <span className="font-bold text-[#b45309]">
                            Active python3 ({memory.pythonOverheadPct}%)
                          </span>
                        ) : (
                          '0 MB (Pure JVM)'
                        )}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {uiTab === 'sql' && (
            <div className="space-y-3">
              <h4 className="text-[18px] font-bold text-[#212529]">
                SQL / DataFrame — Physical DAG View
              </h4>

              <div className="rounded border border-[#dee2e6] bg-[#f8f9fa] p-3 font-mono text-[11px] space-y-1.5">
                {isLazy ? (
                  <div className="rounded border border-dashed border-[#6c757d] bg-white p-3 text-center text-[#495057]">
                    <strong>Unmaterialized LogicalPlan in Driver:</strong> Catalyst rewrites rules in RAM, waiting for an Action before drawing physical execution metrics.
                  </div>
                ) : (
                  <div className="mx-auto max-w-md space-y-1 text-center">
                    <div className="rounded border border-[#84c5e8] bg-[#e3f3fc] p-2 text-[#0f293a]">
                      <div className="font-bold">FileScan parquet / InMemoryScan</div>
                      <div className="text-[10px]">Vectorized Off-Heap ColumnarBatch</div>
                    </div>
                    <div className="spark-dag-arrow" />

                    {hasShuffle && (
                      <>
                        <div className="rounded border border-[#c5b3e6] bg-[#f3effc] p-2 text-[#3b1c6d]">
                          <div className="font-bold">
                            Exchange {dagKind === 'window' ? 'hashpartitioning(partitionBy)' : 'hashpartitioning'}
                          </div>
                          <div className="text-[10px]">Network Stage Boundary ({memory.networkShufflePct}% net load)</div>
                        </div>
                        <div className="spark-dag-arrow" />
                      </>
                    )}

                    {dagKind === 'window' ? (
                      <>
                        <div className="rounded border border-[#84c5e8] bg-[#e3f3fc] p-2 text-[#0f293a]">
                          <div className="font-bold">Sort [partition ASC, orderBy ASC]</div>
                          <div className="text-[10px]">UnsafeExternalRowSorter</div>
                        </div>
                        <div className="spark-dag-arrow" />
                        <div className="rounded border border-[#f5c2c7] bg-[#fff5f5] p-2 text-[#842029]">
                          <div className="font-bold">WindowExec ({shortFn})</div>
                        </div>
                      </>
                    ) : isPython ? (
                      <div className="rounded border border-[#f59e0b] bg-[#fffbeb] p-2 text-[#92400e]">
                        <div className="font-bold">ArrowEvalPython / BatchEvalPython ({shortFn})</div>
                        <div className="text-[10px]">WholeStageCodegen Breaks — Crosses Socket to python3!</div>
                      </div>
                    ) : dagKind === 'explode' ? (
                      <div className="rounded border border-[#3cb4e5] bg-[#dff3fc] p-2 text-[#0c5460]">
                        <div className="font-bold">Generate explode(...)</div>
                        <div className="text-[10px]">1-to-N Child Row Expansion per Executor Task</div>
                      </div>
                    ) : (
                      <div className="spark-dag-codegen-box">
                        <div className="font-bold text-[#1d4ed8]">
                          WholeStageCodegen *{hasShuffle ? '(2)' : '(1)'} · {shortFn}
                        </div>
                        <div className="text-[10px] mt-0.5">
                          {hasShuffle ? 'Final HashAggregate → Sink' : 'Filter + Project (UnsafeRow loop)'}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Real Spark Footer */}
        <div className="real-spark-footer px-4 py-1.5 flex flex-wrap justify-between gap-2">
          <span>3.5.3 · 5.0.0-SNAPSHOT</span>
          <span>Live Function Emulator</span>
          <span>Active Stage: {stageTag}</span>
        </div>
      </div>

      {/* Explicit Explainers: Why Spark UI Appears Like This + What DAG Shows */}
      <div className="grid gap-3 md:grid-cols-2">
        <div className="elevated-card rounded-xl border border-[var(--border-subtle)] p-3.5 space-y-1">
          <div className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">
            <Layers className="h-3.5 w-3.5" />
            Why Spark UI Appears Like This
          </div>
          <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
            <RichInlineText text={sparkUiAppearanceWhy} />
          </p>
        </div>

        <div className="elevated-card rounded-xl border border-[var(--border-subtle)] p-3.5 space-y-1">
          <div className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            <GitBranch className="h-3.5 w-3.5" />
            What the DAG Emulator Is Showing
          </div>
          <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
            <RichInlineText text={dagReadingGuide} />
          </p>
        </div>
      </div>
    </div>
  );
};

export const SparkSessionCallScopeVisualizer: React.FC<{
  stageTag: LineStageTag;
  callBoundarySummary: string;
  sparkSessionScopeNote: string;
}> = ({ stageTag, callBoundarySummary, sparkSessionScopeNote }) => {
  const isLazy =
    stageTag === 'DRIVER PLAN' || stageTag === 'PY4J RPC' || stageTag === 'CATALYST RULE';
  const reachesPythonWorker = stageTag === 'PYTHON WORKER';

  const hops = [
    {
      step: '1',
      title: 'Python Code (spark.*)',
      sub: 'Your script / notebook API handle',
      active: true,
    },
    {
      step: '2',
      title: 'Py4J Socket / Connect gRPC',
      sub: 'Translates Python AST call to JVM',
      active: true,
    },
    {
      step: '3',
      title: 'Driver SparkSession',
      sub: 'Catalyst Analyzer + Optimizer + Planner',
      active: true,
    },
    {
      step: '4',
      title: 'SparkContext Schedulers',
      sub: 'DAGScheduler -> TaskScheduler -> Netty RPC',
      active: !isLazy,
    },
    {
      step: '5',
      title: 'Executor JVM Tasks',
      sub: 'Runs physical plan on partition cores',
      active: !isLazy,
    },
    {
      step: '6',
      title: 'Python Worker Process',
      sub: 'Forked only for @udf / Arrow UDFs',
      active: reachesPythonWorker,
    },
  ];

  return (
    <div className="min-w-0 space-y-4">
      {/* Call Path & Stop Boundary Visual */}
      <div className="elevated-card min-w-0 rounded-2xl border border-indigo-500/30 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
            <Network className="h-3.5 w-3.5" />
            SparkSession Call Path: How Calls Travel Driver → Executor
          </div>
          <span
            className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold ${
              isLazy
                ? 'border-amber-500/40 bg-amber-500/12 text-amber-700 dark:text-amber-300'
                : 'border-emerald-500/40 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
            }`}
          >
            {isLazy
              ? 'BOUNDARY: STOPS ON DRIVER JVM'
              : reachesPythonWorker
                ? 'BOUNDARY: REACHES PYTHON WORKERS'
                : 'BOUNDARY: REACHES EXECUTOR TASKS'}
          </span>
        </div>

        {/* Connected Hop Cards */}
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {hops.map((h) => (
            <div
              key={h.step}
              className={`rounded-xl border p-3 transition ${
                h.active
                  ? 'border-indigo-500/45 bg-indigo-500/[0.07] ring-1 ring-indigo-500/20'
                  : 'border-dashed border-[var(--border-subtle)] bg-[var(--bg-stage)] opacity-55'
              }`}
            >
              <div className="flex items-center justify-between font-mono text-[10px]">
                <span
                  className={`font-bold ${
                    h.active ? 'text-indigo-600 dark:text-indigo-300' : 'text-[var(--text-muted)]'
                  }`}
                >
                  HOP {h.step}
                </span>
                <span
                  className={`rounded px-1.5 py-[1px] font-bold ${
                    h.active
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                  }`}
                >
                  {h.active ? 'CALLED' : 'UNREACHED'}
                </span>
              </div>
              <div className="mt-1 text-xs font-bold text-[var(--text-primary)]">
                <RichInlineText text={h.title} />
              </div>
              <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">{h.sub}</div>
            </div>
          ))}
        </div>

        {/* Boundary Summary */}
        <div className="rounded-xl border border-indigo-500/25 bg-[var(--bg-stage)] p-3.5 space-y-1.5">
          <div className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
            How Far This Line / Call Travels:
          </div>
          <p className="text-[13.5px] leading-relaxed text-[var(--text-primary)]">
            <RichInlineText text={callBoundarySummary} />
          </p>
        </div>
      </div>

      {/* Exact Scope Breakdown Card */}
      <div className="elevated-card rounded-2xl border border-[var(--border-subtle)] p-4 sm:p-5 space-y-3">
        <div className="inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-violet-600 dark:text-violet-300">
          <Lock className="h-3.5 w-3.5" />
          <span>
            Exact Scope: <code className="text-violet-700 dark:text-violet-200">SparkSession</code> vs{' '}
            <code className="text-violet-700 dark:text-violet-200">SparkContext</code> vs Task Closures
          </span>
        </div>

        <p className="text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
          <RichInlineText text={sparkSessionScopeNote} />
        </p>

        <div className="grid gap-3 md:grid-cols-3 text-xs">
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/[0.05] p-3 space-y-1">
            <div className="font-mono text-[10.5px] font-bold text-amber-700 dark:text-amber-300">
              1. SparkSession Scope
            </div>
            <p className="leading-relaxed text-[var(--text-secondary)]">
              Lives ONLY on the <strong>Driver</strong>. Owns SQL confs, TempViews, Catalog, &amp; AQE per user session. Can have multiple isolated sessions in one JVM via <code>spark.newSession()</code>.
            </p>
          </div>

          <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/[0.05] p-3 space-y-1">
            <div className="font-mono text-[10.5px] font-bold text-indigo-700 dark:text-indigo-300">
              2. SparkContext Scope
            </div>
            <p className="leading-relaxed text-[var(--text-secondary)]">
              One per Driver JVM application. Owns cluster Executors, <code>DAGScheduler</code>, <code>TaskScheduler</code>, and <code>BlockManager</code> shared across all SparkSessions.
            </p>
          </div>

          <div className="rounded-xl border border-rose-500/30 bg-rose-500/[0.05] p-3 space-y-1">
            <div className="font-mono text-[10.5px] font-bold text-rose-700 dark:text-rose-300">
              3. Executor Task Scope
            </div>
            <p className="leading-relaxed text-[var(--text-secondary)]">
              Tasks ONLY see local partition rows &amp; <code>TaskContext</code>. Calling <code>spark.read</code> or referencing <code>spark</code> inside an RDD/UDF closure crashes with{' '}
              <code className="break-all text-[10.5px]">PicklingError / SPARK_TASK_SERIALIZATION</code>!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export const MemoryArchitectureDeepDive: React.FC<{
  driverMemoryDepth: string;
  executorMemoryDepth: string;
  memory: MemoryTelemetrySnapshot;
}> = ({ driverMemoryDepth, executorMemoryDepth, memory }) => {
  return (
    <div className="space-y-4">
        <div className="grid gap-4 lg:grid-cols-2">
        {/* Driver Memory Deep Card */}
        <div className="elevated-card min-w-0 rounded-2xl border border-amber-500/35 p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="inline-flex items-center gap-2 font-mono text-xs font-bold text-amber-700 dark:text-amber-300">
              <Server className="h-4 w-4" />
              Driver Memory Architecture (Single JVM)
            </div>
            <span className="rounded bg-amber-500/15 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-700 dark:text-amber-300">
              Load: {memory.driverHeapPct}%
            </span>
          </div>

          <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3 font-mono text-[11px]">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
              <span>spark.driver.memory (JVM Heap)</span>
              <span className="text-[var(--text-muted)]">AST + FileIndex + Collect + Broadcast</span>
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
              <span>spark.driver.memoryOverhead</span>
              <span className="text-[var(--text-muted)]">Py4J Gateway + Netty Buffers</span>
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
              <span>spark.driver.maxResultSize</span>
              <span className="text-[var(--text-muted)]">Safety cap (1 GB default) for collect()</span>
            </div>
          </div>

          <p className="text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
            <RichInlineText text={driverMemoryDepth} />
          </p>
        </div>

        {/* Executor Memory Deep Card */}
        <div className="elevated-card rounded-2xl border border-indigo-500/35 p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="inline-flex items-center gap-2 font-mono text-xs font-bold text-indigo-700 dark:text-indigo-300">
              <Cpu className="h-4 w-4" />
              Executor Memory Regions (Cluster Workers)
            </div>
            <span className="rounded bg-indigo-500/15 px-2 py-0.5 font-mono text-[11px] font-bold text-indigo-700 dark:text-indigo-300">
              JVM {memory.executorJvmHeapPct}% · OffHeap {memory.tungstenOffHeapPct}%
            </span>
          </div>

          {/* Visual Memory Partition Map */}
          <div className="flex h-7 w-full overflow-hidden rounded-lg border border-[var(--border-subtle)] font-mono text-[10px] font-bold text-white">
            <div className="flex w-[10%] items-center justify-center bg-slate-500" title="Reserved 300MB">
              Res
            </div>
            <div className="flex w-[26%] items-center justify-center bg-amber-600" title="User Memory 40%">
              User (40%)
            </div>
            <div className="flex w-[28%] items-center justify-center bg-indigo-600" title="Unified Execution (Shuffle/Sort)">
              Execution
            </div>
            <div className="flex w-[18%] items-center justify-center bg-emerald-600" title="Unified Storage (Cache/Broadcast)">
              Storage
            </div>
            <div className="flex w-[18%] items-center justify-center bg-cyan-600" title="Off-Heap / Overhead">
              OffHeap+OH
            </div>
          </div>

          <p className="text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
            <RichInlineText text={executorMemoryDepth} />
          </p>
        </div>
      </div>

      {/* Live Spill / GC Warning Footer */}
      <div className="elevated-card flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] px-4 py-3 text-xs">
        <div className="inline-flex items-center gap-2">
          <HardDrive className="h-4 w-4 text-indigo-500" />
          <span>
            <strong>Spill Risk:</strong>{' '}
            <span
              className={
                memory.diskSpillRisk === 'HIGH / SPILL'
                  ? 'font-bold text-rose-600 dark:text-rose-400'
                  : 'text-emerald-600 dark:text-emerald-400 font-semibold'
              }
            >
              {memory.diskSpillRisk}
            </span>
          </span>
        </div>
        <div className="inline-flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-amber-500" />
          <span>
            <strong>G1GC Pressure:</strong>{' '}
            <span
              className={
                memory.gcPressure === 'Red G1GC Risk'
                  ? 'font-bold text-rose-600 dark:text-rose-400'
                  : 'text-[var(--text-primary)] font-semibold'
              }
            >
              {memory.gcPressure}
            </span>
          </span>
        </div>
        <div className="inline-flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-cyan-500" />
          <span>
            <strong>Off-Heap note:</strong>{' '}
            <span className="text-[var(--text-secondary)]">
              <RichInlineText text={memory.tungstenNote} />
            </span>
          </span>
        </div>
      </div>
    </div>
  );
};

export { AlertTriangle, Database, ArrowRight };

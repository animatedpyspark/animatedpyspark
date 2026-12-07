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
} from 'lucide-react';

type UiTab =
  | 'jobs'
  | 'stages'
  | 'storage'
  | 'environment'
  | 'executors'
  | 'sql'
  | 'streaming'
  | 'history';

const TABS: { id: UiTab; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'jobs', label: 'Jobs', icon: Briefcase },
  { id: 'stages', label: 'Stages', icon: Layers },
  { id: 'storage', label: 'Storage', icon: HardDrive },
  { id: 'environment', label: 'Environment', icon: Settings },
  { id: 'executors', label: 'Executors', icon: Cpu },
  { id: 'sql', label: 'SQL / DataFrame', icon: Database },
  { id: 'streaming', label: 'Streaming', icon: Activity },
  { id: 'history', label: 'History / Ports', icon: History },
];

const TIMELINE_SEGMENTS = [
  {
    name: 'Scheduler Delay',
    color: '#6366f1',
    pctHealthy: 3,
    pctSick: 12,
    meaning:
      'Time Driver takes to serialize task closure & send RPC over Netty + waiting for Executor thread slot. High (>10%) = too many tiny tasks or Driver overloaded.',
  },
  {
    name: 'Task Deserialization',
    color: '#94a3b8',
    pctHealthy: 2,
    pctSick: 15,
    meaning:
      'Time Executor spends unpickling/deserializing your task closure. High = accidentally captured a giant Python dict/object inside a UDF closure!',
  },
  {
    name: 'Shuffle Read Blocked',
    color: '#f59e0b',
    pctHealthy: 8,
    pctSick: 26,
    meaning:
      'Time task stalls waiting for remote Mapper Netty shuffle blocks over the network. High = network saturation, mapper disk spill, or missing Push-Based Shuffle.',
  },
  {
    name: 'Executor Computing',
    color: '#10b981',
    pctHealthy: 80,
    pctSick: 18,
    meaning:
      'Actual CPU execution time (Tungsten CodeGen loops or Python worker compute). Healthy CPU-bound stages show >75% green here.',
  },
  {
    name: 'GC Time (Red Flag!)',
    color: '#f43f5e',
    pctHealthy: 3,
    pctSick: 24,
    meaning:
      'JVM Garbage Collection Stop-The-World pause time! Anything >10% indicates heap pressure, >32GB heap losing Compressed Oops, or RDD/UDF object bloat.',
  },
  {
    name: 'Shuffle Write',
    color: '#eab308',
    pctHealthy: 3,
    pctSick: 3,
    meaning: 'Time spent sorting & flushing .data/.index shuffle files to local Executor NVMe/SSD.',
  },
  {
    name: 'Result Serialization & Get Result',
    color: '#a855f7',
    pctHealthy: 1,
    pctSick: 2,
    meaning:
      'Time converting task output back to Driver (zero for .write(), huge if calling .collect() on giant partitions).',
  },
];

export const SparkUiAnatomySim: React.FC = () => {
  const [tab, setTab] = useState<UiTab>('stages');
  const [sickMode, setSickMode] = useState(false);
  const [selectedMetric, setSelectedMetric] = useState<string>(TIMELINE_SEGMENTS[0].name);
  const [showThreadDump, setShowThreadDump] = useState(false);

  const activeSeg =
    TIMELINE_SEGMENTS.find((s) => s.name === selectedMetric) || TIMELINE_SEGMENTS[0];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs font-mono text-[var(--text-muted)]">
          Interactive Spark UI Emulator — click any tab &amp; any metric row
        </div>
        <button
          type="button"
          onClick={() => setSickMode((v) => !v)}
          className={`rounded-xl border px-3 py-1.5 font-mono text-xs font-semibold transition ${
            sickMode
              ? 'border-rose-500/50 bg-rose-500/15 text-rose-700 dark:text-rose-300'
              : 'border-emerald-500/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
          }`}
        >
          Cluster State: {sickMode ? 'Skew + GC + Backlog Incident' : 'Healthy Production Run'}
        </button>
      </div>

      {/* Theme-Adaptive Spark UI Browser Chrome */}
      <div className="elevated-card overflow-hidden rounded-2xl border border-[var(--border-subtle)] text-[var(--text-primary)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-4 py-2.5">
          <div className="flex items-center gap-2 font-mono text-xs">
            <span className="rounded-md bg-indigo-600 px-2 py-0.5 text-[10px] font-bold text-white">
              Spark UI
            </span>
            <span className="font-bold">:4040</span>
            <span className="text-[var(--text-muted)]">OrdersETL_Prod</span>
          </div>

          <div className="flex flex-wrap gap-1">
            {TABS.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                    active
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]'
                  }`}
                >
                  <Icon className="h-3 w-3" />
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-4 sm:p-5 text-xs space-y-4">
          {tab === 'jobs' && (
            <div className="space-y-4">
              <div className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-300">
                Spark Jobs (1 Action = 1+ Jobs · Event Timeline + Job DAG)
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] border-collapse text-left font-mono text-[11px]">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                      <th className="py-2 pr-3">Job Id</th>
                      <th className="py-2 pr-3">Description (setJobGroup / callSite)</th>
                      <th className="py-2 pr-3">Duration</th>
                      <th className="py-2 pr-3">Stages: Succeeded / Total</th>
                      <th className="py-2">Tasks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    <tr>
                      <td className="py-2.5 pr-3 font-bold text-indigo-600 dark:text-indigo-400">0</td>
                      <td className="py-2.5 pr-3">parquet at orders_etl.py:42 (AQE Planning)</td>
                      <td className="py-2.5 pr-3">1.8 s</td>
                      <td className="py-2.5 pr-3 text-emerald-600 dark:text-emerald-400">1 / 1</td>
                      <td className="py-2.5">200 / 200</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-3 font-bold text-indigo-600 dark:text-indigo-400">1</td>
                      <td className="py-2.5 pr-3">save at orders_etl.py:68 (Silver Merge)</td>
                      <td className={`py-2.5 pr-3 ${sickMode ? 'text-rose-600 dark:text-rose-400 font-bold' : ''}`}>
                        {sickMode ? '44 min' : '28 s'}
                      </td>
                      <td className="py-2.5 pr-3">
                        <span className="text-emerald-600 dark:text-emerald-400">2</span> / 3{' '}
                        <span className="text-amber-600 dark:text-amber-300">(1 skipped!)</span>
                      </td>
                      <td className="py-2.5">
                        {sickMode ? '1999 / 2000 (1 stuck!)' : '600 / 600'}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="rounded-xl border border-amber-500/30 bg-amber-50/70 p-3 text-[11px] text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
                <strong>Why does a Job show "(1 skipped)" Stage?</strong> When an earlier Job already materialized a Shuffle stage or cached a DataFrame, Spark skips re-running that upstream stage and reuses the saved shuffle/cache blocks directly!
              </div>
            </div>
          )}

          {tab === 'stages' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-300">
                  Stage #2 Detail — Task Event Timeline &amp; Summary Percentiles
                </div>
                <span className="font-mono text-[10px] text-[var(--text-muted)]">
                  Locality: PROCESS_LOCAL (92%) · NODE_LOCAL (8%)
                </span>
              </div>

              <div className="space-y-2">
                <div className="flex h-10 w-full overflow-hidden rounded-xl border border-[var(--border-subtle)]">
                  {TIMELINE_SEGMENTS.map((seg) => {
                    const pct = sickMode ? seg.pctSick : seg.pctHealthy;
                    const isSel = selectedMetric === seg.name;
                    return (
                      <button
                        key={seg.name}
                        type="button"
                        onClick={() => setSelectedMetric(seg.name)}
                        style={{ width: `${pct}%`, backgroundColor: seg.color }}
                        title={`${seg.name}: ${pct}%`}
                        className={`flex items-center justify-center text-[10px] font-mono font-bold text-white transition hover:brightness-110 ${
                          isSel ? 'ring-2 ring-white ring-inset' : ''
                        }`}
                      >
                        {pct >= 8 ? `${pct}%` : ''}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap gap-2">
                  {TIMELINE_SEGMENTS.map((seg) => (
                    <button
                      key={seg.name}
                      type="button"
                      onClick={() => setSelectedMetric(seg.name)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-0.5 font-mono text-[10px] transition ${
                        selectedMetric === seg.name
                          ? 'bg-[var(--bg-elevated)] font-bold ring-1 ring-indigo-500'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-xs"
                        style={{ backgroundColor: seg.color }}
                      />
                      {seg.name} ({sickMode ? seg.pctSick : seg.pctHealthy}%)
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-indigo-500/25 bg-indigo-50/70 p-3 text-[11px] text-[var(--text-secondary)] dark:bg-indigo-500/10">
                <strong style={{ color: activeSeg.color }}>{activeSeg.name}: </strong>
                {activeSeg.meaning}
              </div>

              <div className="overflow-x-auto">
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
                    <tr>
                      <td className="py-2 pr-3 font-medium">Duration</td>
                      <td className="py-2 pr-3">1.2 s</td>
                      <td className="py-2 pr-3">1.9 s</td>
                      <td className="py-2 pr-3 font-bold text-indigo-600 dark:text-indigo-300">2.4 s</td>
                      <td className="py-2 pr-3">3.1 s</td>
                      <td className={`py-2 font-bold ${sickMode ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                        {sickMode ? '44 min (SKEW!)' : '4.2 s'}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 pr-3 font-medium">GC Time</td>
                      <td className="py-2 pr-3">0 ms</td>
                      <td className="py-2 pr-3">20 ms</td>
                      <td className="py-2 pr-3">45 ms</td>
                      <td className="py-2 pr-3">80 ms</td>
                      <td className={`py-2 font-bold ${sickMode ? 'text-rose-600 dark:text-rose-400' : ''}`}>
                        {sickMode ? '9.8 min (RED!)' : '140 ms'}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 pr-3 font-medium">Shuffle Read Size</td>
                      <td className="py-2 pr-3">98 MB</td>
                      <td className="py-2 pr-3">114 MB</td>
                      <td className="py-2 pr-3">128 MB</td>
                      <td className="py-2 pr-3">140 MB</td>
                      <td className={`py-2 ${sickMode ? 'text-rose-600 dark:text-rose-400 font-bold' : ''}`}>
                        {sickMode ? '38.4 GB / 410M' : '152 MB / 1.4M'}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 pr-3 font-medium">Spill (Memory / Disk)</td>
                      <td className="py-2 pr-3">0 B</td>
                      <td className="py-2 pr-3">0 B</td>
                      <td className="py-2 pr-3">0 B</td>
                      <td className="py-2 pr-3">0 B</td>
                      <td className={`py-2 ${sickMode ? 'text-amber-600 dark:text-amber-400 font-bold' : 'text-emerald-600 dark:text-emerald-400'}`}>
                        {sickMode ? '72 GB Mem / 29 GB Disk' : '0 B / 0 B'}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'storage' && (
            <div className="space-y-3">
              <div className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-300">
                Storage Tab — Cached RDDs &amp; InMemoryRelation DataFrames
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] border-collapse text-left font-mono text-[11px]">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                      <th className="py-2 pr-3">RDD / Table Name</th>
                      <th className="py-2 pr-3">Storage Level</th>
                      <th className="py-2 pr-3">Cached Partitions</th>
                      <th className="py-2 pr-3">Fraction Cached</th>
                      <th className="py-2 pr-3">Size in Memory</th>
                      <th className="py-2">Size on Disk</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="py-2.5 pr-3 text-indigo-600 dark:text-indigo-300">
                        InMemoryTableScan orders_filtered
                      </td>
                      <td className="py-2.5 pr-3">Disk Memory Deserialized 1x</td>
                      <td className="py-2.5 pr-3">{sickMode ? '142 / 200' : '200 / 200'}</td>
                      <td className={`py-2.5 pr-3 font-bold ${sickMode ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                        {sickMode ? '71% (58 evicted!)' : '100%'}
                      </td>
                      <td className="py-2.5 pr-3">8.4 GB</td>
                      <td className={`py-2.5 ${sickMode ? 'text-amber-600 dark:text-amber-300' : ''}`}>
                        {sickMode ? '3.1 GB (Evicted to SSD!)' : '0 B'}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'environment' && (
            <div className="grid gap-3 md:grid-cols-2 font-mono text-[11px]">
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3 space-y-1.5">
                <div className="font-bold text-indigo-600 dark:text-indigo-300">Spark Properties</div>
                <div>spark.sql.adaptive.enabled = true</div>
                <div>spark.sql.shuffle.partitions = 2000</div>
                <div>spark.executor.memory = 20g</div>
                <div>spark.executor.cores = 4</div>
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3 space-y-1.5">
                <div className="font-bold text-amber-600 dark:text-amber-300">Runtime &amp; Classpath</div>
                <div>Java Version: 17.0.12 (G1GC Active)</div>
                <div>Scala Version: 2.13.14</div>
                <div>delta-spark_2.13-3.2.0.jar</div>
              </div>
            </div>
          )}

          {tab === 'executors' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-mono text-xs font-bold text-indigo-600 dark:text-indigo-300">
                  Executors Tab — Active/Dead Status, Memory, GC &amp; Thread Dumps
                </div>
                <button
                  type="button"
                  onClick={() => setShowThreadDump((v) => !v)}
                  className="rounded-lg border border-indigo-500/40 bg-indigo-50 px-2.5 py-1 font-mono text-[10px] font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300"
                >
                  {showThreadDump ? 'Hide Thread Dump' : 'Inspect Executor #2 Thread Dump'}
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse text-left font-mono text-[11px]">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                      <th className="py-2 pr-3">Exec ID</th>
                      <th className="py-2 pr-3">Status</th>
                      <th className="py-2 pr-3">Storage Mem</th>
                      <th className="py-2 pr-3">Peak Exec Mem</th>
                      <th className="py-2 pr-3">Cores</th>
                      <th className="py-2 pr-3">Tasks (Fail)</th>
                      <th className="py-2">Task Time (GC Time)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    <tr>
                      <td className="py-2 pr-3 text-orange-600 dark:text-orange-300 font-bold">driver</td>
                      <td className="py-2 pr-3 text-emerald-600 dark:text-emerald-400">Active</td>
                      <td className="py-2 pr-3">0 B / 4.2 GB</td>
                      <td className="py-2 pr-3">612 MB</td>
                      <td className="py-2 pr-3">0</td>
                      <td className="py-2 pr-3">0</td>
                      <td className="py-2">0 ms</td>
                    </tr>
                    <tr>
                      <td className="py-2 pr-3 text-indigo-600 dark:text-indigo-300 font-bold">1</td>
                      <td className="py-2 pr-3 text-emerald-600 dark:text-emerald-400">Active</td>
                      <td className="py-2 pr-3">4.2 / 11.4 GB</td>
                      <td className="py-2 pr-3">3.8 GB</td>
                      <td className="py-2 pr-3">4</td>
                      <td className="py-2 pr-3">500 (0)</td>
                      <td className="py-2">42m (1.1m)</td>
                    </tr>
                    <tr className={sickMode ? 'bg-rose-500/10' : ''}>
                      <td className="py-2 pr-3 text-indigo-600 dark:text-indigo-300 font-bold">2</td>
                      <td className={`py-2 pr-3 font-bold ${sickMode ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                        {sickMode ? 'DEAD (Exit 137!)' : 'Active'}
                      </td>
                      <td className="py-2 pr-3">{sickMode ? '11.2 / 11.4 GB' : '4.1 / 11.4 GB'}</td>
                      <td className="py-2 pr-3">{sickMode ? '11.4 GB (MAX!)' : '3.9 GB'}</td>
                      <td className="py-2 pr-3">4</td>
                      <td className="py-2 pr-3">{sickMode ? '124 (4 failed)' : '500 (0)'}</td>
                      <td className={`py-2 font-bold ${sickMode ? 'text-rose-600 dark:text-rose-400' : ''}`}>
                        {sickMode ? '44m (12.4m GC!)' : '41m (1.2m)'}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {showThreadDump && (
                <pre className="overflow-x-auto rounded-lg border border-slate-700 bg-[var(--bg-code)] p-3 font-mono text-[10.5px] text-amber-200">
{`"Executor task launch worker for task 187.0 in stage 2.0" #94 daemon prio=5
  at org.apache.spark.util.collection.unsafe.sort.UnsafeExternalSorter.spill(UnsafeExternalSorter.java:244)
  at org.apache.spark.sql.execution.UnsafeExternalRowSorter.sort(UnsafeExternalRowSorter.java:218)
  -> Forensics: Task 187 is actively spilling skewed partition rows to local NVMe SSD!`}
                </pre>
              )}
            </div>
          )}

          {tab === 'sql' && (
            <div className="grid gap-3 sm:grid-cols-3 font-mono text-[11px]">
              <div className="rounded-xl border border-amber-500/35 bg-amber-50/70 p-3 dark:bg-amber-500/10">
                <div className="font-bold text-amber-700 dark:text-amber-300">Scan parquet orders</div>
                <div className="mt-1">output rows: 42,100,000</div>
                <div>files read: 312</div>
                <div className="text-emerald-700 dark:text-emerald-300">files pruned: 4,188 (93%!)</div>
              </div>
              <div className="rounded-xl border border-violet-500/35 bg-violet-50/70 p-3 dark:bg-violet-500/10">
                <div className="font-bold text-violet-700 dark:text-violet-300">Exchange hashpartitioning</div>
                <div className="mt-1">shuffle written: 1.8 GB</div>
                <div>write time: 4.2 s</div>
                <div className="text-indigo-600 dark:text-indigo-300">AQE: 2000 → 28</div>
              </div>
              <div className="rounded-xl border border-emerald-500/35 bg-emerald-50/70 p-3 dark:bg-emerald-500/10">
                <div className="font-bold text-emerald-700 dark:text-emerald-300">BroadcastHashJoin *(2)</div>
                <div className="mt-1">output rows: 18,450,000</div>
                <div>data size: 4.8 MB</div>
                <div className="text-emerald-700 dark:text-emerald-300">isFinalPlan=true</div>
              </div>
            </div>
          )}

          {tab === 'streaming' && (
            <div className="grid gap-3 sm:grid-cols-4 font-mono text-[11px]">
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3">
                <div className="text-[10px] text-[var(--text-muted)]">Input Rate</div>
                <div className="mt-1 text-base font-bold text-indigo-600 dark:text-indigo-300">
                  45,000 rows/s
                </div>
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3">
                <div className="text-[10px] text-[var(--text-muted)]">Process Rate</div>
                <div className={`mt-1 text-base font-bold ${sickMode ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                  {sickMode ? '22,000 rows/s (BACKLOG!)' : '62,000 rows/s'}
                </div>
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3">
                <div className="text-[10px] text-[var(--text-muted)]">Batch Duration</div>
                <div className={`mt-1 text-base font-bold ${sickMode ? 'text-rose-600 dark:text-rose-400' : ''}`}>
                  {sickMode ? '61.4 s' : '18.2 s'}
                </div>
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3">
                <div className="text-[10px] text-[var(--text-muted)]">State Rows (RocksDB)</div>
                <div className={`mt-1 text-base font-bold ${sickMode ? 'text-amber-600 dark:text-amber-300' : 'text-emerald-600 dark:text-emerald-300'}`}>
                  {sickMode ? '148M (No Watermark!)' : '4.2M (Bounded)'}
                </div>
              </div>
            </div>
          )}

          {tab === 'history' && (
            <div className="grid gap-3 md:grid-cols-2 font-mono text-[11px]">
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3 space-y-1">
                <div className="font-bold text-orange-600 dark:text-orange-300">
                  Live Driver UI (Port 4040, 4041...)
                </div>
                <div>Lives ONLY while SparkContext runs.</div>
                <div className="text-[var(--text-muted)]">Disappears when job finishes or crashes!</div>
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3 space-y-1">
                <div className="font-bold text-emerald-700 dark:text-emerald-300">
                  Spark History Server (Port 18080)
                </div>
                <div>Replays compressed event logs saved in spark.eventLog.dir.</div>
                <div className="text-[var(--text-muted)]">Preserves all tabs post-mortem!</div>
              </div>
            </div>
          )}
        </div>
      </div>

      {sickMode ? (
        <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-700 dark:text-rose-300">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>
            <strong>Incident Snapshot Active:</strong> Check <em>Stages</em>, <em>Executors</em>, <em>Storage</em>, and <em>Streaming</em>.
          </span>
        </div>
      ) : (
        <div className="flex items-center gap-2 rounded-xl border border-indigo-500/20 bg-indigo-50/70 px-4 py-2.5 text-xs text-[var(--text-secondary)] dark:bg-indigo-500/10">
          <Info className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
          <span>
            Click <strong>Cluster State: Healthy Production Run</strong> above to inject a multi-symptom incident across every Spark UI tab!
          </span>
        </div>
      )}
    </div>
  );
};

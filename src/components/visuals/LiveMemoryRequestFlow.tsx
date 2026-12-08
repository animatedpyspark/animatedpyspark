import React from 'react';
import { Cpu, Database, HardDrive, ArrowRight, Server, Zap } from 'lucide-react';
import { MemoryTelemetrySnapshot, LineStageTag } from '../../types/functionsLab';
import { RichInlineText } from '../RichInlineText';

export interface LiveMemoryRequestFlowProps {
  stepLabel: string;
  stageTag: LineStageTag;
  requestSummary: string;
  memory: MemoryTelemetrySnapshot;
  compact?: boolean;
}

function getBarColor(pct: number): string {
  if (pct >= 75) return 'bg-rose-500';
  if (pct >= 45) return 'bg-amber-500';
  if (pct >= 15) return 'bg-indigo-500';
  return 'bg-emerald-500';
}

/**
 * Animated schematic showing how each single step / line of code sends RPC & memory requests
 * from Python -> Driver Heap -> Scheduler / Memory Manager -> Executor JVM / Tungsten Off-Heap / Disk.
 */
export const LiveMemoryRequestFlow: React.FC<LiveMemoryRequestFlowProps> = ({
  stepLabel,
  stageTag,
  requestSummary,
  memory,
  compact = false,
}) => {
  const driverActive = memory.driverHeapPct >= 15 || stageTag === 'DRIVER PLAN' || stageTag === 'CATALYST RULE' || stageTag === 'PY4J RPC';
  const execActive = memory.executorJvmHeapPct >= 10 || memory.tungstenOffHeapPct >= 10 || stageTag === 'NARROW CPU' || stageTag === 'SHUFFLE NET' || stageTag === 'HEAP DANGER';
  const pythonActive = memory.pythonOverheadPct >= 15 || stageTag === 'PYTHON WORKER' || stageTag === 'PY4J RPC';
  const spillActive = memory.diskSpillRisk !== 'None' || memory.networkShufflePct >= 25;

  return (
    <div className="overflow-hidden rounded-2xl border border-indigo-500/30 bg-[var(--bg-stage)] stage-dots">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 px-4 py-2.5">
        <div className="flex items-center gap-2 font-mono text-[11px]">
          <Zap className="h-3.5 w-3.5 text-indigo-500 animate-pulse" />
          <span className="font-bold text-[var(--text-primary)]">{stepLabel}</span>
          <span className="rounded bg-indigo-500/12 px-2 py-0.5 text-[9.5px] font-bold text-indigo-700 dark:text-indigo-300">
            {stageTag}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
          <span className="rounded border border-[var(--border-subtle)] bg-[var(--bg-stage)] px-2 py-0.5">
            Net Shuffle: <strong>{memory.networkShufflePct}%</strong>
          </span>
          <span
            className={`rounded border px-2 py-0.5 font-bold ${
              memory.diskSpillRisk === 'HIGH / SPILL'
                ? 'border-rose-500/45 bg-rose-500/12 text-rose-600 dark:text-rose-300'
                : 'border-[var(--border-subtle)] bg-[var(--bg-stage)] text-[var(--text-secondary)]'
            }`}
          >
            Spill: {memory.diskSpillRisk}
          </span>
          <span
            className={`rounded border px-2 py-0.5 font-bold ${
              memory.gcPressure === 'Red G1GC Risk'
                ? 'border-rose-500/45 bg-rose-500/12 text-rose-600 dark:text-rose-300'
                : 'border-[var(--border-subtle)] bg-[var(--bg-stage)] text-[var(--text-secondary)]'
            }`}
          >
            GC: {memory.gcPressure}
          </span>
        </div>
      </div>

      <div className={`${compact ? 'p-3 space-y-3' : 'p-4 space-y-4'}`}>
        {/* Animated Cluster Request Flow Diagram (Python -> Driver Request -> Executors -> RAM/Disk) */}
        <div className="flex flex-col lg:flex-row lg:items-stretch gap-2">
          {/* Node 1: Python / Py4J Client */}
          <div
            className={`flex-1 rounded-xl border p-2.5 transition-all duration-300 ${
              pythonActive
                ? 'border-amber-500/50 bg-amber-500/10 ring-1 ring-amber-500/30'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] opacity-85'
            }`}
          >
            <div className="flex items-center justify-between font-mono text-[10px]">
              <span className="font-bold text-amber-600 dark:text-amber-300">1. PYTHON / PY4J</span>
              <span>{memory.pythonOverheadPct}%</span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className={`h-full rounded-full transition-all duration-500 ${getBarColor(memory.pythonOverheadPct)}`}
                style={{ width: `${Math.max(memory.pythonOverheadPct, 4)}%` }}
              />
            </div>
            <div className="mt-1.5 text-[10.5px] leading-snug text-[var(--text-secondary)]">
              <RichInlineText text={memory.pythonNote} />
            </div>
          </div>

          <div className="flex items-center justify-center">
            <svg viewBox="0 0 36 16" className="hidden h-4 w-7 lg:block" aria-hidden="true">
              <line
                x1="2"
                y1="8"
                x2="28"
                y2="8"
                stroke={driverActive ? '#6366f1' : '#94a3b8'}
                strokeWidth="2"
                className={driverActive ? 'animate-flow' : ''}
              />
              <polygon points="26,4 34,8 26,12" fill={driverActive ? '#6366f1' : '#94a3b8'} />
            </svg>
            <ArrowRight className="h-3.5 w-3.5 rotate-90 text-indigo-500 lg:hidden" />
          </div>

          {/* Node 2: Driver JVM Heap & Memory Request */}
          <div
            className={`flex-1 rounded-xl border p-2.5 transition-all duration-300 ${
              driverActive
                ? 'border-indigo-500/60 bg-indigo-500/10 ring-2 ring-indigo-500/25'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
            }`}
          >
            <div className="flex items-center justify-between font-mono text-[10px]">
              <span className="inline-flex items-center gap-1 font-bold text-indigo-600 dark:text-indigo-300">
                <Server className="h-3 w-3" />
                2. DRIVER HEAP
              </span>
              <span className="font-bold">{memory.driverHeapPct}%</span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className={`h-full rounded-full transition-all duration-500 ${getBarColor(memory.driverHeapPct)}`}
                style={{ width: `${Math.max(memory.driverHeapPct, 4)}%` }}
              />
            </div>
            <div className="mt-1.5 text-[10.5px] leading-snug text-[var(--text-secondary)]">
              <RichInlineText text={memory.driverNote} />
            </div>
          </div>

          <div className="flex items-center justify-center">
            <svg viewBox="0 0 36 16" className="hidden h-4 w-7 lg:block" aria-hidden="true">
              <line
                x1="2"
                y1="8"
                x2="28"
                y2="8"
                stroke={execActive ? '#10b981' : '#94a3b8'}
                strokeWidth="2"
                className={execActive ? 'animate-flow' : ''}
              />
              <polygon points="26,4 34,8 26,12" fill={execActive ? '#10b981' : '#94a3b8'} />
            </svg>
            <ArrowRight className="h-3.5 w-3.5 rotate-90 text-emerald-500 lg:hidden" />
          </div>

          {/* Node 3: Executor JVM Heap (GC Pool) */}
          <div
            className={`flex-1 rounded-xl border p-2.5 transition-all duration-300 ${
              memory.executorJvmHeapPct >= 50
                ? 'border-rose-500/60 bg-rose-500/10 ring-1 ring-rose-500/30'
                : execActive
                  ? 'border-emerald-500/50 bg-emerald-500/8'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] opacity-85'
            }`}
          >
            <div className="flex items-center justify-between font-mono text-[10px]">
              <span className="inline-flex items-center gap-1 font-bold text-emerald-700 dark:text-emerald-300">
                <Cpu className="h-3 w-3" />
                3. EXEC JVM HEAP
              </span>
              <span className="font-bold">{memory.executorJvmHeapPct}%</span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className={`h-full rounded-full transition-all duration-500 ${getBarColor(memory.executorJvmHeapPct)}`}
                style={{ width: `${Math.max(memory.executorJvmHeapPct, 4)}%` }}
              />
            </div>
            <div className="mt-1.5 text-[10.5px] leading-snug text-[var(--text-secondary)]">
              <RichInlineText text={memory.jvmHeapNote} />
            </div>
          </div>

          <div className="flex items-center justify-center">
            <svg viewBox="0 0 36 16" className="hidden h-4 w-7 lg:block" aria-hidden="true">
              <line
                x1="2"
                y1="8"
                x2="28"
                y2="8"
                stroke={spillActive || memory.tungstenOffHeapPct > 15 ? '#06b6d4' : '#94a3b8'}
                strokeWidth="2"
                className={spillActive || memory.tungstenOffHeapPct > 15 ? 'animate-flow' : ''}
              />
              <polygon
                points="26,4 34,8 26,12"
                fill={spillActive || memory.tungstenOffHeapPct > 15 ? '#06b6d4' : '#94a3b8'}
              />
            </svg>
            <ArrowRight className="h-3.5 w-3.5 rotate-90 text-cyan-500 lg:hidden" />
          </div>

          {/* Node 4: Tungsten Off-Heap + Network / Disk */}
          <div
            className={`flex-1 rounded-xl border p-2.5 transition-all duration-300 ${
              memory.tungstenOffHeapPct >= 50
                ? 'border-cyan-500/60 bg-cyan-500/10 ring-1 ring-cyan-500/30'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
            }`}
          >
            <div className="flex items-center justify-between font-mono text-[10px]">
              <span className="inline-flex items-center gap-1 font-bold text-cyan-700 dark:text-cyan-300">
                <Database className="h-3 w-3" />
                4. TUNGSTEN / DISK
              </span>
              <span className="font-bold">{memory.tungstenOffHeapPct}%</span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className={`h-full rounded-full transition-all duration-500 ${getBarColor(memory.tungstenOffHeapPct)}`}
                style={{ width: `${Math.max(memory.tungstenOffHeapPct, 4)}%` }}
              />
            </div>
            <div className="mt-1.5 text-[10.5px] leading-snug text-[var(--text-secondary)]">
              <RichInlineText text={memory.tungstenNote} />
            </div>
          </div>
        </div>

        {/* Memory Request & Allocation Callout Line */}
        <div className="flex items-start gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs leading-relaxed text-[var(--text-secondary)]">
          <HardDrive className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-500" />
          <div>
            <strong className="font-semibold text-indigo-700 dark:text-indigo-300">
              Driver / Memory Request Flow:{' '}
            </strong>
            <RichInlineText text={requestSummary} />
          </div>
        </div>
      </div>
    </div>
  );
};

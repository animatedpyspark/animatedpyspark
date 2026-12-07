import React, { useState } from 'react';
import { SimulatorControls } from '../SimulatorControls';
import { useStepAnimation } from '../../hooks/useStepAnimation';

type ForensicsCase = 'HEALTHY' | 'SKEW' | 'GC_STORM' | 'TINY_TASKS' | 'DRIVER_GAP';

const CASES: Record<
  ForensicsCase,
  {
    label: string;
    median: string;
    max: string;
    computePct: number;
    gcPct: number;
    shufflePct: number;
    schedPct: number;
    driverGap: boolean;
    diagnosis: string;
    fix: string;
  }
> = {
  HEALTHY: {
    label: 'Healthy CPU Pipeline',
    median: '18s',
    max: '22s',
    computePct: 84,
    gcPct: 3,
    shufflePct: 10,
    schedPct: 3,
    driverGap: false,
    diagnosis:
      'Balanced partitions (~128 MB each), green Executor Compute >80%, negligible GC & Scheduler wait.',
    fix: 'No emergency tuning needed — optionally verify CodeGen *(N) in SQL tab.',
  },
  SKEW: {
    label: '99% Skew Straggler',
    median: '2.1s',
    max: '46m',
    computePct: 35,
    gcPct: 22,
    shufflePct: 40,
    schedPct: 3,
    driverGap: false,
    diagnosis:
      'Huge Max (46m) vs tiny Median (2.1s) + 38 GB Disk Spill on Task #187 -> classic Hot-Key Skew!',
    fix: 'Enable AQE skewJoin (for joins) or 2-Phase Key Salting (for groupBy) + filter NULL join keys.',
  },
  GC_STORM: {
    label: 'JVM GC Storm (Red Bar)',
    median: '4m 10s',
    max: '5m 30s',
    computePct: 28,
    gcPct: 58,
    shufflePct: 10,
    schedPct: 4,
    driverGap: false,
    diagnosis:
      'Red GC Time > 50%! Executor threads spend half their life in Stop-The-World Garbage Collection.',
    fix: 'Keep Executor Heap <= 30GB (Compressed Oops), use G1GC (-XX:InitiatingHeapOccupancyPercent=35), remove RDD/UDF object bloat.',
  },
  TINY_TASKS: {
    label: 'Tiny-Task Storm (Blue)',
    median: '45ms',
    max: '180ms',
    computePct: 12,
    gcPct: 2,
    shufflePct: 6,
    schedPct: 80,
    driverGap: false,
    diagnosis:
      '80% Scheduler Delay + Task Deserialization across 50,000 tiny 100 KB tasks!',
    fix: 'Enable AQE partition coalescing, raise maxPartitionBytes, or compact small S3 files before reading.',
  },
  DRIVER_GAP: {
    label: 'White-Gap Driver Hang',
    median: 'N/A',
    max: '14m white gap',
    computePct: 15,
    gcPct: 5,
    shufflePct: 5,
    schedPct: 5,
    driverGap: true,
    diagnosis:
      '14-minute blank WHITE GAP with zero running Executor tasks! Cluster sits completely idle waiting on the Driver.',
    fix: 'Check Driver Thread Dump: fix S3 LIST explosion (use Delta/Iceberg), cut deep Catalyst loops via checkpoint(), or avoid collect().',
  },
};

export const SparkUiForensicsSim: React.FC = () => {
  const keys: ForensicsCase[] = ['HEALTHY', 'SKEW', 'GC_STORM', 'TINY_TASKS', 'DRIVER_GAP'];
  const anim = useStepAnimation(keys.length, 2600);
  const [selected, setSelected] = useState<ForensicsCase | null>(null);

  const activeKey = selected || keys[anim.step];
  const info = CASES[activeKey];

  return (
    <div className="space-y-4">
      <SimulatorControls
        isPlaying={anim.isPlaying}
        onTogglePlay={() => {
          setSelected(null);
          anim.togglePlay();
        }}
        onStepBack={() => {
          setSelected(null);
          anim.stepBack();
        }}
        onStepForward={() => {
          setSelected(null);
          anim.stepForward();
        }}
        onReset={() => {
          setSelected(null);
          anim.reset();
        }}
        step={keys.indexOf(activeKey)}
        totalSteps={keys.length}
        stepTitle={`Spark UI Signature: ${info.label}`}
        stepNarrative={info.diagnosis}
        speed={anim.speed}
        onCycleSpeed={anim.cycleSpeed}
        extraControls={
          <div className="flex flex-wrap gap-1.5">
            {keys.map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  anim.setIsPlaying(false);
                  setSelected(k);
                }}
                className={`rounded-lg border px-2 py-1 font-mono text-[10px] font-bold transition ${
                  activeKey === k
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
                }`}
              >
                {CASES[k].label}
              </button>
            ))}
          </div>
        }
      />

      <div className="stage-dots rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-node)] p-2.5">
            <div className="text-[10px] text-[var(--text-muted)]">Median Task Time</div>
            <div className="mt-0.5 text-base font-bold text-indigo-600 dark:text-indigo-300">
              {info.median}
            </div>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-node)] p-2.5">
            <div className="text-[10px] text-[var(--text-muted)]">Max Task Time</div>
            <div
              className={`mt-0.5 text-base font-bold ${
                activeKey === 'SKEW' || activeKey === 'DRIVER_GAP'
                  ? 'text-rose-600 dark:text-rose-400'
                  : ''
              }`}
            >
              {info.max}
            </div>
          </div>
          <div className="col-span-2 rounded-xl border border-emerald-500/35 bg-emerald-50/70 p-2.5 dark:bg-emerald-950/20">
            <div className="text-[10px] uppercase text-emerald-700 dark:text-emerald-400 font-bold">
              Prescribed Staff Fix
            </div>
            <div className="mt-0.5 text-[11px] font-sans text-emerald-900 dark:text-emerald-100">
              {info.fix}
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <div className="font-mono text-[11px] font-semibold text-[var(--text-secondary)]">
            Stage Event Timeline Breakdown:
          </div>

          {info.driverGap ? (
            <div className="flex h-12 items-center justify-center rounded-xl border-2 border-dashed border-rose-500/60 bg-white font-mono text-xs font-bold text-slate-900">
              BLANK WHITE GAP ON TIMELINE (0 Tasks Running — Driver Blocked!)
            </div>
          ) : (
            <div className="flex h-12 w-full overflow-hidden rounded-xl border border-[var(--border-subtle)] font-mono text-[10px] font-bold">
              <div
                className="flex items-center justify-center bg-emerald-500 text-white transition-all duration-500"
                style={{ width: `${info.computePct}%` }}
              >
                Compute {info.computePct}%
              </div>
              <div
                className="flex items-center justify-center bg-rose-500 text-white transition-all duration-500"
                style={{ width: `${info.gcPct}%` }}
              >
                {info.gcPct >= 10 ? `GC ${info.gcPct}%` : ''}
              </div>
              <div
                className="flex items-center justify-center bg-amber-500 text-white transition-all duration-500"
                style={{ width: `${info.shufflePct}%` }}
              >
                {info.shufflePct >= 10 ? `Shuffle ${info.shufflePct}%` : ''}
              </div>
              <div
                className="flex items-center justify-center bg-indigo-500 text-white transition-all duration-500"
                style={{ width: `${info.schedPct}%` }}
              >
                {info.schedPct >= 10 ? `Sched ${info.schedPct}%` : ''}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

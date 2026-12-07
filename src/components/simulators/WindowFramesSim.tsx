import React, { useState } from 'react';
import { SimulatorControls } from '../SimulatorControls';
import { useStepAnimation } from '../../hooks/useStepAnimation';
import { AlertTriangle } from 'lucide-react';

type FrameMode = 'RANGE_DEFAULT' | 'ROWS_RUNNING' | 'ROWS_SLIDING';

const TX_ROWS = [
  { idx: 0, ts: '10:00', tsMin: 0, amt: 50 },
  { idx: 1, ts: '10:00', tsMin: 0, amt: 30 },
  { idx: 2, ts: '10:05', tsMin: 5, amt: 20 },
  { idx: 3, ts: '10:15', tsMin: 15, amt: 100 },
  { idx: 4, ts: '10:40', tsMin: 40, amt: 40 },
];

export const WindowFramesSim: React.FC = () => {
  const anim = useStepAnimation(TX_ROWS.length, 1800);
  const [frameMode, setFrameMode] = useState<FrameMode>('RANGE_DEFAULT');
  const [hasPartitionBy, setHasPartitionBy] = useState(true);

  const curRow = TX_ROWS[anim.step];

  const isIncluded = (i: number) => {
    if (frameMode === 'RANGE_DEFAULT') return TX_ROWS[i].tsMin <= curRow.tsMin;
    if (frameMode === 'ROWS_RUNNING') return i <= anim.step;
    return Math.abs(i - anim.step) <= 1;
  };

  const windowSum = TX_ROWS.reduce((acc, r, i) => (isIncluded(i) ? acc + r.amt : acc), 0);

  const modeTitle =
    frameMode === 'RANGE_DEFAULT'
      ? `Evaluating Row #${anim.step} (ts=${curRow.ts}) under DEFAULT RANGE`
      : frameMode === 'ROWS_RUNNING'
        ? `Evaluating Row #${anim.step} (ts=${curRow.ts}) under ROWS UNBOUNDED PRECEDING`
        : `Evaluating Row #${anim.step} (ts=${curRow.ts}) under ROWS BETWEEN -1 AND 1`;

  const modeNarrative =
    frameMode === 'RANGE_DEFAULT'
      ? 'With .orderBy("ts") and NO .rowsBetween(), Spark defaults to RANGE! Notice at ts=10:00 (Row 0 & Row 1), BOTH tied rows include each other and return $80!'
      : frameMode === 'ROWS_RUNNING'
        ? 'Explicit rowsBetween(unboundedPreceding, currentRow) evaluates strict physical positions: Row 0 gets $50, Row 1 gets $80!'
        : 'Physical sliding window (-1, 1) strictly includes 1 row before, current row, and 1 row after regardless of timestamp gaps.';

  return (
    <div className="space-y-4">
      <SimulatorControls
        isPlaying={anim.isPlaying}
        onTogglePlay={anim.togglePlay}
        onStepBack={anim.stepBack}
        onStepForward={anim.stepForward}
        onReset={anim.reset}
        step={anim.step}
        totalSteps={TX_ROWS.length}
        stepTitle={modeTitle}
        stepNarrative={modeNarrative}
        speed={anim.speed}
        onCycleSpeed={anim.cycleSpeed}
        extraControls={
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['RANGE_DEFAULT', 'Default RANGE (Tie Trap)'],
                ['ROWS_RUNNING', 'ROWS Running Sum'],
                ['ROWS_SLIDING', 'ROWS(-1, 1)'],
              ] as [FrameMode, string][]
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                onClick={() => setFrameMode(m)}
                className={`rounded-lg border px-2 py-1 font-mono text-[10px] font-bold transition ${
                  frameMode === m
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
                }`}
              >
                {label}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setHasPartitionBy((v) => !v)}
              className={`rounded-lg border px-2 py-1 font-mono text-[10px] font-bold transition ${
                hasPartitionBy
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'border-rose-500 bg-rose-500/15 text-rose-700 dark:text-rose-300'
              }`}
            >
              {hasPartitionBy ? 'partitionBy("acct")' : 'NO partitionBy! (SinglePartition)'}
            </button>
          </div>
        }
      />

      <div className="stage-dots rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-4 sm:p-5 space-y-4">
        {!hasPartitionBy && (
          <div className="flex items-center gap-2 rounded-xl border border-rose-500/50 bg-rose-50 px-3.5 py-2.5 font-mono text-xs text-rose-700 dark:bg-rose-500/15 dark:text-rose-200">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-500" />
            <span>
              <strong>Exchange SinglePartition Triggered!</strong> 100% of rows across the cluster funnel into 1 Executor task → severe OOM &amp; zero parallelism!
            </span>
          </div>
        )}

        <div className="grid gap-3 md:grid-cols-5">
          {TX_ROWS.map((r, i) => {
            const active = i === anim.step;
            const inFrame = isIncluded(i);

            return (
              <button
                key={r.idx}
                type="button"
                onClick={() => anim.setStep(i)}
                className={`rounded-xl border p-3 text-left font-mono text-xs transition-all ${
                  active
                    ? 'border-orange-500 bg-orange-50 ring-2 ring-orange-500/30 dark:bg-orange-500/20'
                    : inFrame
                      ? 'border-indigo-500/60 bg-indigo-50/80 dark:bg-indigo-500/15'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-node)] opacity-55'
                }`}
              >
                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-[var(--text-muted)]">Row #{r.idx}</span>
                  {active && (
                    <span className="rounded bg-orange-500 px-1.5 py-0.5 text-[9px] font-bold text-white">
                      CURRENT
                    </span>
                  )}
                  {!active && inFrame && (
                    <span className="rounded bg-indigo-500/20 px-1.5 py-0.5 text-[9px] font-semibold text-indigo-700 dark:text-indigo-200">
                      IN FRAME
                    </span>
                  )}
                </div>
                <div className="mt-2 text-sm font-bold">${r.amt}</div>
                <div className="mt-0.5 text-[11px] text-amber-600 dark:text-amber-300">
                  ts: {r.ts}
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-node)] px-4 py-3 font-mono text-xs">
          <span>
            Active Partition Execution:{' '}
            <strong
              className={
                hasPartitionBy
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }
            >
              {hasPartitionBy ? '200 Parallel Hash Partitions' : '1 SinglePartition Bottleneck!'}
            </strong>
          </span>
          <span className="text-sm">
            Window Sum at Row #{anim.step}:{' '}
            <strong className="text-indigo-600 dark:text-indigo-300">${windowSum}</strong>
          </span>
        </div>
      </div>
    </div>
  );
};

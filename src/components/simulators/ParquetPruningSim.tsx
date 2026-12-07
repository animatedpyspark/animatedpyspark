import React, { useState } from 'react';
import { SimulatorControls } from '../SimulatorControls';
import { useStepAnimation } from '../../hooks/useStepAnimation';

const STEPS = [
  {
    title: '0. Unfiltered Query Footprint (CSV vs Parquet)',
    narrative:
      'Query: SELECT tx_id, amount FROM events WHERE event_date = "2026-12-01" AND amount > 900. Without pruning, scanning 4 date partitions × 30 columns reads 1,200 GB.',
  },
  {
    title: '1. Layer 1 — Static Partition Pruning (Directory Metadata)',
    narrative:
      'Catalyst reads PartitionFilters (event_date = "2026-12-01") and immediately skips folders 2026-11-28, 2026-11-29, and 2026-11-30 before opening a single Parquet file!',
  },
  {
    title: '2. Layer 2 — Parquet Footer Min/Max Row-Group Skipping',
    narrative:
      'Spark seeks to the Parquet Footer FIRST and checks min/max statistics for `amount`. When data is Sorted/Z-Ordered, Row Groups 0 & 1 ([10..850]) are skipped completely!',
  },
  {
    title: '3. Layer 3 — Columnar Projection (Vectorized Decode of 2/30 Columns)',
    narrative:
      'Instead of deserializing all 30 columns, Parquet only performs HTTP Range GETs on `tx_id` and `amount` column chunks—slashing 1,200 GB I/O down to 6.6 GB!',
  },
];

export const ParquetPruningSim: React.FC = () => {
  const anim = useStepAnimation(STEPS.length, 2000);
  const [sortedLayout, setSortedLayout] = useState(true);

  const partitions = ['2026-11-28', '2026-11-29', '2026-11-30', '2026-12-01'];

  const rowGroups = sortedLayout
    ? [
        { id: 'RG 0', min: 10, max: 240, matches: false },
        { id: 'RG 1', min: 250, max: 880, matches: false },
        { id: 'RG 2', min: 890, max: 1450, matches: true },
      ]
    : [
        { id: 'RG 0', min: 12, max: 1320, matches: true },
        { id: 'RG 1', min: 18, max: 1400, matches: true },
        { id: 'RG 2', min: 10, max: 1450, matches: true },
      ];

  const scannedGb =
    anim.step === 0
      ? '1,200 GB'
      : anim.step === 1
        ? '300 GB (75% pruned)'
        : anim.step === 2
          ? sortedLayout
            ? '100 GB (Row Groups skipped!)'
            : '300 GB (Unsorted -> 0 RG skipped!)'
          : sortedLayout
            ? '6.6 GB (99.4% I/O Eliminated!)'
            : '20.0 GB (Columns pruned, RGs unskipped)';

  return (
    <div className="space-y-4">
      <SimulatorControls
        isPlaying={anim.isPlaying}
        onTogglePlay={anim.togglePlay}
        onStepBack={anim.stepBack}
        onStepForward={anim.stepForward}
        onReset={anim.reset}
        step={anim.step}
        totalSteps={STEPS.length}
        stepTitle={STEPS[anim.step].title}
        stepNarrative={STEPS[anim.step].narrative}
        speed={anim.speed}
        onCycleSpeed={anim.cycleSpeed}
        extraControls={
          <button
            type="button"
            onClick={() => setSortedLayout((v) => !v)}
            className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold transition ${
              sortedLayout
                ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'border-rose-500/50 bg-rose-500/15 text-rose-700 dark:text-rose-300'
            }`}
          >
            File Layout: {sortedLayout ? 'Sorted / Z-Ordered' : 'Unsorted Random'}
          </button>
        }
      />

      <div className="stage-dots rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-4 sm:p-5 space-y-4">
        <div className="space-y-1.5">
          <div className="font-mono text-[11px] font-bold uppercase text-indigo-600 dark:text-indigo-300">
            Layer 1: Date Partition Directories (WHERE event_date = '2026-12-01')
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-xs">
            {partitions.map((p) => {
              const pruned = anim.step >= 1 && p !== '2026-12-01';
              return (
                <div
                  key={p}
                  className={`rounded-xl border p-2.5 text-center transition-all ${
                    pruned
                      ? 'border-[var(--border-subtle)] bg-[var(--bg-node)]/40 text-[var(--text-muted)] line-through opacity-50'
                      : 'border-indigo-500 bg-indigo-50 text-indigo-800 font-bold dark:bg-indigo-500/15 dark:text-indigo-200'
                  }`}
                >
                  <div>event_date={p}</div>
                  <div className="mt-0.5 text-[10px] font-normal">
                    {pruned ? 'PRUNED (0 bytes)' : 'Active (300 GB)'}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="font-mono text-[11px] font-bold uppercase text-amber-600 dark:text-amber-300">
            Layer 2: Parquet Row Groups Inside 2026-12-01 (PushedFilter: amount &gt; 900)
          </div>
          <div className="grid gap-2.5 sm:grid-cols-3 font-mono text-xs">
            {rowGroups.map((rg) => {
              const skipped = anim.step >= 2 && !rg.matches;
              return (
                <div
                  key={rg.id}
                  className={`rounded-xl border p-3 transition-all ${
                    skipped
                      ? 'border-[var(--border-subtle)] bg-[var(--bg-node)]/45 text-[var(--text-muted)] opacity-55'
                      : 'border-amber-500/50 bg-amber-50/70 text-amber-900 dark:bg-amber-500/10 dark:text-amber-100'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold">{rg.id} (128MB)</span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${
                        skipped
                          ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                          : 'bg-amber-500/25 text-amber-800 dark:text-amber-200'
                      }`}
                    >
                      {skipped ? 'SKIPPED VIA FOOTER' : 'MUST READ'}
                    </span>
                  </div>
                  <div className="mt-1.5 text-[11px]">
                    Footer: min=<strong>{rg.min}</strong>, max=<strong>{rg.max}</strong>
                  </div>

                  {!skipped && anim.step >= 3 && (
                    <div className="mt-2 flex gap-1 text-[9px]">
                      <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-emerald-700 dark:text-emerald-200">
                        tx_id ✓
                      </span>
                      <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-emerald-700 dark:text-emerald-200">
                        amount ✓
                      </span>
                      <span className="rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[var(--text-muted)]">
                        +28 skipped
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-node)] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
          <span>Total S3/Disk Bytes Read:</span>
          <strong className="text-sm text-emerald-600 dark:text-emerald-400">{scannedGb}</strong>
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { StoryboardFrame, StoryStep } from '../visuals/StoryboardFrame';
import { useStepAnimation } from '../../hooks/useStepAnimation';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';

const CODE = [
  'df = spark.read.parquet("s3://200gb_sales/")',
  'clean = df.filter(F.col("amount") > 50)',
  'res = clean.groupBy("country").sum("amount")',
  'res.write.parquet("s3://out_totals/")',
];

const STEPS: StoryStep[] = [
  {
    title: '1. FileScan Splits 200 GB Into Parallel Partitions',
    caption:
      'Instead of loading 200 GB onto 1 computer like Pandas, Spark slices the Parquet files into 128 MB Partitions so multiple workers read simultaneously.',
    activeLines: [0],
    deepNote:
      'For splittable formats (Parquet, ORC, uncompressed CSV), FilePartition groups or slices byte ranges up to spark.sql.files.maxPartitionBytes (128 MB default). Unsplittable .csv.gz files trap all 200 GB in 1 partition!',
  },
  {
    title: '2. Narrow Filter Runs Locally Inside Each Worker',
    caption:
      'Every worker filters its own partition in parallel—dropping low-value rows right in memory with zero network traffic between machines.',
    activeLines: [1],
  },
  {
    title: '3. Partial Sum & Distributed Output',
    caption:
      'Each worker computes partial country sums locally, merges by country, and writes parallel output files directly to cloud storage.',
    activeLines: [2, 3],
  },
];

const ROWS = [
  { id: 101, country: 'JP', amt: 240, p: 0, keep: true },
  { id: 102, country: 'US', amt: 25, p: 1, keep: false },
  { id: 103, country: 'IN', amt: 190, p: 2, keep: true },
  { id: 104, country: 'JP', amt: 120, p: 3, keep: true },
];

export const SingleVsDistributedSim: React.FC = () => {
  const anim = useStepAnimation(STEPS.length, 2300);
  const [mode, setMode] = useState<'spark' | 'pandas' | 'gzip'>('spark');

  return (
    <StoryboardFrame
      codeLines={CODE}
      steps={STEPS}
      step={anim.step}
      onSelectStep={(i) => {
        anim.setIsPlaying(false);
        anim.setStep(i);
      }}
      isPlaying={anim.isPlaying}
      onTogglePlay={anim.togglePlay}
      onStepBack={anim.stepBack}
      onStepForward={anim.stepForward}
      onReset={anim.reset}
      speed={anim.speed}
      onCycleSpeed={anim.cycleSpeed}
      controls={
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['spark', 'Spark Parquet (4 Workers)'],
              ['pandas', 'Pandas (1 Machine OOM)'],
              ['gzip', 'Spark .csv.gz Trap'],
            ] as const
          ).map(([m, label]) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold transition ${
                mode === m
                  ? m === 'spark'
                    ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'border-rose-500/50 bg-rose-500/15 text-rose-700 dark:text-rose-300'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      }
    >
      {mode === 'pandas' ? (
        <div className="rounded-xl border border-rose-400/50 bg-rose-50/80 p-4 space-y-3 dark:bg-rose-950/25">
          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
            <span className="font-bold text-rose-700 dark:text-rose-300">
              Single Machine Python (32 GB RAM)
            </span>
            <span className="rounded bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-700 dark:text-rose-200">
              {anim.step >= 1 ? 'MemoryError: Unable to allocate 600 GiB' : 'Loading 200 GB CSV...'}
            </span>
          </div>
          <div className="h-3 overflow-hidden rounded-full bg-rose-200/60 dark:bg-slate-900">
            <div
              className="h-full bg-rose-500 transition-all duration-700"
              style={{ width: anim.step === 0 ? '60%' : '100%' }}
            />
          </div>
          <div className="grid grid-cols-2 gap-2 pt-1 font-mono text-[11px]">
            {ROWS.map((r) => (
              <div
                key={r.id}
                className="rounded-lg border border-rose-300/60 bg-[var(--bg-node)] px-2.5 py-1.5 text-[var(--text-secondary)] dark:border-rose-500/30"
              >
                Row({r.id}, "{r.country}", ${r.amt})
              </div>
            ))}
          </div>
          {anim.step >= 1 && (
            <div className="flex items-center gap-2 text-xs text-rose-700 dark:text-rose-200">
              <AlertTriangle className="h-4 w-4 text-rose-500" />
              All 200 GB jammed into 1 CPU core &amp; 1 RAM pool — process killed!
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            {[0, 1, 2, 3].map((w) => {
              const idleGzip = mode === 'gzip' && w > 0;
              const activeRows =
                mode === 'gzip' ? (w === 0 ? ROWS : []) : ROWS.filter((r) => r.p === w);

              return (
                <div
                  key={w}
                  className={`rounded-xl border p-3 transition-all duration-500 ${
                    idleGzip
                      ? 'border-[var(--border-subtle)] bg-[var(--bg-node)]/50 opacity-50'
                      : mode === 'gzip'
                        ? 'border-rose-400/60 bg-rose-50/60 dark:bg-rose-950/20'
                        : 'border-indigo-500/30 bg-[var(--bg-node)] shadow-xs'
                  }`}
                >
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <span className="font-bold text-indigo-700 dark:text-indigo-300">
                      Worker Core #{w}
                    </span>
                    <span className="text-[10px] text-[var(--text-muted)]">
                      {idleGzip
                        ? 'IDLE (0 splits!)'
                        : mode === 'gzip'
                          ? '200GB .gz JAM!'
                          : `Partition P${w} (128MB)`}
                    </span>
                  </div>

                  <div className="mt-2.5 space-y-1.5 font-mono text-[11px]">
                    {activeRows.map((r) => {
                      const filteredOut = anim.step >= 1 && !r.keep;
                      return (
                        <div
                          key={r.id}
                          className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 transition-all duration-500 ${
                            filteredOut
                              ? 'border-rose-300 bg-rose-50 text-rose-500/70 line-through opacity-55 dark:border-rose-500/30 dark:bg-rose-950/20 dark:text-rose-400/60'
                              : anim.step >= 2
                                ? 'border-emerald-500/45 bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200'
                                : 'border-[var(--border-subtle)] bg-[var(--bg-stage)] text-[var(--text-primary)]'
                          }`}
                        >
                          <span>
                            id={r.id} ({r.country})
                          </span>
                          <span className="font-bold">${r.amt}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {anim.step === 2 && mode === 'spark' && (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-50 px-3 py-2 font-mono text-xs text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              Output Written in Parallel: JP=$360, IN=$190 (US=$25 dropped before shuffle!)
            </div>
          )}
        </div>
      )}
    </StoryboardFrame>
  );
};

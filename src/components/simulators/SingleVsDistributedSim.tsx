import React, { useState } from 'react';
import { StoryboardFrame, StoryStep } from '../visuals/StoryboardFrame';
import { FlowPipe } from '../visuals/FlowPipe';
import { useStepAnimation } from '../../hooks/useStepAnimation';
import { AlertTriangle, CheckCircle2, Database, HardDrive } from 'lucide-react';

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
      'Instead of loading 200 GB onto 1 computer like Pandas, Spark slices splittable Parquet files into 128 MB Partitions so 4 workers pull slices simultaneously.',
    activeLines: [0],
    deepNote:
      'For splittable formats (Parquet, ORC, uncompressed CSV), FilePartition groups byte ranges up to spark.sql.files.maxPartitionBytes (128 MB default). Unsplittable .csv.gz files trap all 200 GB in 1 partition!',
  },
  {
    title: '2. Narrow Filter Runs Locally Inside Each Worker',
    caption:
      'Every worker filters its own partition in parallel — dropping rows where amount <= 50 right inside local RAM with zero cross-network chatter.',
    activeLines: [1],
  },
  {
    title: '3. Partial Sum & Distributed Cloud Output',
    caption:
      'Workers merge country totals and stream final Parquet part-files directly to S3 in parallel.',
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
              className={`cursor-pointer rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold transition ${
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
        <div className="grid items-center gap-3 md:grid-cols-11">
          <div className="md:col-span-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-node)] p-3 font-mono text-xs">
            <div className="flex items-center gap-1.5 font-bold text-amber-600 dark:text-amber-300">
              <Database className="h-4 w-4" />
              200 GB Dataset
            </div>
            <p className="mt-1 text-[10px] text-[var(--text-muted)]">Unpartitioned single file read into 1 Python process</p>
          </div>

          <div className="md:col-span-2">
            <FlowPipe label="ALL 200 GB →" tone="rose" active packets={3} durationSec={1.1} />
          </div>

          <div className="md:col-span-6 rounded-xl border border-rose-500/60 bg-rose-50/80 p-4 space-y-3 dark:bg-rose-950/25">
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
              <span className="font-bold text-rose-700 dark:text-rose-300">
                Single Machine Python (32 GB RAM)
              </span>
              <span className="rounded bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-700 dark:text-rose-200">
                {anim.step >= 1 ? 'MemoryError: Unable to allocate 600 GiB' : 'Buffering 200 GB...'}
              </span>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-rose-200/60 dark:bg-slate-900">
              <div
                className="h-full bg-rose-500 transition-all duration-700"
                style={{ width: anim.step === 0 ? '65%' : '100%' }}
              />
            </div>
            {anim.step >= 1 && (
              <div className="flex items-center gap-2 text-xs font-semibold text-rose-700 dark:text-rose-200">
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-500" />
                1 CPU core + 1 RAM pool saturates immediately and crashes!
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid items-center gap-3 md:grid-cols-12">
            {/* Source Cloud Storage */}
            <div className="md:col-span-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-node)] p-3 font-mono text-[11px] space-y-2">
              <div className="flex items-center gap-1.5 font-bold text-sky-600 dark:text-sky-300">
                <HardDrive className="h-4 w-4" />
                S3 Source ({mode === 'gzip' ? '.csv.gz' : 'Parquet'})
              </div>
              <div className="grid grid-cols-2 gap-1 text-[10px]">
                {[0, 1, 2, 3].map((p) => (
                  <div
                    key={p}
                    className={`rounded border px-1.5 py-1 text-center ${
                      mode === 'gzip' && p > 0
                        ? 'border-[var(--border-subtle)] opacity-35 line-through'
                        : 'border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300 font-bold'
                    }`}
                  >
                    {mode === 'gzip' && p === 0 ? '200GB .gz' : `Slice P${p}`}
                  </div>
                ))}
              </div>
            </div>

            {/* Parallel Split Pipe */}
            <div className="md:col-span-2">
              <FlowPipe
                label={mode === 'gzip' ? '1 Stream Only!' : '4 Parallel Splits'}
                tone={mode === 'gzip' ? 'rose' : 'indigo'}
                active
                packets={mode === 'gzip' ? 1 : 3}
                durationSec={1.3}
              />
            </div>

            {/* 4 Worker Cores Grid */}
            <div className="md:col-span-5 grid gap-2 sm:grid-cols-2">
              {[0, 1, 2, 3].map((w) => {
                const idleGzip = mode === 'gzip' && w > 0;
                const activeRows =
                  mode === 'gzip' ? (w === 0 ? ROWS : []) : ROWS.filter((r) => r.p === w);

                return (
                  <div
                    key={w}
                    className={`rounded-xl border p-2.5 transition-all duration-500 ${
                      idleGzip
                        ? 'border-[var(--border-subtle)] bg-[var(--bg-node)]/45 opacity-45'
                        : mode === 'gzip'
                          ? 'border-rose-400/60 bg-rose-50/60 dark:bg-rose-950/20'
                          : 'border-indigo-500/35 bg-[var(--bg-node)] shadow-xs'
                    }`}
                  >
                    <div className="flex items-center justify-between font-mono text-[10.5px]">
                      <span className="font-bold text-indigo-700 dark:text-indigo-300">
                        Core #{w}
                      </span>
                      <span className="text-[9.5px] text-[var(--text-muted)]">
                        {idleGzip
                          ? 'IDLE'
                          : mode === 'gzip'
                            ? '200GB JAM!'
                            : `Partition P${w}`}
                      </span>
                    </div>

                    <div className="mt-1.5 space-y-1 font-mono text-[10px]">
                      {activeRows.map((r) => {
                        const filteredOut = anim.step >= 1 && !r.keep;
                        return (
                          <div
                            key={r.id}
                            className={`flex items-center justify-between rounded border px-2 py-1 transition-all duration-500 ${
                              filteredOut
                                ? 'border-rose-300 bg-rose-50 text-rose-500/75 line-through opacity-60 dark:border-rose-500/30 dark:bg-rose-950/25'
                                : anim.step >= 2
                                  ? 'border-emerald-500/45 bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200 font-bold'
                                  : 'border-[var(--border-subtle)] bg-[var(--bg-stage)] text-[var(--text-primary)]'
                            }`}
                          >
                            <span>
                              {r.country} (#{r.id})
                            </span>
                            <span>${r.amt}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Parallel Output Pipe */}
            <div className="md:col-span-2">
              <FlowPipe
                label={anim.step >= 2 ? 'Parallel S3 ✓' : anim.step === 1 ? 'Filtering...' : 'Queued'}
                tone={mode === 'gzip' ? 'amber' : anim.step >= 2 ? 'emerald' : 'indigo'}
                active={anim.step >= 2}
                packets={mode === 'gzip' ? 1 : 3}
              />
            </div>
          </div>

          {anim.step === 2 && mode === 'spark' && (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-50 px-3 py-2 font-mono text-xs text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              Written in Parallel: JP=$360, IN=$190 (US=$25 dropped locally inside Core #1 before shuffle!)
            </div>
          )}
        </div>
      )}
    </StoryboardFrame>
  );
};

import React, { useState } from 'react';
import { StoryboardFrame, StoryStep } from '../visuals/StoryboardFrame';
import { useStepAnimation } from '../../hooks/useStepAnimation';

const CODE = [
  'stream.withWatermark("event_time", "10 minutes")',
  '      .groupBy(F.window("event_time", "5 minutes"))',
  '      .count()',
  '      .writeStream.outputMode("append")',
];

const STEPS: StoryStep[] = [
  {
    title: 'Batch 0: Initial Events 10:02 & 10:04 Arrive',
    caption:
      'Window [10:00, 10:05) opens in RocksDB State Store with count = 2. Max event time = 10:04.',
    activeLines: [1, 2],
  },
  {
    title: 'Batch 1: Event 10:12 Advances the Watermark!',
    caption:
      'Watermark = maxEventTime (10:12) - delay (10m or 5m). Notice Append mode waits until Watermark crosses 10:05 before writing!',
    activeLines: [0, 3],
  },
  {
    title: 'Batch 2: Late Event E4 (10:03) Arrives Out-of-Order!',
    caption:
      'With 10m watermark (10:02 <= 10:03), late event E4 is ACCEPTED and updates [10:00, 10:05) -> 3! With 5m watermark (10:07 > 10:03), E4 is DROPPED!',
    activeLines: [0, 1],
  },
  {
    title: 'Batch 3: Event 10:17 Evicts & Finalizes [10:00, 10:05)',
    caption:
      'Watermark crosses 10:05 -> Window [10:00, 10:05) is finalized, emitted to Parquet/Delta, and PURGED from RocksDB memory forever!',
    activeLines: [3],
  },
];

export const StructuredStreamingSim: React.FC = () => {
  const anim = useStepAnimation(STEPS.length, 2400);
  const [delayMin, setDelayMin] = useState<10 | 5>(10);
  const [outputMode, setOutputMode] = useState<'append' | 'update'>('append');

  const maxMin = [4, 12, 13, 17][anim.step];
  const watermarkMin = maxMin - delayMin;
  const e4Accepted = 3 >= 12 - delayMin;
  const win0Count = 2 + (anim.step >= 2 && e4Accepted ? 1 : 0);
  const win0Evicted = watermarkMin > 5;

  const fmt = (m: number) =>
    m < 0 ? `09:${String(60 + m).padStart(2, '0')}` : `10:${String(m).padStart(2, '0')}`;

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
          <button
            type="button"
            onClick={() => setDelayMin((d) => (d === 10 ? 5 : 10))}
            className="rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-2.5 py-1 font-mono text-[11px] font-semibold text-indigo-700 dark:text-indigo-300"
          >
            Watermark: "{delayMin}m"
          </button>
          <button
            type="button"
            onClick={() => setOutputMode((m) => (m === 'append' ? 'update' : 'append'))}
            className="rounded-lg border border-orange-500/40 bg-orange-500/15 px-2.5 py-1 font-mono text-[11px] font-semibold text-orange-700 dark:text-orange-300"
          >
            Mode: {outputMode}
          </button>
        </div>
      }
    >
      <div className="space-y-4 font-mono text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-node)] px-3.5 py-2 text-[11px]">
          <span>
            Max Event: <strong className="text-indigo-600 dark:text-indigo-300">{fmt(maxMin)}</strong>
          </span>
          <span>
            Watermark: <strong className="text-amber-600 dark:text-amber-300">{fmt(watermarkMin)}</strong>
          </span>
          <span>
            Late E4 (10:03):{' '}
            <strong
              className={
                anim.step < 2
                  ? 'text-[var(--text-muted)]'
                  : e4Accepted
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
              }
            >
              {anim.step < 2 ? 'Pending' : e4Accepted ? 'ACCEPTED ✓' : 'DROPPED ✕'}
            </strong>
          </span>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          <div
            className={`rounded-xl border p-3.5 transition ${
              win0Evicted
                ? 'border-emerald-500/60 bg-emerald-50/80 dark:bg-emerald-950/20'
                : 'border-indigo-500/50 bg-[var(--bg-node)]'
            }`}
          >
            <div className="flex justify-between text-[10.5px]">
              <span className="font-bold">[10:00, 10:05)</span>
              <span
                className={
                  win0Evicted
                    ? 'text-emerald-700 dark:text-emerald-300 font-bold'
                    : 'text-indigo-600 dark:text-indigo-300 font-bold'
                }
              >
                {win0Evicted ? 'EVICTED ✓' : 'IN STATE'}
              </span>
            </div>
            <div className="mt-2 text-lg font-bold text-indigo-700 dark:text-indigo-300">
              count = {win0Count}
            </div>
            <div className="mt-1 text-[10px] text-[var(--text-muted)]">
              {outputMode === 'append'
                ? win0Evicted
                  ? 'Emitted final row to S3!'
                  : 'Held until WM > 10:05'
                : `Emitted count=${win0Count} live`}
            </div>
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-node)] p-3.5">
            <div className="flex justify-between text-[10.5px]">
              <span className="font-bold">[10:10, 10:15)</span>
              <span className="text-indigo-600 dark:text-indigo-300">
                {anim.step >= 1 ? 'IN STATE' : 'EMPTY'}
              </span>
            </div>
            <div className="mt-2 text-lg font-bold text-indigo-700 dark:text-indigo-300">
              count = {anim.step >= 2 ? 2 : anim.step >= 1 ? 1 : 0}
            </div>
            <div className="mt-1 text-[10px] text-[var(--text-muted)]">Waiting for WM &gt; 10:15</div>
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-node)] p-3.5">
            <div className="flex justify-between text-[10.5px]">
              <span className="font-bold">[10:15, 10:20)</span>
              <span className="text-indigo-600 dark:text-indigo-300">
                {anim.step >= 3 ? 'IN STATE' : 'EMPTY'}
              </span>
            </div>
            <div className="mt-2 text-lg font-bold text-indigo-700 dark:text-indigo-300">
              count = {anim.step >= 3 ? 1 : 0}
            </div>
            <div className="mt-1 text-[10px] text-[var(--text-muted)]">
              {anim.step >= 3 ? 'Opened by E6 (10:17)' : 'No events yet'}
            </div>
          </div>
        </div>
      </div>
    </StoryboardFrame>
  );
};

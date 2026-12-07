import React, { useState } from 'react';
import { SimulatorControls } from '../SimulatorControls';
import { useStepAnimation } from '../../hooks/useStepAnimation';

interface BatchSpec {
  batchLabel: string;
  incoming: { id: string; eventTime: string; eventMin: number; note?: string }[];
  maxEventTime: string;
  maxEventMin: number;
}

const BATCHES: BatchSpec[] = [
  {
    batchLabel: 'Micro-Batch 0 (Initial In-Order Events)',
    incoming: [
      { id: 'E1', eventTime: '10:02', eventMin: 2 },
      { id: 'E2', eventTime: '10:04', eventMin: 4 },
    ],
    maxEventTime: '10:04',
    maxEventMin: 4,
  },
  {
    batchLabel: 'Micro-Batch 1 (New Event 10:12 Pushes Watermark Forward!)',
    incoming: [{ id: 'E3', eventTime: '10:12', eventMin: 12 }],
    maxEventTime: '10:12',
    maxEventMin: 12,
  },
  {
    batchLabel: 'Micro-Batch 2 (Late Out-of-Order Event 10:03 Arrives!)',
    incoming: [
      { id: 'E4 (LATE)', eventTime: '10:03', eventMin: 3, note: 'Out-of-order!' },
      { id: 'E5', eventTime: '10:13', eventMin: 13 },
    ],
    maxEventTime: '10:13',
    maxEventMin: 13,
  },
  {
    batchLabel: 'Micro-Batch 3 (10:17 Advances Watermark Past Window [10:00, 10:05))',
    incoming: [{ id: 'E6', eventTime: '10:17', eventMin: 17 }],
    maxEventTime: '10:17',
    maxEventMin: 17,
  },
];

export const StructuredStreamingSim: React.FC = () => {
  const anim = useStepAnimation(BATCHES.length, 2200);
  const [delayMin, setDelayMin] = useState<10 | 5>(10);
  const [outputMode, setOutputMode] = useState<'append' | 'update'>('append');

  // Compute state up to anim.step deterministically
  let watermarkMin = -10;
  let win0Count = 0; // [10:00, 10:05)
  let win1Count = 0; // [10:10, 10:15)
  let win2Count = 0; // [10:15, 10:20)
  let win0Evicted = false;
  let win0Emitted = false;
  let droppedLate = false;

  for (let b = 0; b <= anim.step; b++) {
    const batch = BATCHES[b];
    // Evaluate incoming events against current watermark BEFORE advancing watermark
    for (const ev of batch.incoming) {
      if (ev.eventMin < watermarkMin) {
        droppedLate = true;
        continue;
      }
      if (ev.eventMin < 5) win0Count++;
      else if (ev.eventMin >= 10 && ev.eventMin < 15) win1Count++;
      else if (ev.eventMin >= 15) win2Count++;
    }
    // Advance watermark at end of batch: maxEventMin - delayMin
    watermarkMin = Math.max(watermarkMin, batch.maxEventMin - delayMin);
    if (watermarkMin > 5) {
      win0Evicted = true;
      win0Emitted = true;
    }
  }

  const formatMin = (m: number) => {
    if (m < 0) return '09:' + String(60 + m).padStart(2, '0');
    return '10:' + String(m).padStart(2, '0');
  };

  const narrative =
    anim.step === 2
      ? delayMin === 10
        ? `Previous Watermark was 10:02 (10:12 - 10m). Late event 10:03 >= 10:02, so Spark ACCEPTS E4 and updates [10:00, 10:05) in State Store!`
        : `Previous Watermark was 10:07 (10:12 - 5m). Late event 10:03 < 10:07, so Spark DROPS E4! Window [10:00, 10:05) was already evicted!`
      : anim.step === 3
        ? `Watermark crossed 10:05 (now ${formatMin(watermarkMin)})! Window [10:00, 10:05) is finalized, EVICTED from RocksDB State Store, and safely emitted in Append mode.`
        : `Watermark = maxEventTime (${BATCHES[anim.step].maxEventTime}) - ${delayMin}m = ${formatMin(watermarkMin)}. Notice ${
            outputMode === 'append'
              ? 'Append mode holds [10:00, 10:05) until Watermark > 10:05!'
              : 'Update mode emits every updated count immediately per micro-batch!'
          }`;

  return (
    <div className="space-y-4">
      <SimulatorControls
        isPlaying={anim.isPlaying}
        onTogglePlay={anim.togglePlay}
        onStepBack={anim.stepBack}
        onStepForward={anim.stepForward}
        onReset={anim.reset}
        step={anim.step}
        totalSteps={BATCHES.length}
        stepTitle={BATCHES[anim.step].batchLabel}
        stepNarrative={narrative}
        speed={anim.speed}
        onCycleSpeed={anim.cycleSpeed}
        extraControls={
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setDelayMin((d) => (d === 10 ? 5 : 10))}
              className="rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1 font-mono text-[11px] text-cyan-300"
            >
              withWatermark: "{delayMin} minutes"
            </button>
            <button
              type="button"
              onClick={() => setOutputMode((m) => (m === 'append' ? 'update' : 'append'))}
              className="rounded-lg border border-orange-500/40 bg-orange-500/10 px-2.5 py-1 font-mono text-[11px] text-orange-300"
            >
              outputMode("{outputMode}")
            </button>
          </div>
        }
      />

      <div className="sim-grid-bg rounded-xl border border-[var(--border-subtle)] bg-[#080d18] p-4 sm:p-5 text-slate-100 space-y-4">
        {/* Watermark Banner */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/80 px-4 py-2.5 font-mono text-xs">
          <div>
            Max Event Time:{' '}
            <strong className="text-cyan-300">{BATCHES[anim.step].maxEventTime}</strong>
          </div>
          <div>
            Current Watermark:{' '}
            <strong className="text-amber-300">{formatMin(watermarkMin)}</strong>
          </div>
          <div>
            Late Event Status:{' '}
            <strong className={droppedLate ? 'text-rose-400' : 'text-emerald-400'}>
              {droppedLate ? 'E4 (10:03) DROPPED (> watermark)' : 'All Arrived Events Accepted'}
            </strong>
          </div>
        </div>

        {/* Incoming Batch + Active State Store */}
        <div className="grid gap-4 md:grid-cols-3 font-mono text-xs">
          {/* Window [10:00, 10:05) */}
          <div
            className={`rounded-xl border p-3.5 transition ${
              win0Evicted
                ? 'border-emerald-500/50 bg-emerald-950/15'
                : 'border-cyan-500/50 bg-slate-900/85'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-white">Window [10:00, 10:05)</span>
              <span
                className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${
                  win0Evicted
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-cyan-500/20 text-cyan-300'
                }`}
              >
                {win0Evicted ? 'EVICTED FROM RAM' : 'ACTIVE IN STATE'}
              </span>
            </div>
            <div className="mt-2 text-lg font-bold text-cyan-300">count = {win0Count}</div>
            <div className="mt-1 text-[10px] text-slate-400">
              {outputMode === 'append'
                ? win0Emitted
                  ? 'Sink: EMITTED Final Row (count=' + win0Count + ')'
                  : 'Sink: Held back (waiting for Watermark > 10:05)'
                : 'Sink: Emits count=' + win0Count + ' immediately on update'}
            </div>
          </div>

          {/* Window [10:10, 10:15) */}
          <div className="rounded-xl border border-slate-700 bg-slate-900/80 p-3.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-white">Window [10:10, 10:15)</span>
              <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 text-[9px] font-bold text-cyan-300">
                {win1Count > 0 ? 'ACTIVE IN STATE' : 'EMPTY'}
              </span>
            </div>
            <div className="mt-2 text-lg font-bold text-cyan-300">count = {win1Count}</div>
            <div className="mt-1 text-[10px] text-slate-400">
              {outputMode === 'append'
                ? 'Waiting for Watermark > 10:15'
                : win1Count > 0
                  ? 'Emitted on Batch update'
                  : 'No events yet'}
            </div>
          </div>

          {/* Window [10:15, 10:20) */}
          <div className="rounded-xl border border-slate-700 bg-slate-900/80 p-3.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-white">Window [10:15, 10:20)</span>
              <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 text-[9px] font-bold text-cyan-300">
                {win2Count > 0 ? 'ACTIVE IN STATE' : 'EMPTY'}
              </span>
            </div>
            <div className="mt-2 text-lg font-bold text-cyan-300">count = {win2Count}</div>
            <div className="mt-1 text-[10px] text-slate-400">
              {win2Count > 0 ? 'Opened by E6 (10:17)' : 'No events yet'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

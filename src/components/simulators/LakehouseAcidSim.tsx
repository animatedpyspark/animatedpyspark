import React, { useState } from 'react';
import { StoryboardFrame, StoryStep } from '../visuals/StoryboardFrame';
import { useStepAnimation } from '../../hooks/useStepAnimation';
import { ShieldCheck, AlertTriangle } from 'lucide-react';

const CODE = [
  'MERGE INTO lake.orders t USING updates s',
  'ON t.id = s.id AND t.date >= "2026-12-01"',
  'WHEN MATCHED THEN UPDATE SET t.amt = s.amt',
  'WHEN NOT MATCHED THEN INSERT *',
];

const STEPS: StoryStep[] = [
  {
    title: '0. Snapshot Version 0 Active (_delta_log/000000.json)',
    caption:
      'Readers query Version 0 pointing to immutable Parquet files [part-A.parquet, part-B.parquet].',
    activeLines: [0],
  },
  {
    title: '1. Pass 1 Prunes part-A & Writes New part-C Invisibly',
    caption:
      'Using _delta_log min/max stats, Spark skips part-A completely and writes updated rows into new part-C.parquet—while readers STILL see Version 0!',
    activeLines: [1, 2, 3],
  },
  {
    title: '2. Atomic Commit: _delta_log/000001.json',
    caption:
      'Delta/Iceberg commits 000001.json: {remove: part-B, add: part-C}. Even if a job crashes mid-write, Version 0 never gets corrupted!',
    activeLines: [0, 2],
  },
];

export const LakehouseAcidSim: React.FC = () => {
  const anim = useStepAnimation(STEPS.length, 2400);
  const [crashTest, setCrashTest] = useState(false);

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
      onReset={() => {
        setCrashTest(false);
        anim.reset();
      }}
      speed={anim.speed}
      onCycleSpeed={anim.cycleSpeed}
      controls={
        <button
          type="button"
          onClick={() => setCrashTest((v) => !v)}
          className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold transition ${
            crashTest
              ? 'border-rose-500/60 bg-rose-500/15 text-rose-700 dark:text-rose-300'
              : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
          }`}
        >
          {crashTest ? 'Simulated Crash Mid-Write (v0 Safe!)' : 'Normal Atomic Commit'}
        </button>
      }
    >
      <div className="grid gap-4 md:grid-cols-2 font-mono text-xs">
        <div className="rounded-xl border border-indigo-500/35 bg-[var(--bg-node)] p-3.5 space-y-2 shadow-xs">
          <div className="flex items-center gap-1.5 font-bold text-indigo-700 dark:text-indigo-300">
            <ShieldCheck className="h-4 w-4 text-emerald-500" />
            _delta_log/ MVCC Ledger
          </div>
          <div className="rounded-lg border border-emerald-500/35 bg-emerald-50/70 p-2.5 text-[11px] dark:bg-emerald-950/25">
            <div className="font-bold text-emerald-700 dark:text-emerald-300">
              000000.json (v0 Active)
            </div>
            <div className="text-[var(--text-secondary)]">+ add: part-A, part-B</div>
          </div>
          {anim.step >= 2 && !crashTest && (
            <div className="rounded-lg border border-indigo-500/50 bg-indigo-50/80 p-2.5 text-[11px] dark:bg-indigo-500/15">
              <div className="font-bold text-indigo-700 dark:text-indigo-200">
                000001.json (v1 Atomic!)
              </div>
              <div className="text-amber-700 dark:text-amber-300">- remove: part-B</div>
              <div className="text-emerald-700 dark:text-emerald-300">+ add: part-C</div>
            </div>
          )}
          {crashTest && anim.step >= 1 && (
            <div className="flex items-center gap-2 rounded-lg border border-rose-500/50 bg-rose-500/15 p-2.5 text-[11px] text-rose-700 dark:text-rose-200">
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-500" />
              Crashed before 000001.json! Concurrent readers see 100% clean v0!
            </div>
          )}
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-node)] p-3.5 space-y-2 text-[11px] shadow-xs">
          <div className="font-bold text-orange-600 dark:text-orange-300">
            S3 Parquet Data Files
          </div>
          <div className="rounded border border-emerald-500/35 bg-[var(--bg-stage)] px-3 py-2 text-emerald-700 dark:text-emerald-200">
            part-A.parquet (Skipped via min/max stats!)
          </div>
          <div className="rounded border border-amber-500/35 bg-[var(--bg-stage)] px-3 py-2 text-amber-700 dark:text-amber-200">
            part-B.parquet {anim.step >= 2 && !crashTest ? '(Kept for Time Travel v0)' : '(Active v0)'}
          </div>
          {anim.step >= 1 && (
            <div
              className={`rounded border px-3 py-2 ${
                crashTest
                  ? 'border-rose-500/40 bg-rose-50 text-rose-700 dark:bg-rose-950/20 dark:text-rose-300'
                  : 'border-indigo-500/50 bg-indigo-50 text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-200'
              }`}
            >
              part-C.parquet{' '}
              {crashTest
                ? '(Orphaned — ignored!)'
                : anim.step === 1
                  ? '(Staging...)'
                  : '(Active v1 ✓)'}
            </div>
          )}
        </div>
      </div>
    </StoryboardFrame>
  );
};

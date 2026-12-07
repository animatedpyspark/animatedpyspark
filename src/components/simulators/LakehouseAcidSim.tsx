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
    deepNote: 'With Deletion Vectors enabled, small updates/deletes write a tiny Roaring Bitmap sidecar instead of rewriting the whole 1 GB Parquet file!',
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
              ? 'border-rose-500 bg-rose-500/20 text-rose-300'
              : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
          }`}
        >
          {crashTest ? 'Simulated Crash Mid-Write (v0 Safe!)' : 'Normal Atomic Commit'}
        </button>
      }
    >
      <div className="grid gap-4 md:grid-cols-2 font-mono text-xs">
        <div className="rounded-xl border border-cyan-500/40 bg-slate-900/80 p-3.5 space-y-2">
          <div className="flex items-center gap-1.5 font-bold text-cyan-300">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            _delta_log/ MVCC Ledger
          </div>
          <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/20 p-2.5 text-[11px]">
            <div className="font-bold text-emerald-300">000000.json (v0 Active)</div>
            <div className="text-slate-300">+ add: part-A, part-B</div>
          </div>
          {anim.step >= 2 && !crashTest && (
            <div className="rounded-lg border border-cyan-400 bg-cyan-500/15 p-2.5 text-[11px]">
              <div className="font-bold text-cyan-200">000001.json (v1 Atomic!)</div>
              <div className="text-amber-300">- remove: part-B</div>
              <div className="text-emerald-300">+ add: part-C</div>
            </div>
          )}
          {crashTest && anim.step >= 1 && (
            <div className="flex items-center gap-2 rounded-lg border border-rose-500/50 bg-rose-500/20 p-2.5 text-[11px] text-rose-200">
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
              Crashed before 000001.json! Concurrent readers see 100% clean v0!
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-700 bg-slate-900/80 p-3.5 space-y-2 text-[11px]">
          <div className="font-bold text-orange-300">S3 Parquet Data Files</div>
          <div className="rounded border border-emerald-500/35 bg-slate-950 px-3 py-2 text-emerald-200">
            part-A.parquet (Skipped via min/max stats!)
          </div>
          <div className="rounded border border-amber-500/35 bg-slate-950 px-3 py-2 text-amber-200">
            part-B.parquet {anim.step >= 2 && !crashTest ? '(Kept for Time Travel v0)' : '(Active v0)'}
          </div>
          {anim.step >= 1 && (
            <div
              className={`rounded border px-3 py-2 ${
                crashTest
                  ? 'border-rose-500/40 bg-rose-950/20 text-rose-300'
                  : 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
              }`}
            >
              part-C.parquet {crashTest ? '(Orphaned — ignored!)' : anim.step === 1 ? '(Staging...)' : '(Active v1 ✓)'}
            </div>
          )}
        </div>
      </div>
    </StoryboardFrame>
  );
};

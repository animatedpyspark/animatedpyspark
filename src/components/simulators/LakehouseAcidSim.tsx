import React, { useState } from 'react';
import { SimulatorControls } from '../SimulatorControls';
import { useStepAnimation } from '../../hooks/useStepAnimation';
import { ShieldCheck, AlertTriangle } from 'lucide-react';

const STEPS = [
  {
    title: '0. Version 0 Committed (_delta_log/000000.json)',
    narrative:
      'Active table snapshot points to immutable Parquet files [part-A.parquet, part-B.parquet]. Readers query Version 0 cleanly.',
  },
  {
    title: '1. MERGE INTO Executes 2-Pass Upsert (Writing part-C.parquet)',
    narrative:
      'Pass 1 identifies ONLY part-B.parquet as touched (part-A skipped!). Writers generate new part-C.parquet while concurrent readers STILL safely read Version 0!',
  },
  {
    title: '2. Atomic MVCC Commit (_delta_log/000001.json)',
    narrative:
      'Delta/Iceberg commits 000001.json: {remove: part-B, add: part-C} (or writes a Deletion Vector!). If the job crashed mid-write, raw Parquet would be corrupted—Delta keeps Version 0 intact!',
  },
  {
    title: '3. Time Travel (versionAsOf=0) & Compaction',
    narrative:
      'Old part-B remains untouched until VACUUM runs after retention (168h), enabling instant Time Travel rollback to Version 0!',
  },
];

export const LakehouseAcidSim: React.FC = () => {
  const anim = useStepAnimation(STEPS.length, 2000);
  const [simulateCrash, setSimulateCrash] = useState(false);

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
            onClick={() => setSimulateCrash((v) => !v)}
            className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] ${
              simulateCrash
                ? 'border-rose-500 bg-rose-500/20 text-rose-300'
                : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
            }`}
          >
            {simulateCrash ? 'Crash at Step 1 (Atomic Rollback!)' : 'Normal Commit Mode'}
          </button>
        }
      />

      <div className="sim-grid-bg rounded-xl border border-[var(--border-subtle)] bg-[#080d18] p-4 sm:p-5 text-slate-100 space-y-4">
        <div className="grid gap-4 md:grid-cols-2 font-mono text-xs">
          {/* _delta_log */}
          <div className="rounded-xl border border-cyan-500/45 bg-slate-900/80 p-4 space-y-2">
            <div className="flex items-center gap-1.5 font-bold text-cyan-300">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              _delta_log/ Transaction Log (MVCC)
            </div>

            <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/20 p-2.5 text-[11px]">
              <div className="font-bold text-emerald-300">000000.json (Version 0)</div>
              <div className="text-slate-300">+ add: part-A.parquet, part-B.parquet</div>
            </div>

            {anim.step >= 2 && !simulateCrash && (
              <div className="rounded-lg border border-cyan-400 bg-cyan-500/15 p-2.5 text-[11px]">
                <div className="font-bold text-cyan-200">000001.json (Version 1 — Atomic!)</div>
                <div className="text-amber-300">- remove: part-B.parquet (logical only)</div>
                <div className="text-emerald-300">+ add: part-C.parquet</div>
              </div>
            )}

            {simulateCrash && anim.step >= 1 && (
              <div className="flex items-center gap-2 rounded-lg border border-rose-500/60 bg-rose-500/20 p-2.5 text-[11px] text-rose-200">
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
                Job crashed before writing 000001.json! Readers STILL see 100% valid Version 0!
              </div>
            )}
          </div>

          {/* S3 Parquet Physical Storage */}
          <div className="rounded-xl border border-slate-700 bg-slate-900/80 p-4 space-y-2">
            <div className="font-bold text-orange-300">S3 Immutable Parquet Files</div>
            <div className="space-y-1.5 text-[11px]">
              <div className="rounded border border-emerald-500/40 bg-slate-950 px-3 py-2 text-emerald-200">
                part-A.parquet (Untouched — Pruned in MERGE Pass 1!)
              </div>
              <div
                className={`rounded border px-3 py-2 ${
                  anim.step >= 2 && !simulateCrash
                    ? 'border-amber-500/40 bg-slate-950/60 text-amber-200'
                    : 'border-emerald-500/40 bg-slate-950 text-emerald-200'
                }`}
              >
                part-B.parquet{' '}
                {anim.step >= 2 && !simulateCrash
                  ? '(Preserved for versionAsOf=0 Time Travel!)'
                  : '(Active in v0)'}
              </div>
              {anim.step >= 1 && (
                <div
                  className={`rounded border px-3 py-2 ${
                    simulateCrash
                      ? 'border-rose-500/40 bg-rose-950/20 text-rose-300'
                      : 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                  }`}
                >
                  part-C.parquet{' '}
                  {simulateCrash
                    ? '(Uncommitted orphan — ignored by readers, cleaned by VACUUM)'
                    : anim.step === 1
                      ? '(Writing invisibly before commit...)'
                      : '(Active in v1!)'}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

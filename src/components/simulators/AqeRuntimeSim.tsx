import React, { useState } from 'react';
import { SimulatorControls } from '../SimulatorControls';
import { useStepAnimation } from '../../hooks/useStepAnimation';
import { RefreshCw, Sparkles } from 'lucide-react';

const STEPS = [
  {
    title: '0. Initial Static Guess (AdaptiveSparkPlan isFinalPlan=false)',
    narrative:
      'Before reading files, Table B metadata says 40 GB -> Catalyst guesses SortMergeJoin across 200 partitions. It wraps the plan in QueryStage barriers.',
  },
  {
    title: '1. Materialize Leaf QueryStages & Measure Real Partition Bytes',
    narrative:
      'Stage 0 filters Table B down from 40 GB to just 3.2 MB! Meanwhile, Table A produces 8 tiny partitions (4 MB each) + 1 skewed partition (#4 = 900 MB).',
  },
  {
    title: '2. AQE Barrier: Re-Optimize Plan Using Live MapOutputStatistics',
    narrative:
      'Driver reads real Shuffle bytes and triggers 3 rewrites simultaneously: (a) SMJ -> BroadcastHashJoin, (b) Coalesce 8 tiny partitions -> 1 task, (c) Split Skewed #4 -> 7 chunks!',
  },
  {
    title: '3. Final Optimized Execution (isFinalPlan=true)',
    narrative:
      'Stage 1 launches BroadcastHashJoin with balanced ~128 MB tasks—eliminating sorting, stragglers, and 190 empty scheduling tasks automatically!',
  },
];

export const AqeRuntimeSim: React.FC = () => {
  const anim = useStepAnimation(STEPS.length, 2100);
  const [aqeEnabled, setAqeEnabled] = useState(true);

  const isRewritten = aqeEnabled && anim.step >= 2;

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
            onClick={() => setAqeEnabled((v) => !v)}
            className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] transition ${
              aqeEnabled
                ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                : 'border-rose-500/50 bg-rose-500/15 text-rose-300'
            }`}
          >
            spark.sql.adaptive.enabled: {aqeEnabled ? 'true' : 'false (Static)'}
          </button>
        }
      />

      <div className="sim-grid-bg rounded-xl border border-[var(--border-subtle)] bg-[#080d18] p-4 sm:p-5 text-slate-100 space-y-4">
        <div className="grid gap-4 lg:grid-cols-3">
          {/* Pillar 1: Coalescing */}
          <div className="rounded-xl border border-slate-700/80 bg-slate-900/80 p-3.5 space-y-2.5">
            <div className="font-mono text-xs font-bold text-cyan-300">
              1. Dynamic Partition Coalescing
            </div>
            <div className="text-[11px] text-slate-400">
              {isRewritten
                ? 'AQEShuffleRead merged 8 sparse 4MB slices into 1 clean 32MB task!'
                : 'Initial: 8 sparse tasks launched (4 MB each -> Scheduler waste)'}
            </div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {isRewritten ? (
                <div className="w-full rounded-lg border border-emerald-400/60 bg-emerald-500/20 px-3 py-2 text-center font-mono text-xs font-bold text-emerald-200">
                  1 Coalesced Task (P0..P7 = 32 MB)
                </div>
              ) : (
                Array.from({ length: 8 }).map((_, i) => (
                  <span
                    key={i}
                    className="rounded border border-amber-500/40 bg-amber-500/10 px-2 py-1 font-mono text-[10px] text-amber-200"
                  >
                    P{i}: 4MB
                  </span>
                ))
              )}
            </div>
          </div>

          {/* Pillar 2: Dynamic Join Switch */}
          <div className="rounded-xl border border-slate-700/80 bg-slate-900/80 p-3.5 space-y-2.5">
            <div className="font-mono text-xs font-bold text-emerald-300">
              2. Dynamic SMJ → BHJ Upgrade
            </div>
            <div className="text-[11px] text-slate-400">
              {anim.step === 0
                ? 'Metadata says Table B = 40 GB -> Plans SortMergeJoin'
                : isRewritten
                  ? 'Post-filter Table B = 3.2 MB (< 10 MB)! Converted to BroadcastHashJoin!'
                  : anim.step >= 1 && !aqeEnabled
                    ? 'Table B shrank to 3.2 MB, but AQE is OFF -> Still runs slow SortMergeJoin!'
                    : 'Filter running in Stage 0...'}
            </div>
            <div
              className={`mt-2 flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 font-mono text-xs font-bold transition ${
                isRewritten
                  ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                  : 'border-violet-500/40 bg-violet-500/15 text-violet-200'
              }`}
            >
              {isRewritten ? (
                <>
                  <Sparkles className="h-4 w-4 text-emerald-300" />
                  BroadcastHashJoin (3.2 MB)
                </>
              ) : (
                <>
                  <RefreshCw className="h-3.5 w-3.5 text-violet-300" />
                  SortMergeJoinExec
                </>
              )}
            </div>
          </div>

          {/* Pillar 3: Auto Skew Split */}
          <div className="rounded-xl border border-slate-700/80 bg-slate-900/80 p-3.5 space-y-2.5">
            <div className="font-mono text-xs font-bold text-orange-300">
              3. Dynamic Skew Join Split
            </div>
            <div className="text-[11px] text-slate-400">
              {isRewritten
                ? 'Partition #4 (900 MB > 5x median) auto-split into 7 parallel sub-tasks + dim replicated!'
                : 'Partition #4 is 900 MB while others are 80 MB (Straggler risk!)'}
            </div>
            <div className="space-y-1.5 pt-1">
              {isRewritten ? (
                <div className="grid grid-cols-4 gap-1 font-mono text-[10px]">
                  {[1, 2, 3, 4, 5, 6, 7].map((c) => (
                    <span
                      key={c}
                      className="rounded border border-cyan-500/50 bg-cyan-500/15 py-1 text-center text-cyan-200"
                    >
                      #4.{c}
                    </span>
                  ))}
                </div>
              ) : (
                <div className="rounded-lg border border-rose-500/60 bg-rose-500/20 px-3 py-2 font-mono text-xs font-bold text-rose-200">
                  Skewed Partition #4: 900 MB (Straggler!)
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

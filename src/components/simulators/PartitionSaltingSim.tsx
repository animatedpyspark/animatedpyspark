import React, { useState } from 'react';
import { StoryboardFrame, StoryStep } from '../visuals/StoryboardFrame';
import { useStepAnimation } from '../../hooks/useStepAnimation';
import { Flame, Scale } from 'lucide-react';

const CODE = [
  'K = 4',
  'salted = df.withColumn("salt", (F.rand() * K).cast("int"))',
  'p1 = salted.groupBy("acct", "salt").sum("bytes")',
  'final = p1.groupBy("acct").sum("sum(bytes)")',
];

const STEPS: StoryStep[] = [
  {
    title: '1. Skewed Input: 80% of Rows Share Hot Key "AMZN"',
    caption:
      'Normal partitioning computes murmur3("AMZN") % 4 -> Partition #2. Without salting, ALL "AMZN" rows hit Executor #2 alone!',
    activeLines: [0],
  },
  {
    title: '2. Phase 1 Salted Shuffle: Spread Across All 4 Executors',
    caption:
      'Adding random salt 0..3 turns "AMZN" into AMZN_0, AMZN_1, AMZN_2, AMZN_3—splitting the 80% load evenly across all 4 CPU slots!',
    activeLines: [1, 2],
  },
  {
    title: '3. Phase 2 Final Merge: Drop Salt & Sum 4 Partial Rows',
    caption:
      'Phase 2 drops the salt column and merges just 4 tiny pre-aggregated sums per account—finishing 4x faster with zero OOM!',
    activeLines: [3],
  },
];

export const PartitionSaltingSim: React.FC = () => {
  const anim = useStepAnimation(STEPS.length, 2300);
  const [saltingOn, setSaltingOn] = useState(true);

  const loads = anim.step === 0 ? [25, 25, 25, 25] : saltingOn ? [25, 25, 25, 25] : [8, 7, 80, 5];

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
        <button
          type="button"
          onClick={() => setSaltingOn((v) => !v)}
          className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold transition ${
            saltingOn
              ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
              : 'border-rose-500/50 bg-rose-500/15 text-rose-700 dark:text-rose-300'
          }`}
        >
          Salting (K=4): {saltingOn ? 'ON (Balanced 25%)' : 'OFF (80% Straggler!)'}
        </button>
      }
    >
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-4">
          {loads.map((pct, i) => {
            const choking = pct >= 60;
            return (
              <div
                key={i}
                className={`rounded-xl border p-3 transition-all duration-500 ${
                  choking
                    ? 'border-rose-500 bg-rose-50/70 shadow-sm dark:bg-rose-950/30'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-node)] shadow-xs'
                }`}
              >
                <div className="flex items-center justify-between font-mono text-xs">
                  <span className="font-bold">Task #{i}</span>
                  {choking ? (
                    <Flame className="h-4 w-4 text-rose-500 animate-bounce" />
                  ) : (
                    <Scale className="h-3.5 w-3.5 text-emerald-500" />
                  )}
                </div>

                <div className="mt-2.5 flex h-24 items-end rounded-lg bg-[var(--bg-elevated)] p-1.5">
                  <div
                    className={`flex w-full items-end justify-center rounded pb-1 font-mono text-[11px] font-bold transition-all duration-500 ${
                      choking
                        ? 'bg-gradient-to-t from-rose-600 to-orange-500 text-white'
                        : 'bg-gradient-to-t from-indigo-600 to-emerald-500 text-white'
                    }`}
                    style={{ height: `${Math.max(20, pct)}%` }}
                  >
                    {pct}%
                  </div>
                </div>

                <div className="mt-2 font-mono text-[10px] text-[var(--text-secondary)]">
                  {anim.step === 0
                    ? `Split P${i}`
                    : choking
                      ? 'ALL AMZN rows + Spill!'
                      : saltingOn
                        ? `AMZN_${i} (25% balanced)`
                        : 'Idle after 0.8s'}
                </div>
              </div>
            );
          })}
        </div>

        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-node)] px-3.5 py-2 font-mono text-xs flex flex-wrap justify-between gap-2">
          <span>
            Wall-Clock Duration:{' '}
            <strong
              className={
                saltingOn || anim.step === 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }
            >
              {saltingOn || anim.step === 0 ? '3.4 seconds' : '42 minutes (or Task #2 OOM!)'}
            </strong>
          </span>
          <span className="text-[var(--text-muted)]">
            {anim.step === 2 && saltingOn ? 'Phase 2 merged 4 partial sums → $16.0M' : 'Murmur3 Hash Routing'}
          </span>
        </div>
      </div>
    </StoryboardFrame>
  );
};

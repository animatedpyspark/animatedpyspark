import React from 'react';
import { StoryboardFrame, StoryStep } from '../visuals/StoryboardFrame';
import { useStepAnimation } from '../../hooks/useStepAnimation';
import { Zap } from 'lucide-react';

const CODE = [
  '# Tier 1: Built-in JVM Catalyst (0.8s)',
  'df.withColumn("z", (F.col("v") - F.col("m")) / F.col("s"))',
  '# Tier 2: Arrow @pandas_udf (2.6s)',
  '@pandas_udf("double")  # 10,000-row columnar IPC!',
  '# Tier 3: Standard @udf Pickle (68s — 85x slower!)',
];

const STEPS: StoryStep[] = [
  {
    title: '1. Built-In Catalyst SQL Never Leaves JVM Tungsten',
    caption:
      'Native pyspark.sql.functions compile straight into Java loops. Zero Python processes spawn and zero serialization happens!',
    activeLines: [0, 1],
  },
  {
    title: '2. Arrow @pandas_udf Transfers 10,000-Row Columnar Blocks',
    caption:
      'Apache Arrow packs 10,000 rows into contiguous zero-copy buffers so NumPy/Pandas runs vectorized C math—10x–30x faster than Pickle!',
    activeLines: [2, 3],
  },
  {
    title: '3. Standard @udf Serializes 1 Row at a Time Over Pickle Socket',
    caption:
      'Every single row leaves UnsafeRow -> JVM objects -> Pickle bytes -> Python -> Pickle back. Avoid @udf on large datasets!',
    activeLines: [4],
  },
];

export const ArrowUdfSim: React.FC = () => {
  const anim = useStepAnimation(STEPS.length, 2300);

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
    >
      <div className="space-y-3 font-mono text-xs">
        <div
          className={`rounded-xl border p-3.5 transition ${
            anim.step === 0
              ? 'border-emerald-500 bg-emerald-50/80 dark:bg-emerald-950/25 shadow-xs'
              : 'border-[var(--border-subtle)] bg-[var(--bg-node)]'
          }`}
        >
          <div className="flex flex-wrap justify-between gap-2">
            <span className="flex items-center gap-1.5 font-bold text-emerald-700 dark:text-emerald-300">
              <Zap className="h-3.5 w-3.5 text-orange-500" />
              1. Native Catalyst SQL (0.8s)
            </span>
            <span className="text-[10.5px] text-emerald-700 dark:text-emerald-200">
              100% JVM · 0 Python IPC
            </span>
          </div>
          <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-[var(--bg-elevated)]">
            <div className="h-full w-full rounded-full bg-gradient-to-r from-emerald-500 to-indigo-500" />
          </div>
        </div>

        <div
          className={`rounded-xl border p-3.5 transition ${
            anim.step === 1
              ? 'border-indigo-500 bg-indigo-50/80 dark:bg-indigo-950/25 shadow-xs'
              : 'border-[var(--border-subtle)] bg-[var(--bg-node)]'
          }`}
        >
          <div className="flex flex-wrap justify-between gap-2">
            <span className="font-bold text-indigo-700 dark:text-indigo-300">
              2. Arrow @pandas_udf (2.6s)
            </span>
            <span className="text-[10.5px] text-indigo-700 dark:text-indigo-200">
              [10,000 Rows Columnar Block] ══▶ C/NumPy SIMD
            </span>
          </div>
          <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-[var(--bg-elevated)]">
            <div className="h-full w-[86%] rounded-full bg-indigo-500 transition-all duration-500" />
          </div>
        </div>

        <div
          className={`rounded-xl border p-3.5 transition ${
            anim.step === 2
              ? 'border-rose-500 bg-rose-50/80 dark:bg-rose-950/25 shadow-xs'
              : 'border-[var(--border-subtle)] bg-[var(--bg-node)]'
          }`}
        >
          <div className="flex flex-wrap justify-between gap-2">
            <span className="font-bold text-rose-700 dark:text-rose-300">
              3. Standard @udf Pickle (68s)
            </span>
            <span className="text-[10.5px] text-rose-700 dark:text-rose-200">
              [row1] · [row2] · [row3] · 1-by-1 Socket Tax (85x slower!)
            </span>
          </div>
          <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-[var(--bg-elevated)]">
            <div className="h-full w-[16%] rounded-full bg-rose-500 transition-all duration-500" />
          </div>
        </div>
      </div>
    </StoryboardFrame>
  );
};

import React, { useState } from 'react';
import { SimulatorControls } from '../SimulatorControls';
import { useStepAnimation } from '../../hooks/useStepAnimation';

const STEPS = [
  {
    title: '1. Input Nested Table (3 Orders — Including Empty [] and NULL!)',
    narrative:
      'Orders have nested items arrays: Order #1 has 3 items, Order #2 has an empty array [], and Order #3 has NULL items.',
  },
  {
    title: '2. Execution Strategy Applied',
    narrative:
      'explode() duplicates Order #1 into 3 rows and SILENTLY DROPS Orders #2 and #3! F.transform/F.aggregate edits items inline inside UnsafeArrayData.',
  },
  {
    title: '3. Aggregation & Shuffle Cost',
    narrative:
      'explode() forces a network Exchange shuffle back to order_id. Higher-Order Functions finish inside 1 narrow task with ZERO shuffle and ZERO lost rows!',
  },
];

export const ComplexTypesSim: React.FC = () => {
  const anim = useStepAnimation(STEPS.length, 2000);
  const [useHof, setUseHof] = useState(true);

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
            onClick={() => setUseHof((v) => !v)}
            className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold transition ${
              useHof
                ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'border-rose-500/50 bg-rose-500/15 text-rose-700 dark:text-rose-300'
            }`}
          >
            Mode: {useHof ? 'Higher-Order F.aggregate (0 Shuffle)' : 'explode() + groupBy (Shuffle + Drop!)'}
          </button>
        }
      />

      <div className="stage-dots rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-4 sm:p-5 space-y-3">
        <div className="grid gap-3 md:grid-cols-3 font-mono text-xs">
          <div className="rounded-xl border border-indigo-500/35 bg-[var(--bg-node)] p-3 shadow-xs">
            <div className="font-bold text-indigo-700 dark:text-indigo-300">
              Order #1 (items: [10, 25, 30])
            </div>
            <div className="mt-1.5 text-[11px] text-[var(--text-secondary)]">
              {anim.step === 0
                ? 'Nested ArrayType(3)'
                : useHof
                  ? 'Inline sum(>20) = $55 (1 row, 0 shuffle)'
                  : anim.step === 1
                    ? 'Exploded -> 3 duplicate rows!'
                    : 'Shuffled across Exchange -> $55'}
            </div>
          </div>

          <div
            className={`rounded-xl border p-3 transition shadow-xs ${
              !useHof && anim.step >= 1
                ? 'border-rose-500/50 bg-rose-50 text-rose-700 dark:bg-rose-950/20 dark:text-rose-300'
                : 'border-emerald-500/35 bg-[var(--bg-node)]'
            }`}
          >
            <div className="font-bold">Order #2 (items: [])</div>
            <div className="mt-1.5 text-[11px]">
              {anim.step === 0
                ? 'Empty ArrayType(0)'
                : useHof
                  ? 'Preserved! aggregate = $0.0'
                  : 'DROPPED SILENTLY by explode()!'}
            </div>
          </div>

          <div
            className={`rounded-xl border p-3 transition shadow-xs ${
              !useHof && anim.step >= 1
                ? 'border-rose-500/50 bg-rose-50 text-rose-700 dark:bg-rose-950/20 dark:text-rose-300'
                : 'border-emerald-500/35 bg-[var(--bg-node)]'
            }`}
          >
            <div className="font-bold">Order #3 (items: NULL)</div>
            <div className="mt-1.5 text-[11px]">
              {anim.step === 0
                ? 'NULL Array'
                : useHof
                  ? 'Preserved! coalesce -> $0.0'
                  : 'DROPPED SILENTLY by explode()!'}
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-node)] px-4 py-2.5 flex flex-wrap justify-between font-mono text-xs">
          <span>
            Network Shuffle:{' '}
            <strong className={useHof ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}>
              {useHof ? '0 Bytes (100% Narrow *(1) Project)' : 'Full Exchange Required'}
            </strong>
          </span>
          <span>
            Rows Preserved:{' '}
            <strong className={useHof ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}>
              {useHof || anim.step === 0 ? '3 / 3 Orders' : '1 / 3 Orders (2 Lost!)'}
            </strong>
          </span>
        </div>
      </div>
    </div>
  );
};

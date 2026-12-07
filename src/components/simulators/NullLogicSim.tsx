import React, { useState } from 'react';
import { SimulatorControls } from '../SimulatorControls';
import { useStepAnimation } from '../../hooks/useStepAnimation';

const STEPS = [
  {
    title: '1. Input Rows With NULL Values',
    narrative:
      'Rows: (id=10, country="JP"), (id=20, country="US"), (id=30, country=NULL). Banned IDs subquery = [99] (toggle adding NULL!).',
  },
  {
    title: '2. Evaluating Three-Valued Logic (TRUE / FALSE / UNKNOWN)',
    narrative:
      'In SQL, NULL != "US" returns UNKNOWN—not TRUE! Filter() ONLY keeps TRUE. Meanwhile, id NOT IN (99, NULL) expands to id != 99 AND id != NULL -> UNKNOWN!',
  },
  {
    title: '3. Final Output Comparison',
    narrative:
      'Switch between naive != / NOT IN vs null-safe eqNullSafe (<=>) / left_anti join to see exact surviving rows!',
  },
];

export const NullLogicSim: React.FC = () => {
  const anim = useStepAnimation(STEPS.length, 1900);
  const [subqueryHasNull, setSubqueryHasNull] = useState(true);
  const [useSafeSql, setUseSafeSql] = useState(false);

  const rows = [
    { id: 10, country: 'JP' },
    { id: 20, country: 'US' },
    { id: 30, country: null as string | null },
  ];

  const evalRow = (r: { id: number; country: string | null }) => {
    const countryMatch = useSafeSql
      ? r.country !== 'US'
      : r.country === null
        ? 'UNKNOWN'
        : r.country !== 'US';
    const notInMatch = useSafeSql ? r.id !== 99 : subqueryHasNull ? 'UNKNOWN' : r.id !== 99;
    const keeps = countryMatch === true && notInMatch === true;
    return { countryMatch, notInMatch, keeps };
  };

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
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSubqueryHasNull((v) => !v)}
              className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold ${
                subqueryHasNull
                  ? 'border-amber-500/50 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
              }`}
            >
              banned = {subqueryHasNull ? '[99, NULL]' : '[99]'}
            </button>
            <button
              type="button"
              onClick={() => setUseSafeSql((v) => !v)}
              className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold ${
                useSafeSql
                  ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'border-rose-500/50 bg-rose-500/15 text-rose-700 dark:text-rose-300'
              }`}
            >
              {useSafeSql ? 'Safe: ~eqNullSafe + left_anti' : 'Trap: != "US" + NOT IN'}
            </button>
          </div>
        }
      />

      <div className="stage-dots rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-4 sm:p-5">
        <div className="grid gap-3 md:grid-cols-3 font-mono text-xs">
          {rows.map((r) => {
            const res = evalRow(r);
            return (
              <div
                key={r.id}
                className={`rounded-xl border p-3.5 transition shadow-xs ${
                  anim.step >= 1
                    ? res.keeps
                      ? 'border-emerald-500/50 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/20 dark:text-emerald-100'
                      : 'border-rose-400/50 bg-rose-50 text-rose-800 dark:bg-rose-950/20 dark:text-rose-200'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-node)]'
                }`}
              >
                <div className="font-bold">
                  id={r.id}, country={r.country === null ? 'NULL' : `"${r.country}"`}
                </div>
                {anim.step >= 1 && (
                  <div className="mt-2 space-y-1 text-[10.5px]">
                    <div>
                      country check:{' '}
                      <strong
                        className={
                          res.countryMatch === true
                            ? 'text-emerald-600 dark:text-emerald-300'
                            : 'text-amber-600 dark:text-amber-300'
                        }
                      >
                        {String(res.countryMatch)}
                      </strong>
                    </div>
                    <div>
                      banned check:{' '}
                      <strong
                        className={
                          res.notInMatch === true
                            ? 'text-emerald-600 dark:text-emerald-300'
                            : 'text-rose-600 dark:text-rose-300'
                        }
                      >
                        {String(res.notInMatch)}
                      </strong>
                    </div>
                    <div className="pt-1 font-bold">
                      {res.keeps ? '✓ SURVIVES FILTER' : '✕ DROPPED!'}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

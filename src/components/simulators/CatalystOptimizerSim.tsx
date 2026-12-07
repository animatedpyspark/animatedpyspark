import React, { useState } from 'react';
import { StoryboardFrame, StoryStep } from '../visuals/StoryboardFrame';
import { useStepAnimation } from '../../hooks/useStepAnimation';
import { ArrowDown } from 'lucide-react';

const CODE = [
  'joined = orders.join(users, "user_id")',
  'filtered = joined.filter(',
  '  (F.col("country") == "JP") & (F.col("amt") > 500)',
  ')',
  'res = filtered.select("order_id", "amt")',
];

const STEPS: StoryStep[] = [
  {
    title: 'Phase 1: Unresolved AST (Types & Columns Unknown)',
    caption:
      'Catalyst parses your code as unresolved symbols ("?"). It has not checked Parquet schemas yet.',
    activeLines: [0, 1, 2, 4],
  },
  {
    title: 'Phase 2: Analyzer Binds Schemas Against Catalog',
    caption:
      'Catalog resolves orders (50 cols) and users (20 cols), verifying types and column names.',
    activeLines: [0],
  },
  {
    title: 'Phase 3: PushDownPredicate + ColumnPruning Rewrites Tree!',
    caption:
      'Catalyst pushes filters BELOW the Join onto leaf scans and drops 66 unused columns—cutting join rows by 90%!',
    activeLines: [1, 2, 4],
  },
  {
    title: 'Phase 4: Physical Strategy & *(1) Janino CodeGen',
    caption:
      'Because filtered users shrinks to 2 MB, CBO selects BroadcastHashJoin instead of SortMergeJoin and compiles Java bytecode!',
    activeLines: [0, 4],
  },
];

const SAMPLE_ROWS = [
  { id: 1, country: 'JP', amt: 850, keep: true },
  { id: 2, country: 'US', amt: 920, keep: false },
  { id: 3, country: 'JP', amt: 120, keep: false },
];

export const CatalystOptimizerSim: React.FC = () => {
  const anim = useStepAnimation(STEPS.length, 2300);
  const [pushdownOn, setPushdownOn] = useState(true);
  const [pruningOn, setPruningOn] = useState(true);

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
            onClick={() => setPushdownOn((v) => !v)}
            className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold transition ${
              pushdownOn
                ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'border-rose-500/50 bg-rose-500/15 text-rose-700 dark:text-rose-300'
            }`}
          >
            PushDown: {pushdownOn ? 'ON' : 'OFF (UDF Blocked!)'}
          </button>
          <button
            type="button"
            onClick={() => setPruningOn((v) => !v)}
            className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold transition ${
              pruningOn
                ? 'border-indigo-500/50 bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                : 'border-amber-500/50 bg-amber-500/15 text-amber-700 dark:text-amber-300'
            }`}
          >
            ColumnPruning: {pruningOn ? 'ON (4 cols)' : 'OFF (70 cols)'}
          </button>
        </div>
      }
    >
      <div className="grid gap-4 lg:grid-cols-12 items-start">
        <div className="lg:col-span-7 flex flex-col items-center space-y-2 font-mono text-xs">
          <div className="w-full rounded-xl border border-indigo-500/40 bg-[var(--bg-node)] p-2.5 text-center shadow-xs">
            <div className="font-bold text-indigo-700 dark:text-indigo-300">
              {anim.step === 0
                ? 'Project [order_id?, amt?]'
                : pruningOn && anim.step >= 2
                  ? 'Project [order_id#1L, amt#4] (Pruned 66 cols!)'
                  : 'Project [all 70 columns]'}
            </div>
          </div>

          {(anim.step < 2 || !pushdownOn) && (
            <>
              <ArrowDown className="h-3.5 w-3.5 text-[var(--text-muted)]" />
              <div className="w-full rounded-xl border border-amber-500/50 bg-amber-50/70 p-2 text-center text-amber-800 dark:bg-amber-500/15 dark:text-amber-200">
                Filter (country == "JP" &amp; amt &gt; 500) —{' '}
                {anim.step >= 2 ? 'STUCK ABOVE JOIN!' : 'Top of AST'}
              </div>
            </>
          )}

          <ArrowDown className="h-3.5 w-3.5 text-[var(--text-muted)]" />

          <div
            className={`w-full rounded-xl border p-2.5 text-center transition ${
              anim.step >= 3
                ? pushdownOn
                  ? 'border-emerald-500/50 bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200'
                  : 'border-rose-500/50 bg-rose-50 text-rose-800 dark:bg-rose-500/15 dark:text-rose-200'
                : 'border-[var(--border-subtle)] bg-[var(--bg-node)]'
            }`}
          >
            <div className="font-bold">
              {anim.step >= 3
                ? pushdownOn
                  ? 'BroadcastHashJoin *(2) — 2 MB!'
                  : 'SortMergeJoin — 48 GB Shuffle!'
                : 'Join Inner (user_id)'}
            </div>
          </div>

          <div className="grid w-full grid-cols-2 gap-2 pt-1 text-[10.5px]">
            <div className="space-y-1.5">
              {anim.step >= 2 && pushdownOn && (
                <div className="rounded-lg border border-emerald-500/45 bg-emerald-50 p-1.5 text-center text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200">
                  Pushed: amt &gt; 500
                </div>
              )}
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-node)] p-2 text-center">
                <div className="font-bold text-orange-600 dark:text-orange-300">
                  {anim.step === 0 ? 'orders?' : 'FileScan orders'}
                </div>
                <div className="text-[9.5px] text-[var(--text-muted)]">
                  {pruningOn && anim.step >= 2 ? '3 / 50 cols' : '50 / 50 cols'}
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              {anim.step >= 2 && pushdownOn && (
                <div className="rounded-lg border border-emerald-500/45 bg-emerald-50 p-1.5 text-center text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200">
                  Pushed: country = 'JP'
                </div>
              )}
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-node)] p-2 text-center">
                <div className="font-bold text-indigo-600 dark:text-indigo-300">
                  {anim.step === 0 ? 'users?' : 'FileScan users'}
                </div>
                <div className="text-[9.5px] text-[var(--text-muted)]">
                  {pruningOn && anim.step >= 2 ? '1 / 20 cols' : '20 / 20 cols'}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-node)] p-3.5 space-y-2.5 font-mono text-[11px] shadow-xs">
          <div className="font-bold text-[var(--text-primary)]">Rows Crossing the Join:</div>
          {SAMPLE_ROWS.map((r) => {
            const droppedEarly = anim.step >= 2 && pushdownOn && !r.keep;
            return (
              <div
                key={r.id}
                className={`flex items-center justify-between rounded-lg border px-2.5 py-2 transition-all duration-500 ${
                  droppedEarly
                    ? 'border-rose-300 bg-rose-50 text-rose-500/70 line-through opacity-55 dark:border-rose-500/30 dark:bg-rose-950/25 dark:text-rose-400/60'
                    : 'border-emerald-500/35 bg-[var(--bg-stage)] text-[var(--text-primary)]'
                }`}
              >
                <span>
                  Row({r.id}, "{r.country}", ${r.amt})
                </span>
                <span className="text-[10px]">
                  {droppedEarly ? 'Dropped @ Scan!' : 'Enters Join'}
                </span>
              </div>
            );
          })}

          <div className="border-t border-[var(--border-subtle)] pt-2 text-[11px] font-bold">
            Network Volume:{' '}
            <span
              className={
                pushdownOn && pruningOn
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-rose-600 dark:text-rose-400'
              }
            >
              {pushdownOn && pruningOn
                ? '2.4 MB (Optimal)'
                : pushdownOn
                  ? '180 MB (Wide Cols)'
                  : '48.0 GB (Unfiltered!)'}
            </span>
          </div>
        </div>
      </div>
    </StoryboardFrame>
  );
};

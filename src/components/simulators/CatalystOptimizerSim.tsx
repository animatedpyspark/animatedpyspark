import React, { useState } from 'react';
import { SimulatorControls } from '../SimulatorControls';
import { useStepAnimation } from '../../hooks/useStepAnimation';
import { GitBranch, ArrowDown } from 'lucide-react';

const STEPS = [
  {
    title: 'Phase 1a: Parsed Unresolved Logical Plan',
    narrative:
      'Catalyst parses your PySpark/SQL tree as UnresolvedRelations and UnresolvedAttributes ("?" icons). Types and table schemas are still completely unknown.',
  },
  {
    title: 'Phase 1b: Analyzer + Catalog Binding (Analyzed Logical Plan)',
    narrative:
      'Analyzer looks up Metastore/Parquet metadata: binds types (amount: Double, country: String), checks column existence, and resolves schema widths (50 cols + 20 cols).',
  },
  {
    title: 'Phase 2: Logical Optimization (Predicate Pushdown + Column Pruning)',
    narrative:
      'RuleExecutor applies fixed-point rewrites: filters are pushed BELOW the Join directly onto leaf scans, unused columns are pruned, and constant expressions (24*60) fold once!',
  },
  {
    title: 'Phase 3 & 4: Physical Planning + Janino CodeGen',
    narrative:
      'Cost-Based Strategy selects BroadcastHashJoin over SortMergeJoin because filtered users shrinks to 2 MB, adds BroadcastExchange, and compiles *(1) Java bytecode!',
  },
];

export const CatalystOptimizerSim: React.FC = () => {
  const anim = useStepAnimation(STEPS.length, 2100);
  const [pushdownOn, setPushdownOn] = useState(true);
  const [pruningOn, setPruningOn] = useState(true);

  const shuffleVolume =
    pushdownOn && pruningOn
      ? '2.4 MB (Optimal)'
      : pushdownOn
        ? '180 MB (70 unpruned cols!)'
        : pruningOn
          ? '14.8 GB (Filter ran AFTER Join!)'
          : '48.0 GB (Catastrophic!)';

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
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => {
                setPushdownOn((v) => !v);
                if (anim.step < 2) anim.setStep(2);
              }}
              className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] transition ${
                pushdownOn
                  ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                  : 'border-rose-500/50 bg-rose-500/15 text-rose-300'
              }`}
            >
              PushDownPredicate: {pushdownOn ? 'ON' : 'OFF (UDF/Blocked)'}
            </button>
            <button
              type="button"
              onClick={() => {
                setPruningOn((v) => !v);
                if (anim.step < 2) anim.setStep(2);
              }}
              className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] transition ${
                pruningOn
                  ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-300'
                  : 'border-amber-500/50 bg-amber-500/15 text-amber-300'
              }`}
            >
              ColumnPruning: {pruningOn ? 'ON (3 cols)' : 'OFF (70 cols)'}
            </button>
          </div>
        }
      />

      <div className="sim-grid-bg rounded-xl border border-[var(--border-subtle)] bg-[#080d18] p-4 sm:p-5 text-slate-100">
        <div className="grid gap-5 lg:grid-cols-12 items-start">
          {/* AST Tree Stage */}
          <div className="lg:col-span-8 flex flex-col items-center space-y-2.5">
            {/* Root Node */}
            <div
              className={`w-full max-w-md rounded-xl border p-3 text-center font-mono text-xs transition-all ${
                anim.step === 0
                  ? 'border-rose-400/60 bg-rose-500/10'
                  : 'border-cyan-500/60 bg-cyan-500/10'
              }`}
            >
              <div className="flex items-center justify-center gap-1.5 font-bold">
                <GitBranch className="h-3.5 w-3.5 text-cyan-400" />
                {anim.step >= 3
                  ? '*(2) Project [order_id#1L, amount#4]'
                  : anim.step >= 2 && pruningOn
                    ? 'Project [order_id#1L, amount#4] (Pruned 68 cols!)'
                    : "Project [order_id?, amount?]"}
              </div>
              <div className="mt-1 text-[10px] text-slate-400">
                {anim.step === 0
                  ? 'UnresolvedAttribute(?) — Catalog not queried yet'
                  : 'Bound to Parquet Schema (LongType, DoubleType)'}
              </div>
            </div>

            {/* Filter BEFORE optimization (if step < 2 OR pushdown disabled) */}
            {(anim.step < 2 || !pushdownOn) && (
              <>
                <ArrowDown className="h-4 w-4 text-slate-500" />
                <div className="w-full max-w-md rounded-xl border border-amber-500/60 bg-amber-500/10 p-2.5 text-center font-mono text-xs">
                  <div className="font-bold text-amber-300">
                    Filter (country == "JP" AND amount &gt; 500)
                  </div>
                  <div className="text-[10px] text-amber-200/80">
                    {anim.step >= 2
                      ? 'Blocked above Join! Shuffles ALL 1B orders first!'
                      : 'Parsed at top of AST as user wrote it'}
                  </div>
                </div>
              </>
            )}

            <ArrowDown className="h-4 w-4 text-slate-500" />

            {/* Join Node */}
            <div
              className={`w-full max-w-md rounded-xl border p-3 text-center font-mono text-xs transition-all ${
                anim.step >= 3
                  ? 'border-emerald-400 bg-emerald-500/15 shadow-lg shadow-emerald-500/10'
                  : 'border-slate-700 bg-slate-900/90'
              }`}
            >
              <div className="font-bold text-emerald-300">
                {anim.step >= 3
                  ? pushdownOn
                    ? '*(2) BroadcastHashJoin [uid#2], [id#9], Inner'
                    : 'SortMergeJoin [uid#2], [id#9], Inner (Costly!)'
                  : 'Join Inner (orders.uid = users.id)'}
              </div>
              <div className="mt-0.5 text-[10px] text-slate-400">
                {anim.step >= 3
                  ? pushdownOn
                    ? 'CBO switched to BHJ after pushed filter shrank users to 2 MB!'
                    : 'Filtered late -> Forced huge SortMergeJoin across 200 partitions'
                  : 'Logical Join node'}
              </div>
            </div>

            {/* Branch Lines */}
            <div className="grid w-full max-w-lg grid-cols-2 gap-3 pt-1">
              {/* Left Child: Orders */}
              <div className="flex flex-col items-center space-y-2">
                {anim.step >= 2 && pushdownOn && (
                  <div className="w-full rounded-lg border border-emerald-500/50 bg-emerald-500/15 p-2 text-center font-mono text-[10px] text-emerald-200">
                    Pushed Filter: amount &gt; 500
                    <div className="text-[9px] text-emerald-300/80">Drops 92% rows early!</div>
                  </div>
                )}
                <div className="w-full rounded-xl border border-slate-700 bg-slate-900 p-2.5 text-center font-mono text-[11px]">
                  <div className="font-bold text-orange-300">
                    {anim.step === 0 ? 'UnresolvedRelation(orders)' : 'FileScan parquet orders'}
                  </div>
                  <div className="mt-1 text-[10px] text-slate-400">
                    {anim.step >= 2 && pruningOn ? 'ReadCols: [oid, uid, amount]' : 'ReadCols: all 50 cols'}
                  </div>
                </div>
              </div>

              {/* Right Child: Users */}
              <div className="flex flex-col items-center space-y-2">
                {anim.step >= 2 && pushdownOn && (
                  <div className="w-full rounded-lg border border-emerald-500/50 bg-emerald-500/15 p-2 text-center font-mono text-[10px] text-emerald-200">
                    Pushed Filter: country = 'JP'
                    <div className="text-[9px] text-emerald-300/80">Shrinks users -&gt; 2 MB!</div>
                  </div>
                )}
                <div className="w-full rounded-xl border border-slate-700 bg-slate-900 p-2.5 text-center font-mono text-[11px]">
                  <div className="font-bold text-cyan-300">
                    {anim.step === 0 ? 'UnresolvedRelation(users)' : 'FileScan parquet users'}
                  </div>
                  <div className="mt-1 text-[10px] text-slate-400">
                    {anim.step >= 2 && pruningOn ? 'ReadCols: [id]' : 'ReadCols: all 20 cols'}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Side Telemetry Metrics */}
          <div className="lg:col-span-4 space-y-3 rounded-xl border border-slate-800 bg-slate-900/70 p-4">
            <div className="font-mono text-xs font-bold uppercase tracking-wider text-slate-300">
              Catalyst Telemetry
            </div>

            <div className="space-y-2 text-xs">
              <div className="rounded-lg bg-slate-950/80 p-2.5">
                <div className="text-[10px] text-slate-400">Active Plan Tree</div>
                <div className="mt-0.5 font-mono font-bold text-cyan-300">
                  {anim.step === 0
                    ? 'Unresolved Logical Plan'
                    : anim.step === 1
                      ? 'Analyzed Logical Plan'
                      : anim.step === 2
                        ? 'Optimized Logical Plan'
                        : 'Selected Physical Plan'}
                </div>
              </div>

              <div className="rounded-lg bg-slate-950/80 p-2.5">
                <div className="text-[10px] text-slate-400">Estimated Network Transfer</div>
                <div
                  className={`mt-0.5 font-mono font-bold ${
                    pushdownOn && pruningOn
                      ? 'text-emerald-400'
                      : 'text-rose-400'
                  }`}
                >
                  {shuffleVolume}
                </div>
              </div>

              <div className="rounded-lg bg-slate-950/80 p-2.5">
                <div className="text-[10px] text-slate-400">Columns Scanned From Parquet</div>
                <div className="mt-0.5 font-mono font-bold text-amber-300">
                  {anim.step >= 2 && pruningOn ? '4 / 70 columns (5.7%)' : '70 / 70 columns (100%)'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

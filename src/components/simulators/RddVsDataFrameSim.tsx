import React from 'react';
import { StoryboardFrame, StoryStep } from '../visuals/StoryboardFrame';
import { useStepAnimation } from '../../hooks/useStepAnimation';

const CODE = [
  '# Legacy RDD vs Modern DataFrame / SQL',
  'df = spark.read.parquet("orders.parquet")',
  'df.filter(F.col("status") == "PAID")',
  '  .groupBy("acct").sum("amount")',
];

const STEPS: StoryStep[] = [
  {
    title: '1. Column Scan: 50 Columns vs 3 Columns',
    caption:
      'Because Python RDD lambdas are opaque, Spark must read ALL 50 columns from Parquet. DataFrame/SQL inspects your query and reads ONLY the 3 used columns!',
    activeLines: [1],
    deepNote: 'Catalyst ColumnPruning eliminates unused Parquet Column Chunks before any disk I/O happens.',
  },
  {
    title: '2. Execution Boundary: Pickle IPC vs Native Tungsten Loop',
    caption:
      'RDDs unpack Tungsten bytes into JVM objects, Pickle every row over a socket to Python, and unpickle back. DataFrames stay 100% inside compiled Java registers!',
    activeLines: [2],
  },
  {
    title: '3. Aggregation: Raw Shuffle vs Map-Side Combine',
    caption:
      'RDD groupByKey() floods the network with raw rows, while DataFrame groupBy().sum() runs partial_sum locally first—finishing ~18x faster!',
    activeLines: [3],
  },
];

export const RddVsDataFrameSim: React.FC = () => {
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
      <div className="space-y-4">
        {/* DataFrame / SQL Lane */}
        <div className="rounded-xl border border-cyan-500/45 bg-cyan-950/15 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
            <span className="font-bold text-cyan-300">
              DataFrame / Spark SQL (100% Catalyst + Tungsten)
            </span>
            <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
              {anim.step === 0 ? '3 / 50 Cols' : anim.step === 1 ? '0 Python Workers' : '1.4s Total!'}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 font-mono text-[10.5px]">
            {[
              { title: 'Scan (3 cols)', sub: '94% I/O skipped' },
              { title: '*(1) Filter + partial_sum', sub: 'JVM CodeGen loop' },
              { title: 'Exchange + Sum', sub: 'Tiny partial sums' },
            ].map((node, i) => (
              <div
                key={node.title}
                className={`rounded-lg border p-2.5 transition-all duration-500 ${
                  anim.step >= i
                    ? 'border-cyan-400 bg-cyan-500/20 text-white shadow-sm'
                    : 'border-slate-800 bg-slate-900/60 text-slate-500'
                }`}
              >
                <div className="font-bold">{node.title}</div>
                <div className="mt-0.5 text-[9.5px] opacity-80">{node.sub}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Python RDD Lane */}
        <div className="rounded-xl border border-rose-500/45 bg-rose-950/15 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
            <span className="font-bold text-rose-300">
              Legacy Python RDD (df.rdd.filter().groupByKey())
            </span>
            <span className="rounded bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-200">
              {anim.step === 0 ? '50 / 50 Cols!' : anim.step === 1 ? 'Pickle Socket Tax' : '26.5s (18x Slower!)'}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 font-mono text-[10.5px]">
            {[
              { title: 'Scan All 50 Cols', sub: 'Zero pruning' },
              { title: 'Pickle <-> Python', sub: 'Row-by-row IPC!' },
              { title: 'groupByKey Shuffle', sub: '100% raw network!' },
            ].map((node, i) => (
              <div
                key={node.title}
                className={`rounded-lg border p-2.5 transition-all duration-500 ${
                  anim.step >= i
                    ? 'border-rose-400 bg-rose-500/20 text-rose-100'
                    : 'border-slate-800 bg-slate-900/60 text-slate-500'
                }`}
              >
                <div className="font-bold">{node.title}</div>
                <div className="mt-0.5 text-[9.5px] opacity-80">{node.sub}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </StoryboardFrame>
  );
};

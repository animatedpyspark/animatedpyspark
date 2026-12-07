import React from 'react';
import { SimulatorControls } from '../SimulatorControls';
import { useStepAnimation } from '../../hooks/useStepAnimation';
import { Zap } from 'lucide-react';

const STEPS = [
  {
    title: '1. Data Begins in Executor Tungsten UnsafeRow / ColumnarBatch',
    narrative:
      'All three tiers start inside the Executor JVM. Native SQL never leaves Tungsten; Arrow packs 10,000-row columnar blocks; Pickle unpacks row-by-row.',
  },
  {
    title: '2. Crossing the JVM <-> Python Boundary',
    narrative:
      'Standard @udf serializes ONE row at a time via Pickle over Unix sockets. @pandas_udf ships a contiguous Apache Arrow buffer with zero-copy C mapping!',
  },
  {
    title: '3. Compute Execution Inside Worker',
    narrative:
      'Native SQL runs compiled Janino registers. Pandas UDF runs vectorized NumPy/C SIMD over 10,000 items at once. Standard @udf runs slow Python bytecode per row.',
  },
  {
    title: '4. Benchmark Throughput Result (10M Rows)',
    narrative:
      'Native Catalyst finishes in ~0.8s, Arrow @pandas_udf finishes in ~2.6s, while legacy Pickle @udf takes ~68s (85x slower)!',
  },
];

export const ArrowUdfSim: React.FC = () => {
  const anim = useStepAnimation(STEPS.length, 1800);

  const nativePct = [25, 65, 100, 100][anim.step];
  const arrowPct = [15, 45, 82, 100][anim.step];
  const picklePct = [5, 11, 19, 28][anim.step];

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
      />

      <div className="sim-grid-bg rounded-xl border border-[var(--border-subtle)] bg-[#080d18] p-4 sm:p-5 text-slate-100 space-y-3.5">
        {/* Tier 1: Native Catalyst */}
        <div className="rounded-xl border border-emerald-500/45 bg-emerald-950/15 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
            <span className="flex items-center gap-1.5 font-bold text-emerald-300">
              <Zap className="h-3.5 w-3.5 text-amber-400" />
              Tier 1: Native Catalyst SQL (F.col * ...)
            </span>
            <span className="text-[11px] text-emerald-200">
              0 Python Workers · 100% Tungsten CodeGen (~0.8s)
            </span>
          </div>
          <div className="mt-2 h-3 overflow-hidden rounded-full bg-slate-900">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all duration-500"
              style={{ width: `${nativePct}%` }}
            />
          </div>
        </div>

        {/* Tier 2: Arrow Pandas UDF */}
        <div className="rounded-xl border border-cyan-500/45 bg-cyan-950/15 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
            <span className="font-bold text-cyan-300">
              Tier 2: Arrow @pandas_udf (ArrowEvalPython)
            </span>
            <span className="text-[11px] text-cyan-200">
              10,000-row Columnar Batch IPC + C/NumPy SIMD (~2.6s)
            </span>
          </div>

          <div className="mt-2 flex items-center gap-2 font-mono text-[10px]">
            <span className="rounded bg-slate-900 px-2 py-1 text-slate-300">JVM ColumnarBatch</span>
            <span className="text-cyan-400">
              {anim.step >= 1 ? '══[Arrow 10K Block]══▶' : '──▶'}
            </span>
            <span className="rounded bg-cyan-500/20 px-2 py-1 text-cyan-200">
              pd.Series (Zero-Copy)
            </span>
          </div>

          <div className="mt-2.5 h-3 overflow-hidden rounded-full bg-slate-900">
            <div
              className="h-full rounded-full bg-cyan-400 transition-all duration-500"
              style={{ width: `${arrowPct}%` }}
            />
          </div>
        </div>

        {/* Tier 3: Standard Pickle UDF */}
        <div className="rounded-xl border border-rose-500/45 bg-rose-950/15 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
            <span className="font-bold text-rose-300">
              Tier 3: Standard Python @udf (BatchEvalPython)
            </span>
            <span className="text-[11px] text-rose-200">
              Row-by-Row Pickle Socket Serialization (~68s — 85x slower!)
            </span>
          </div>

          <div className="mt-2 flex items-center gap-2 font-mono text-[10px]">
            <span className="rounded bg-slate-900 px-2 py-1 text-slate-300">UnsafeRow → Java</span>
            <span className="text-rose-400">
              {anim.step >= 1 ? '·[row1]·[row2]·[row3]·▶' : '──▶'}
            </span>
            <span className="rounded bg-rose-500/20 px-2 py-1 text-rose-200">
              Unpickle 1 Row/Call
            </span>
          </div>

          <div className="mt-2.5 h-3 overflow-hidden rounded-full bg-slate-900">
            <div
              className="h-full rounded-full bg-rose-500 transition-all duration-500"
              style={{ width: `${picklePct}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { SimulatorControls } from '../SimulatorControls';
import { useStepAnimation } from '../../hooks/useStepAnimation';
import { Flame, Scale } from 'lucide-react';

const STEPS = [
  {
    title: '1. Skewed Input Distribution (80% Rows Have key = "AMZN")',
    narrative:
      'Raw transactions arrive across 4 partitions. Notice how key "AMZN" dominates 80% of all traffic.',
  },
  {
    title: '2. Murmur3 Hash Routing: murmur3("AMZN") % 4 -> Partition #2',
    narrative:
      'Without salting, deterministic hashing sends ALL "AMZN" rows to Task #2. Tasks #0, #1, #3 finish in 1s while Task #2 chokes and spills!',
  },
  {
    title: '3. Phase 1 Salted Shuffle (When Salting = ON)',
    narrative:
      'With Salt K=4, each "AMZN" row gets random salt 0..3 -> AMZN_0, AMZN_1, AMZN_2, AMZN_3! All 4 executors share the heavy work evenly.',
  },
  {
    title: '4. Phase 2 Final Merge (Drop Salt)',
    narrative:
      'Phase 2 strips the salt and merges just 4 partial rows per key—finishing 4x faster with zero OOM or disk spill!',
  },
];

export const PartitionSaltingSim: React.FC = () => {
  const anim = useStepAnimation(STEPS.length, 1900);
  const [saltingOn, setSaltingOn] = useState(true);
  const [mode, setMode] = useState<'skew' | 'coalesce'>('skew');

  const skewedLoads = [8, 7, 80, 5];
  const saltedLoads = [25, 25, 25, 25];
  const activeLoads =
    anim.step === 0 ? [25, 25, 25, 25] : saltingOn && anim.step >= 2 ? saltedLoads : skewedLoads;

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
        stepTitle={
          mode === 'coalesce'
            ? 'Coalesce(1) vs Repartition(4): Upstream Parallelism Impact'
            : STEPS[anim.step].title
        }
        stepNarrative={
          mode === 'coalesce'
            ? 'coalesce(1) eliminates shuffle by merging locally—but pulls 1-task parallelism UPSTREAM into your heavy filter/parse stage! repartition(4) pays a shuffle to keep upstream work 4x parallel.'
            : STEPS[anim.step].narrative
        }
        speed={anim.speed}
        onCycleSpeed={anim.cycleSpeed}
        extraControls={
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => setMode((m) => (m === 'skew' ? 'coalesce' : 'skew'))}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono text-[11px] text-cyan-400"
            >
              Lab: {mode === 'skew' ? 'Hot-Key Salting' : 'coalesce vs repartition'}
            </button>

            {mode === 'skew' && (
              <button
                type="button"
                onClick={() => setSaltingOn((v) => !v)}
                className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] transition ${
                  saltingOn
                    ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                    : 'border-rose-500/50 bg-rose-500/15 text-rose-300'
                }`}
              >
                2-Phase Salting (K=4): {saltingOn ? 'ENABLED' : 'DISABLED (99% Straggler)'}
              </button>
            )}
          </div>
        }
      />

      <div className="sim-grid-bg rounded-xl border border-[var(--border-subtle)] bg-[#080d18] p-4 sm:p-5 text-slate-100">
        {mode === 'skew' ? (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-4">
              {activeLoads.map((pct, idx) => {
                const isChoking = pct >= 60;

                return (
                  <div
                    key={idx}
                    className={`rounded-xl border p-3.5 transition-all duration-500 ${
                      isChoking
                        ? 'border-rose-500 bg-rose-950/30 shadow-lg shadow-rose-500/15'
                        : 'border-emerald-500/40 bg-slate-900/80'
                    }`}
                  >
                    <div className="flex items-center justify-between font-mono text-xs">
                      <span className="font-bold">Executor Task #{idx}</span>
                      {isChoking ? (
                        <Flame className="h-4 w-4 text-rose-400 animate-bounce" />
                      ) : (
                        <Scale className="h-3.5 w-3.5 text-emerald-400" />
                      )}
                    </div>

                    <div className="mt-3 h-28 flex items-end rounded-lg bg-slate-950/90 p-2">
                      <div
                        className={`w-full rounded-md transition-all duration-500 flex items-end justify-center pb-1 font-mono text-[11px] font-bold ${
                          isChoking
                            ? 'bg-gradient-to-t from-rose-600 to-orange-500 text-white'
                            : 'bg-gradient-to-t from-cyan-600 to-emerald-400 text-slate-950'
                        }`}
                        style={{ height: `${Math.max(15, pct)}%` }}
                      >
                        {pct}%
                      </div>
                    </div>

                    <div className="mt-2 font-mono text-[10px] text-slate-300">
                      {anim.step === 0
                        ? 'Input Partition ' + idx
                        : isChoking
                          ? 'STRAGGLER: All "AMZN" rows + Disk Spill!'
                          : saltingOn && anim.step >= 2
                            ? `Handles AMZN_${idx} (25% balanced)`
                            : 'Finished in 0.8s (CPU Idle!)'}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
              <span>
                Stage Wall-Clock Time:{' '}
                <strong
                  className={
                    !saltingOn && anim.step >= 1 ? 'text-rose-400' : 'text-emerald-400'
                  }
                >
                  {!saltingOn && anim.step >= 1
                    ? '42 min (or Task #2 OOM Crash!)'
                    : '3.4 seconds (Phase 1 + tiny Phase 2)'}
                </strong>
              </span>
              <span className="text-[11px] text-slate-400">
                Salt Key Formula: concat(key, "_", floor(rand() * 4))
              </span>
            </div>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-rose-500/40 bg-rose-950/15 p-4 space-y-2.5">
              <div className="font-mono text-xs font-bold text-rose-300">
                df.filter(heavy_regex).coalesce(1).write()
              </div>
              <div className="rounded-lg border border-rose-500/40 bg-slate-950/80 p-3 font-mono text-[11px]">
                <div className="text-rose-300 font-bold">Stage 0: ONLY 1 TASK RUNS!</div>
                <div className="mt-1 text-slate-400">
                  Because coalesce(1) creates NO shuffle boundary, Spark runs the heavy regex filter across 500 GB inside 1 single CPU thread!
                </div>
              </div>
              <div className="grid grid-cols-4 gap-1.5 font-mono text-[10px]">
                <div className="rounded bg-rose-500/30 p-2 text-center text-rose-100">Core 0: 100%</div>
                <div className="rounded bg-slate-800 p-2 text-center text-slate-500">Core 1: Idle</div>
                <div className="rounded bg-slate-800 p-2 text-center text-slate-500">Core 2: Idle</div>
                <div className="rounded bg-slate-800 p-2 text-center text-slate-500">Core 3: Idle</div>
              </div>
            </div>

            <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/15 p-4 space-y-2.5">
              <div className="font-mono text-xs font-bold text-emerald-300">
                df.filter(heavy_regex).repartition(4).write()
              </div>
              <div className="rounded-lg border border-emerald-500/40 bg-slate-950/80 p-3 font-mono text-[11px]">
                <div className="text-emerald-300 font-bold">Stage 0 (4+ Tasks) → Shuffle → Stage 1 (4 Tasks)</div>
                <div className="mt-1 text-slate-400">
                  Exchange boundary isolates upstream parallelism so all cores run regex in parallel before redistributing.
                </div>
              </div>
              <div className="grid grid-cols-4 gap-1.5 font-mono text-[10px]">
                <div className="rounded bg-emerald-500/25 p-2 text-center text-emerald-200">Core 0: 25%</div>
                <div className="rounded bg-emerald-500/25 p-2 text-center text-emerald-200">Core 1: 25%</div>
                <div className="rounded bg-emerald-500/25 p-2 text-center text-emerald-200">Core 2: 25%</div>
                <div className="rounded bg-emerald-500/25 p-2 text-center text-emerald-200">Core 3: 25%</div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

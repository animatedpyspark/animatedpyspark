import React, { useState } from 'react';
import { SimulatorControls } from '../SimulatorControls';
import { useStepAnimation } from '../../hooks/useStepAnimation';
import { AlertTriangle, RefreshCw, Layers } from 'lucide-react';

const STEPS = [
  {
    title: '0. Lazy Recipe Registered (Zero Compute Yet)',
    narrative:
      'read -> filter -> withColumn -> groupBy -> agg -> write only builds a logical DAG in the Driver. No partitions have been read from Parquet yet.',
  },
  {
    title: '1. DAGScheduler Cuts at Wide Shuffle Boundary',
    narrative:
      'Walking backward from output, DAGScheduler sees groupBy (ShuffleDependency) and splits the DAG into Stage 0 (ShuffleMapStage) and Stage 1 (ResultStage).',
  },
  {
    title: '2. Stage 0: Narrow Pipelining (P0, P1, P2 Run in Memory)',
    narrative:
      'Read + Filter + WithColumn execute fused together per partition inside 1 Task thread with zero network transfer—then write sorted shuffle files to local Executor SSD.',
  },
  {
    title: '3. Shuffle Barrier & Stage 1 Fetch Across Network',
    narrative:
      'Stage 1 launches Reducer tasks (R0, R1). Each Reducer pulls its hash-partitioned keys over Netty from ALL Stage 0 map outputs and emits final aggregated output.',
  },
  {
    title: '4. Fault Recovery Demo: Lost Partition Recomputation',
    narrative:
      'Click "Simulate Partition P1 Loss" (or watch auto-recovery): Spark checks lineage and recomputes ONLY lost partition P1—leaving healthy P0 and P2 untouched!',
  },
];

export const DagLineageSim: React.FC = () => {
  const anim = useStepAnimation(STEPS.length, 2000);
  const [simulateCrash, setSimulateCrash] = useState(false);

  const partitions = [0, 1, 2];

  return (
    <div className="space-y-4">
      <SimulatorControls
        isPlaying={anim.isPlaying}
        onTogglePlay={anim.togglePlay}
        onStepBack={anim.stepBack}
        onStepForward={anim.stepForward}
        onReset={() => {
          setSimulateCrash(false);
          anim.reset();
        }}
        step={anim.step}
        totalSteps={STEPS.length}
        stepTitle={STEPS[anim.step].title}
        stepNarrative={STEPS[anim.step].narrative}
        speed={anim.speed}
        onCycleSpeed={anim.cycleSpeed}
        extraControls={
          <button
            type="button"
            onClick={() => {
              setSimulateCrash((v) => !v);
              if (anim.step < 2) anim.setStep(4);
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-[11px] transition ${
              simulateCrash
                ? 'border-rose-500/60 bg-rose-500/20 text-rose-300'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-rose-500/40'
            }`}
          >
            <AlertTriangle className="h-3 w-3 text-rose-400" />
            {simulateCrash ? 'P1 Crashed → Lineage Healing!' : 'Simulate Partition P1 Crash'}
          </button>
        }
      />

      <div className="sim-grid-bg rounded-xl border border-[var(--border-subtle)] bg-[#080d18] p-4 sm:p-5 text-slate-100">
        <div className="grid gap-4 lg:grid-cols-11 items-center">
          {/* STAGE 0 */}
          <div
            className={`lg:col-span-5 rounded-xl border p-4 transition-all ${
              anim.step >= 1
                ? 'border-cyan-500/50 bg-slate-900/80'
                : 'border-slate-800 bg-slate-900/40'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Layers className="h-4 w-4 text-cyan-400" />
                <span className="font-mono text-xs font-bold text-cyan-300">
                  STAGE 0 (ShuffleMapStage)
                </span>
              </div>
              <span className="rounded bg-cyan-500/15 px-2 py-0.5 font-mono text-[10px] text-cyan-300">
                Narrow Pipelined
              </span>
            </div>

            <div className="mt-2 font-mono text-[10px] text-slate-400">
              FileScan → filter() → withColumn() → partial_agg
            </div>

            <div className="mt-3 space-y-2">
              {partitions.map((p) => {
                const isCrashed = simulateCrash && p === 1;
                const isRunning = anim.step === 2 || isCrashed;
                const isDone = anim.step >= 3 && !isCrashed;

                return (
                  <div
                    key={p}
                    className={`flex items-center justify-between rounded-lg border px-3 py-2 font-mono text-xs transition-all ${
                      isCrashed
                        ? 'border-rose-500 bg-rose-500/20 text-rose-200 animate-pulse'
                        : isDone
                          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                          : isRunning
                            ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100'
                            : 'border-slate-700/70 bg-slate-950/60 text-slate-400'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-bold">Task P{p}</span>
                      <span className="text-[10px] opacity-80">
                        {isCrashed
                          ? 'Recomputing P1 from Parquet lineage!'
                          : isDone
                            ? 'Wrote shuffle_0_' + p + '.data'
                            : isRunning
                              ? 'Streaming rows in RAM...'
                              : 'Pending'}
                      </span>
                    </div>
                    {isCrashed && <RefreshCw className="h-3.5 w-3.5 animate-spin text-rose-400" />}
                  </div>
                );
              })}
            </div>
          </div>

          {/* SHUFFLE STAGE CUT */}
          <div className="lg:col-span-2 flex flex-col items-center justify-center gap-2 py-2">
            <div
              className={`rounded-lg border px-3 py-1.5 text-center font-mono text-[10px] font-bold transition ${
                anim.step >= 1
                  ? 'border-violet-400 bg-violet-500/20 text-violet-300 shadow-md shadow-violet-500/15'
                  : 'border-slate-700 bg-slate-900 text-slate-500'
              }`}
            >
              WIDE SHUFFLE
              <div className="text-[9px] font-normal text-violet-200/80">
                Exchange (Stage Cut)
              </div>
            </div>

            <svg className="h-16 w-28" viewBox="0 0 110 64">
              {/* Cross-partition shuffle mesh */}
              {[12, 32, 52].map((y1, i) =>
                [18, 46].map((y2, j) => (
                  <line
                    key={`${i}-${j}`}
                    x1="4"
                    y1={y1}
                    x2="106"
                    y2={y2}
                    stroke={
                      simulateCrash && i === 1
                        ? '#f43f5e'
                        : anim.step >= 3
                          ? '#a855f7'
                          : '#334155'
                    }
                    strokeWidth={anim.step >= 3 ? '1.8' : '1'}
                    className={anim.step >= 3 ? 'animate-flow' : ''}
                  />
                ))
              )}
            </svg>

            <span className="text-center font-mono text-[10px] text-slate-400">
              {anim.step >= 3 ? 'All-to-All Netty Fetch' : 'Stage Boundary'}
            </span>
          </div>

          {/* STAGE 1 */}
          <div
            className={`lg:col-span-4 rounded-xl border p-4 transition-all ${
              anim.step >= 3
                ? 'border-orange-500/60 bg-slate-900/80'
                : 'border-slate-800 bg-slate-900/40'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold text-orange-300">
                STAGE 1 (ResultStage)
              </span>
              <span className="rounded bg-orange-500/15 px-2 py-0.5 font-mono text-[10px] text-orange-300">
                Final Output
              </span>
            </div>

            <div className="mt-2 font-mono text-[10px] text-slate-400">
              ShuffleRead → final_agg → write()
            </div>

            <div className="mt-3 space-y-2.5">
              {[0, 1].map((r) => (
                <div
                  key={r}
                  className={`rounded-lg border px-3 py-2.5 font-mono text-xs transition ${
                    anim.step >= 3
                      ? 'border-orange-400/60 bg-orange-500/15 text-orange-100'
                      : 'border-slate-700/70 bg-slate-950/60 text-slate-500'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold">Reducer Task R{r}</span>
                    <span className="text-[10px]">
                      {anim.step >= 3 ? 'Merged Keys -> S3' : 'Waiting on Stage 0'}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {simulateCrash && (
              <div className="mt-3 rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-2 text-[10px] leading-relaxed text-emerald-200">
                <strong>Lineage Magic:</strong> P0 & P2 stay cached on SSD—only P1 re-executes!
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

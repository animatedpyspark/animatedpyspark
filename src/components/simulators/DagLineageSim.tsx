import React, { useState } from 'react';
import { StoryboardFrame, StoryStep } from '../visuals/StoryboardFrame';
import { useStepAnimation } from '../../hooks/useStepAnimation';
import { AlertTriangle, RefreshCw } from 'lucide-react';

const CODE = [
  'df = spark.read.parquet("events/")',
  'f = df.filter("amt > 50").withColumn("tax", ...)',
  'agg = f.groupBy("region").sum("amt")',
  'agg.write.parquet("out/")  # Action!',
];

const STEPS: StoryStep[] = [
  {
    title: '0. Lazy Evaluation: Only a Recipe Exists',
    caption:
      'Calling read, filter, withColumn, and groupBy does NOT process a single row yet. Spark simply records a DAG recipe.',
    activeLines: [0, 1, 2],
  },
  {
    title: '1. DAGScheduler Splits at Wide Shuffle Boundary',
    caption:
      'When .write() fires, DAGScheduler walks backward, sees groupBy (ShuffleDependency), and cuts into Stage 0 (Narrow) and Stage 1 (ResultStage).',
    activeLines: [3],
  },
  {
    title: '2. Stage 0 Pipelines Narrow Ops in Memory (P0, P1, P2)',
    caption:
      'Read + Filter + WithColumn run fused inside 1 Task thread per partition, then write sorted shuffle files to local NVMe.',
    activeLines: [0, 1],
  },
  {
    title: '3. Shuffle Exchange & Stage 1 Final Aggregation',
    caption:
      'Stage 1 Reducers fetch matching keys across the network via Netty and write final output. (Try crashing Partition P1!)',
    activeLines: [2, 3],
  },
];

export const DagLineageSim: React.FC = () => {
  const anim = useStepAnimation(STEPS.length, 2300);
  const [crashed, setCrashed] = useState(false);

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
      onReset={() => {
        setCrashed(false);
        anim.reset();
      }}
      speed={anim.speed}
      onCycleSpeed={anim.cycleSpeed}
      controls={
        <button
          type="button"
          onClick={() => {
            setCrashed((v) => !v);
            if (anim.step < 2) anim.setStep(3);
          }}
          className={`cursor-pointer inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold transition ${
            crashed
              ? 'border-rose-500/60 bg-rose-500/15 text-rose-700 dark:text-rose-300'
              : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-rose-500/50'
          }`}
        >
          <AlertTriangle className="h-3.5 w-3.5 text-rose-500" />
          {crashed ? 'P1 Crashed → Lineage Healing!' : 'Simulate Partition P1 Crash'}
        </button>
      }
    >
      <div className="grid gap-4 md:grid-cols-11 items-center">
        <div
          className={`md:col-span-5 rounded-xl border p-3.5 space-y-2.5 transition-all ${
            anim.step === 2
              ? 'border-indigo-500 bg-[var(--bg-node)] shadow-sm ring-2 ring-indigo-500/15'
              : 'border-indigo-500/35 bg-[var(--bg-node)]'
          }`}
        >
          <div className="flex items-center justify-between font-mono text-[11px]">
            <span className="font-bold text-indigo-700 dark:text-indigo-300">
              STAGE 0 (ShuffleMapStage)
            </span>
            <span className="rounded bg-indigo-500/10 px-1.5 py-0.5 text-[10px] font-bold text-indigo-600 dark:text-indigo-300">
              Narrow Pipeline
            </span>
          </div>

          {[0, 1, 2].map((p) => {
            const pCrash = crashed && p === 1;
            const pDone = anim.step >= 3 && !pCrash;
            const pRun = anim.step === 2 || pCrash;

            return (
              <div
                key={p}
                className={`flex items-center justify-between rounded-lg border px-3 py-2 font-mono text-[11px] transition-all ${
                  pCrash
                    ? 'border-rose-500 bg-rose-500/15 text-rose-700 dark:text-rose-200 animate-pulse'
                    : pDone
                      ? 'border-emerald-500/45 bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-200'
                      : pRun
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-100'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-stage)] text-[var(--text-muted)]'
                }`}
              >
                <span className="font-bold">Task P{p}</span>
                <span className="text-[10px]">
                  {pCrash
                    ? 'Recomputing P1 via Lineage!'
                    : pDone
                      ? `shuffle_0_${p}.data ✓`
                      : pRun
                        ? 'Scan → Filter → Map'
                        : anim.step === 1
                          ? 'Assigned by DAGScheduler'
                          : 'Waiting on Action'}
                </span>
                {pCrash && <RefreshCw className="h-3.5 w-3.5 animate-spin text-rose-500" />}
              </div>
            );
          })}
        </div>

        <div className="md:col-span-2 flex flex-col items-center justify-center gap-1.5 text-center">
          <span
            className={`rounded border px-2 py-0.5 font-mono text-[10px] font-bold transition ${
              anim.step >= 1
                ? 'border-violet-500/60 bg-violet-500/15 text-violet-700 dark:text-violet-300'
                : 'border-[var(--border-subtle)] bg-[var(--bg-node)] text-[var(--text-muted)]'
            }`}
          >
            {anim.step >= 3 ? 'NETTY SHUFFLE' : 'SHUFFLE CUT'}
          </span>
          <svg className="h-20 w-28" viewBox="0 0 112 72" aria-hidden="true">
            {[14, 36, 58].map((y1, i) =>
              [22, 50].map((y2, j) => {
                const isCrashedPath = crashed && i === 1;
                const active = anim.step >= 3;
                const pathD = `M 6 ${y1} L 106 ${y2}`;
                return (
                  <g key={`${i}-${j}`}>
                    <line
                      x1="6"
                      y1={y1}
                      x2="106"
                      y2={y2}
                      stroke={isCrashedPath ? '#f43f5e' : active ? '#6366f1' : '#64748b'}
                      strokeOpacity={active || isCrashedPath ? 0.75 : 0.25}
                      strokeWidth={isCrashedPath ? '2.2' : active ? '1.8' : '1.1'}
                      strokeDasharray={active || isCrashedPath ? '4 3' : undefined}
                    />
                    {(active || isCrashedPath) && (
                      <circle r={isCrashedPath ? '3.5' : '3'} fill={isCrashedPath ? '#fb7185' : '#818cf8'}>
                        <animateMotion
                          dur={isCrashedPath ? '0.95s' : '1.45s'}
                          begin={`${(i * 0.2 + j * 0.35).toFixed(2)}s`}
                          repeatCount="indefinite"
                          path={pathD}
                        />
                      </circle>
                    )}
                  </g>
                );
              })
            )}
          </svg>
        </div>

        <div
          className={`md:col-span-4 rounded-xl border p-3.5 space-y-2.5 transition-all ${
            anim.step >= 3
              ? 'border-orange-500 bg-[var(--bg-node)] shadow-sm ring-2 ring-orange-500/15'
              : 'border-orange-500/35 bg-[var(--bg-node)]'
          }`}
        >
          <div className="flex items-center justify-between font-mono text-[11px]">
            <span className="font-bold text-orange-600 dark:text-orange-300">
              STAGE 1 (ResultStage)
            </span>
            <span className="text-[10px] text-[var(--text-muted)]">Reducers</span>
          </div>

          {[0, 1].map((r) => (
            <div
              key={r}
              className={`rounded-lg border px-3 py-2.5 font-mono text-[11px] transition ${
                anim.step >= 3
                  ? 'border-orange-500/50 bg-orange-50 text-orange-900 dark:bg-orange-500/15 dark:text-orange-100'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-stage)] text-[var(--text-muted)]'
              }`}
            >
              <div className="flex justify-between">
                <span className="font-bold">Reducer R{r}</span>
                <span className="text-[10px]">
                  {anim.step >= 3 ? 'Merged → S3 ✓' : 'Waiting Shuffle'}
                </span>
              </div>
            </div>
          ))}

          {crashed && (
            <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-2 text-[10px] font-semibold text-emerald-700 dark:text-emerald-200">
              P0 &amp; P2 stay intact on NVMe — ONLY P1 re-executes!
            </div>
          )}
        </div>
      </div>
    </StoryboardFrame>
  );
};

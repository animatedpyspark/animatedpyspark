import React, { useState } from 'react';
import { StoryboardFrame, StoryStep } from '../visuals/StoryboardFrame';
import { useStepAnimation } from '../../hooks/useStepAnimation';
import { Server, Cpu, AlertCircle } from 'lucide-react';

const CODE = [
  'spark = SparkSession.builder.getOrCreate()',
  'df = spark.read.parquet("s3://events/")',
  'res = df.withColumn("x", ...)',
  'res.write.parquet("s3://out/")  # or .collect()',
];

const STEPS: StoryStep[] = [
  {
    title: '1. Python Driver Connects to JVM Driver via Py4J',
    caption:
      'Your Python script runs inside the Driver and talks over a local Py4J TCP socket to build the execution plan inside the Driver JVM.',
    activeLines: [0, 1],
  },
  {
    title: '2. Driver Schedules Tasks Across Executor JVM Slots',
    caption:
      'The Driver’s TaskScheduler dispatches 1 Task per Partition across worker Executor JVMs. Each Executor core provides 1 concurrent task slot.',
    activeLines: [2],
  },
  {
    title: '3. Compute Execution & Final Write (or Collect Risk!)',
    caption:
      'Native Spark SQL executes 100% in JVM Tungsten memory. Enabling Python @udf forks python workers inside container memoryOverhead!',
    activeLines: [3],
  },
];

export const ClusterAnatomySim: React.FC = () => {
  const anim = useStepAnimation(STEPS.length, 2300);
  const [usePythonUdf, setUsePythonUdf] = useState(false);
  const [useCollect, setUseCollect] = useState(false);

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
            onClick={() => setUsePythonUdf((v) => !v)}
            className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold transition ${
              usePythonUdf
                ? 'border-rose-500/50 bg-rose-500/15 text-rose-700 dark:text-rose-300'
                : 'border-emerald-500/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
            }`}
          >
            {usePythonUdf ? 'Python @udf: ON' : 'Native JVM (0 Py Workers)'}
          </button>
          <button
            type="button"
            onClick={() => setUseCollect((v) => !v)}
            className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold transition ${
              useCollect
                ? 'border-amber-500/50 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
            }`}
          >
            {useCollect ? 'Action: .collect() (OOM!)' : 'Action: .write.parquet()'}
          </button>
        </div>
      }
    >
      <div className="grid gap-4 md:grid-cols-12 items-center">
        <div
          className={`md:col-span-5 rounded-xl border p-4 transition-all duration-300 ${
            anim.step === 0 || (anim.step === 2 && useCollect)
              ? 'border-orange-500/60 bg-[var(--bg-node)] shadow-sm ring-2 ring-orange-500/15'
              : 'border-[var(--border-subtle)] bg-[var(--bg-node)]'
          }`}
        >
          <div className="flex items-center justify-between font-mono text-xs">
            <span className="font-bold text-orange-600 dark:text-orange-400">
              DRIVER NODE (1 Host)
            </span>
            <Server className="h-4 w-4 text-orange-500" />
          </div>

          <div className="mt-3 space-y-2 font-mono text-[11px]">
            <div className="rounded-lg border border-indigo-500/30 bg-indigo-50/70 p-2.5 text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-200">
              Python → <span className="opacity-70">Py4J Socket</span> → JVM Driver
            </div>
            <div className="grid grid-cols-2 gap-1.5 text-[10px]">
              <div className="rounded bg-[var(--bg-stage)] px-2 py-1.5 text-[var(--text-secondary)]">
                DAGScheduler
              </div>
              <div className="rounded bg-[var(--bg-stage)] px-2 py-1.5 text-[var(--text-secondary)]">
                TaskScheduler
              </div>
            </div>

            {anim.step === 2 && useCollect && (
              <div className="flex items-center gap-1.5 rounded-lg border border-rose-500 bg-rose-500/15 px-2.5 py-2 text-[10.5px] font-bold text-rose-700 dark:text-rose-200">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
                ALL partitions streaming into Driver Heap!
              </div>
            )}
          </div>
        </div>

        <div className="md:col-span-2 flex flex-col items-center justify-center">
          <svg className="h-10 w-full" viewBox="0 0 100 32">
            <line
              x1="6"
              y1="16"
              x2="94"
              y2="16"
              stroke={anim.step >= 1 ? '#6366f1' : '#94a3b8'}
              strokeWidth="2.5"
              className={anim.step >= 1 ? 'animate-flow' : ''}
            />
          </svg>
          <span className="font-mono text-[10px] font-semibold text-indigo-600 dark:text-indigo-400">
            {anim.step === 2 && useCollect ? '← Netty Data!' : 'Tasks RPC →'}
          </span>
        </div>

        <div className="md:col-span-5 space-y-3">
          {[1, 2].map((eId) => (
            <div
              key={eId}
              className={`rounded-xl border p-3 transition-all duration-300 ${
                anim.step >= 1
                  ? 'border-emerald-500/45 bg-[var(--bg-node)] shadow-xs'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-node)]/60 opacity-65'
              }`}
            >
              <div className="flex items-center justify-between font-mono text-[11px]">
                <span className="flex items-center gap-1.5 font-bold text-emerald-700 dark:text-emerald-400">
                  <Cpu className="h-3.5 w-3.5" />
                  Executor #{eId} (4 Slots)
                </span>
                <span className="text-[10px] text-[var(--text-muted)]">
                  {anim.step >= 1 ? 'Running P0..P3' : 'Idle'}
                </span>
              </div>

              <div className="mt-2 grid grid-cols-4 gap-1 font-mono text-[10px]">
                {[0, 1, 2, 3].map((s) => (
                  <div
                    key={s}
                    className={`rounded border py-1 text-center transition ${
                      anim.step === 1
                        ? 'border-indigo-500/50 bg-indigo-50 font-bold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-100'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-stage)] text-[var(--text-muted)]'
                    }`}
                  >
                    T{s}
                  </div>
                ))}
              </div>

              {usePythonUdf && anim.step >= 1 && (
                <div className="mt-2 rounded border border-rose-500/40 bg-rose-500/10 px-2 py-1 font-mono text-[10px] text-rose-700 dark:text-rose-200">
                  + Forked pyspark.daemon (memoryOverhead)
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </StoryboardFrame>
  );
};

import React, { useState } from 'react';
import { StoryboardFrame, StoryStep } from '../visuals/StoryboardFrame';
import { FlowPipe } from '../visuals/FlowPipe';
import { useStepAnimation } from '../../hooks/useStepAnimation';
import { Server, Cpu, AlertCircle, Database } from 'lucide-react';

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
      'Your Python script runs inside the Driver and talks over a local Py4J TCP socket to compile the execution plan inside the Driver JVM.',
    activeLines: [0, 1],
  },
  {
    title: '2. Driver Schedules Tasks Across Executor JVM Slots',
    caption:
      'The Driver TaskScheduler dispatches tiny serialized Task bytecode (1 Task per Partition) across Executor JVMs. Each Executor core runs 1 concurrent slot.',
    activeLines: [2],
  },
  {
    title: '3. Compute Execution & Final Write (or .collect() Driver OOM)',
    caption:
      'Native Spark SQL executes 100% in JVM Tungsten memory and streams directly to S3. Toggle .collect() to watch Executors slam data backwards into Driver RAM!',
    activeLines: [3],
  },
];

export const ClusterAnatomySim: React.FC = () => {
  const anim = useStepAnimation(STEPS.length, 2300);
  const [usePythonUdf, setUsePythonUdf] = useState(false);
  const [useCollect, setUseCollect] = useState(false);

  const isCollectBlast = anim.step === 2 && useCollect;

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
            className={`cursor-pointer rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold transition ${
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
            className={`cursor-pointer rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold transition ${
              useCollect
                ? 'border-rose-500/50 bg-rose-500/15 text-rose-700 dark:text-rose-300'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
            }`}
          >
            {useCollect ? 'Action: .collect() (OOM!)' : 'Action: .write.parquet()'}
          </button>
        </div>
      }
    >
      <div className="grid items-center gap-3 md:grid-cols-12">
        {/* Driver Node */}
        <div
          className={`md:col-span-4 rounded-xl border p-4 transition-all duration-300 ${
            isCollectBlast
              ? 'border-rose-500 bg-rose-500/12 shadow-sm ring-2 ring-rose-500/25'
              : anim.step === 0
                ? 'border-orange-500/60 bg-[var(--bg-node)] shadow-sm ring-2 ring-orange-500/15'
                : 'border-[var(--border-subtle)] bg-[var(--bg-node)]'
          }`}
        >
          <div className="flex items-center justify-between font-mono text-xs">
            <span className="font-bold text-orange-600 dark:text-orange-400">
              DRIVER (1 Host)
            </span>
            <Server className="h-4 w-4 text-orange-500" />
          </div>

          <div className="mt-3 space-y-2 font-mono text-[10.5px]">
            <div
              className={`rounded-lg border p-2 transition ${
                anim.step === 0
                  ? 'border-sky-500/50 bg-sky-500/15 font-bold text-sky-800 dark:text-sky-200'
                  : 'border-indigo-500/30 bg-indigo-50/60 text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-200'
              }`}
            >
              Python ⇄ Py4J Socket → JVM Driver
            </div>
            <div className="grid grid-cols-2 gap-1.5 text-[10px]">
              <div className="rounded bg-[var(--bg-stage)] px-2 py-1.5 text-[var(--text-secondary)]">
                DAGScheduler
              </div>
              <div className="rounded bg-[var(--bg-stage)] px-2 py-1.5 text-[var(--text-secondary)]">
                TaskScheduler
              </div>
            </div>

            {isCollectBlast && (
              <div className="flex items-center gap-1.5 rounded-lg border border-rose-500 bg-rose-500/20 px-2.5 py-2 text-[10px] font-bold text-rose-700 dark:text-rose-200">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
                ALL partitions slamming into 1 Driver Heap! (OOM)
              </div>
            )}
          </div>
        </div>

        {/* Driver <-> Executor Control / Data Wire */}
        <div className="md:col-span-2">
          <FlowPipe
            label={isCollectBlast ? 'ALL GB Back to Driver!' : anim.step >= 1 ? 'Tasks RPC →' : 'Waiting Plan'}
            tone={isCollectBlast ? 'rose' : 'indigo'}
            active={anim.step >= 1}
            reverse={isCollectBlast}
            packets={isCollectBlast ? 3 : 2}
            durationSec={isCollectBlast ? 0.9 : 1.4}
          />
        </div>

        {/* Executor Cluster */}
        <div className="md:col-span-4 space-y-2.5">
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
                  {anim.step >= 1 ? `P${(eId - 1) * 4}..P${eId * 4 - 1}` : 'Idle'}
                </span>
              </div>

              <div className="mt-2 grid grid-cols-4 gap-1 font-mono text-[10px]">
                {[0, 1, 2, 3].map((s) => (
                  <div
                    key={s}
                    className={`rounded border py-1 text-center transition ${
                      anim.step >= 1
                        ? 'border-indigo-500/50 bg-indigo-50 font-bold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-100'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-stage)] text-[var(--text-muted)]'
                    }`}
                  >
                    T{s}
                  </div>
                ))}
              </div>

              {usePythonUdf && anim.step >= 1 && (
                <div className="mt-2 flex items-center justify-between rounded border border-rose-500/45 bg-rose-500/12 px-2 py-1 font-mono text-[9.5px] font-semibold text-rose-700 dark:text-rose-200">
                  <span>JVM ⇄ Pickle/Arrow IPC</span>
                  <span>pyspark.daemon</span>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Executor -> Storage Output Pipe (safe path) */}
        <div className="md:col-span-2 flex flex-col items-center justify-center gap-2">
          <FlowPipe
            label={!useCollect && anim.step === 2 ? 'Direct S3 Write ✓' : useCollect ? 'Bypassed!' : 'Standby'}
            tone={!useCollect && anim.step === 2 ? 'emerald' : 'indigo'}
            active={!useCollect && anim.step === 2}
            packets={3}
            durationSec={1.2}
          />
          <div
            className={`w-full rounded-xl border p-2 text-center font-mono text-[10px] transition ${
              !useCollect && anim.step === 2
                ? 'border-emerald-500/50 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 font-bold'
                : 'border-[var(--border-subtle)] bg-[var(--bg-node)] text-[var(--text-muted)] opacity-60'
            }`}
          >
            <Database className="mx-auto mb-1 h-3.5 w-3.5" />
            s3://out/
          </div>
        </div>
      </div>
    </StoryboardFrame>
  );
};

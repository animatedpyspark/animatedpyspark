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
    deepNote:
      'Py4J only sends tiny AST RPC calls on the Driver—bulk table rows NEVER flow over Py4J unless you call .collect() or .toPandas().',
  },
  {
    title: '2. Driver Schedules Tasks Across Executor JVM Slots',
    caption:
      'The Driver’s TaskScheduler dispatches 1 Task per Partition across worker Executor JVMs. Each Executor core provides 1 concurrent task slot.',
    activeLines: [2],
    deepNote:
      'Keep executor.cores around 4–5 and JVM heap <= 30 GB so Compressed Oops stays enabled and HDFS/S3 clients don’t contend.',
  },
  {
    title: '3. Compute Execution & Final Write (or Collect Risk!)',
    caption:
      'Native Spark SQL executes 100% in JVM Tungsten memory. Enabling Python @udf forks python workers inside container memoryOverhead!',
    activeLines: [3],
    deepNote:
      'If Kubernetes kills your pod with Exit Code 137 while JVM Heap looks low, Python workers / Arrow buffers exceeded spark.executor.memoryOverhead!',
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
            className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] transition ${
              usePythonUdf
                ? 'border-rose-500 bg-rose-500/20 text-rose-300'
                : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
            }`}
          >
            {usePythonUdf ? 'Python @udf: ON (Spawns Daemons)' : 'Native JVM Mode (0 Py Workers)'}
          </button>
          <button
            type="button"
            onClick={() => setUseCollect((v) => !v)}
            className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] transition ${
              useCollect
                ? 'border-amber-500 bg-amber-500/20 text-amber-300'
                : 'border-slate-700 bg-slate-900 text-slate-300'
            }`}
          >
            {useCollect ? 'Action: .collect() (Driver OOM!)' : 'Action: .write.parquet()'}
          </button>
        </div>
      }
    >
      <div className="grid gap-4 md:grid-cols-12 items-center">
        {/* Driver Node */}
        <div
          className={`md:col-span-5 rounded-xl border p-4 transition-all duration-300 ${
            anim.step === 0 || (anim.step === 2 && useCollect)
              ? 'border-orange-400 bg-orange-950/20 shadow-md'
              : 'border-slate-700 bg-slate-900/75'
          }`}
        >
          <div className="flex items-center justify-between font-mono text-xs">
            <span className="font-bold text-orange-400">DRIVER NODE (1 Host)</span>
            <Server className="h-4 w-4 text-orange-400" />
          </div>

          <div className="mt-3 space-y-2 font-mono text-[11px]">
            <div className="rounded-lg border border-cyan-500/40 bg-cyan-950/30 p-2.5 text-cyan-200">
              Python Process → <span className="text-slate-400">Py4J Socket</span> → JVM Driver
            </div>
            <div className="grid grid-cols-2 gap-1.5 text-[10px]">
              <div className="rounded bg-slate-950 px-2 py-1.5 text-slate-300">DAGScheduler</div>
              <div className="rounded bg-slate-950 px-2 py-1.5 text-slate-300">TaskScheduler</div>
            </div>

            {anim.step === 2 && useCollect && (
              <div className="flex items-center gap-1.5 rounded-lg border border-rose-500 bg-rose-500/20 px-2.5 py-2 text-[10.5px] font-bold text-rose-200 animate-pulse">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
                ALL partitions streaming back into Driver Heap!
              </div>
            )}
          </div>
        </div>

        {/* Animated Netty RPC Arrow */}
        <div className="md:col-span-2 flex flex-col items-center justify-center">
          <svg className="h-10 w-full" viewBox="0 0 100 32">
            <line
              x1="6"
              y1="16"
              x2="94"
              y2="16"
              stroke={anim.step >= 1 ? '#06b6d4' : '#334155'}
              strokeWidth="2.5"
              className={anim.step >= 1 ? 'animate-flow' : ''}
            />
          </svg>
          <span className="font-mono text-[10px] text-cyan-300">
            {anim.step === 2 && useCollect ? '← Netty Data!' : 'Tasks RPC →'}
          </span>
        </div>

        {/* Executors */}
        <div className="md:col-span-5 space-y-3">
          {[1, 2].map((eId) => (
            <div
              key={eId}
              className={`rounded-xl border p-3 transition-all duration-300 ${
                anim.step >= 1
                  ? 'border-emerald-500/50 bg-slate-900/90'
                  : 'border-slate-800 bg-slate-900/40 opacity-60'
              }`}
            >
              <div className="flex items-center justify-between font-mono text-[11px]">
                <span className="flex items-center gap-1.5 font-bold text-emerald-400">
                  <Cpu className="h-3.5 w-3.5" />
                  Executor #{eId} (4 Slots)
                </span>
                <span className="text-[10px] text-slate-400">
                  {anim.step >= 1 ? 'Running P0..P3' : 'Idle'}
                </span>
              </div>

              <div className="mt-2 grid grid-cols-4 gap-1 font-mono text-[10px]">
                {[0, 1, 2, 3].map((s) => (
                  <div
                    key={s}
                    className={`rounded border py-1 text-center transition ${
                      anim.step === 1
                        ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100 font-bold'
                        : 'border-slate-800 bg-slate-950 text-slate-400'
                    }`}
                  >
                    T{s}
                  </div>
                ))}
              </div>

              {usePythonUdf && anim.step >= 1 && (
                <div className="mt-2 rounded border border-rose-500/50 bg-rose-500/15 px-2 py-1 font-mono text-[10px] text-rose-200">
                  + Forked pyspark.daemon (memoryOverhead RAM)
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </StoryboardFrame>
  );
};

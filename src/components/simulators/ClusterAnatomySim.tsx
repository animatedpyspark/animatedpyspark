import React, { useState } from 'react';
import { SimulatorControls } from '../SimulatorControls';
import { useStepAnimation } from '../../hooks/useStepAnimation';
import { Server, Cpu, Terminal, AlertCircle } from 'lucide-react';

const STEPS = [
  {
    title: '1. Python Script Calls SparkSession via Py4J Local Socket',
    narrative:
      'Your Python driver constructs DataFrame definitions locally and sends lightweight RPC calls across a local TCP socket to the Driver JVM GatewayServer. Zero data rows have moved yet.',
  },
  {
    title: '2. Driver Requests Executor Containers from Cluster Manager',
    narrative:
      'SparkContext asks YARN / Kubernetes for Executor pods with configured cores & memory. Once launched, Executors register directly back with the Driver via Netty RPC.',
  },
  {
    title: '3. Driver DAGScheduler & TaskScheduler Dispatch Tasks to Slots',
    narrative:
      'When an Action (.count() / .write()) fires, Driver serializes task closures and schedules 1 task per partition into available Executor thread slots (1 slot = 1 core).',
  },
  {
    title: '4. Execution Plane: Native JVM Bytecode vs Python Worker Daemon',
    narrative:
      'Native Spark SQL runs 100% inside Executor JVM Tungsten memory. If a Python @udf is present, Executors fork python worker processes outside JVM heap (memoryOverhead) and stream rows via socket!',
  },
  {
    title: '5. Task Outputs Written to S3/Parquet (or Returned if .collect())',
    narrative:
      'Scalable pipelines write directly from Executors to object storage in parallel. Calling .collect() pulls partition payloads back over Netty into the single Driver JVM Heap!',
  },
];

export const ClusterAnatomySim: React.FC = () => {
  const anim = useStepAnimation(STEPS.length, 1900);
  const [coresPerExec, setCoresPerExec] = useState<4 | 2>(4);
  const [usePythonUdf, setUsePythonUdf] = useState(false);
  const [useCollect, setUseCollect] = useState(false);

  const slots = Array.from({ length: coresPerExec });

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
              onClick={() => setCoresPerExec(coresPerExec === 4 ? 2 : 4)}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono text-[11px] text-[var(--text-secondary)] hover:border-cyan-500/40"
            >
              executor.cores: <span className="text-cyan-400 font-bold">{coresPerExec}</span>
            </button>
            <button
              type="button"
              onClick={() => setUsePythonUdf((v) => !v)}
              className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] transition ${
                usePythonUdf
                  ? 'border-rose-500/50 bg-rose-500/15 text-rose-300'
                  : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
              }`}
            >
              {usePythonUdf ? 'Mode: Python @udf (IPC)' : 'Mode: Native JVM (Fast)'}
            </button>
            <button
              type="button"
              onClick={() => setUseCollect((v) => !v)}
              className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] transition ${
                useCollect
                  ? 'border-amber-500/50 bg-amber-500/15 text-amber-300'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
              }`}
            >
              Action: {useCollect ? '.collect() -> Driver' : '.write.parquet()'}
            </button>
          </div>
        }
      />

      {/* Interactive Cluster Topology Stage */}
      <div className="sim-grid-bg relative overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[#080d18] p-4 sm:p-5 text-slate-100">
        <div className="grid gap-4 lg:grid-cols-12 items-stretch">
          {/* DRIVER NODE */}
          <div
            className={`lg:col-span-4 rounded-xl border p-4 transition-all duration-300 ${
              anim.step <= 2 || (anim.step === 4 && useCollect)
                ? 'border-orange-500/70 bg-orange-950/20 shadow-lg shadow-orange-500/10'
                : 'border-slate-700/70 bg-slate-900/60'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-orange-400">
                Driver Node
              </span>
              <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[10px] text-slate-300">
                1 Host
              </span>
            </div>

            {/* Python Driver */}
            <div
              className={`mt-3 rounded-lg border p-2.5 transition ${
                anim.step === 0
                  ? 'border-cyan-400 bg-cyan-500/15'
                  : 'border-slate-700 bg-slate-950/70'
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-cyan-300">
                <Terminal className="h-3.5 w-3.5" />
                Python Driver Process
              </div>
              <div className="mt-1 font-mono text-[10px] text-slate-400">
                df.filter(...).{usePythonUdf ? 'withColumn("x", udf)' : 'groupBy(...)'}
              </div>
            </div>

            {/* Py4J Bridge Indicator */}
            <div className="my-2 flex items-center justify-center gap-2">
              <div
                className={`h-5 w-0.5 ${
                  anim.step === 0 ? 'bg-cyan-400 animate-pulse' : 'bg-slate-700'
                }`}
              />
              <span
                className={`rounded px-2 py-0.5 font-mono text-[10px] ${
                  anim.step === 0
                    ? 'bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-400/50'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                Py4J TCP Socket (localhost)
              </span>
            </div>

            {/* JVM Driver */}
            <div
              className={`rounded-lg border p-3 transition ${
                anim.step === 2 || (anim.step === 4 && useCollect)
                  ? 'border-orange-400 bg-orange-500/15'
                  : 'border-slate-700 bg-slate-950/70'
              }`}
            >
              <div className="text-xs font-bold text-orange-300">
                JVM Driver (SparkSession)
              </div>
              <div className="mt-2 grid grid-cols-2 gap-1.5 font-mono text-[10px]">
                <div className="rounded bg-slate-900 px-2 py-1 text-slate-300">
                  Catalyst AST
                </div>
                <div
                  className={`rounded px-2 py-1 ${
                    anim.step === 2
                      ? 'bg-orange-500/30 text-orange-200 font-bold'
                      : 'bg-slate-900 text-slate-300'
                  }`}
                >
                  DAGScheduler
                </div>
                <div
                  className={`rounded px-2 py-1 ${
                    anim.step === 2
                      ? 'bg-orange-500/30 text-orange-200 font-bold'
                      : 'bg-slate-900 text-slate-300'
                  }`}
                >
                  TaskScheduler
                </div>
                <div className="rounded bg-slate-900 px-2 py-1 text-slate-300">
                  BlockManager
                </div>
              </div>

              {anim.step === 4 && useCollect && (
                <div className="mt-2.5 flex items-center gap-1.5 rounded border border-rose-500/50 bg-rose-500/20 px-2 py-1.5 text-[10px] font-semibold text-rose-200 animate-pulse">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0 text-rose-400" />
                  All partitions streaming into Driver Heap! OOM Danger!
                </div>
              )}
            </div>
          </div>

          {/* CLUSTER MANAGER & NETWORK LINK */}
          <div className="lg:col-span-2 flex flex-col justify-between gap-3">
            <div
              className={`rounded-xl border p-3 text-center transition ${
                anim.step === 1
                  ? 'border-violet-400 bg-violet-500/15 shadow-md shadow-violet-500/10'
                  : 'border-slate-700/70 bg-slate-900/50'
              }`}
            >
              <Server className="mx-auto h-5 w-5 text-violet-400" />
              <div className="mt-1.5 text-xs font-bold text-violet-300">
                Cluster Manager
              </div>
              <div className="text-[10px] text-slate-400">
                K8s / YARN / Standalone
              </div>
              <div className="mt-2 rounded bg-slate-950/80 px-2 py-1 font-mono text-[10px] text-slate-300">
                {anim.step === 1
                  ? 'Allocating Executor Pods...'
                  : anim.step > 1
                    ? 'Containers Active'
                    : 'Idle'}
              </div>
            </div>

            {/* Animated Netty Network Bus */}
            <div className="flex-1 flex flex-col items-center justify-center rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-center">
              <svg className="h-10 w-full" viewBox="0 0 120 36">
                <line
                  x1="6"
                  y1="18"
                  x2="114"
                  y2="18"
                  stroke={anim.step >= 2 ? '#fb923c' : '#334155'}
                  strokeWidth="2.5"
                  className={anim.step >= 2 ? 'animate-flow' : ''}
                />
                {anim.step >= 2 && (
                  <circle cx="60" cy="18" r="4" fill="#38bdf8" className="animate-ping" />
                )}
              </svg>
              <span className="font-mono text-[10px] text-slate-400">
                {anim.step === 2
                  ? 'Serialized Task Closures →'
                  : anim.step === 4 && useCollect
                    ? '← Result Partitions (Netty)'
                    : anim.step === 3
                      ? 'Executor Heartbeats'
                      : 'Netty RPC Channel'}
              </span>
            </div>
          </div>

          {/* WORKER EXECUTORS */}
          <div className="lg:col-span-6 grid gap-3 sm:grid-cols-2">
            {[1, 2].map((execId) => (
              <div
                key={execId}
                className={`flex flex-col justify-between rounded-xl border p-3.5 transition-all duration-300 ${
                  anim.step >= 2
                    ? 'border-emerald-500/50 bg-slate-900/90'
                    : 'border-slate-800 bg-slate-900/40 opacity-55'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 font-mono text-xs font-bold text-emerald-400">
                      <Cpu className="h-3.5 w-3.5" />
                      Executor #{execId} (JVM)
                    </span>
                    <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                      {coresPerExec} slots
                    </span>
                  </div>

                  {/* JVM Heap Slots */}
                  <div className="mt-3">
                    <div className="mb-1.5 flex justify-between font-mono text-[10px] text-slate-400">
                      <span>JVM Task Slots</span>
                      <span>Tungsten Heap</span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {slots.map((_, sIdx) => {
                        const taskNum = (execId - 1) * coresPerExec + sIdx;
                        const activeTask = anim.step === 3;

                        return (
                          <div
                            key={sIdx}
                            className={`rounded-lg border px-2 py-1.5 font-mono text-[10px] transition ${
                              activeTask
                                ? 'border-cyan-400/70 bg-cyan-500/15 text-cyan-200'
                                : 'border-slate-700 bg-slate-950/70 text-slate-400'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span>Slot {sIdx}</span>
                              {activeTask && (
                                <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 animate-ping" />
                              )}
                            </div>
                            <div className="mt-0.5 text-[9px] text-slate-400">
                              {activeTask ? `Task P${taskNum}` : anim.step >= 4 ? 'Done' : 'Ready'}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Container MemoryOverhead / Python Workers */}
                <div
                  className={`mt-3 rounded-lg border p-2.5 transition ${
                    usePythonUdf && anim.step === 3
                      ? 'border-rose-500/70 bg-rose-500/15'
                      : 'border-slate-800 bg-slate-950/60'
                  }`}
                >
                  <div className="flex items-center justify-between font-mono text-[10px]">
                    <span
                      className={
                        usePythonUdf ? 'text-rose-300 font-semibold' : 'text-slate-500'
                      }
                    >
                      memoryOverhead (Off-Heap)
                    </span>
                    <span className="text-[9px] text-slate-400">
                      {usePythonUdf ? 'Py Workers Active' : '0 Py Workers'}
                    </span>
                  </div>

                  {usePythonUdf ? (
                    <div className="mt-1.5 text-[10px] text-rose-200">
                      {anim.step === 3
                        ? `Forked ${coresPerExec}x Python daemons! Serializing rows JVM <-> Socket`
                        : 'pyspark.daemon standing by for @udf'}
                    </div>
                  ) : (
                    <div className="mt-1.5 text-[10px] text-emerald-400/80">
                      Pure JVM Tungsten path — zero Python serialization!
                    </div>
                  )}
                </div>

                {/* Output sink indicator */}
                {anim.step === 4 && !useCollect && (
                  <div className="mt-2 rounded border border-emerald-500/40 bg-emerald-500/15 px-2 py-1 text-center font-mono text-[10px] text-emerald-300">
                    Parallel Write → S3/Parquet part-000{execId}.parquet
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

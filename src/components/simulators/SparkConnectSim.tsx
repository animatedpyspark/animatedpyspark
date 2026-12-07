import React, { useState } from 'react';
import { SimulatorControls } from '../SimulatorControls';
import { useStepAnimation } from '../../hooks/useStepAnimation';
import { Cloud, Cpu, AlertTriangle } from 'lucide-react';

const STEPS = [
  {
    title: '1. Thin Client Builds Unresolved Plan Locally (Zero Java Needed)',
    narrative:
      'In Spark Connect, your laptop or FastAPI container (~10 MB pure Python) constructs an unresolved Protobuf Relation tree without running any JVM!',
  },
  {
    title: '2. Single gRPC ExecutePlan Stream -> Remote Cluster Driver',
    narrative:
      'When an Action runs, one HTTP/2 gRPC call transmits the binary Protobuf tree to the Spark Connect server, which executes Catalyst & schedules Executors.',
  },
  {
    title: '3. Elastic Scale & Spot Node Decommissioning',
    narrative:
      'If Spot Worker #2 gets a 120s eviction warning, Spark stops scheduling tasks there and migrates its shuffle blocks safely to Worker #1 before termination!',
  },
  {
    title: '4. Arrow Columnar Response Streamed Back Over gRPC',
    narrative:
      'Results (.toPandas() / .show()) stream efficiently back to your thin client as compressed Apache Arrow batches!',
  },
];

export const SparkConnectSim: React.FC = () => {
  const anim = useStepAnimation(STEPS.length, 2000);
  const [spotEviction, setSpotEviction] = useState(true);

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
          <button
            type="button"
            onClick={() => setSpotEviction((v) => !v)}
            className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold transition ${
              spotEviction
                ? 'border-amber-500/50 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
            }`}
          >
            decommission.enabled: {spotEviction ? 'true (Spot Safe)' : 'false'}
          </button>
        }
      />

      <div className="stage-dots rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-4 sm:p-5">
        <div className="grid gap-4 lg:grid-cols-12 items-center">
          <div className="lg:col-span-3 rounded-xl border border-indigo-500/40 bg-[var(--bg-node)] p-3.5 font-mono text-xs shadow-xs">
            <div className="font-bold text-indigo-700 dark:text-indigo-300">Thin Client (10 MB)</div>
            <div className="mt-1 text-[10px] text-[var(--text-muted)]">Laptop / IDE / FastAPI</div>
            <div className="mt-2 rounded bg-[var(--bg-stage)] p-2 text-[10px] text-indigo-700 dark:text-indigo-200">
              {anim.step === 0
                ? 'Building Protobuf Plan...'
                : anim.step === 3
                  ? 'Receiving Arrow gRPC stream!'
                  : 'Zero local JVM installed!'}
            </div>
          </div>

          <div className="lg:col-span-2 flex flex-col items-center justify-center text-center">
            <svg className="h-10 w-full" viewBox="0 0 120 40">
              <line
                x1="6"
                y1="20"
                x2="114"
                y2="20"
                stroke={anim.step >= 1 ? '#6366f1' : '#cbd5e1'}
                strokeWidth="2.5"
                className={anim.step >= 1 ? 'animate-flow' : ''}
              />
            </svg>
            <span className="font-mono text-[10px] font-semibold text-indigo-600 dark:text-indigo-300">
              {anim.step === 3 ? '← Arrow gRPC' : 'gRPC HTTP/2 →'}
            </span>
          </div>

          <div className="lg:col-span-7 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-node)] p-4 space-y-3 shadow-xs">
            <div className="flex items-center justify-between font-mono text-xs">
              <span className="flex items-center gap-1.5 font-bold text-orange-600 dark:text-orange-300">
                <Cloud className="h-4 w-4" />
                Remote Spark Connect Cluster
              </span>
              <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                Dynamic Allocation
              </span>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2 font-mono text-[10.5px]">
              <div className="rounded-lg border border-emerald-500/40 bg-emerald-50/60 p-2.5 dark:bg-emerald-950/20">
                <div className="flex items-center gap-1.5 font-bold text-emerald-700 dark:text-emerald-300">
                  <Cpu className="h-3.5 w-3.5" /> Worker #1 (Healthy)
                </div>
                <div className="mt-1 text-[var(--text-secondary)]">
                  {anim.step >= 2 && spotEviction
                    ? 'Received migrated shuffle blocks from Spot #2!'
                    : 'Executing tasks in parallel'}
                </div>
              </div>

              <div
                className={`rounded-lg border p-2.5 transition ${
                  anim.step >= 2
                    ? spotEviction
                      ? 'border-amber-500/50 bg-amber-50 text-amber-800 dark:bg-amber-500/15 dark:text-amber-200'
                      : 'border-rose-500 bg-rose-50 text-rose-800 dark:bg-rose-500/20 dark:text-rose-200'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-stage)] text-[var(--text-secondary)]'
                }`}
              >
                <div className="flex items-center justify-between font-bold">
                  <span>Spot Worker #2</span>
                  {anim.step >= 2 && <AlertTriangle className="h-3.5 w-3.5" />}
                </div>
                <div className="mt-1">
                  {anim.step < 2
                    ? 'Active Spot Instance'
                    : spotEviction
                      ? 'SIGTERM 120s -> Migrating shuffle files -> Worker #1'
                      : 'Killed abruptly! Shuffle files lost -> Stage Retry!'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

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
            className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] transition ${
              spotEviction
                ? 'border-amber-500/60 bg-amber-500/15 text-amber-300'
                : 'border-slate-700 bg-[var(--bg-surface)] text-slate-400'
            }`}
          >
            decommission.enabled: {spotEviction ? 'true (Spot Safe)' : 'false (Recompute Risk)'}
          </button>
        }
      />

      <div className="sim-grid-bg rounded-xl border border-[var(--border-subtle)] bg-[#080d18] p-4 sm:p-5 text-slate-100">
        <div className="grid gap-4 lg:grid-cols-12 items-center">
          {/* Thin Client */}
          <div className="lg:col-span-3 rounded-xl border border-cyan-500/50 bg-cyan-950/15 p-3.5 font-mono text-xs">
            <div className="font-bold text-cyan-300">Thin Client (10 MB)</div>
            <div className="mt-1 text-[10px] text-slate-400">Laptop / IDE / FastAPI</div>
            <div className="mt-2 rounded bg-slate-950/80 p-2 text-[10px] text-cyan-200">
              {anim.step === 0
                ? 'Building Protobuf Plan...'
                : anim.step === 3
                  ? 'Receiving Arrow gRPC stream!'
                  : 'Zero local JVM installed!'}
            </div>
          </div>

          {/* gRPC Bridge */}
          <div className="lg:col-span-2 flex flex-col items-center justify-center text-center">
            <svg className="h-12 w-full" viewBox="0 0 120 40">
              <line
                x1="6"
                y1="20"
                x2="114"
                y2="20"
                stroke={anim.step >= 1 ? '#22d3ee' : '#334155'}
                strokeWidth="2.5"
                className={anim.step >= 1 ? 'animate-flow' : ''}
              />
            </svg>
            <span className="font-mono text-[10px] text-cyan-300">
              {anim.step === 3 ? '← Arrow gRPC' : 'gRPC HTTP/2 →'}
            </span>
          </div>

          {/* Remote Spark Connect Cluster */}
          <div className="lg:col-span-7 rounded-xl border border-orange-500/45 bg-slate-900/80 p-4 space-y-3">
            <div className="flex items-center justify-between font-mono text-xs">
              <span className="flex items-center gap-1.5 font-bold text-orange-300">
                <Cloud className="h-4 w-4" />
                Remote Spark Connect Driver + Elastic Executors
              </span>
              <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] text-emerald-300">
                Dynamic Allocation
              </span>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2 font-mono text-[10.5px]">
              <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/20 p-2.5">
                <div className="flex items-center gap-1.5 font-bold text-emerald-300">
                  <Cpu className="h-3.5 w-3.5" /> Worker #1 (Healthy)
                </div>
                <div className="mt-1 text-slate-300">
                  {anim.step >= 2 && spotEviction
                    ? 'Received migrated shuffle blocks from Spot #2!'
                    : 'Executing tasks in parallel'}
                </div>
              </div>

              <div
                className={`rounded-lg border p-2.5 transition ${
                  anim.step >= 2
                    ? spotEviction
                      ? 'border-amber-400 bg-amber-500/15 text-amber-200'
                      : 'border-rose-500 bg-rose-500/20 text-rose-200'
                    : 'border-slate-700 bg-slate-950/70 text-slate-300'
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

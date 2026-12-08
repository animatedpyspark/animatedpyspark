import React, { useState } from 'react';
import { Radio, AlertTriangle, CheckCircle2, RefreshCw } from 'lucide-react';
import { SimulatorControls } from '../SimulatorControls';
import { useStepAnimation } from '../../hooks/useStepAnimation';

const STEPS = [
  {
    title: '1. Closure Copy vs `sc.broadcast()` (Once per Node, Not per Task)',
    narrative:
      'Referencing a 50 MB dict directly inside `.map()` ships 50 MB inside EVERY task closure (5,000 tasks = 250 GB!). `sc.broadcast()` caches ONE read-only copy per Executor node via TorrentBroadcast.',
  },
  {
    title: '2. Accumulator Exactness: Actions vs Lazy Transformations',
    narrative:
      'If Task #2 fails or Speculative Execution runs a backup copy inside `.map()`, an Accumulator double-counts! Spark guarantees single-count updates ONLY inside Actions like `.foreachPartition()`.',
  },
  {
    title: '3. `reduceByKey()` Map-Side Combine vs `groupByKey()` Network Flood',
    narrative:
      'Never use `groupByKey()` just to sum or count: it shuffles every single raw record over the network. `reduceByKey()` aggregates locally per partition BEFORE shuffling!',
  },
];

export const SharedVariablesSim: React.FC = () => {
  const anim = useStepAnimation(STEPS.length, 2400);
  const [useBroadcast, setUseBroadcast] = useState(true);
  const [taskRetry, setTaskRetry] = useState(true);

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
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setUseBroadcast((v) => !v)}
              className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold transition ${
                useBroadcast
                  ? 'border-emerald-500/45 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                  : 'border-rose-500/45 bg-rose-500/12 text-rose-700 dark:text-rose-300'
              }`}
            >
              {useBroadcast ? 'sc.broadcast(50 MB)' : 'Raw Python Closure'}
            </button>
            <button
              type="button"
              onClick={() => setTaskRetry((v) => !v)}
              className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold transition ${
                taskRetry
                  ? 'border-amber-500/45 bg-amber-500/12 text-amber-700 dark:text-amber-300'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
              }`}
            >
              Simulate 1 Task Retry: {taskRetry ? 'ON' : 'OFF'}
            </button>
          </div>
        }
      />

      <div className="stage-dots rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-4 sm:p-5">
        <div className="grid gap-4 lg:grid-cols-3">
          {/* Broadcast vs Closure */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-node)] p-4 space-y-3">
            <div className="flex items-center justify-between font-mono text-xs font-bold text-indigo-600 dark:text-indigo-300">
              <span className="flex items-center gap-1.5">
                <Radio className="h-4 w-4" /> Lookup Transfer (5,000 Tasks · 20 Nodes)
              </span>
            </div>
            <div
              className={`rounded-lg border p-3 font-mono text-[11px] ${
                useBroadcast
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200'
                  : 'border-rose-500/40 bg-rose-500/10 text-rose-800 dark:text-rose-200'
              }`}
            >
              <div className="font-bold">
                {useBroadcast ? 'TorrentBroadcast: 20 × 50 MB = 1 GB total' : 'Naive Closure: 5,000 × 50 MB = 250 GB!'}
              </div>
              <div className="mt-1 text-[10.5px] opacity-90">
                {useBroadcast
                  ? 'Cached once in Executor BlockManager and reused across multiple jobs/actions.'
                  : 'Re-serialized by Driver on every single Task and every Action!'}
              </div>
            </div>
          </div>

          {/* Accumulator Retry Trap */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-node)] p-4 space-y-3">
            <div className="flex items-center justify-between font-mono text-xs font-bold text-amber-600 dark:text-amber-300">
              <span className="flex items-center gap-1.5">
                <RefreshCw className="h-4 w-4" /> Accumulator Count (True Bad Rows = 12)
              </span>
            </div>
            <div className="space-y-2 font-mono text-[11px]">
              <div
                className={`rounded-lg border p-2.5 ${
                  taskRetry
                    ? 'border-rose-500/45 bg-rose-500/10 text-rose-800 dark:text-rose-200'
                    : 'border-emerald-500/35 bg-emerald-500/8'
                }`}
              >
                <div className="flex items-center justify-between font-bold">
                  <span>Inside .map() Transformation</span>
                  <span>{taskRetry ? '24 (WRONG!)' : '12'}</span>
                </div>
                <div className="mt-0.5 text-[10px]">
                  {taskRetry
                    ? 'Retry / speculative task ran twice → double-counted!'
                    : 'Only accurate if zero retries & 1 action.'}
                </div>
              </div>
              <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-2.5 text-emerald-800 dark:text-emerald-200">
                <div className="flex items-center justify-between font-bold">
                  <span className="flex items-center gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Inside foreachPartition() Action
                  </span>
                  <span>12 (EXACT)</span>
                </div>
                <div className="mt-0.5 text-[10px]">
                  Spark deduplicates failed/retried task accumulator updates in Actions!
                </div>
              </div>
            </div>
          </div>

          {/* reduceByKey vs groupByKey */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-node)] p-4 space-y-3">
            <div className="flex items-center justify-between font-mono text-xs font-bold text-cyan-600 dark:text-cyan-300">
              <span className="flex items-center gap-1.5">
                <AlertTriangle className="h-4 w-4" /> Shuffle Volume: Pair RDD / Agg
              </span>
            </div>
            <div className="space-y-2 font-mono text-[11px]">
              <div className="rounded-lg border border-rose-500/35 bg-rose-500/8 p-2.5 text-rose-800 dark:text-rose-200">
                <div className="flex justify-between font-bold">
                  <span>groupByKey()</span>
                  <span>100% raw pairs shuffled</span>
                </div>
                <div className="mt-0.5 text-[10px]">
                  Sends every <code>("US", 1)</code> across network → OOM risk on hot keys.
                </div>
              </div>
              <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-2.5 text-emerald-800 dark:text-emerald-200">
                <div className="flex justify-between font-bold">
                  <span>reduceByKey() / DataFrame agg()</span>
                  <span>~2% shuffled</span>
                </div>
                <div className="mt-0.5 text-[10px]">
                  Map-side combiner sums locally (<code>("US", 450000)</code>) before network transfer!
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

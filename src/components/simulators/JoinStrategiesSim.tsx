import React, { useState } from 'react';
import { StoryboardFrame, StoryStep } from '../visuals/StoryboardFrame';
import { FlowPipe } from '../visuals/FlowPipe';
import { useStepAnimation } from '../../hooks/useStepAnimation';

type JoinType = 'BHJ' | 'SMJ' | 'SHJ' | 'BNLJ';

const CODE_MAP: Record<JoinType, string[]> = {
  BHJ: [
    '# Dim table (8 MB) < 10 MB threshold',
    'orders.join(F.broadcast(customers), "id")',
    '# Zero big-table network shuffle!',
  ],
  SMJ: [
    '# Both tables huge (500 GB x 200 GB)',
    'orders.join(customers, "id")',
    '# Exchange -> Radix Sort -> Zip Merge',
  ],
  SHJ: [
    'spark.conf.set("spark.sql.join.preferSortMergeJoin", "false")',
    'orders.hint("SHUFFLE_HASH").join(customers, "id")',
    '# Build local BytesToBytesMap per task',
  ],
  BNLJ: [
    '# Non-equi / OR join disables hash & sort!',
    'orders.join(customers, orders.a != customers.b)',
    '# Falls back to O(N * M) Nested Loop!',
  ],
};

const STEPS_MAP: Record<JoinType, StoryStep[]> = {
  BHJ: [
    {
      title: '1. Driver Collects Small Table & Builds HashedRelation',
      caption: 'Customers (8 MB) travels to Driver, which builds a compact read-only hash table.',
      activeLines: [0, 1],
    },
    {
      title: '2. TorrentBroadcast Clones Hash Table to Every Executor',
      caption: 'All Executors receive a local copy. The 500 GB Orders table NEVER crosses the network!',
      activeLines: [1, 2],
    },
    {
      title: '3. Local O(1) Hash Probe Emits Joined Rows',
      caption: 'Every Orders row probes the local hash map in memory and outputs matched rows instantly.',
      activeLines: [2],
    },
  ],
  SMJ: [
    {
      title: '1. Hash Shuffle BOTH Tables Across Network',
      caption: 'Both 500 GB Orders and 200 GB Customers shuffle by hash(id) so matching IDs colocate.',
      activeLines: [1],
    },
    {
      title: '2. Tungsten Radix Sort Each Partition (Spill-Safe)',
      caption: 'Each task sorts both streams by id. If RAM fills, ExternalSorter spills cleanly to NVMe.',
      activeLines: [2],
    },
    {
      title: '3. Two-Pointer Zip Merge',
      caption: 'Sorted cursors advance in lockstep emitting matched rows using minimal memory.',
      activeLines: [2],
    },
  ],
  SHJ: [
    {
      title: '1. Hash Shuffle Both Sides by Join Key',
      caption: 'Matching IDs route to identical partition tasks.',
      activeLines: [1],
    },
    {
      title: '2. Build Local Hash Map on Smaller Partition',
      caption: 'Skips O(N log N) sorting by hashing the smaller partition directly in Execution RAM.',
      activeLines: [2],
    },
    {
      title: '3. Stream Larger Partition in O(1)',
      caption: 'Fastest non-broadcast join IF build partition fits safely without OOM!',
      activeLines: [2],
    },
  ],
  BNLJ: [
    {
      title: '1. Inequality / OR Condition Prevents Equi-Hashing',
      caption: 'Because != or OR cannot use hash buckets or sort merge, Spark broadcasts one side.',
      activeLines: [1],
    },
    {
      title: '2. Nested For-Loop: O(N × M) Comparisons!',
      caption: 'Every Orders row scans ALL Customers rows in a nested loop—causing extreme CPU stalls.',
      activeLines: [2],
    },
    {
      title: '3. Refactor Immediately in Production',
      caption: 'Split OR conditions into unioned equi-joins or bucket range keys!',
      activeLines: [0, 2],
    },
  ],
};

export const JoinStrategiesSim: React.FC = () => {
  const [strategy, setStrategy] = useState<JoinType>('BHJ');
  const steps = STEPS_MAP[strategy];
  const anim = useStepAnimation(steps.length, 2300);

  const isBroadcastMode = strategy === 'BHJ' || strategy === 'BNLJ';
  const bigTableShuffles = !isBroadcastMode && anim.step >= 0;
  const smallTableFlows = (isBroadcastMode ? anim.step >= 1 : anim.step >= 0);

  return (
    <StoryboardFrame
      codeLines={CODE_MAP[strategy]}
      steps={steps}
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
          {(['BHJ', 'SMJ', 'SHJ', 'BNLJ'] as JoinType[]).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => {
                setStrategy(s);
                anim.reset();
              }}
              className={`cursor-pointer rounded-lg border px-2.5 py-1 font-mono text-[11px] font-bold transition ${
                strategy === s
                  ? s === 'BNLJ'
                    ? 'border-rose-500/50 bg-rose-500/15 text-rose-700 dark:text-rose-300'
                    : 'border-emerald-500/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      }
    >
      <div className="grid gap-3 md:grid-cols-12 items-center font-mono text-xs">
        {/* Input Tables */}
        <div className="md:col-span-4 space-y-2.5">
          <div className="rounded-xl border border-orange-500/40 bg-[var(--bg-node)] p-3 shadow-xs">
            <div className="font-bold text-orange-600 dark:text-orange-300">Orders (500 GB)</div>
            <div className="mt-1 text-[10px] text-[var(--text-primary)]">Row(id=42, amt=$180)</div>
            <div className="mt-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
              {isBroadcastMode ? 'Stays Local (0 GB Shuffle!)' : 'Shuffles 500 GB by hash(id)'}
            </div>
          </div>

          <div className="rounded-xl border border-indigo-500/40 bg-[var(--bg-node)] p-3 shadow-xs">
            <div className="font-bold text-indigo-600 dark:text-indigo-300">
              Customers ({isBroadcastMode ? '8 MB' : '200 GB'})
            </div>
            <div className="mt-1 text-[10px] text-[var(--text-primary)]">Row(id=42, tier="GOLD")</div>
            <div className="mt-1 text-[10px] text-[var(--text-muted)]">
              {isBroadcastMode ? 'Driver TorrentBroadcast' : 'Shuffles 200 GB by hash(id)'}
            </div>
          </div>
        </div>

        {/* Animated Data Movement Lanes (2 stacked pipes!) */}
        <div className="md:col-span-4 space-y-3">
          <FlowPipe
            label={isBroadcastMode ? 'Local Scan (0 Network)' : 'Shuffle 500 GB →'}
            tone={isBroadcastMode ? 'emerald' : 'amber'}
            active={bigTableShuffles}
            packets={bigTableShuffles ? 3 : 1}
            durationSec={1.5}
          />
          <FlowPipe
            label={
              isBroadcastMode
                ? strategy === 'BNLJ'
                  ? 'Broadcast Nested Loop!'
                  : 'Broadcast 8 MB Copy →'
                : 'Shuffle 200 GB →'
            }
            tone={strategy === 'BNLJ' ? 'rose' : 'indigo'}
            active={smallTableFlows}
            packets={strategy === 'BNLJ' ? 3 : 2}
            durationSec={1.2}
          />
        </div>

        {/* Executor Join Kernel & Output */}
        <div
          className={`md:col-span-4 rounded-xl border p-4 transition-all ${
            strategy === 'BNLJ'
              ? 'border-rose-500/50 bg-rose-50/70 dark:bg-rose-950/25'
              : anim.step >= 2
                ? 'border-emerald-500/60 bg-emerald-50/70 shadow-sm dark:bg-emerald-950/20'
                : 'border-[var(--border-subtle)] bg-[var(--bg-node)]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="font-bold text-[var(--text-primary)]">Executor Task</span>
            <span
              className={`rounded px-1.5 py-0.5 text-[9.5px] font-bold ${
                strategy === 'BNLJ'
                  ? 'bg-rose-500/20 text-rose-700 dark:text-rose-200'
                  : 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
              }`}
            >
              {strategy}
            </span>
          </div>

          <div className="mt-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-2.5 text-[10.5px]">
            {anim.step >= 2
              ? strategy === 'BNLJ'
                ? '⚠️ O(N × M) completed after heavy CPU stall'
                : 'Row(id=42, amt=$180, tier="GOLD") ✓'
              : anim.step === 1
                ? strategy === 'SMJ'
                  ? 'Radix Sorting Streams (spill-safe)...'
                  : strategy === 'BNLJ'
                    ? 'Looping every N × M pair...'
                    : 'Probing Local HashedRelation...'
                : 'Waiting on Input Streams...'}
          </div>
        </div>
      </div>
    </StoryboardFrame>
  );
};

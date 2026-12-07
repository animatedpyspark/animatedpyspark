import React, { useState } from 'react';
import { SimulatorControls } from '../SimulatorControls';
import { useStepAnimation } from '../../hooks/useStepAnimation';

type JoinType = 'BHJ' | 'SMJ' | 'SHJ' | 'BNLJ';

const STRATEGY_INFO: Record<
  JoinType,
  {
    name: string;
    shuffleBig: string;
    shuffleSmall: string;
    cpuCost: string;
    oomRisk: string;
    steps: { title: string; narrative: string }[];
  }
> = {
  BHJ: {
    name: 'Broadcast Hash Join (BHJ)',
    shuffleBig: '0 GB (Stays Local!)',
    shuffleSmall: '8 MB -> Driver -> TorrentBroadcast',
    cpuCost: 'O(N) — O(1) Hash Probe',
    oomRisk: 'Driver OOM if small table > heap',
    steps: [
      {
        title: '1. Collect Small Table to Driver (BroadcastExchange)',
        narrative:
          'Stage 0 reads the small 8 MB dimension table and sends partitions to the Driver to construct a read-only HashedRelation.',
      },
      {
        title: '2. TorrentBroadcast Ships HashedRelation to All Executors',
        narrative:
          'Driver chunks and broadcasts the hash map P2P across executors. The 500 GB Fact table NEVER crosses the network!',
      },
      {
        title: '3. Local O(1) Hash Probe Inside Executor Slots',
        narrative:
          'Each partition of the 500 GB Fact table streams straight through Tungsten and probes the local hash table in memory. Fastest join possible!',
      },
    ],
  },
  SMJ: {
    name: 'Sort-Merge Join (SMJ)',
    shuffleBig: '500 GB Network Exchange',
    shuffleSmall: '200 GB Network Exchange',
    cpuCost: 'O(N log N + M log M) — Radix Sort + Zip',
    oomRisk: 'Lowest (ExternalSorter spills safely)',
    steps: [
      {
        title: '1. Hash Shuffle BOTH Tables by Join Key',
        narrative:
          'EnsureRequirements inserts Exchange hashpartitioning(key, 200) on BOTH 500 GB and 200 GB tables so matching keys land on the same task ID.',
      },
      {
        title: '2. Tungsten Cache-Aware Radix Sort per Partition',
        narrative:
          'Each partition sorts both streams by join key. If memory fills, ExternalSorter cleanly spills sorted runs to local NVMe instead of crashing!',
      },
      {
        title: '3. Two-Pointer Streaming Zip Merge',
        narrative:
          'Sorted cursors advance in lockstep emitting matched tuples with minimal memory—scaling effortlessly to multi-terabyte joins.',
      },
    ],
  },
  SHJ: {
    name: 'Shuffle Hash Join (SHJ)',
    shuffleBig: '500 GB Network Exchange',
    shuffleSmall: '100 GB Network Exchange',
    cpuCost: 'O(N + M) — Skips Full Sort!',
    oomRisk: 'High if small partition > Execution RAM',
    steps: [
      {
        title: '1. Hash Shuffle BOTH Tables by Join Key',
        narrative:
          'Like SMJ, both sides shuffle across the network by hash(key) % N so matching keys colocate per partition.',
      },
      {
        title: '2. Build In-Memory Hash Table on Smaller Partition',
        narrative:
          'Instead of sorting both sides, each task inserts its entire smaller partition into a local BytesToBytesMap hash table.',
      },
      {
        title: '3. Stream Larger Partition Against Local Hash Map',
        narrative:
          'The larger partition streams rows probing the hash map in O(1)—faster than SMJ ONLY when the build partition comfortably fits in Execution RAM.',
      },
    ],
  },
  BNLJ: {
    name: 'Broadcast Nested Loop Join (BNLJ)',
    shuffleBig: '0 GB Shuffle (CPU Catastrophe!)',
    shuffleSmall: 'Broadcasted to all Executors',
    cpuCost: 'O(N × M) Cartesian Loops!',
    oomRisk: 'Extreme Latency / Timeout',
    steps: [
      {
        title: '1. Non-Equi / Cross Condition Detected (e.g. a.id != b.id)',
        narrative:
          'Because there is no equality key, Spark cannot hash or sort-merge! It broadcasts one side to all executors.',
      },
      {
        title: '2. Nested For-Loop: Every Row Scans Entire Broadcast Table',
        narrative:
          'For 10M × 1M rows, executors evaluate 10 TRILLION condition checks inside nested loops!',
      },
      {
        title: '3. Production Alert: Rewrite to Equi-Join + Filter or Range Bucket',
        narrative:
          'Always refactor OR / inequality joins into equi-joins or salted/binned range buckets whenever possible.',
      },
    ],
  },
};

export const JoinStrategiesSim: React.FC = () => {
  const [strategy, setStrategy] = useState<JoinType>('BHJ');
  const info = STRATEGY_INFO[strategy];
  const anim = useStepAnimation(info.steps.length, 2000);

  return (
    <div className="space-y-4">
      <SimulatorControls
        isPlaying={anim.isPlaying}
        onTogglePlay={anim.togglePlay}
        onStepBack={anim.stepBack}
        onStepForward={anim.stepForward}
        onReset={anim.reset}
        step={anim.step}
        totalSteps={info.steps.length}
        stepTitle={info.steps[anim.step].title}
        stepNarrative={info.steps[anim.step].narrative}
        speed={anim.speed}
        onCycleSpeed={anim.cycleSpeed}
        extraControls={
          <div className="flex flex-wrap gap-1.5">
            {(['BHJ', 'SMJ', 'SHJ', 'BNLJ'] as JoinType[]).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  setStrategy(s);
                  anim.reset();
                }}
                className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-bold transition ${
                  strategy === s
                    ? s === 'BNLJ'
                      ? 'border-rose-500 bg-rose-500/20 text-rose-300'
                      : 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        }
      />

      <div className="sim-grid-bg rounded-xl border border-[var(--border-subtle)] bg-[#080d18] p-4 sm:p-5 text-slate-100 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div className="font-mono text-sm font-bold text-cyan-300">{info.name}</div>
          <div className="flex flex-wrap gap-3 font-mono text-[11px]">
            <span>
              Big Table Net: <strong className="text-orange-300">{info.shuffleBig}</strong>
            </span>
            <span>
              CPU: <strong className="text-emerald-300">{info.cpuCost}</strong>
            </span>
          </div>
        </div>

        {/* Visual Dataflow Stage */}
        <div className="grid gap-4 md:grid-cols-3 items-center">
          {/* Left + Right Inputs */}
          <div className="space-y-3">
            <div className="rounded-xl border border-orange-500/40 bg-orange-950/20 p-3 font-mono text-xs">
              <div className="font-bold text-orange-300">Table A (500 GB Fact)</div>
              <div className="mt-1 text-[10px] text-slate-400">
                {strategy === 'BHJ' || strategy === 'BNLJ'
                  ? 'Stays local inside Executor partitions (0 shuffle!)'
                  : anim.step === 0
                    ? 'Shuffling all 500 GB across network by hash(key)...'
                    : 'Shuffled into 200 aligned partitions'}
              </div>
            </div>

            <div className="rounded-xl border border-cyan-500/40 bg-cyan-950/20 p-3 font-mono text-xs">
              <div className="font-bold text-cyan-300">
                Table B ({strategy === 'BHJ' || strategy === 'BNLJ' ? '8 MB Dim' : '200 GB Table'})
              </div>
              <div className="mt-1 text-[10px] text-slate-400">
                {strategy === 'BHJ' || strategy === 'BNLJ'
                  ? anim.step === 0
                    ? 'Collecting -> Driver builds HashedRelation'
                    : 'Broadcasted P2P to EVERY Executor!'
                  : anim.step === 0
                    ? 'Shuffling 200 GB across network by hash(key)...'
                    : 'Shuffled into 200 aligned partitions'}
              </div>
            </div>
          </div>

          {/* Center Network / Driver Pipe */}
          <div className="flex flex-col items-center justify-center p-2 text-center">
            <svg className="h-20 w-full max-w-[180px]" viewBox="0 0 160 72">
              {strategy === 'BHJ' || strategy === 'BNLJ' ? (
                <>
                  <line
                    x1="10"
                    y1="18"
                    x2="150"
                    y2="36"
                    stroke="#fb923c"
                    strokeWidth="2"
                  />
                  <line
                    x1="10"
                    y1="54"
                    x2="150"
                    y2="36"
                    stroke="#22d3ee"
                    strokeWidth="2.5"
                    className={anim.step <= 1 ? 'animate-flow' : ''}
                  />
                  <text x="80" y="68" textAnchor="middle" fill="#34d399" fontSize="9">
                    Broadcast Small Side Only
                  </text>
                </>
              ) : (
                <>
                  <line
                    x1="10"
                    y1="16"
                    x2="150"
                    y2="54"
                    stroke="#a855f7"
                    strokeWidth="2.5"
                    className={anim.step === 0 ? 'animate-flow' : ''}
                  />
                  <line
                    x1="10"
                    y1="54"
                    x2="150"
                    y2="16"
                    stroke="#c084fc"
                    strokeWidth="2.5"
                    className={anim.step === 0 ? 'animate-flow' : ''}
                  />
                  <text x="80" y="68" textAnchor="middle" fill="#c084fc" fontSize="9">
                    All-to-All Dual Shuffle
                  </text>
                </>
              )}
            </svg>
          </div>

          {/* Executor Task Execution */}
          <div
            className={`rounded-xl border p-4 font-mono text-xs transition ${
              strategy === 'BNLJ'
                ? 'border-rose-500 bg-rose-950/25'
                : 'border-emerald-500/50 bg-emerald-950/15'
            }`}
          >
            <div className="font-bold text-slate-100">Inside Executor Task Slot</div>
            <div className="mt-2 space-y-1.5 text-[11px]">
              {strategy === 'BHJ' && (
                <>
                  <div className="rounded bg-slate-950/80 p-2 text-emerald-300">
                    Probe local HashedRelation[row.key] → O(1)
                  </div>
                  <div className="text-[10px] text-slate-400">No sort, no shuffle on 500 GB!</div>
                </>
              )}
              {strategy === 'SMJ' && (
                <>
                  <div
                    className={`rounded p-2 ${
                      anim.step === 1
                        ? 'bg-amber-500/20 text-amber-200 border border-amber-400/50'
                        : 'bg-slate-950/80 text-slate-300'
                    }`}
                  >
                    1. Radix Sort A & B (Spill-Safe)
                  </div>
                  <div
                    className={`rounded p-2 ${
                      anim.step >= 2
                        ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/50'
                        : 'bg-slate-950/80 text-slate-300'
                    }`}
                  >
                    2. Zip Merge: while(cursorA == cursorB)
                  </div>
                </>
              )}
              {strategy === 'SHJ' && (
                <>
                  <div className="rounded bg-cyan-500/15 p-2 text-cyan-200">
                    1. Build BytesToBytesMap on smaller partition
                  </div>
                  <div className="rounded bg-emerald-500/15 p-2 text-emerald-200">
                    2. Stream larger partition (O(1) lookup, no sort!)
                  </div>
                </>
              )}
              {strategy === 'BNLJ' && (
                <>
                  <div className="rounded bg-rose-500/20 p-2 text-rose-200 animate-pulse">
                    for rowA in Big: for rowB in Broadcast: check(cond)
                  </div>
                  <div className="text-[10px] text-rose-300">
                    O(N × M) quadratic blowup! Avoid in production.
                  </div>
                </>
              )}
            </div>

            <div className="mt-3 border-t border-slate-800 pt-2 text-[10px] text-amber-300">
              Risk Profile: {info.oomRisk}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

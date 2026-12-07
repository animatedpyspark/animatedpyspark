import React, { useState } from 'react';
import { SimulatorControls } from '../SimulatorControls';
import { useStepAnimation } from '../../hooks/useStepAnimation';

type Mode = 'MEMORY_ONLY' | 'MEMORY_AND_DISK' | 'MEMORY_AND_DISK_SER' | 'CHECKPOINT';

const STEPS = [
  {
    title: '1. Iterative Pipeline Builds Deep Lineage (Depth 1 → 45)',
    narrative:
      'Every DataFrame transformation appends nodes to the Catalyst LogicalPlan & RDD Lineage. Even after cache(), Spark keeps the full parent tree!',
  },
  {
    title: '2. Materialize Blocks Into Storage Memory (or Reliable S3 Checkpoint)',
    narrative:
      'An action materializes partitions. Serialized caching cuts RAM 3x; checkpoint() writes finalized blocks to reliable HDFS/S3 and drops parent pointers.',
  },
  {
    title: '3. Memory Pressure / Eviction Strikes!',
    narrative:
      'When a downstream Join steals Unified Memory: MEMORY_ONLY loses blocks and must recompute from S3; MEMORY_AND_DISK spills cleanly to local SSD; CHECKPOINT has 1-hop recovery!',
  },
];

export const CachingCheckpointSim: React.FC = () => {
  const anim = useStepAnimation(STEPS.length, 2100);
  const [mode, setMode] = useState<Mode>('MEMORY_AND_DISK');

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
            {(
              ['MEMORY_ONLY', 'MEMORY_AND_DISK', 'MEMORY_AND_DISK_SER', 'CHECKPOINT'] as Mode[]
            ).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={`rounded-lg border px-2 py-1 font-mono text-[10px] font-bold transition ${
                  mode === m
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        }
      />

      <div className="stage-dots rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-4 sm:p-5 space-y-4">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-node)] p-4 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
            <span className="font-bold text-orange-600 dark:text-orange-300">
              Catalyst / RDD Lineage Chain
            </span>
            <span
              className={
                mode === 'CHECKPOINT' && anim.step >= 1
                  ? 'text-emerald-600 dark:text-emerald-400 font-bold'
                  : 'text-amber-600 dark:text-amber-300'
              }
            >
              {mode === 'CHECKPOINT' && anim.step >= 1
                ? 'Lineage Depth = 1 (Severed Safely!)'
                : 'Lineage Depth = 45 (Full History Retained)'}
            </span>
          </div>

          <div className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-1 font-mono text-[10px]">
            {mode === 'CHECKPOINT' && anim.step >= 1 ? (
              <>
                <span className="rounded border border-[var(--border-subtle)] bg-[var(--bg-stage)] px-2.5 py-1.5 text-[var(--text-muted)] line-through">
                  Old 44-Node Tree (Garbage Collected!)
                </span>
                <span className="text-[var(--text-muted)]">✕</span>
                <span className="rounded border border-emerald-500/50 bg-emerald-50 px-3 py-1.5 font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                  S3 Checkpoint Scan (Depth = 1)
                </span>
              </>
            ) : (
              ['Read', 'Join1', 'WithCol', '...x40...', 'Join44', 'CacheNode'].map((n, i) => (
                <React.Fragment key={n}>
                  <span
                    className={`shrink-0 rounded border px-2.5 py-1.5 ${
                      i === 5
                        ? 'border-indigo-500 bg-indigo-50 font-bold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-stage)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {n}
                  </span>
                  {i < 5 && <span className="text-[var(--text-muted)]">→</span>}
                </React.Fragment>
              ))
            )}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3 font-mono text-xs">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-node)] p-3">
            <div className="text-[10px] uppercase text-[var(--text-muted)]">Executor RAM</div>
            <div className="mt-1 text-base font-bold text-indigo-700 dark:text-indigo-300">
              {mode === 'MEMORY_AND_DISK_SER'
                ? '1.4 GB (Compressed)'
                : mode === 'CHECKPOINT'
                  ? '0 GB RAM (Lives on S3)'
                  : '4.2 GB (Deserialized)'}
            </div>
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-node)] p-3">
            <div className="text-[10px] uppercase text-[var(--text-muted)]">On Eviction</div>
            <div
              className={`mt-1 text-sm font-bold ${
                mode === 'MEMORY_ONLY'
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-emerald-600 dark:text-emerald-300'
              }`}
            >
              {mode === 'MEMORY_ONLY'
                ? 'Block Dropped! Recomputes 45-stage DAG!'
                : mode === 'CHECKPOINT'
                  ? 'Zero loss — reads S3 checkpoint'
                  : 'Reads local SSD spill (No recompute!)'}
            </div>
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-node)] p-3">
            <div className="text-[10px] uppercase text-[var(--text-muted)]">Best Use Case</div>
            <div className="mt-1 text-[11px] text-[var(--text-secondary)]">
              {mode === 'MEMORY_ONLY'
                ? 'Small hot tables with plentiful RAM'
                : mode === 'MEMORY_AND_DISK'
                  ? 'Default DataFrame fan-out reuse'
                  : mode === 'MEMORY_AND_DISK_SER'
                    ? 'Tight RAM + expensive upstream compute'
                    : 'Iterative ML / 20+ loop transformations'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

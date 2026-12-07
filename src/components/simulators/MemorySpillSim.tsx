import React, { useState } from 'react';
import { SimulatorControls } from '../SimulatorControls';
import { useStepAnimation } from '../../hooks/useStepAnimation';
import { AlertTriangle, HardDrive } from 'lucide-react';

interface ScenarioState {
  storageUsedGb: number;
  execUsedGb: number;
  userUsedGb: number;
  evictedGb: number;
  spilledGb: number;
  userOom: boolean;
  title: string;
  narrative: string;
}

const PRESET_STEPS: ScenarioState[] = [
  {
    storageUsedGb: 0.4,
    execUsedGb: 0.2,
    userUsedGb: 0.8,
    evictedGb: 0,
    spilledGb: 0,
    userOom: false,
    title: '1. Clean Executor Heap (10 GB = 300MB Reserved + 3.9GB User + 5.8GB Unified)',
    narrative:
      'Unified Memory (5.8 GB) starts balanced with a soft 50/50 boundary (2.9 GB Storage Floor, 2.9 GB Execution Baseline). Both can borrow each other’s free pages.',
  },
  {
    storageUsedGb: 4.6,
    execUsedGb: 0.3,
    userUsedGb: 0.9,
    evictedGb: 0,
    spilledGb: 0,
    userOom: false,
    title: '2. df.cache() Borrows Idle Execution Space (Storage Grows to 4.6 GB)',
    narrative:
      'Because Execution is mostly idle, Storage smoothly expands past its 2.9 GB baseline to cache 4.6 GB of DataFrame partitions in RAM!',
  },
  {
    storageUsedGb: 2.9,
    execUsedGb: 2.9,
    userUsedGb: 1.0,
    evictedGb: 1.7,
    spilledGb: 0,
    userOom: false,
    title: '3. Heavy SortMergeJoin Reclaims Space — Evicts 1.7 GB of Cache!',
    narrative:
      'Shuffle/Sort starts! Execution demands its 2.9 GB floor back and EVICTS 1.7 GB of cached blocks from Storage (dropped to disk or lost if MEMORY_ONLY) down to the 2.9 GB Storage Floor.',
  },
  {
    storageUsedGb: 2.9,
    execUsedGb: 2.9,
    userUsedGb: 1.0,
    evictedGb: 1.7,
    spilledGb: 1.8,
    userOom: false,
    title: '4. Execution Hits Storage Floor -> UnsafeExternalSorter Spills 1.8 GB to Disk!',
    narrative:
      'Execution CANNOT evict the protected 2.9 GB Storage Floor! To survive without OOMing, TaskMemoryManager serializes sorted shuffle/join buffers to local NVMe Disk Spill!',
  },
  {
    storageUsedGb: 2.9,
    execUsedGb: 2.0,
    userUsedGb: 4.1,
    evictedGb: 1.7,
    spilledGb: 0,
    userOom: true,
    title: '5. User Memory Overflow (Heavy Python/Java UDF Dict > 3.9 GB) -> Heap OOM!',
    narrative:
      'Unlike Unified Memory, User Memory (40%) NEVER spills to disk! Allocating massive custom HashMaps/Objects inside a UDF exceeds 3.9 GB and crashes with OutOfMemoryError.',
  },
];

export const MemorySpillSim: React.FC = () => {
  const anim = useStepAnimation(PRESET_STEPS.length, 2300);
  const [customState, setCustomState] = useState<ScenarioState | null>(null);

  const cur = customState || PRESET_STEPS[anim.step];
  const unifiedCap = 5.8;
  const storagePct = Math.min(100, (cur.storageUsedGb / unifiedCap) * 100);
  const execPct = Math.min(100 - storagePct, (cur.execUsedGb / unifiedCap) * 100);

  return (
    <div className="space-y-4">
      <SimulatorControls
        isPlaying={anim.isPlaying}
        onTogglePlay={() => {
          setCustomState(null);
          anim.togglePlay();
        }}
        onStepBack={() => {
          setCustomState(null);
          anim.stepBack();
        }}
        onStepForward={() => {
          setCustomState(null);
          anim.stepForward();
        }}
        onReset={() => {
          setCustomState(null);
          anim.reset();
        }}
        step={anim.step}
        totalSteps={PRESET_STEPS.length}
        stepTitle={cur.title}
        stepNarrative={cur.narrative}
        speed={anim.speed}
        onCycleSpeed={anim.cycleSpeed}
        extraControls={
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => {
                anim.setIsPlaying(false);
                setCustomState(PRESET_STEPS[1]);
              }}
              className="rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-2 py-1 font-mono text-[10px] text-cyan-300"
            >
              + Cache 4.6GB
            </button>
            <button
              type="button"
              onClick={() => {
                anim.setIsPlaying(false);
                setCustomState(PRESET_STEPS[3]);
              }}
              className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-2 py-1 font-mono text-[10px] text-amber-300"
            >
              + Force Join Spill
            </button>
            <button
              type="button"
              onClick={() => {
                anim.setIsPlaying(false);
                setCustomState(PRESET_STEPS[4]);
              }}
              className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-2 py-1 font-mono text-[10px] text-rose-300"
            >
              + Blow User RAM
            </button>
          </div>
        }
      />

      <div className="sim-grid-bg rounded-xl border border-[var(--border-subtle)] bg-[#080d18] p-4 sm:p-5 text-slate-100 space-y-4">
        <div className="flex flex-wrap justify-between gap-2 font-mono text-xs">
          <span>
            Executor Heap: <strong className="text-white">10.0 GB (-Xmx10g)</strong>
          </span>
          <span className="text-slate-400">
            spark.memory.fraction = <strong className="text-cyan-300">0.6</strong> · storageFraction ={' '}
            <strong className="text-emerald-300">0.5</strong>
          </span>
        </div>

        {/* Heap Breakdown Bar */}
        <div className="space-y-2">
          <div className="flex h-16 w-full overflow-hidden rounded-xl border border-slate-700 bg-slate-950 font-mono text-[11px]">
            {/* Reserved 300MB */}
            <div
              className="flex items-center justify-center border-r border-slate-700 bg-slate-800 px-1.5 text-center text-[10px] text-slate-300"
              style={{ width: '5%' }}
              title="Reserved 300MB"
            >
              300M
            </div>

            {/* User Memory 40% */}
            <div
              className={`relative flex flex-col items-center justify-center border-r border-slate-700 px-2 transition-all ${
                cur.userOom
                  ? 'bg-rose-600/35 text-rose-100 animate-pulse'
                  : 'bg-violet-950/40 text-violet-200'
              }`}
              style={{ width: '37%' }}
            >
              <span className="font-bold">
                User Memory (3.9 GB)
              </span>
              <span className="text-[10px] opacity-85">
                Used: {cur.userUsedGb.toFixed(1)} GB {cur.userOom ? '— OOM!' : ''}
              </span>
            </div>

            {/* Unified Memory 60% */}
            <div className="relative flex flex-1 bg-slate-900">
              {/* Storage Half */}
              <div
                className="flex flex-col items-center justify-center bg-emerald-500/25 border-r border-emerald-400/50 px-2 text-emerald-200 transition-all duration-500"
                style={{ width: `${storagePct}%` }}
              >
                <span className="font-bold truncate">Storage {cur.storageUsedGb.toFixed(1)}G</span>
              </div>

              {/* Execution Half */}
              <div
                className="flex flex-col items-center justify-center bg-orange-500/30 px-2 text-orange-100 transition-all duration-500"
                style={{ width: `${execPct}%` }}
              >
                <span className="font-bold truncate">Exec {cur.execUsedGb.toFixed(1)}G</span>
              </div>

              {/* 50% Storage Floor Marker */}
              <div
                className="pointer-events-none absolute top-0 bottom-0 left-1/2 w-0.5 border-l border-dashed border-amber-300/80"
                title="Protected Storage Floor (50% of Unified)"
              />
            </div>
          </div>

          <div className="flex justify-end font-mono text-[10px] text-amber-300">
            ↑ Dashed Line = Protected Storage Floor (2.9 GB) — Execution cannot evict below this line
          </div>
        </div>

        {/* Side Effects: Eviction, Disk Spill, OOM */}
        <div className="grid gap-3 sm:grid-cols-3 font-mono text-xs">
          <div
            className={`rounded-xl border p-3 transition ${
              cur.evictedGb > 0
                ? 'border-amber-500/60 bg-amber-500/15 text-amber-200'
                : 'border-slate-800 bg-slate-900/60 text-slate-400'
            }`}
          >
            <div className="text-[10px] uppercase">Cache Blocks Evicted</div>
            <div className="mt-1 text-base font-bold">{cur.evictedGb.toFixed(1)} GB</div>
          </div>

          <div
            className={`rounded-xl border p-3 transition ${
              cur.spilledGb > 0
                ? 'border-orange-500 bg-orange-500/20 text-orange-200'
                : 'border-slate-800 bg-slate-900/60 text-slate-400'
            }`}
          >
            <div className="flex items-center gap-1.5 text-[10px] uppercase">
              <HardDrive className="h-3.5 w-3.5" />
              Shuffle / Sort Disk Spill
            </div>
            <div className="mt-1 text-base font-bold">{cur.spilledGb.toFixed(1)} GB</div>
          </div>

          <div
            className={`rounded-xl border p-3 transition ${
              cur.userOom
                ? 'border-rose-500 bg-rose-500/25 text-rose-200 animate-pulse'
                : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
            }`}
          >
            <div className="flex items-center gap-1.5 text-[10px] uppercase">
              <AlertTriangle className="h-3.5 w-3.5" />
              Executor Health
            </div>
            <div className="mt-1 text-base font-bold">
              {cur.userOom ? 'CRASH: Java Heap OOM' : 'Alive (Spill-Protected)'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

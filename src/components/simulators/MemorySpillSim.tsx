import React, { useState } from 'react';
import { StoryboardFrame, StoryStep } from '../visuals/StoryboardFrame';
import { useStepAnimation } from '../../hooks/useStepAnimation';
import { HardDrive, AlertTriangle } from 'lucide-react';

const CODE = [
  '# spark.executor.memory = 10 GB',
  'df.cache(); df.count()  # Borrows Unified Space',
  'joined = df.join(big_table, "id")  # Exec Evicts!',
  '# Heavy Sort spills to SSD; User Dict OOMs!',
];

const STEPS: StoryStep[] = [
  {
    title: '1. Clean 10 GB JVM Heap Layout',
    caption:
      'Reserved takes 300 MB, User Memory takes 40% (3.9 GB), and Unified Memory takes 60% (5.8 GB) split 50/50 between Storage & Execution.',
    activeLines: [0],
  },
  {
    title: '2. df.cache() Borrows Free Execution Space (4.6 GB)',
    caption:
      'Because Execution is idle, Storage expands past its 2.9 GB baseline to hold 4.6 GB of cached partitions in RAM.',
    activeLines: [1],
  },
  {
    title: '3. Heavy Join Evicts 1.7 GB Cache Back to Storage Floor!',
    caption:
      'Execution reclaims space up to the 50% Storage floor (2.9 GB)—evicting excess cache blocks! Storage can NEVER evict active Execution.',
    activeLines: [2],
  },
  {
    title: '4. Execution Hits Floor → Spills Sorted Runs to NVMe SSD',
    caption:
      'Unable to evict below the 2.9 GB Storage floor, UnsafeExternalSorter serializes sorted shuffle/join buffers to local disk instead of crashing!',
    activeLines: [3],
  },
];

export const MemorySpillSim: React.FC = () => {
  const anim = useStepAnimation(STEPS.length, 2400);
  const [userOomTest, setUserOomTest] = useState(false);

  const storageGb = anim.step === 0 ? 0.5 : anim.step === 1 ? 4.6 : 2.9;
  const execGb = anim.step === 0 ? 0.4 : anim.step === 1 ? 0.3 : 2.9;
  const spillGb = anim.step === 3 ? 1.8 : 0;

  return (
    <StoryboardFrame
      codeLines={CODE}
      steps={STEPS}
      step={anim.step}
      onSelectStep={(i) => {
        setUserOomTest(false);
        anim.setIsPlaying(false);
        anim.setStep(i);
      }}
      isPlaying={anim.isPlaying}
      onTogglePlay={anim.togglePlay}
      onStepBack={anim.stepBack}
      onStepForward={anim.stepForward}
      onReset={() => {
        setUserOomTest(false);
        anim.reset();
      }}
      speed={anim.speed}
      onCycleSpeed={anim.cycleSpeed}
      controls={
        <button
          type="button"
          onClick={() => setUserOomTest((v) => !v)}
          className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold transition ${
            userOomTest
              ? 'border-rose-500/60 bg-rose-500/15 text-rose-700 dark:text-rose-300'
              : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-rose-500/50'
          }`}
        >
          {userOomTest ? 'UDF Dict > 3.9 GB: HEAP OOM!' : 'Simulate User Memory OOM'}
        </button>
      }
    >
      <div className="space-y-4 font-mono text-xs">
        <div className="flex h-16 w-full overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-node)] text-[10.5px]">
          <div className="flex w-[6%] items-center justify-center border-r border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)]">
            300M
          </div>

          <div
            className={`flex w-[36%] flex-col items-center justify-center border-r border-[var(--border-subtle)] px-2 transition ${
              userOomTest
                ? 'bg-rose-500/25 text-rose-800 dark:text-rose-100 animate-pulse'
                : 'bg-violet-500/12 text-violet-800 dark:text-violet-200'
            }`}
          >
            <span className="font-bold">User (3.9 GB)</span>
            <span className="text-[10px]">
              {userOomTest ? '4.1 GB -> OOM!' : 'UDF/Meta: 0.9 GB'}
            </span>
          </div>

          <div className="relative flex flex-1 bg-[var(--bg-stage)]">
            <div
              className="flex items-center justify-center border-r border-emerald-500/50 bg-emerald-500/20 px-2 font-bold text-emerald-800 dark:text-emerald-200 transition-all duration-500"
              style={{ width: `${(storageGb / 5.8) * 100}%` }}
            >
              Storage {storageGb.toFixed(1)}G
            </div>
            <div
              className="ml-auto flex items-center justify-center bg-orange-500/25 px-2 font-bold text-orange-800 dark:text-orange-100 transition-all duration-500"
              style={{ width: `${(execGb / 5.8) * 100}%` }}
            >
              Exec {execGb.toFixed(1)}G
            </div>

            <div className="pointer-events-none absolute top-0 bottom-0 left-1/2 border-l-2 border-dashed border-amber-500" />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3 text-[11px]">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-node)] p-3">
            <div className="text-[10px] text-[var(--text-muted)]">Protected Storage Floor</div>
            <div className="mt-1 font-bold text-amber-600 dark:text-amber-300">
              2.9 GB (50% Unified)
            </div>
          </div>

          <div
            className={`rounded-xl border p-3 transition ${
              spillGb > 0
                ? 'border-orange-500 bg-orange-50 text-orange-800 dark:bg-orange-500/15 dark:text-orange-200'
                : 'border-[var(--border-subtle)] bg-[var(--bg-node)] text-[var(--text-muted)]'
            }`}
          >
            <div className="flex items-center gap-1.5 text-[10px]">
              <HardDrive className="h-3.5 w-3.5" />
              NVMe Disk Spill
            </div>
            <div className="mt-1 font-bold">{spillGb.toFixed(1)} GB Spilled</div>
          </div>

          <div
            className={`rounded-xl border p-3 transition ${
              userOomTest
                ? 'border-rose-500 bg-rose-50 text-rose-800 dark:bg-rose-500/20 dark:text-rose-200'
                : 'border-emerald-500/40 bg-emerald-50/70 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-300'
            }`}
          >
            <div className="flex items-center gap-1.5 text-[10px]">
              <AlertTriangle className="h-3.5 w-3.5" />
              Status
            </div>
            <div className="mt-1 font-bold">
              {userOomTest ? 'CRASH (User RAM OOM)' : 'Healthy / Spill-Safe'}
            </div>
          </div>
        </div>
      </div>
    </StoryboardFrame>
  );
};

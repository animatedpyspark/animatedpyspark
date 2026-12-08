import React, { useState } from 'react';
import { Sparkles, CheckCircle2, Layers } from 'lucide-react';
import { SimulatorControls } from '../SimulatorControls';
import { useStepAnimation } from '../../hooks/useStepAnimation';

const STEPS = [
  {
    title: '1. Feature Transformers (`StringIndexer` → `OneHotEncoder` → `VectorAssembler`)',
    narrative:
      'MLlib algorithms require ONE numeric feature vector column (`features`). Transformers map categories into numeric indices and assemble columns cleanly.',
  },
  {
    title: '2. `SparseVector` vs `DenseVector` + Train-Only `.fit()` (Zero Leakage!)',
    narrative:
      'One-hot or TF-IDF creates 99% zeros! `SparseVector(10000, [42, 815], [1.0, 1.0])` stores only non-zero entries. Always call `.fit(train_df)` ONLY on training data.',
  },
  {
    title: '3. `PipelineModel.transform(test_df)` & Portable Persistence',
    narrative:
      'The fitted `PipelineModel` locks learned vocabularies & means, scoring `test_df` or streaming Kafka batches narrowly row-by-row with zero leakage.',
  },
];

export const MllibPipelineSim: React.FC = () => {
  const anim = useStepAnimation(STEPS.length, 2400);
  const [sparseMode, setSparseMode] = useState(true);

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
            onClick={() => setSparseMode((v) => !v)}
            className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold transition ${
              sparseMode
                ? 'border-emerald-500/45 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                : 'border-rose-500/45 bg-rose-500/12 text-rose-700 dark:text-rose-300'
            }`}
          >
            Storage: {sparseMode ? 'SparseVector (Lean)' : 'DenseVector (All Zeros)'}
          </button>
        }
      />

      <div className="stage-dots rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-4 sm:p-5 space-y-4">
        <div className="grid gap-3 lg:grid-cols-4 font-mono text-[11px]">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-node)] p-3">
            <div className="text-[10px] uppercase text-[var(--text-muted)]">1. Raw Row</div>
            <div className="mt-1 font-bold text-[var(--text-primary)]">
              city="Tokyo", age=34
            </div>
            <div className="mt-1 text-[10px] text-[var(--text-muted)]">
              Strings + mixed scales
            </div>
          </div>

          <div
            className={`rounded-xl border p-3 transition ${
              anim.step >= 0
                ? 'border-indigo-500/45 bg-indigo-500/8'
                : 'border-[var(--border-subtle)] bg-[var(--bg-node)]'
            }`}
          >
            <div className="text-[10px] uppercase text-indigo-600 dark:text-indigo-300">
              2. StringIndexer + OHE
            </div>
            <div className="mt-1 font-bold text-[var(--text-primary)]">
              city_idx=2.0 → [0,0,1,0]
            </div>
            <div className="mt-1 text-[10px] text-[var(--text-muted)]">
              Vocabulary learned on train_df
            </div>
          </div>

          <div
            className={`rounded-xl border p-3 transition ${
              anim.step >= 1
                ? 'border-emerald-500/45 bg-emerald-500/8'
                : 'border-[var(--border-subtle)] bg-[var(--bg-node)]'
            }`}
          >
            <div className="flex items-center justify-between text-[10px] uppercase text-emerald-600 dark:text-emerald-300">
              <span>3. VectorAssembler</span>
              <Layers className="h-3.5 w-3.5" />
            </div>
            <div className="mt-1 font-bold text-[var(--text-primary)] break-all">
              {sparseMode
                ? '(1000, [2, 999], [1.0, 34.0])'
                : '[0, 0, 1.0, 0, 0, ... (998 zeros!), 34.0]'}
            </div>
            <div className="mt-1 text-[10px] text-[var(--text-muted)]">
              {sparseMode ? '24 bytes vs 8,000 bytes!' : '8 KB per row wasted on zeros!'}
            </div>
          </div>

          <div
            className={`rounded-xl border p-3 transition ${
              anim.step >= 2
                ? 'border-cyan-500/45 bg-cyan-500/8'
                : 'border-[var(--border-subtle)] bg-[var(--bg-node)]'
            }`}
          >
            <div className="flex items-center justify-between text-[10px] uppercase text-cyan-600 dark:text-cyan-300">
              <span>4. PipelineModel</span>
              <Sparkles className="h-3.5 w-3.5" />
            </div>
            <div className="mt-1 flex items-center gap-1 font-bold text-[var(--text-primary)]">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> pred=1 (p=0.89)
            </div>
            <div className="mt-1 text-[10px] text-[var(--text-muted)]">
              Zero leakage · Save/Load portable
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

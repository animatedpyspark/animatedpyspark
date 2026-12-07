import React, { useState } from 'react';
import { StoryboardFrame, StoryStep } from '../visuals/StoryboardFrame';
import { useStepAnimation } from '../../hooks/useStepAnimation';
import { Zap } from 'lucide-react';

const CODE = [
  'df = spark.read.parquet("tx.parquet")',
  'res = df.filter(F.col("amt") > 100)',
  '        .select("id", (F.col("amt") * 2))',
];

const STEPS: StoryStep[] = [
  {
    title: '1. Memory Format: JVM Heap Objects vs Tungsten UnsafeRow',
    caption:
      'Normal Java objects waste 48+ bytes per string on headers and pointer indirection. Tungsten packs columns flat into 8-byte aligned raw bytes!',
    activeLines: [0],
  },
  {
    title: '2. Execution Loop: Volcano next() Hops vs Whole-Stage CodeGen *(1)',
    caption:
      'Volcano bounces across virtual next() methods per row. Whole-Stage CodeGen compiles Filter + Project into ONE tight Java while() loop in CPU registers!',
    activeLines: [1, 2],
  },
];

const SAMPLE_ROWS = [
  { id: 42, tag: 'spark', active: true, nullTag: false, hexTag: '73 70 61 72 6b' },
  { id: 901, tag: 'aqe', active: false, nullTag: false, hexTag: '61 71 65 00 00' },
  { id: 7, tag: 'NULL', active: true, nullTag: true, hexTag: '-- (0 bytes in tail) --' },
];

export const TungstenCodegenSim: React.FC = () => {
  const anim = useStepAnimation(STEPS.length, 2600);
  const [rowIdx, setRowIdx] = useState(0);
  const row = SAMPLE_ROWS[rowIdx];

  return (
    <StoryboardFrame
      codeLines={CODE}
      steps={STEPS}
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
    >
      <div className="space-y-4">
        <div className="grid gap-3 md:grid-cols-2">
          <div className="rounded-xl border border-rose-400/50 bg-[var(--bg-node)] p-3.5 space-y-2 shadow-xs">
            <div className="font-mono text-xs font-bold text-rose-700 dark:text-rose-300">
              Volcano Iterator (Virtual Hops + GC)
            </div>
            <div className="flex items-center gap-1 font-mono text-[10px]">
              {['Scan.next()', 'Filter.next()', 'Proj.next()'].map((n, i) => (
                <span
                  key={n}
                  className={`flex-1 rounded border py-1.5 text-center transition ${
                    anim.step === 1 && i === 1
                      ? 'border-rose-500 bg-rose-50 font-bold text-rose-800 dark:bg-rose-500/20 dark:text-rose-100'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-stage)] text-[var(--text-muted)]'
                  }`}
                >
                  {n}
                </span>
              ))}
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-[var(--bg-elevated)]">
              <div
                className="h-full bg-rose-500 transition-all duration-700"
                style={{ width: anim.step === 0 ? '25%' : '52%' }}
              />
            </div>
          </div>

          <div className="rounded-xl border border-indigo-500/45 bg-[var(--bg-node)] p-3.5 space-y-2 shadow-xs">
            <div className="flex items-center gap-1.5 font-mono text-xs font-bold text-indigo-700 dark:text-indigo-300">
              <Zap className="h-3.5 w-3.5 text-orange-500" />
              Tungsten *(1) CodeGen (1 Fused Loop)
            </div>
            <div className="rounded border border-indigo-500/30 bg-[#0f172a] px-2.5 py-1.5 font-mono text-[10.5px] text-emerald-300">
              while(hasNext) if (amt &gt; 100) emit(id, amt * 2);
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-[var(--bg-elevated)]">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all duration-700"
                style={{ width: anim.step === 0 ? '45%' : '100%' }}
              />
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-node)] p-3.5 space-y-3 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-xs font-bold text-orange-600 dark:text-orange-300">
              UnsafeRow Binary Layout Inspector (8-byte words)
            </span>
            <div className="flex flex-wrap gap-1">
              {SAMPLE_ROWS.map((r, i) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setRowIdx(i)}
                  className={`rounded border px-2 py-0.5 font-mono text-[10px] transition ${
                    rowIdx === i
                      ? 'border-indigo-500 bg-indigo-50 font-bold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200'
                      : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
                  }`}
                >
                  Row({r.id}, {r.nullTag ? 'NULL' : `"${r.tag}"`})
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-2 sm:grid-cols-5 font-mono text-[10px]">
            <div className="rounded border border-amber-500/40 bg-amber-50/80 p-2 dark:bg-amber-500/10">
              <div className="text-[9px] text-amber-700 dark:text-amber-300">Null Bitset</div>
              <div className="mt-0.5 font-bold">{row.nullTag ? '0b00000010' : '0b00000000'}</div>
            </div>
            <div className="rounded border border-indigo-500/40 bg-indigo-50/80 p-2 dark:bg-indigo-500/10">
              <div className="text-[9px] text-indigo-700 dark:text-indigo-300">Col 0: id</div>
              <div className="mt-0.5 font-bold">int64({row.id})</div>
            </div>
            <div className="rounded border border-violet-500/40 bg-violet-50/80 p-2 dark:bg-violet-500/10">
              <div className="text-[9px] text-violet-700 dark:text-violet-300">Col 1: tag Ptr</div>
              <div className="mt-0.5 font-bold">
                {row.nullTag ? '0x00' : `(32<<32)|${row.tag.length}`}
              </div>
            </div>
            <div className="rounded border border-emerald-500/40 bg-emerald-50/80 p-2 dark:bg-emerald-500/10">
              <div className="text-[9px] text-emerald-700 dark:text-emerald-300">Col 2: active</div>
              <div className="mt-0.5 font-bold">{row.active ? '0x01' : '0x00'}</div>
            </div>
            <div className="rounded border border-orange-500/40 bg-orange-50/80 p-2 dark:bg-orange-500/10">
              <div className="text-[9px] text-orange-700 dark:text-orange-300">UTF-8 Tail</div>
              <div className="mt-0.5 font-bold truncate">{row.hexTag}</div>
            </div>
          </div>
        </div>
      </div>
    </StoryboardFrame>
  );
};

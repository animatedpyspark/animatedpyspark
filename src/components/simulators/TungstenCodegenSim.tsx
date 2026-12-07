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
    deepNote: 'Inspect any sample row in the UnsafeRow Binary Byte Inspector below to see Null Bitset + (offset << 32 | length) word packing!',
  },
  {
    title: '2. Execution Loop: Volcano next() Hops vs Whole-Stage CodeGen *(1)',
    caption:
      'Volcano bounces across virtual next() methods per row. Whole-Stage CodeGen compiles Filter + Project into ONE tight Java while() loop in CPU registers!',
    activeLines: [1, 2],
    deepNote: 'Look for *(1) in df.explain()—operators sharing the same *(N) ID run inside the exact same compiled Janino method without heap allocations.',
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
          <div className="rounded-xl border border-rose-500/40 bg-rose-950/15 p-3.5 space-y-2">
            <div className="font-mono text-xs font-bold text-rose-300">
              Volcano Iterator (Virtual Hops + GC)
            </div>
            <div className="flex items-center gap-1 font-mono text-[10px]">
              {['Scan.next()', 'Filter.next()', 'Proj.next()'].map((n, i) => (
                <span
                  key={n}
                  className={`flex-1 rounded border py-1.5 text-center transition ${
                    anim.step === 1 && i === 1
                      ? 'border-rose-400 bg-rose-500/25 text-white'
                      : 'border-slate-700 bg-slate-900 text-slate-400'
                  }`}
                >
                  {n}
                </span>
              ))}
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-900">
              <div
                className="h-full bg-rose-500 transition-all duration-700"
                style={{ width: anim.step === 0 ? '25%' : '52%' }}
              />
            </div>
          </div>

          <div className="rounded-xl border border-cyan-500/45 bg-cyan-950/15 p-3.5 space-y-2">
            <div className="flex items-center gap-1.5 font-mono text-xs font-bold text-cyan-300">
              <Zap className="h-3.5 w-3.5 text-amber-400" />
              Tungsten *(1) CodeGen (1 Fused Loop)
            </div>
            <div className="rounded border border-cyan-500/30 bg-slate-950 px-2.5 py-1.5 font-mono text-[10.5px] text-emerald-300">
              while(hasNext) if (amt &gt; 100) emit(id, amt * 2);
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-900">
              <div
                className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-700"
                style={{ width: anim.step === 0 ? '45%' : '100%' }}
              />
            </div>
          </div>
        </div>

        {/* UnsafeRow Binary Inspector */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-xs font-bold text-orange-300">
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
                      ? 'border-orange-400 bg-orange-500/20 text-orange-200'
                      : 'border-slate-700 text-slate-400'
                  }`}
                >
                  Row({r.id}, {r.nullTag ? 'NULL' : `"${r.tag}"`})
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-2 sm:grid-cols-5 font-mono text-[10px]">
            <div className="rounded border border-amber-500/40 bg-amber-500/10 p-2">
              <div className="text-[9px] text-amber-300">Null Bitset</div>
              <div className="mt-0.5 font-bold">{row.nullTag ? '0b00000010' : '0b00000000'}</div>
            </div>
            <div className="rounded border border-cyan-500/40 bg-cyan-500/10 p-2">
              <div className="text-[9px] text-cyan-300">Col 0: id</div>
              <div className="mt-0.5 font-bold">int64({row.id})</div>
            </div>
            <div className="rounded border border-violet-500/40 bg-violet-500/10 p-2">
              <div className="text-[9px] text-violet-300">Col 1: tag Ptr</div>
              <div className="mt-0.5 font-bold">
                {row.nullTag ? '0x00' : `(32<<32)|${row.tag.length}`}
              </div>
            </div>
            <div className="rounded border border-emerald-500/40 bg-emerald-500/10 p-2">
              <div className="text-[9px] text-emerald-300">Col 2: active</div>
              <div className="mt-0.5 font-bold">{row.active ? '0x01' : '0x00'}</div>
            </div>
            <div className="rounded border border-orange-500/40 bg-orange-500/10 p-2">
              <div className="text-[9px] text-orange-300">UTF-8 Tail</div>
              <div className="mt-0.5 font-bold truncate">{row.hexTag}</div>
            </div>
          </div>
        </div>
      </div>
    </StoryboardFrame>
  );
};

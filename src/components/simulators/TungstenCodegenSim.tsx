import React, { useState } from 'react';
import { SimulatorControls } from '../SimulatorControls';
import { useStepAnimation } from '../../hooks/useStepAnimation';
import { Cpu, Zap } from 'lucide-react';

const STEPS = [
  {
    title: 'Step 1: Input Row Loaded (Volcano Heap Objects vs UnsafeRow Binary)',
    narrative:
      'Volcano allocates Java Heap objects (String header + char[] + Boxed Integer) that trigger GC. Tungsten packs the entire row into flat off-heap bytes inside UnsafeRow.',
  },
  {
    title: 'Step 2: Filter Operator (amount > 100)',
    narrative:
      'Volcano invokes virtual next() across heap pointers (L1 cache miss). Whole-Stage CodeGen reads a CPU register directly inside a single fused Java while() loop!',
  },
  {
    title: 'Step 3: Project Operator (amount * 2)',
    narrative:
      'Volcano calls a 2nd virtual next() and allocates another intermediate Row object. CodeGen multiplies the register value right inside the same loop!',
  },
  {
    title: 'Step 4: HashAggregate Update',
    narrative:
      'Volcano finishes ~8.4x slower with high GC pause overhead. Whole-Stage CodeGen completes the batch at memory-bandwidth speed with near-zero GC!',
  },
];

const SAMPLE_ROWS = [
  { id: 42, tag: 'spark', active: true, nullTag: false, hexTag: '73 70 61 72 6b' },
  { id: 901, tag: 'aqe', active: false, nullTag: false, hexTag: '61 71 65 00 00' },
  { id: 7, tag: 'NULL', active: true, nullTag: true, hexTag: '-- (0 bytes in tail) --' },
];

export const TungstenCodegenSim: React.FC = () => {
  const anim = useStepAnimation(STEPS.length, 1800);
  const [rowIdx, setRowIdx] = useState(0);

  const row = SAMPLE_ROWS[rowIdx];
  const volcanoPct = [10, 32, 55, 76][anim.step];
  const codegenPct = [18, 52, 84, 100][anim.step];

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
      />

      <div className="sim-grid-bg rounded-xl border border-[var(--border-subtle)] bg-[#080d18] p-4 sm:p-5 text-slate-100 space-y-5">
        {/* Execution Model Race */}
        <div className="grid gap-4 md:grid-cols-2">
          {/* Volcano */}
          <div className="rounded-xl border border-rose-500/35 bg-rose-950/15 p-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold text-rose-300">
                Legacy Volcano Iterator Model
              </span>
              <span className="rounded bg-rose-500/20 px-2 py-0.5 font-mono text-[10px] text-rose-200">
                3 Virtual Calls / Row + GC
              </span>
            </div>

            <div className="mt-3 flex items-center justify-between gap-1 font-mono text-[10px]">
              {['Scan.next()', 'Filter.next()', 'Proj.next()', 'Agg.next()'].map((op, i) => (
                <div
                  key={op}
                  className={`flex-1 rounded border px-1.5 py-2 text-center transition ${
                    anim.step === i
                      ? 'border-rose-400 bg-rose-500/25 text-white font-bold'
                      : 'border-slate-700 bg-slate-900/70 text-slate-400'
                  }`}
                >
                  {op}
                </div>
              ))}
            </div>

            <div className="mt-3 space-y-1">
              <div className="flex justify-between font-mono text-[10px] text-slate-400">
                <span>100M Rows Progress</span>
                <span className="text-rose-300">{volcanoPct}% (GC Stalls)</span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-rose-500 transition-all duration-500"
                  style={{ width: `${volcanoPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* Whole-Stage CodeGen */}
          <div className="rounded-xl border border-cyan-500/45 bg-cyan-950/15 p-4">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-mono text-xs font-bold text-cyan-300">
                <Zap className="h-3.5 w-3.5 text-amber-400" />
                Tungsten *(1) Whole-Stage CodeGen
              </span>
              <span className="rounded bg-cyan-500/20 px-2 py-0.5 font-mono text-[10px] text-cyan-200">
                1 Fused Loop · Registers
              </span>
            </div>

            <div className="mt-3 rounded-lg border border-cyan-500/30 bg-slate-950/80 px-3 py-2 font-mono text-[10.5px] leading-relaxed text-cyan-200">
              <div>while (batch.hasNext()) &#123;</div>
              <div className={anim.step >= 1 ? 'text-emerald-300 font-semibold' : 'text-slate-400'}>
                &nbsp;&nbsp;if (amt &gt; 100) aggSum += amt * 2; // No heap alloc!
              </div>
              <div>&#125;</div>
            </div>

            <div className="mt-3 space-y-1">
              <div className="flex justify-between font-mono text-[10px] text-slate-400">
                <span>100M Rows Progress</span>
                <span className="text-emerald-300">{codegenPct}% (9.2x faster)</span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-500"
                  style={{ width: `${codegenPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* UnsafeRow Binary Byte-Level Inspector */}
        <div className="rounded-xl border border-slate-700/80 bg-slate-900/75 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Cpu className="h-4 w-4 text-orange-400" />
              <span className="font-mono text-xs font-bold text-orange-300">
                Interactive Tungsten UnsafeRow Binary Memory Layout (Off-Heap / Contiguous Bytes)
              </span>
            </div>

            <div className="flex gap-1.5">
              {SAMPLE_ROWS.map((r, i) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setRowIdx(i)}
                  className={`rounded-md border px-2 py-1 font-mono text-[10px] transition ${
                    rowIdx === i
                      ? 'border-orange-400 bg-orange-500/20 text-orange-200'
                      : 'border-slate-700 bg-slate-950 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Row({r.id}, {r.nullTag ? 'NULL' : `"${r.tag}"`}, {String(r.active)})
                </button>
              ))}
            </div>
          </div>

          <div className="mt-3 grid gap-2 sm:grid-cols-5 font-mono text-[10.5px]">
            <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-2.5">
              <div className="text-[9px] uppercase text-amber-300">Null Bitset (8B)</div>
              <div className="mt-1 font-bold text-white">
                {row.nullTag ? '0b00000010' : '0b00000000'}
              </div>
              <div className="mt-0.5 text-[9px] text-slate-400">
                Bit #1 = {row.nullTag ? '1 (tag is NULL)' : '0 (no nulls)'}
              </div>
            </div>

            <div className="rounded-lg border border-cyan-500/40 bg-cyan-500/10 p-2.5">
              <div className="text-[9px] uppercase text-cyan-300">Col 0: id (8B)</div>
              <div className="mt-1 font-bold text-white">int64({row.id})</div>
              <div className="mt-0.5 text-[9px] text-slate-400">Inline value at +8B</div>
            </div>

            <div className="rounded-lg border border-violet-500/40 bg-violet-500/10 p-2.5">
              <div className="text-[9px] uppercase text-violet-300">Col 1: tag (8B Ptr)</div>
              <div className="mt-1 font-bold text-white">
                {row.nullTag ? '0x00000000' : `(32 << 32) | ${row.tag.length}`}
              </div>
              <div className="mt-0.5 text-[9px] text-slate-400">
                {row.nullTag ? 'Ignored via Bitset' : `Offset=32B, Len=${row.tag.length}B`}
              </div>
            </div>

            <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-2.5">
              <div className="text-[9px] uppercase text-emerald-300">Col 2: active (8B)</div>
              <div className="mt-1 font-bold text-white">{row.active ? '0x01' : '0x00'}</div>
              <div className="mt-0.5 text-[9px] text-slate-400">Inline boolean at +24B</div>
            </div>

            <div className="rounded-lg border border-orange-500/40 bg-orange-500/10 p-2.5">
              <div className="text-[9px] uppercase text-orange-300">Var-Len Tail (+32B)</div>
              <div className="mt-1 font-bold text-white truncate">{row.hexTag}</div>
              <div className="mt-0.5 text-[9px] text-slate-400">Zero String Heap Objects!</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

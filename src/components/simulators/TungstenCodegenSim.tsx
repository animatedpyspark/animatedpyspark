import React, { useState, useRef } from 'react';
import { ParticleCanvas, drawRoundedBox } from './ParticleCanvas';

const SAMPLE_ROWS = [
  { id: 42, tag: 'spark', active: true, nullTag: false, hexTag: '73 70 61 72 6b' },
  { id: 901, tag: 'aqe', active: false, nullTag: false, hexTag: '61 71 65 00 00' },
  { id: 7, tag: 'NULL', active: true, nullTag: true, hexTag: '-- (0 bytes in tail) --' },
];

export const TungstenCodegenSim: React.FC = () => {
  const [rowIdx, setRowIdx] = useState(0);
  const row = SAMPLE_ROWS[rowIdx];

  const dotsRef = useRef<{ x: number; speed: number; isCodegen: boolean; idx: number }[]>([]);
  if (dotsRef.current.length === 0) {
    for (let i = 0; i < 36; i++) {
      dotsRef.current.push({
        x: Math.random(),
        speed: i % 2 === 0 ? 0.34 : 0.085,
        isCodegen: i % 2 === 0,
        idx: i,
      });
    }
  }

  const draw = ({
    ctx,
    width,
    height,
    timeSec,
    dtSec,
  }: {
    ctx: CanvasRenderingContext2D;
    width: number;
    height: number;
    timeSec: number;
    dtSec: number;
  }) => {
    const volcanoY = height * 0.3;
    const codegenY = height * 0.72;

    // Volcano Lane
    drawRoundedBox(ctx, 16, volcanoY - 28, width - 32, 56, 10, '#0f172a', '#e11d48');
    ctx.fillStyle = '#fda4af';
    ctx.font = 'bold 11px JetBrains Mono, monospace';
    ctx.fillText('Legacy Volcano Iterator (next() virtual hops + JVM Heap GC)', 26, volcanoY - 12);

    [0.25, 0.5, 0.75].forEach((gx, i) => {
      drawRoundedBox(ctx, width * gx - 26, volcanoY - 2, 52, 20, 4, '#1e293b', '#f43f5e');
      ctx.fillStyle = '#fecdd3';
      ctx.font = '9px JetBrains Mono, monospace';
      ctx.fillText(['Filter', 'Project', 'Agg'][i], width * gx - 18, volcanoY + 11);
    });

    // Tungsten CodeGen Lane
    drawRoundedBox(ctx, 16, codegenY - 28, width - 32, 56, 10, 'rgba(6, 182, 212, 0.1)', '#06b6d4');
    ctx.fillStyle = '#67e8f9';
    ctx.font = 'bold 11px JetBrains Mono, monospace';
    ctx.fillText('Tungsten *(1) Whole-Stage CodeGen (1 Tight Java Loop in CPU Registers)', 26, codegenY - 12);
    ctx.fillStyle = '#a7f3d0';
    ctx.font = '10px JetBrains Mono, monospace';
    ctx.fillText('while(hasNext) { if (amt > 100) agg += amt * 2; }  // 0 Heap Allocs!', 26, codegenY + 12);

    for (const d of dotsRef.current) {
      // Volcano stalls briefly at checkpoints + emits GC jitter
      const atGate = !d.isCodegen && (Math.abs(d.x - 0.25) < 0.03 || Math.abs(d.x - 0.5) < 0.03 || Math.abs(d.x - 0.75) < 0.03);
      d.x += (atGate ? d.speed * 0.2 : d.speed) * dtSec;
      if (d.x > 0.96) d.x = 0.04;

      const py = d.isCodegen ? codegenY + 12 : volcanoY + 8 + Math.sin(timeSec * 8 + d.idx) * 2;
      ctx.beginPath();
      ctx.arc(d.x * width, py, d.isCodegen ? 3.5 : 4.2, 0, Math.PI * 2);
      ctx.fillStyle = d.isCodegen ? '#22d3ee' : '#fb7185';
      ctx.fill();
    }
  };

  return (
    <div className="space-y-4">
      <ParticleCanvas height={210} onFrame={draw} />

      {/* Interactive UnsafeRow Byte-Level Inspector */}
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-xs font-bold text-orange-500">
            Interactive Tungsten UnsafeRow Binary Byte Inspector
          </span>
          <div className="flex flex-wrap gap-1.5">
            {SAMPLE_ROWS.map((r, i) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setRowIdx(i)}
                className={`rounded-md border px-2 py-1 font-mono text-[10.5px] transition ${
                  rowIdx === i
                    ? 'border-orange-500 bg-orange-500/15 font-bold text-orange-500'
                    : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
                }`}
              >
                Row({r.id}, {r.nullTag ? 'NULL' : `"${r.tag}"`}, {String(r.active)})
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3 grid gap-2 sm:grid-cols-5 font-mono text-[10.5px]">
          <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-2.5">
            <div className="text-[9px] uppercase text-amber-500">Null Bitset (8B)</div>
            <div className="mt-1 font-bold text-[var(--text-primary)]">
              {row.nullTag ? '0b00000010' : '0b00000000'}
            </div>
            <div className="mt-0.5 text-[9px] text-[var(--text-muted)]">
              Bit #1 = {row.nullTag ? '1 (NULL)' : '0'}
            </div>
          </div>

          <div className="rounded-lg border border-cyan-500/40 bg-cyan-500/10 p-2.5">
            <div className="text-[9px] uppercase text-cyan-500">Col 0: id (8B)</div>
            <div className="mt-1 font-bold text-[var(--text-primary)]">int64({row.id})</div>
            <div className="mt-0.5 text-[9px] text-[var(--text-muted)]">Inline at +8B</div>
          </div>

          <div className="rounded-lg border border-violet-500/40 bg-violet-500/10 p-2.5">
            <div className="text-[9px] uppercase text-violet-500">Col 1: tag (8B Ptr)</div>
            <div className="mt-1 font-bold text-[var(--text-primary)]">
              {row.nullTag ? '0x00000000' : `(32 << 32) | ${row.tag.length}`}
            </div>
            <div className="mt-0.5 text-[9px] text-[var(--text-muted)]">
              {row.nullTag ? 'Bitset short-circuit' : `Offset=32B, Len=${row.tag.length}`}
            </div>
          </div>

          <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-2.5">
            <div className="text-[9px] uppercase text-emerald-500">Col 2: active (8B)</div>
            <div className="mt-1 font-bold text-[var(--text-primary)]">
              {row.active ? '0x01' : '0x00'}
            </div>
            <div className="mt-0.5 text-[9px] text-[var(--text-muted)]">Inline at +24B</div>
          </div>

          <div className="rounded-lg border border-orange-500/40 bg-orange-500/10 p-2.5">
            <div className="text-[9px] uppercase text-orange-500">UTF-8 Tail (+32B)</div>
            <div className="mt-1 font-bold text-[var(--text-primary)] truncate">{row.hexTag}</div>
            <div className="mt-0.5 text-[9px] text-[var(--text-muted)]">0 Java Strings!</div>
          </div>
        </div>
      </div>
    </div>
  );
};

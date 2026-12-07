import React, { useState } from 'react';
import { ParticleCanvas, drawRoundedBox } from './ParticleCanvas';

export const StructuredStreamingSim: React.FC = () => {
  const [delayMin, setDelayMin] = useState<10 | 5>(10);
  const [outputMode, setOutputMode] = useState<'append' | 'update'>('append');
  const [batchStep, setBatchStep] = useState(2);

  // Events across minutes 0..20 (10:00 .. 10:20)
  const maxEvents = [4, 12, 13, 17][batchStep];
  const watermarkMin = maxEvents - delayMin;

  const events = [
    { id: 'E1', min: 2, batch: 0, late: false },
    { id: 'E2', min: 4, batch: 0, late: false },
    { id: 'E3', min: 12, batch: 1, late: false },
    { id: 'E4 (Late!)', min: 3, batch: 2, late: true },
    { id: 'E5', min: 13, batch: 2, late: false },
    { id: 'E6', min: 17, batch: 3, late: false },
  ].filter((e) => e.batch <= batchStep);

  // Determine E4 status at batch 2 (when watermark before batch 2 was 12 - delayMin)
  const wmBeforeBatch2 = 12 - delayMin;
  const e4Accepted = 3 >= wmBeforeBatch2;

  const draw = ({
    ctx,
    width,
    height,
    timeSec,
  }: {
    ctx: CanvasRenderingContext2D;
    width: number;
    height: number;
    timeSec: number;
  }) => {
    const padL = 30;
    const padR = width - 30;
    const span = padR - padL;
    const toX = (m: number) => padL + (Math.max(0, Math.min(20, m)) / 20) * span;

    // Draw 5-minute window buckets
    [0, 5, 10, 15].forEach((start) => {
      const wx = toX(start);
      const ww = toX(start + 5) - wx - 4;
      const evicted = watermarkMin > start + 5;
      drawRoundedBox(
        ctx,
        wx,
        34,
        ww,
        height - 76,
        8,
        evicted ? 'rgba(16, 185, 129, 0.1)' : 'rgba(30, 41, 59, 0.55)',
        evicted ? '#10b981' : '#334155'
      );
      ctx.fillStyle = evicted ? '#34d399' : '#94a3b8';
      ctx.font = 'bold 10px JetBrains Mono, monospace';
      ctx.fillText(`10:${String(start).padStart(2, '0')}–${String(start + 5).padStart(2, '0')}`, wx + 8, 52);
      ctx.font = '9px JetBrains Mono, monospace';
      ctx.fillText(evicted ? 'EVICTED & EMITTED' : 'State Active', wx + 8, height - 50);
    });

    // Plot Events
    events.forEach((ev, idx) => {
      const ex = toX(ev.min);
      const ey = 92 + (idx % 3) * 26 + Math.sin(timeSec * 3 + idx) * 2;
      const dropped = ev.id.startsWith('E4') && !e4Accepted;

      ctx.beginPath();
      ctx.arc(ex, ey, 6, 0, Math.PI * 2);
      ctx.fillStyle = dropped ? '#f43f5e' : ev.late ? '#fbbf24' : '#38bdf8';
      ctx.fill();

      ctx.fillStyle = dropped ? '#fda4af' : '#f8fafc';
      ctx.font = 'bold 9.5px JetBrains Mono, monospace';
      ctx.fillText(dropped ? `${ev.id} DROPPED` : `${ev.id} (10:${String(ev.min).padStart(2, '0')})`, ex - 18, ey - 10);
    });

    // Draw Sweeping Watermark Line
    const wmX = toX(Math.max(0, watermarkMin));
    ctx.beginPath();
    ctx.moveTo(wmX, 20);
    ctx.lineTo(wmX, height - 24);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 10.5px JetBrains Mono, monospace';
    ctx.fillText(
      `Watermark = 10:${String(Math.max(0, watermarkMin)).padStart(2, '0')} (max ${maxEvents}m - ${delayMin}m)`,
      Math.max(padL, Math.min(width - 230, wmX - 60)),
      height - 10
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {[0, 1, 2, 3].map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => setBatchStep(b)}
              className={`rounded-lg border px-2.5 py-1.5 font-mono text-xs font-semibold transition ${
                batchStep === b
                  ? 'border-orange-500 bg-orange-500/15 text-orange-400'
                  : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
              }`}
            >
              Batch {b}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setDelayMin((d) => (d === 10 ? 5 : 10))}
            className="rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-2.5 py-1.5 font-mono text-xs text-cyan-400"
          >
            Watermark: "{delayMin}m"
          </button>
          <button
            type="button"
            onClick={() => setOutputMode((m) => (m === 'append' ? 'update' : 'append'))}
            className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1.5 font-mono text-xs text-emerald-400"
          >
            Mode: {outputMode}
          </button>
        </div>
      </div>

      <ParticleCanvas height={235} onFrame={draw} />

      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 font-mono text-[11px] text-[var(--text-secondary)]">
        <strong className="text-cyan-400">Output Table Preview ({outputMode}): </strong>
        Window [10:00, 10:05) count = {2 + (batchStep >= 2 && e4Accepted ? 1 : 0)} ·{' '}
        {outputMode === 'append'
          ? watermarkMin > 5
            ? 'EMITTED finalized row to Parquet!'
            : 'Held in RocksDB until Watermark > 10:05'
          : 'Emitted immediately on micro-batch update'}
      </div>
    </div>
  );
};

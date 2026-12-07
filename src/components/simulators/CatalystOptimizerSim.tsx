import React, { useState, useRef } from 'react';
import { ParticleCanvas, drawRoundedBox } from './ParticleCanvas';

interface CatalystPacket {
  x: number;
  yOffset: number;
  speed: number;
  matchesFilter: boolean;
}

export const CatalystOptimizerSim: React.FC = () => {
  const [pushdownOn, setPushdownOn] = useState(true);
  const [pruningOn, setPruningOn] = useState(true);

  const packetsRef = useRef<CatalystPacket[]>([]);
  if (packetsRef.current.length === 0) {
    for (let i = 0; i < 70; i++) {
      packetsRef.current.push({
        x: Math.random(),
        yOffset: ((i % 7) - 3) * 7,
        speed: 0.14 + (i % 4) * 0.02,
        matchesFilter: i % 6 === 0, // ~16% match filter country == "JP"
      });
    }
  }

  const draw = ({
    ctx,
    width,
    height,
    dtSec,
  }: {
    ctx: CanvasRenderingContext2D;
    width: number;
    height: number;
    dtSec: number;
  }) => {
    const midY = height * 0.52;
    const filterX = pushdownOn ? 0.25 : 0.78;
    const joinX = 0.52;

    // Pipeline track
    ctx.beginPath();
    ctx.moveTo(width * 0.06, midY);
    ctx.lineTo(width * 0.94, midY);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
    ctx.lineWidth = pushdownOn ? 4 : 10;
    ctx.stroke();

    // Parquet Scan Box
    drawRoundedBox(ctx, width * 0.04, midY - 46, width * 0.14, 92, 10, '#0f172a', '#f59e0b');
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 11px JetBrains Mono, monospace';
    ctx.fillText('FileScan', width * 0.06, midY - 12);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px JetBrains Mono, monospace';
    ctx.fillText(pruningOn ? '3/70 cols' : '70/70 cols!', width * 0.06, midY + 8);

    // Filter Gate (Moves dynamically!)
    drawRoundedBox(
      ctx,
      width * filterX - 42,
      midY - 52,
      84,
      104,
      10,
      'rgba(16, 185, 129, 0.12)',
      '#10b981'
    );
    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 10px JetBrains Mono, monospace';
    ctx.fillText('Filter Gate', width * filterX - 32, midY - 26);
    ctx.fillStyle = '#a7f3d0';
    ctx.fillText('drops 84%', width * filterX - 30, midY + 38);

    // Expensive Join Box
    drawRoundedBox(
      ctx,
      width * joinX - 48,
      midY - 46,
      96,
      92,
      10,
      pushdownOn ? 'rgba(6, 182, 212, 0.14)' : 'rgba(244, 63, 94, 0.18)',
      pushdownOn ? '#06b6d4' : '#f43f5e'
    );
    ctx.fillStyle = pushdownOn ? '#22d3ee' : '#fb7185';
    ctx.font = 'bold 11px JetBrains Mono, monospace';
    ctx.fillText(pushdownOn ? 'BHJ (2 MB)' : 'SMJ (48 GB!)', width * joinX - 36, midY - 8);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '9.5px JetBrains Mono, monospace';
    ctx.fillText(pushdownOn ? 'Clean & Fast' : 'Heavy Shuffle!', width * joinX - 36, midY + 14);

    // Output Box
    drawRoundedBox(ctx, width * 0.86, midY - 36, width * 0.1, 72, 10, '#0f172a', '#334155');
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 10px JetBrains Mono, monospace';
    ctx.fillText('Output', width * 0.88, midY + 4);

    // Animate particles through filter & join
    for (const p of packetsRef.current) {
      p.x += p.speed * dtSec;
      if (p.x > 0.92) p.x = 0.08;

      // Drop non-matching rows right at filterX
      if (!p.matchesFilter && p.x > filterX) {
        const fade = 1 - Math.min(1, (p.x - filterX) / 0.08);
        if (fade <= 0) continue;
        ctx.globalAlpha = fade;
        ctx.beginPath();
        ctx.arc(p.x * width, midY + p.yOffset + (1 - fade) * 28, 3, 0, Math.PI * 2);
        ctx.fillStyle = '#f43f5e';
        ctx.fill();
        continue;
      }

      ctx.globalAlpha = 0.95;
      const r = pruningOn ? 3 : 4.8;
      ctx.beginPath();
      ctx.arc(p.x * width, midY + p.yOffset * (pushdownOn ? 0.6 : 1), r, 0, Math.PI * 2);
      ctx.fillStyle = p.matchesFilter ? '#34d399' : '#fb7185';
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setPushdownOn((v) => !v)}
            className={`rounded-lg border px-3 py-1.5 font-mono text-xs font-semibold transition ${
              pushdownOn
                ? 'border-emerald-500 bg-emerald-500/15 text-emerald-400'
                : 'border-rose-500 bg-rose-500/15 text-rose-400'
            }`}
          >
            PushDownPredicate: {pushdownOn ? 'ON (Filter Before Join)' : 'OFF (Filter Late!)'}
          </button>
          <button
            type="button"
            onClick={() => setPruningOn((v) => !v)}
            className={`rounded-lg border px-3 py-1.5 font-mono text-xs font-semibold transition ${
              pruningOn
                ? 'border-cyan-500 bg-cyan-500/15 text-cyan-400'
                : 'border-amber-500 bg-amber-500/15 text-amber-400'
            }`}
          >
            ColumnPruning: {pruningOn ? 'ON (Thin Rows)' : 'OFF (70 Wide Cols)'}
          </button>
        </div>

        <span className="font-mono text-xs font-bold text-cyan-400">
          Shuffle Volume: {pushdownOn && pruningOn ? '2.4 MB' : pushdownOn ? '180 MB' : '48.0 GB'}
        </span>
      </div>

      <ParticleCanvas height={240} onFrame={draw} />
    </div>
  );
};

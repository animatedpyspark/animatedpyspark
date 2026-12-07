import React, { useState, useRef } from 'react';
import { ParticleCanvas, drawRoundedBox } from './ParticleCanvas';

interface RowPacket {
  x: number;
  lane: number;
  speed: number;
  id: number;
}

export const SingleVsDistributedSim: React.FC = () => {
  const [engine, setEngine] = useState<'spark' | 'pandas'>('spark');
  const [gzipTrap, setGzipTrap] = useState(false);

  const packetsRef = useRef<RowPacket[]>([]);
  if (packetsRef.current.length === 0) {
    for (let i = 0; i < 48; i++) {
      packetsRef.current.push({
        x: Math.random(),
        lane: i % 4,
        speed: 0.16 + (i % 4) * 0.025,
        id: i,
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
    const laneYs = [0.22, 0.42, 0.62, 0.82].map((p) => p * height);

    // Draw S3 Source Box
    drawRoundedBox(ctx, 14, height * 0.14, width * 0.16, height * 0.72, 10, '#0f172a', '#334155');
    ctx.fillStyle = '#fb923c';
    ctx.font = 'bold 11px JetBrains Mono, monospace';
    ctx.fillText('200 GB Data', 24, height * 0.46);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px JetBrains Mono, monospace';
    ctx.fillText(gzipTrap ? '1x .csv.gz' : '1,600 Parquet', 24, height * 0.56);

    if (engine === 'pandas') {
      // Single Node RAM Box
      const cy = height * 0.5;
      const ramFull = Math.min(1, 0.45 + ((timeSec * 0.25) % 0.65));
      const crashed = ramFull > 0.92;

      drawRoundedBox(
        ctx,
        width * 0.46,
        height * 0.22,
        width * 0.44,
        height * 0.56,
        12,
        crashed ? 'rgba(136, 19, 55, 0.4)' : '#0f172a',
        crashed ? '#f43f5e' : '#f59e0b'
      );

      ctx.beginPath();
      ctx.moveTo(width * 0.18, cy);
      ctx.lineTo(width * 0.46, cy);
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.35)';
      ctx.lineWidth = 3;
      ctx.stroke();

      for (const p of packetsRef.current) {
        p.x += p.speed * dtSec;
        if (p.x > 0.52) p.x = 0.18;
        ctx.beginPath();
        ctx.arc(p.x * width, cy + Math.sin(p.id + timeSec * 4) * 5, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = '#fb7185';
        ctx.fill();
      }

      ctx.fillStyle = '#fda4af';
      ctx.font = 'bold 12px JetBrains Mono, monospace';
      ctx.fillText('1 Machine (32 GB RAM)', width * 0.5, height * 0.36);

      // RAM meter
      drawRoundedBox(ctx, width * 0.5, height * 0.44, width * 0.36, 16, 6, '#020617', '#475569');
      drawRoundedBox(
        ctx,
        width * 0.5 + 2,
        height * 0.44 + 2,
        (width * 0.36 - 4) * ramFull,
        12,
        4,
        crashed ? '#f43f5e' : '#f59e0b'
      );

      ctx.fillStyle = crashed ? '#fecdd3' : '#fde68a';
      ctx.font = '11px JetBrains Mono, monospace';
      ctx.fillText(
        crashed ? 'CRASH: MemoryError (Needs ~600 GB RAM!)' : 'Loading whole 200 GB onto 1 CPU...',
        width * 0.5,
        height * 0.65
      );
      return;
    }

    // Spark 4-Worker Lanes
    laneYs.forEach((ly, i) => {
      const idle = gzipTrap && i > 0;
      ctx.beginPath();
      ctx.moveTo(width * 0.18, ly);
      ctx.lineTo(width * 0.94, ly);
      ctx.strokeStyle = idle ? 'rgba(51, 65, 85, 0.3)' : 'rgba(56, 189, 248, 0.25)';
      ctx.lineWidth = 2;
      ctx.stroke();

      drawRoundedBox(
        ctx,
        width * 0.66,
        ly - 17,
        width * 0.28,
        34,
        8,
        idle ? 'rgba(15, 23, 42, 0.4)' : '#0f172a',
        idle ? '#1e293b' : gzipTrap ? '#f43f5e' : '#10b981'
      );

      ctx.fillStyle = idle ? '#475569' : '#e2e8f0';
      ctx.font = '10.5px JetBrains Mono, monospace';
      ctx.fillText(
        idle ? `Worker ${i}: IDLE` : gzipTrap ? `Worker ${i}: 200GB .gz Jam!` : `Worker ${i}: 128MB Split`,
        width * 0.68,
        ly + 4
      );
    });

    for (const p of packetsRef.current) {
      const activeLane = gzipTrap ? 0 : p.lane;
      p.x += (gzipTrap ? p.speed * 0.35 : p.speed) * dtSec;
      if (p.x > 0.94) p.x = 0.18;

      const py = laneYs[activeLane];
      ctx.beginPath();
      ctx.arc(p.x * width, py, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = gzipTrap ? '#f43f5e' : ['#38bdf8', '#34d399', '#a78bfa', '#fb923c'][activeLane];
      ctx.fill();
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setEngine('spark')}
            className={`rounded-lg border px-3 py-1.5 font-mono text-xs font-semibold transition ${
              engine === 'spark'
                ? 'border-emerald-500 bg-emerald-500/15 text-emerald-400'
                : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
            }`}
          >
            Distributed Spark (4 Workers)
          </button>
          <button
            type="button"
            onClick={() => setEngine('pandas')}
            className={`rounded-lg border px-3 py-1.5 font-mono text-xs font-semibold transition ${
              engine === 'pandas'
                ? 'border-rose-500 bg-rose-500/15 text-rose-400'
                : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
            }`}
          >
            Single-Node Pandas (1 Machine)
          </button>
        </div>

        {engine === 'spark' && (
          <button
            type="button"
            onClick={() => setGzipTrap((v) => !v)}
            className={`rounded-lg border px-3 py-1.5 font-mono text-xs transition ${
              gzipTrap
                ? 'border-rose-500 bg-rose-500/15 text-rose-400'
                : 'border-cyan-500/40 bg-cyan-500/10 text-cyan-400'
            }`}
          >
            {gzipTrap ? 'Format: .csv.gz (Unsplittable Trap!)' : 'Format: Splittable Parquet'}
          </button>
        )}
      </div>

      <ParticleCanvas height={250} onFrame={draw} />

      {/* Live Input -> Output Partitioned Table View */}
      <div className="grid gap-3 md:grid-cols-2 font-mono text-[11px]">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3">
          <div className="mb-2 font-bold text-[var(--text-muted)]">
            Input Blueprint (200 GB Table)
          </div>
          <div className="space-y-1 text-[var(--text-secondary)]">
            <div>[row 1] user_id=101, country="JP", amt=42.0</div>
            <div>[row 2] user_id=102, country="US", amt=180.5</div>
            <div>[row 3] user_id=103, country="IN", amt=95.0</div>
          </div>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3">
          <div className="mb-2 font-bold text-emerald-500">
            {engine === 'pandas'
              ? 'Outcome: Single Machine OOM Crash'
              : gzipTrap
                ? 'Outcome: 1 Worker Overloaded (3 Idle!)'
                : 'Outcome: 4 Parallel Workers Streaming 128MB Splits'}
          </div>
          <div className="space-y-1 text-[var(--text-secondary)]">
            <div>Worker 0 → part-0000.parquet (50 GB processed)</div>
            <div>Worker 1 → part-0001.parquet (50 GB processed)</div>
            <div>Workers 2–3 → {gzipTrap ? '0 GB (idle)' : '100 GB processed in parallel'}</div>
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useState, useRef } from 'react';
import { ParticleCanvas, drawRoundedBox } from './ParticleCanvas';

type JoinType = 'BHJ' | 'SMJ' | 'SHJ' | 'BNLJ';

interface JoinDot {
  x: number;
  side: 'big' | 'small';
  lane: number;
  speed: number;
}

export const JoinStrategiesSim: React.FC = () => {
  const [strategy, setStrategy] = useState<JoinType>('BHJ');

  const dotsRef = useRef<JoinDot[]>([]);
  if (dotsRef.current.length === 0) {
    for (let i = 0; i < 60; i++) {
      dotsRef.current.push({
        x: Math.random(),
        side: i % 3 === 0 ? 'small' : 'big',
        lane: i % 3,
        speed: 0.14 + (i % 4) * 0.02,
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
    const laneYs = [0.24, 0.5, 0.76].map((p) => p * height);

    // Input Boxes
    drawRoundedBox(ctx, 14, height * 0.14, width * 0.19, height * 0.34, 8, '#0f172a', '#fb923c');
    ctx.fillStyle = '#fb923c';
    ctx.font = 'bold 10.5px JetBrains Mono, monospace';
    ctx.fillText('Table A (500 GB)', 24, height * 0.29);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '9.5px JetBrains Mono, monospace';
    ctx.fillText(strategy === 'BHJ' || strategy === 'BNLJ' ? '0 GB Shuffled!' : 'Shuffles 500 GB', 24, height * 0.4);

    drawRoundedBox(ctx, 14, height * 0.54, width * 0.19, height * 0.32, 8, '#0f172a', '#22d3ee');
    ctx.fillStyle = '#22d3ee';
    ctx.font = 'bold 10.5px JetBrains Mono, monospace';
    ctx.fillText(strategy === 'BHJ' || strategy === 'BNLJ' ? 'Table B (8 MB)' : 'Table B (200 GB)', 24, height * 0.68);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '9.5px JetBrains Mono, monospace';
    ctx.fillText(strategy === 'BHJ' || strategy === 'BNLJ' ? 'Broadcast P2P' : 'Shuffles 200 GB', 24, height * 0.78);

    // Executor Task Boxes
    laneYs.forEach((ly, i) => {
      drawRoundedBox(
        ctx,
        width * 0.68,
        ly - 22,
        width * 0.28,
        44,
        8,
        '#0f172a',
        strategy === 'BNLJ' ? '#f43f5e' : '#10b981'
      );
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 10px JetBrains Mono, monospace';
      ctx.fillText(
        strategy === 'BHJ'
          ? `Exec ${i}: Local Hash Probe`
          : strategy === 'SMJ'
            ? `Exec ${i}: Sort + Zip Merge`
            : strategy === 'SHJ'
              ? `Exec ${i}: Build Hash + Stream`
              : `Exec ${i}: O(N×M) Nested Loop!`,
        width * 0.7,
        ly + 4
      );
    });

    // Draw connecting flow paths
    laneYs.forEach((ly) => {
      ctx.beginPath();
      ctx.moveTo(width * 0.21, ly);
      ctx.lineTo(width * 0.68, ly);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
      ctx.lineWidth = 2;
      ctx.stroke();
    });

    // Broadcast Driver node for BHJ / BNLJ
    if (strategy === 'BHJ' || strategy === 'BNLJ') {
      drawRoundedBox(ctx, width * 0.36, height * 0.58, 92, 46, 8, 'rgba(6, 182, 212, 0.15)', '#22d3ee');
      ctx.fillStyle = '#67e8f9';
      ctx.font = 'bold 10px JetBrains Mono, monospace';
      ctx.fillText('Driver Broad.', width * 0.37, height * 0.66);
      ctx.fillText('castExchange', width * 0.37, height * 0.72);
    }

    // Update particles
    for (const d of dotsRef.current) {
      const slowFactor = strategy === 'BNLJ' ? 0.25 : strategy === 'SMJ' && d.x > 0.55 ? 0.65 : 1;
      d.x += d.speed * slowFactor * dtSec;
      if (d.x > 0.94) d.x = 0.21;

      let px = d.x * width;
      let py = laneYs[d.lane];

      if ((strategy === 'BHJ' || strategy === 'BNLJ') && d.side === 'small') {
        // Small table goes from bottom-left -> Driver Broadcast -> fans out to all 3 lanes!
        if (d.x < 0.45) {
          const t = (d.x - 0.21) / 0.24;
          py = height * 0.7 + (height * 0.64 - height * 0.7) * Math.max(0, t);
        } else {
          const t = Math.min(1, (d.x - 0.45) / 0.23);
          py = height * 0.64 + (laneYs[d.lane] - height * 0.64) * t;
        }
      } else if (strategy === 'SMJ' || strategy === 'SHJ') {
        const startY = d.side === 'big' ? height * 0.3 : height * 0.7;
        const endY = laneYs[d.lane];
        const t = Math.max(0, Math.min(1, (d.x - 0.22) / 0.44));
        const smooth = t * t * (3 - 2 * t);
        py = startY + (endY - startY) * smooth;
      } else {
        // Big table in BHJ/BNLJ stays straight in its own lane!
        if (strategy === 'BNLJ' && d.x > 0.72) {
          py += Math.sin(timeSec * 12 + d.lane) * 6; // Visual spin in nested loop
        }
      }

      ctx.beginPath();
      ctx.arc(px, py, d.side === 'small' ? 3 : 3.6, 0, Math.PI * 2);
      ctx.fillStyle = d.side === 'small' ? '#22d3ee' : strategy === 'BNLJ' ? '#f43f5e' : '#fb923c';
      ctx.fill();
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['BHJ', 'Broadcast Hash (BHJ)'],
              ['SMJ', 'Sort-Merge (SMJ)'],
              ['SHJ', 'Shuffle Hash (SHJ)'],
              ['BNLJ', 'Nested Loop (BNLJ)'],
            ] as [JoinType, string][]
          ).map(([s, label]) => (
            <button
              key={s}
              type="button"
              onClick={() => setStrategy(s)}
              className={`rounded-lg border px-2.5 py-1.5 font-mono text-xs font-semibold transition ${
                strategy === s
                  ? s === 'BNLJ'
                    ? 'border-rose-500 bg-rose-500/15 text-rose-400'
                    : 'border-emerald-500 bg-emerald-500/15 text-emerald-400'
                  : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <span className="font-mono text-xs text-[var(--text-muted)]">
          {strategy === 'BHJ'
            ? 'Big Table Shuffle: 0 GB · O(1) Probe'
            : strategy === 'SMJ'
              ? 'Spill-Safe Terabyte Default · Sort + Zip'
              : strategy === 'SHJ'
                ? 'Skips Sort · High Hash OOM Risk'
                : 'O(N × M) Non-Equi Catastrophe!'}
        </span>
      </div>

      <ParticleCanvas height={250} onFrame={draw} />
    </div>
  );
};

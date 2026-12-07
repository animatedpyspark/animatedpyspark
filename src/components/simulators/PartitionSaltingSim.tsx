import React, { useState, useRef } from 'react';
import { ParticleCanvas, drawRoundedBox } from './ParticleCanvas';

interface SkewDot {
  x: number;
  srcLane: number;
  saltBucket: number;
  isHotKey: boolean;
  speed: number;
}

export const PartitionSaltingSim: React.FC = () => {
  const [saltingOn, setSaltingOn] = useState(false);

  const dotsRef = useRef<SkewDot[]>([]);
  if (dotsRef.current.length === 0) {
    for (let i = 0; i < 80; i++) {
      dotsRef.current.push({
        x: Math.random(),
        srcLane: i % 4,
        saltBucket: i % 4,
        isHotKey: i % 5 !== 0, // 80% hot key "AMZN"!
        speed: 0.16 + (i % 4) * 0.02,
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
    const laneYs = [0.2, 0.4, 0.6, 0.8].map((p) => p * height);

    laneYs.forEach((ly, i) => {
      const choked = !saltingOn && i === 2;
      drawRoundedBox(
        ctx,
        width * 0.68,
        ly - 18,
        width * 0.28,
        36,
        8,
        choked ? 'rgba(136, 19, 55, 0.45)' : '#0f172a',
        choked ? '#f43f5e' : '#10b981'
      );
      ctx.fillStyle = choked ? '#fda4af' : '#e2e8f0';
      ctx.font = '10.5px JetBrains Mono, monospace';
      ctx.fillText(
        choked
          ? `Task #2: 80% SKEW + SPILL!`
          : saltingOn
            ? `Task #${i}: AMZN_${i} (25%)`
            : `Task #${i}: Done in 0.8s`,
        width * 0.7,
        ly + 4
      );
    });

    drawRoundedBox(ctx, 14, height * 0.14, width * 0.18, height * 0.72, 10, '#0f172a', '#334155');
    ctx.fillStyle = '#f43f5e';
    ctx.font = 'bold 10.5px JetBrains Mono, monospace';
    ctx.fillText('80% "AMZN"', 24, height * 0.46);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px JetBrains Mono, monospace';
    ctx.fillText('20% Others', 24, height * 0.56);

    for (const d of dotsRef.current) {
      d.x += (d.isHotKey && !saltingOn ? d.speed * 0.65 : d.speed) * dtSec;
      if (d.x > 0.7) d.x = 0.18;

      const startY = laneYs[d.srcLane];
      const dstLane = d.isHotKey ? (saltingOn ? d.saltBucket : 2) : d.srcLane;
      const endY = laneYs[dstLane];

      const t = Math.max(0, Math.min(1, (d.x - 0.2) / 0.42));
      const s = t * t * (3 - 2 * t);
      const py = startY + (endY - startY) * s;

      ctx.beginPath();
      ctx.arc(d.x * width, py, d.isHotKey ? 3.8 : 2.8, 0, Math.PI * 2);
      ctx.fillStyle = d.isHotKey ? (saltingOn ? '#34d399' : '#f43f5e') : '#38bdf8';
      ctx.fill();
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setSaltingOn((v) => !v)}
          className={`rounded-lg border px-3 py-1.5 font-mono text-xs font-semibold transition ${
            saltingOn
              ? 'border-emerald-500 bg-emerald-500/15 text-emerald-400'
              : 'border-rose-500 bg-rose-500/15 text-rose-400'
          }`}
        >
          2-Phase Salting (K=4): {saltingOn ? 'ENABLED (25% Balanced!)' : 'OFF (Task #2 OOM Straggler)'}
        </button>

        <span className="font-mono text-xs text-[var(--text-muted)]">
          Salt: concat(key, "_", floor(rand() * 4))
        </span>
      </div>

      <ParticleCanvas height={250} onFrame={draw} />

      <div className="grid gap-3 md:grid-cols-2 font-mono text-[11px]">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3">
          <div className="mb-1.5 font-bold text-[var(--text-muted)]">Phase 1 Intermediate (Salted)</div>
          <div className="space-y-0.5 text-[var(--text-secondary)]">
            <div>("AMZN", salt=0) → partial_sum = $4.1M</div>
            <div>("AMZN", salt=1) → partial_sum = $3.9M</div>
            <div>("AMZN", salt=2..3) → $8.0M across 2 more cores</div>
          </div>
        </div>
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3">
          <div className="mb-1.5 font-bold text-emerald-500">Phase 2 Final Output (Drop Salt)</div>
          <div className="space-y-0.5 text-[var(--text-secondary)]">
            <div>("AMZN") → final sum = $16.0M (4x faster, 0 OOM!)</div>
            <div>("AAPL") → final sum = $1.2M</div>
          </div>
        </div>
      </div>
    </div>
  );
};

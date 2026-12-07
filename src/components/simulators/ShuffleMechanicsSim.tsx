import React, { useState, useRef } from 'react';
import { ParticleCanvas, drawRoundedBox } from './ParticleCanvas';

interface ShuffleDot {
  x: number;
  srcLane: number;
  dstLane: number;
  speed: number;
  collapsed: boolean;
}

const COLORS = ['#38bdf8', '#fb923c', '#34d399', '#c084fc'];

export const ShuffleMechanicsSim: React.FC = () => {
  const [mapCombine, setMapCombine] = useState(true);

  const dotsRef = useRef<ShuffleDot[]>([]);
  if (dotsRef.current.length === 0) {
    for (let i = 0; i < 64; i++) {
      dotsRef.current.push({
        x: Math.random(),
        srcLane: i % 3,
        dstLane: Math.floor(i / 3) % 4,
        speed: 0.14 + (i % 5) * 0.02,
        collapsed: i % 4 !== 0,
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
    const srcYs = [0.24, 0.5, 0.76].map((p) => p * height);
    const dstYs = [0.18, 0.39, 0.61, 0.82].map((p) => p * height);

    // Draw Mapper SSD boxes
    srcYs.forEach((sy, i) => {
      drawRoundedBox(ctx, 14, sy - 26, width * 0.22, 52, 8, '#0f172a', '#334155');
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 10.5px JetBrains Mono, monospace';
      ctx.fillText(`Mapper ${i}`, 24, sy - 4);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '9.5px JetBrains Mono, monospace';
      ctx.fillText(mapCombine ? 'partial_sum (.data)' : 'raw tuples (.data)', 24, sy + 14);
    });

    // Draw Reducer boxes
    dstYs.forEach((dy, j) => {
      drawRoundedBox(ctx, width * 0.78, dy - 20, width * 0.19, 40, 8, '#0f172a', COLORS[j]);
      ctx.fillStyle = COLORS[j];
      ctx.font = 'bold 10.5px JetBrains Mono, monospace';
      ctx.fillText(`Reducer R${j}`, width * 0.8, dy + 4);
    });

    // Draw curved Netty Shuffle mesh
    srcYs.forEach((sy) => {
      dstYs.forEach((dy) => {
        ctx.beginPath();
        ctx.moveTo(width * 0.24, sy);
        ctx.bezierCurveTo(width * 0.45, sy, width * 0.55, dy, width * 0.78, dy);
        ctx.strokeStyle = 'rgba(168, 85, 247, 0.16)';
        ctx.lineWidth = mapCombine ? 1.2 : 2.4;
        ctx.stroke();
      });
    });

    // Update & draw packets along cubic Bezier shuffle routes
    for (const d of dotsRef.current) {
      d.x += d.speed * dtSec;
      if (d.x > 0.96) d.x = 0.04;

      // With mapCombine ON, 75% of duplicate key particles merge inside mapper before hitting network!
      if (mapCombine && d.collapsed && d.x > 0.23) {
        continue;
      }

      const sy = srcYs[d.srcLane];
      const dy = dstYs[d.dstLane];
      let px = d.x * width;
      let py = sy;

      if (d.x > 0.24 && d.x < 0.78) {
        const t = (d.x - 0.24) / (0.78 - 0.24);
        const s = 1 - t;
        // Bezier interpolation
        const x0 = width * 0.24;
        const x1 = width * 0.45;
        const x2 = width * 0.55;
        const x3 = width * 0.78;
        px = s * s * s * x0 + 3 * s * s * t * x1 + 3 * s * t * t * x2 + t * t * t * x3;
        py = s * s * s * sy + 3 * s * s * t * sy + 3 * s * t * t * dy + t * t * t * dy;
      } else if (d.x >= 0.78) {
        py = dy;
      }

      ctx.beginPath();
      ctx.arc(px, py, mapCombine && !d.collapsed && d.x > 0.22 ? 4.4 : 3.1, 0, Math.PI * 2);
      ctx.fillStyle = COLORS[d.dstLane];
      ctx.fill();
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setMapCombine((v) => !v)}
          className={`rounded-lg border px-3 py-1.5 font-mono text-xs font-semibold transition ${
            mapCombine
              ? 'border-emerald-500 bg-emerald-500/15 text-emerald-400'
              : 'border-rose-500 bg-rose-500/15 text-rose-400'
          }`}
        >
          Map-Side Combine (partial_sum): {mapCombine ? 'ON (18 MB Network)' : 'OFF / collect_list (640 MB Network!)'}
        </button>

        <span className="font-mono text-xs text-[var(--text-muted)]">
          SortShuffleManager writes 1 .data + 1 .index file per Mapper
        </span>
      </div>

      <ParticleCanvas height={260} onFrame={draw} />
    </div>
  );
};

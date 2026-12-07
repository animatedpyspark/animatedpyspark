import React, { useRef } from 'react';
import { ParticleCanvas, drawRoundedBox } from './ParticleCanvas';

export const ArrowUdfSim: React.FC = () => {
  const dotsRef = useRef<{ x: number; tier: 0 | 1 | 2; speed: number }[]>([]);
  if (dotsRef.current.length === 0) {
    for (let i = 0; i < 36; i++) {
      const tier = (i % 3) as 0 | 1 | 2;
      dotsRef.current.push({
        x: Math.random(),
        tier,
        speed: tier === 0 ? 0.36 : tier === 1 ? 0.24 : 0.065,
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
    const ys = [0.22, 0.52, 0.82].map((p) => p * height);
    const labels = [
      { title: '1. Native Catalyst SQL (0.8s)', sub: '100% JVM Tungsten — zero Python IPC', color: '#10b981' },
      { title: '2. Arrow @pandas_udf (2.6s)', sub: '10,000-row Zero-Copy Columnar Batches + C/NumPy', color: '#06b6d4' },
      { title: '3. Standard @udf Pickle (68s)', sub: '1 row per socket Pickle round-trip (85x slower!)', color: '#f43f5e' },
    ];

    ys.forEach((y, i) => {
      drawRoundedBox(ctx, 16, y - 24, width - 32, 48, 8, '#0f172a', labels[i].color);
      ctx.fillStyle = labels[i].color;
      ctx.font = 'bold 10.5px JetBrains Mono, monospace';
      ctx.fillText(labels[i].title, 26, y - 6);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '9.5px JetBrains Mono, monospace';
      ctx.fillText(labels[i].sub, 26, y + 12);
    });

    // Python Boundary Marker at x = 0.52 for Tier 1 and Tier 2
    ctx.beginPath();
    ctx.moveTo(width * 0.52, height * 0.36);
    ctx.lineTo(width * 0.52, height * 0.94);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
    ctx.setLineDash([4, 3]);
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#fbbf24';
    ctx.font = '9px JetBrains Mono, monospace';
    ctx.fillText('JVM <-> Python Boundary', width * 0.52 - 58, height * 0.34);

    for (const d of dotsRef.current) {
      d.x += d.speed * dtSec;
      if (d.x > 0.96) d.x = 0.04;

      const py = ys[d.tier] + 10;
      if (d.tier === 1) {
        // Draw Arrow unified block of 3 mini columnar cells!
        drawRoundedBox(ctx, d.x * width - 10, py - 5, 20, 10, 3, '#22d3ee');
      } else {
        ctx.beginPath();
        ctx.arc(d.x * width, py, 3.6, 0, Math.PI * 2);
        ctx.fillStyle = d.tier === 0 ? '#34d399' : '#fb7185';
        ctx.fill();
      }
    }
  };

  return <ParticleCanvas height={235} onFrame={draw} />;
};

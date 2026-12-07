import React, { useRef } from 'react';
import { ParticleCanvas, drawRoundedBox } from './ParticleCanvas';

export const RddVsDataFrameSim: React.FC = () => {
  const dotsRef = useRef<{ x: number; isDf: boolean; speed: number }[]>([]);
  if (dotsRef.current.length === 0) {
    for (let i = 0; i < 36; i++) {
      const isDf = i % 2 === 0;
      dotsRef.current.push({
        x: Math.random(),
        isDf,
        speed: isDf ? 0.3 : 0.08,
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
    const dfY = height * 0.3;
    const rddY = height * 0.72;

    drawRoundedBox(ctx, 16, dfY - 28, width - 32, 56, 10, 'rgba(6, 182, 212, 0.08)', '#06b6d4');
    ctx.fillStyle = '#22d3ee';
    ctx.font = 'bold 11px JetBrains Mono, monospace';
    ctx.fillText('DataFrame / Spark SQL (18x Faster)', 26, dfY - 10);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px JetBrains Mono, monospace';
    ctx.fillText('Prunes to 3/50 cols · Tungsten CodeGen · partial_sum map-side combine', 26, dfY + 12);

    drawRoundedBox(ctx, 16, rddY - 28, width - 32, 56, 10, 'rgba(244, 63, 94, 0.08)', '#f43f5e');
    ctx.fillStyle = '#fb7185';
    ctx.font = 'bold 11px JetBrains Mono, monospace';
    ctx.fillText('Python RDD (df.rdd.map().groupByKey())', 26, rddY - 10);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px JetBrains Mono, monospace';
    ctx.fillText('Reads all 50 cols · Double Pickle IPC · Shuffles 100% raw values', 26, rddY + 12);

    for (const d of dotsRef.current) {
      d.x += d.speed * dtSec;
      if (d.x > 0.96) d.x = 0.04;

      ctx.beginPath();
      ctx.arc(d.x * width, d.isDf ? dfY + 12 : rddY + 12, d.isDf ? 3.2 : 5.2, 0, Math.PI * 2);
      ctx.fillStyle = d.isDf ? '#22d3ee' : '#f43f5e';
      ctx.fill();
    }
  };

  return <ParticleCanvas height={210} onFrame={draw} />;
};

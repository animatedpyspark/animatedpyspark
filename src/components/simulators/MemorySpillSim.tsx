import React, { useState, useRef } from 'react';
import { ParticleCanvas, drawRoundedBox } from './ParticleCanvas';

type MemoryScenario = 'IDLE' | 'CACHE_HEAVY' | 'JOIN_EVICT_SPILL' | 'USER_OOM';

export const MemorySpillSim: React.FC = () => {
  const [scenario, setScenario] = useState<MemoryScenario>('JOIN_EVICT_SPILL');

  const spillDotsRef = useRef<{ x: number; y: number; speed: number }[]>([]);
  if (spillDotsRef.current.length === 0) {
    for (let i = 0; i < 20; i++) {
      spillDotsRef.current.push({
        x: Math.random(),
        y: Math.random(),
        speed: 0.35 + (i % 4) * 0.08,
      });
    }
  }

  const draw = ({
    ctx,
    width,
    dtSec,
  }: {
    ctx: CanvasRenderingContext2D;
    width: number;
    dtSec: number;
  }) => {
    // 10 GB Heap Layout Container
    const barX = 16;
    const barY = 34;
    const barW = width - 32;
    const barH = 72;

    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 11px JetBrains Mono, monospace';
    ctx.fillText('Executor JVM Heap: 10.0 GB (-Xmx10g)', barX, 22);

    drawRoundedBox(ctx, barX, barY, barW, barH, 10, '#0f172a', '#334155');

    // Reserved 300MB (6%)
    const resW = barW * 0.06;
    drawRoundedBox(ctx, barX + 2, barY + 2, resW, barH - 4, 6, '#1e293b');
    ctx.fillStyle = '#94a3b8';
    ctx.font = '9px JetBrains Mono, monospace';
    ctx.fillText('300M', barX + 6, barY + 40);

    // User 40% (36% of bar)
    const userX = barX + resW + 4;
    const userW = barW * 0.36;
    const userOom = scenario === 'USER_OOM';
    drawRoundedBox(
      ctx,
      userX,
      barY + 2,
      userW,
      barH - 4,
      6,
      userOom ? 'rgba(244, 63, 94, 0.35)' : 'rgba(139, 92, 246, 0.16)',
      userOom ? '#f43f5e' : '#7c3aed'
    );
    ctx.fillStyle = userOom ? '#fecdd3' : '#ddd6fe';
    ctx.font = 'bold 10.5px JetBrains Mono, monospace';
    ctx.fillText(userOom ? 'User RAM: OOM CRASH!' : 'User Memory (3.9 GB)', userX + 10, barY + 30);
    ctx.font = '9.5px JetBrains Mono, monospace';
    ctx.fillText(userOom ? '4.1 / 3.9 GB (No Spill!)' : 'UDFs / Metadata: 1.0 GB', userX + 10, barY + 48);

    // Unified 60%
    const uniX = userX + userW + 4;
    const uniW = barX + barW - uniX - 2;
    drawRoundedBox(ctx, uniX, barY + 2, uniW, barH - 4, 6, '#020617', '#475569');

    const storagePct = scenario === 'IDLE' ? 0.12 : scenario === 'CACHE_HEAVY' ? 0.78 : 0.5;
    const execPct = scenario === 'IDLE' ? 0.08 : scenario === 'CACHE_HEAVY' ? 0.05 : 0.5;

    // Storage block
    drawRoundedBox(
      ctx,
      uniX + 2,
      barY + 4,
      uniW * storagePct - 2,
      barH - 8,
      4,
      'rgba(16, 185, 129, 0.32)',
      '#10b981'
    );
    ctx.fillStyle = '#a7f3d0';
    ctx.font = 'bold 10px JetBrains Mono, monospace';
    ctx.fillText('Storage', uniX + 8, barY + 34);

    // Execution block
    const execStartX = uniX + uniW * (1 - execPct);
    drawRoundedBox(
      ctx,
      execStartX,
      barY + 4,
      uniW * execPct - 2,
      barH - 8,
      4,
      'rgba(249, 115, 22, 0.35)',
      '#f97316'
    );
    ctx.fillStyle = '#fed7aa';
    ctx.fillText('Execution', execStartX + 8, barY + 34);

    // Protected 50% Storage Floor Dashed Line
    const floorX = uniX + uniW * 0.5;
    ctx.beginPath();
    ctx.moveTo(floorX, barY - 4);
    ctx.lineTo(floorX, barY + barH + 10);
    ctx.strokeStyle = '#fbbf24';
    ctx.setLineDash([4, 3]);
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#fbbf24';
    ctx.font = '9px JetBrains Mono, monospace';
    ctx.fillText('50% Protected Floor', floorX - 48, barY + barH + 22);

    // Spill & Eviction Lower Zone
    const spillBoxY = barY + barH + 38;
    drawRoundedBox(ctx, barX, spillBoxY, barW, 74, 10, '#0f172a', '#334155');

    if (scenario === 'JOIN_EVICT_SPILL') {
      ctx.fillStyle = '#fb923c';
      ctx.font = 'bold 11px JetBrains Mono, monospace';
      ctx.fillText('NVMe Disk Spill Active: Execution evicted 1.7 GB cache & spilled 1.8 GB sorted runs!', barX + 14, spillBoxY + 28);

      for (const d of spillDotsRef.current) {
        d.x += d.speed * dtSec;
        if (d.x > 0.96) d.x = 0.04;
        ctx.beginPath();
        ctx.arc(barX + d.x * (barW - 20) + 10, spillBoxY + 52, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = '#fb923c';
        ctx.fill();
      }
    } else if (scenario === 'USER_OOM') {
      ctx.fillStyle = '#f43f5e';
      ctx.font = 'bold 11px JetBrains Mono, monospace';
      ctx.fillText('CRASH: User Memory cannot spill to disk -> java.lang.OutOfMemoryError!', barX + 14, spillBoxY + 42);
    } else {
      ctx.fillStyle = '#34d399';
      ctx.font = 'bold 11px JetBrains Mono, monospace';
      ctx.fillText(
        scenario === 'CACHE_HEAVY'
          ? 'Storage safely borrowed idle Execution space (0 spill, 0 eviction)'
          : 'Healthy headroom — 0 spill, 0 eviction',
        barX + 14,
        spillBoxY + 42
      );
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {(
          [
            ['IDLE', '1. Healthy Baseline'],
            ['CACHE_HEAVY', '2. Cache Borrows Exec (4.6GB)'],
            ['JOIN_EVICT_SPILL', '3. Join Evicts Cache + Disk Spill'],
            ['USER_OOM', '4. Heavy UDF User OOM'],
          ] as [MemoryScenario, string][]
        ).map(([s, label]) => (
          <button
            key={s}
            type="button"
            onClick={() => setScenario(s)}
            className={`rounded-lg border px-2.5 py-1.5 font-mono text-xs font-semibold transition ${
              scenario === s
                ? s === 'USER_OOM'
                  ? 'border-rose-500 bg-rose-500/15 text-rose-400'
                  : 'border-cyan-500 bg-cyan-500/15 text-cyan-400'
                : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <ParticleCanvas height={235} onFrame={draw} />
    </div>
  );
};

import React, { useEffect, useRef } from 'react';

export interface CanvasDrawContext {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  timeSec: number;
  dtSec: number;
}

interface ParticleCanvasProps {
  height?: number;
  className?: string;
  onFrame: (frame: CanvasDrawContext) => void;
}

/**
 * Reusable HiDPI 60fps HTML5 Canvas stage for continuous Spark particle & dataflow animations.
 */
export const ParticleCanvas: React.FC<ParticleCanvasProps> = ({
  height = 290,
  className = '',
  onFrame,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const onFrameRef = useRef(onFrame);
  onFrameRef.current = onFrame;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();
    const startTs = lastTs;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(300, parent.clientWidth);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const observer = new ResizeObserver(resize);
    if (canvas.parentElement) observer.observe(canvas.parentElement);

    const loop = (now: number) => {
      const dtSec = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = canvas.width / dpr;

      ctx.clearRect(0, 0, width, height);
      onFrameRef.current({
        ctx,
        width,
        height,
        timeSec: (now - startTs) / 1000,
        dtSec,
      });
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [height]);

  return (
    <div className={`w-full overflow-hidden rounded-xl bg-[#070b14] ${className}`}>
      <canvas ref={canvasRef} className="block w-full" />
    </div>
  );
};

export function drawRoundedBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
  stroke?: string
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.25;
    ctx.stroke();
  }
}

import React from 'react';
import { Play, Pause, RotateCcw, SkipBack, SkipForward, Gauge } from 'lucide-react';

interface SimulatorControlsProps {
  isPlaying: boolean;
  onTogglePlay: () => void;
  onStepBack: () => void;
  onStepForward: () => void;
  onReset: () => void;
  step: number;
  totalSteps: number;
  stepTitle: string;
  stepNarrative: string;
  speed: number;
  onCycleSpeed: () => void;
  extraControls?: React.ReactNode;
}

export const SimulatorControls: React.FC<SimulatorControlsProps> = ({
  isPlaying,
  onTogglePlay,
  onStepBack,
  onStepForward,
  onReset,
  step,
  totalSteps,
  stepTitle,
  stepNarrative,
  speed,
  onCycleSpeed,
  extraControls,
}) => {
  return (
    <div className="space-y-3">
      {/* Transport + Scenario Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-3.5 py-2.5">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onTogglePlay}
            className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-orange-400 active:scale-[0.98]"
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {isPlaying ? 'Pause' : 'Animate'}
          </button>

          <button
            type="button"
            onClick={onStepBack}
            disabled={step <= 0}
            title="Previous step"
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 text-[var(--text-secondary)] transition hover:border-orange-500/40 hover:text-[var(--text-primary)] disabled:opacity-35"
          >
            <SkipBack className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onStepForward}
            disabled={step >= totalSteps - 1}
            title="Next step"
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 text-[var(--text-secondary)] transition hover:border-orange-500/40 hover:text-[var(--text-primary)] disabled:opacity-35"
          >
            <SkipForward className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onReset}
            title="Reset simulation"
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 text-[var(--text-secondary)] transition hover:border-orange-500/40 hover:text-[var(--text-primary)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onCycleSpeed}
            title="Animation speed"
            className="ml-1 inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-[11px] font-mono font-medium text-[var(--text-secondary)] transition hover:border-cyan-500/40 hover:text-[var(--text-primary)]"
          >
            <Gauge className="h-3 w-3 text-cyan-400" />
            {speed}x
          </button>
        </div>

        {/* Step Progress Pills */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1">
            {Array.from({ length: totalSteps }).map((_, idx) => (
              <span
                key={idx}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  idx === step
                    ? 'w-5 bg-orange-500'
                    : idx < step
                      ? 'w-2 bg-cyan-500/70'
                      : 'w-1.5 bg-slate-600/40'
                }`}
              />
            ))}
          </div>
          <span className="font-mono text-[11px] text-[var(--text-muted)]">
            Phase {step + 1}/{totalSteps}
          </span>
        </div>

        {extraControls && (
          <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-2 w-full lg:w-auto lg:border-t-0 lg:pt-0">
            {extraControls}
          </div>
        )}
      </div>

      {/* Live Execution Telemetry / Narrator Strip */}
      <div className="rounded-xl border border-cyan-500/25 bg-cyan-500/5 px-4 py-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-cyan-400">
          <span className="inline-block h-2 w-2 rounded-full bg-cyan-400 animate-pulse" />
          <span>{stepTitle}</span>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
          {stepNarrative}
        </p>
      </div>
    </div>
  );
};

import React from 'react';
import { Play, Pause, RotateCcw, SkipBack, SkipForward, Gauge } from 'lucide-react';
import { RichInlineText } from './RichInlineText';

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
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 px-3.5 py-2.5">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onTogglePlay}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-500 active:scale-[0.98]"
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {isPlaying ? 'Pause' : 'Play'}
          </button>

          <button
            type="button"
            onClick={onStepBack}
            disabled={step <= 0}
            title="Previous step"
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 text-[var(--text-secondary)] transition hover:border-indigo-500/40 disabled:opacity-35"
          >
            <SkipBack className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onStepForward}
            disabled={step >= totalSteps - 1}
            title="Next step"
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 text-[var(--text-secondary)] transition hover:border-indigo-500/40 disabled:opacity-35"
          >
            <SkipForward className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onReset}
            title="Reset simulation"
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 text-[var(--text-secondary)] transition hover:border-indigo-500/40"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onCycleSpeed}
            title="Animation speed"
            className="ml-1 inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 font-mono text-[11px] font-medium text-[var(--text-secondary)] transition hover:border-indigo-500/40"
          >
            <Gauge className="h-3 w-3 text-indigo-500" />
            {speed}x
          </button>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1">
            {Array.from({ length: totalSteps }).map((_, idx) => (
              <span
                key={idx}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  idx === step
                    ? 'w-5 bg-indigo-600 dark:bg-indigo-400'
                    : idx < step
                      ? 'w-2 bg-indigo-300 dark:bg-indigo-700'
                      : 'w-1.5 bg-slate-300 dark:bg-slate-700'
                }`}
              />
            ))}
          </div>
          <span className="font-mono text-[11px] text-[var(--text-muted)]">
            Step {step + 1}/{totalSteps}
          </span>
        </div>

        {extraControls && (
          <div className="flex w-full flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-2 lg:w-auto lg:border-t-0 lg:pt-0">
            {extraControls}
          </div>
        )}
      </div>

      <div className="rounded-xl border border-indigo-500/20 bg-indigo-50/70 px-4 py-2.5 dark:bg-indigo-500/10">
        <div className="flex items-center gap-2 text-xs font-bold text-indigo-700 dark:text-indigo-300">
          <span className="inline-block h-2 w-2 rounded-full bg-indigo-600 dark:bg-indigo-400" />
          <span>
            <RichInlineText text={stepTitle} />
          </span>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
          <RichInlineText text={stepNarrative} />
        </p>
      </div>
    </div>
  );
};

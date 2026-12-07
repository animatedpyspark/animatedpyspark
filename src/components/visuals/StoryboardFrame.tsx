import React, { useState } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  Gauge,
  ChevronDown,
  ChevronUp,
  Code2,
} from 'lucide-react';

export interface StoryStep {
  title: string;
  caption: string;
  activeLines?: number[];
  deepNote?: string;
}

interface StoryboardFrameProps {
  codeLines?: string[];
  steps: StoryStep[];
  step: number;
  onSelectStep: (idx: number) => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onStepBack: () => void;
  onStepForward: () => void;
  onReset: () => void;
  speed: number;
  onCycleSpeed: () => void;
  controls?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Unified Interactive Storyboard Theater:
 * Combines transport controls, synced PySpark code line highlighting, crisp step captions,
 * an optional 40-Yr Deep Note popover, and a large vector visual stage.
 */
export const StoryboardFrame: React.FC<StoryboardFrameProps> = ({
  codeLines,
  steps,
  step,
  onSelectStep,
  isPlaying,
  onTogglePlay,
  onStepBack,
  onStepForward,
  onReset,
  speed,
  onCycleSpeed,
  controls,
  children,
}) => {
  const [showDeepNote, setShowDeepNote] = useState(false);
  const current = steps[Math.min(step, steps.length - 1)];

  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-sm">
      {/* Top Transport + Interactive Scenario Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/55 px-4 py-3">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onTogglePlay}
            className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-orange-400 active:scale-[0.98]"
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {isPlaying ? 'Pause' : 'Play Lesson'}
          </button>

          <button
            type="button"
            onClick={onStepBack}
            disabled={step <= 0}
            title="Previous step"
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 text-[var(--text-secondary)] transition hover:border-orange-500/40 disabled:opacity-35"
          >
            <SkipBack className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onStepForward}
            disabled={step >= steps.length - 1}
            title="Next step"
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 text-[var(--text-secondary)] transition hover:border-orange-500/40 disabled:opacity-35"
          >
            <SkipForward className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onReset}
            title="Reset"
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 text-[var(--text-secondary)] transition hover:border-orange-500/40"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onCycleSpeed}
            className="ml-1 inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 font-mono text-[11px] text-[var(--text-secondary)] transition hover:border-cyan-500/40"
          >
            <Gauge className="h-3 w-3 text-cyan-500" />
            {speed}x
          </button>
        </div>

        {/* Interactive Clickable Step Pills */}
        <div className="flex flex-wrap items-center gap-1">
          {steps.map((s, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => onSelectStep(idx)}
              title={s.title}
              className={`h-6 min-w-6 rounded-md px-2 font-mono text-[11px] font-semibold transition ${
                idx === step
                  ? 'bg-orange-500 text-white shadow-xs'
                  : idx < step
                    ? 'bg-cyan-500/15 text-cyan-500 hover:bg-cyan-500/25'
                    : 'bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {idx + 1}
            </button>
          ))}
        </div>

        {controls && (
          <div className="flex w-full flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-2.5 lg:w-auto lg:border-t-0 lg:pt-0">
            {controls}
          </div>
        )}
      </div>

      {/* Main Split Theater: Optional Synced PySpark Code + Large Crisp Visual Stage */}
      <div className={`grid ${codeLines && codeLines.length > 0 ? 'lg:grid-cols-12' : ''}`}>
        {codeLines && codeLines.length > 0 && (
          <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-code)] p-4 lg:col-span-4 lg:border-r lg:border-b-0">
            <div className="mb-2.5 flex items-center gap-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
              <Code2 className="h-3.5 w-3.5 text-cyan-400" />
              Synced PySpark Execution
            </div>
            <div className="space-y-1 font-mono text-[11.5px] leading-relaxed">
              {codeLines.map((line, i) => {
                const isActive = current.activeLines?.includes(i);
                return (
                  <div
                    key={i}
                    className={`rounded-md px-2.5 py-1 transition-all duration-300 ${
                      isActive
                        ? 'bg-orange-500/20 text-orange-200 ring-1 ring-orange-400/50 font-semibold translate-x-1'
                        : 'text-slate-400/80'
                    }`}
                  >
                    <span className="mr-2.5 inline-block w-3 select-none text-[10px] opacity-45">
                      {i + 1}
                    </span>
                    <span className="break-all">{line}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Crisp Vector Visual Stage */}
        <div
          className={`stage-dots bg-[#080d19] p-4 sm:p-6 text-slate-100 ${
            codeLines && codeLines.length > 0 ? 'lg:col-span-8' : ''
          }`}
        >
          {children}
        </div>
      </div>

      {/* Crisp Teaching Caption Bar + Expandable Deep Internals Note */}
      <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-3.5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-primary)]">
              <span className="inline-block h-2 w-2 rounded-full bg-orange-500" />
              <span>{current.title}</span>
            </div>
            <p className="max-w-3xl text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
              {current.caption}
            </p>
          </div>

          {current.deepNote && (
            <button
              type="button"
              onClick={() => setShowDeepNote((v) => !v)}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-cyan-500/35 bg-cyan-500/10 px-2.5 py-1 font-mono text-[11px] font-semibold text-cyan-500 transition hover:bg-cyan-500/20"
            >
              {showDeepNote ? (
                <>
                  Hide Internals <ChevronUp className="h-3.5 w-3.5" />
                </>
              ) : (
                <>
                  Why / Internals <ChevronDown className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          )}
        </div>

        {showDeepNote && current.deepNote && (
          <div className="mt-3 rounded-xl border border-cyan-500/25 bg-cyan-500/5 px-3.5 py-2.5 text-xs leading-relaxed text-[var(--text-secondary)]">
            <strong className="text-cyan-500">Under the Hood: </strong>
            {current.deepNote}
          </div>
        )}
      </div>
    </div>
  );
};

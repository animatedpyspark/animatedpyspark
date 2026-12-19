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
  Cpu,
  PanelLeft,
  GitBranch,
  Lightbulb,
} from 'lucide-react';
import { RichInlineText } from '../RichInlineText';
import { LiveMemoryRequestFlow } from './LiveMemoryRequestFlow';
import { StepDagGraph } from './StepDagGraph';
import { useSimulatorId } from '../../context/SimulatorTelemetryContext';
import { SIMULATOR_STEP_SPECS } from '../../data/simulatorStepSpecs';
import { getSimulatorStepDag } from '../../data/stepDagSpecs';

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
  const simulatorId = useSimulatorId();
  const [showDeepNote, setShowDeepNote] = useState(false);
  const [showStepDag, setShowStepDag] = useState(false);
  const [showMemoryFlow, setShowMemoryFlow] = useState(false);
  const [showCodeSplit, setShowCodeSplit] = useState(true);

  const safeStepIdx = Math.min(step, steps.length - 1);
  const current = steps[safeStepIdx];

  const simBundle = simulatorId ? SIMULATOR_STEP_SPECS[simulatorId] : undefined;
  const telemetry =
    simBundle?.steps[Math.min(safeStepIdx, simBundle.steps.length - 1)] ||
    simBundle?.steps[0];
  const stepDag = simulatorId ? getSimulatorStepDag(simulatorId, safeStepIdx) : undefined;

  const handleClickCodeLine = (lineIdx: number) => {
    const matchIdx = steps.findIndex((s) => s.activeLines?.includes(lineIdx));
    if (matchIdx >= 0) {
      onSelectStep(matchIdx);
    }
  };

  const hasCode = Boolean(codeLines && codeLines.length > 0);
  const progressPct = Math.round(((safeStepIdx + 1) / Math.max(1, steps.length)) * 100);

  return (
    <div className="elevated-card overflow-hidden rounded-2xl border border-[var(--border-subtle)]">
      {/* Top Transport + Interactive Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 px-4 py-3">
        <div className="flex flex-wrap items-center gap-1.5">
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
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-secondary)] transition hover:border-indigo-500/40 disabled:opacity-35"
          >
            <SkipBack className="h-3.5 w-3.5" />
            <span>Prev</span>
          </button>

          <span className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono text-[11px] font-bold text-indigo-600 dark:text-indigo-300">
            Step {safeStepIdx + 1} / {steps.length}
          </span>

          <button
            type="button"
            onClick={onStepForward}
            disabled={step >= steps.length - 1}
            title="Next step"
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-secondary)] transition hover:border-indigo-500/40 disabled:opacity-35"
          >
            <span>Next</span>
            <SkipForward className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onReset}
            title="Reset"
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 text-[var(--text-secondary)] transition hover:border-indigo-500/40"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onCycleSpeed}
            className="ml-0.5 inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 font-mono text-[11px] text-[var(--text-secondary)] transition hover:border-indigo-500/40"
          >
            <Gauge className="h-3 w-3 text-indigo-500" />
            {speed}x
          </button>
        </div>

        {/* Focus Mode / Code Split / Optional Technical Overlays */}
        <div className="flex flex-wrap items-center gap-1.5">
          {hasCode && (
            <button
              type="button"
              onClick={() => setShowCodeSplit((v) => !v)}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1 font-mono text-[10.5px] font-semibold transition ${
                showCodeSplit
                  ? 'border-indigo-500/45 bg-indigo-500/12 text-indigo-700 dark:text-indigo-300'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <PanelLeft className="h-3 w-3" />
              {showCodeSplit ? 'Code Split' : '+ Code'}
            </button>
          )}

          {stepDag && (
            <button
              type="button"
              onClick={() => setShowStepDag((v) => !v)}
              title="Toggle low-level physical operator DAG graph below canvas"
              className={`inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1 font-mono text-[10.5px] font-semibold transition ${
                showStepDag
                  ? 'border-indigo-500/45 bg-indigo-500/12 text-indigo-700 dark:text-indigo-300'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:border-indigo-500/35 hover:text-[var(--text-primary)]'
              }`}
            >
              <GitBranch className="h-3 w-3" />
              {showStepDag ? 'Hide DAG' : '+ Step DAG'}
            </button>
          )}

          {telemetry && (
            <button
              type="button"
              onClick={() => setShowMemoryFlow((v) => !v)}
              title="Toggle JVM heap execution/storage allocation bars below canvas"
              className={`inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1 font-mono text-[10.5px] font-semibold transition ${
                showMemoryFlow
                  ? 'border-cyan-500/45 bg-cyan-500/12 text-cyan-700 dark:text-cyan-300'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:border-cyan-500/35 hover:text-[var(--text-primary)]'
              }`}
            >
              <Cpu className="h-3 w-3" />
              {showMemoryFlow ? 'Hide Heap' : '+ Memory Flow'}
            </button>
          )}
        </div>

        {controls && (
          <div className="flex w-full flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-2.5 lg:w-auto lg:border-t-0 lg:pt-0">
            {controls}
          </div>
        )}
      </div>

      {/* Slim Step Progress Bar */}
      <div className="h-1 w-full bg-[var(--bg-elevated)]">
        <div
          className="h-full bg-gradient-to-r from-indigo-500 to-cyan-500 transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Labeled Clickable Execution Sequence Strip */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 px-4 py-2.5">
        {steps.map((s, idx) => {
          const isCurrent = idx === safeStepIdx;
          const isPast = idx < safeStepIdx;
          const shortTitle = s.title.replace(/^Step\s+\d+:\s*/i, '').replace(/`[^`]+`/g, (m) => m.slice(1, -1));
          return (
            <React.Fragment key={idx}>
              {idx > 0 && (
                <span className="shrink-0 font-mono text-[10px] text-[var(--text-muted)] opacity-50">
                  →
                </span>
              )}
              <button
                type="button"
                onClick={() => onSelectStep(idx)}
                title={shortTitle}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-left transition ${
                  isCurrent
                    ? 'border-indigo-500 bg-indigo-600 text-white shadow-xs'
                    : isPast
                      ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-stage)] text-[var(--text-muted)] hover:border-indigo-500/40 hover:text-[var(--text-primary)]'
                }`}
              >
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded font-mono text-[9.5px] font-bold ${
                    isCurrent
                      ? 'bg-white/20 text-white'
                      : isPast
                        ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                        : 'bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                  }`}
                >
                  {isPast ? '✓' : idx + 1}
                </span>
                <span className="text-[11px] font-semibold leading-snug">
                  {shortTitle}
                </span>
              </button>
            </React.Fragment>
          );
        })}
      </div>

      {/* Main Split Theater: Clickable Code Side + Animated Visual Side */}
      <div className={`grid ${hasCode && showCodeSplit ? 'lg:grid-cols-12' : ''}`}>
        {hasCode && showCodeSplit && codeLines && (
          <div className="border-b border-slate-800/60 bg-[var(--bg-code)] p-4 lg:col-span-4 lg:border-r lg:border-b-0">
            <div className="mb-2.5 flex items-center justify-between font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <Code2 className="h-3.5 w-3.5 text-indigo-400" />
                Click Any Code Line
              </span>
              <span className="text-[9.5px] text-indigo-300">Traces Visual →</span>
            </div>
            <div className="space-y-1 overflow-x-auto font-mono text-[11.5px] leading-relaxed">
              {codeLines.map((line, i) => {
                const isActive = current.activeLines?.includes(i);
                const mappedStep = steps.findIndex((s) => s.activeLines?.includes(i));
                const clickable = mappedStep >= 0;
                return (
                  <button
                    key={i}
                    type="button"
                    disabled={!clickable}
                    onClick={() => handleClickCodeLine(i)}
                    title={clickable ? `Jump to Step ${mappedStep + 1}` : undefined}
                    className={`flex w-full items-start rounded-md px-2.5 py-1.5 text-left transition-all duration-200 ${
                      isActive
                        ? 'bg-indigo-500/25 text-indigo-100 ring-1 ring-indigo-400/60 font-semibold translate-x-0.5'
                        : clickable
                          ? 'text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer'
                          : 'text-slate-500 cursor-default'
                    }`}
                  >
                    <span className="mr-2.5 inline-block w-3 shrink-0 select-none text-[10px] opacity-45">
                      {i + 1}
                    </span>
                    <span className="whitespace-pre flex-1">{line}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Theme-Adaptive Visual Stage */}
        <div
          className={`stage-dots bg-[var(--bg-stage)] p-4 sm:p-6 text-[var(--text-primary)] ${
            hasCode && showCodeSplit ? 'lg:col-span-8' : ''
          }`}
        >
          {children}
        </div>
      </div>

      {/* Crystal-Clear Active Step Explanation (Placed immediately below visual stage for instant comprehension!) */}
      <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-indigo-500/12 px-2 py-0.5 font-mono text-[11px] font-bold text-indigo-700 dark:text-indigo-300">
                STEP {safeStepIdx + 1}/{steps.length}
              </span>
              <span>
                <RichInlineText text={current.title} />
              </span>
            </div>
            <p className="max-w-4xl text-sm leading-relaxed text-[var(--text-secondary)]">
              <RichInlineText text={current.caption} />
            </p>
          </div>

          {current.deepNote && (
            <button
              type="button"
              onClick={() => setShowDeepNote((v) => !v)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-indigo-500/30 bg-indigo-50 px-3 py-1.5 font-mono text-[11px] font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:bg-indigo-500/15 dark:text-indigo-300"
            >
              <Lightbulb className="h-3.5 w-3.5" />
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
          <div className="mt-3 rounded-xl border border-indigo-500/25 bg-indigo-50/75 px-4 py-3 text-[13px] leading-relaxed text-[var(--text-secondary)] dark:bg-indigo-500/10">
            <strong className="text-indigo-700 dark:text-indigo-300">Under the Hood: </strong>
            <RichInlineText text={current.deepNote} />
          </div>
        )}
      </div>

      {/* Live Per-Step Spark Execution DAG + Driver Request & Memory Telemetry */}
      {(showStepDag && stepDag) || (showMemoryFlow && telemetry) ? (
        <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-stage)]/65 p-3 sm:p-4 space-y-3">
          {showStepDag && stepDag && <StepDagGraph spec={stepDag} />}
          {showMemoryFlow && telemetry && (
            <LiveMemoryRequestFlow
              stepLabel={`Step ${safeStepIdx + 1}/${steps.length}`}
              stageTag={telemetry.stageTag}
              requestSummary={telemetry.requestSummary}
              memory={telemetry.memory}
              compact
            />
          )}
        </div>
      ) : null}
    </div>
  );
};

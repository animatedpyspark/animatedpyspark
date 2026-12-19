import React, { useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  SkipBack,
  SkipForward,
  Gauge,
  Code2,
  Cpu,
  GitBranch,
} from 'lucide-react';
import { RichInlineText } from './RichInlineText';
import { LiveMemoryRequestFlow } from './visuals/LiveMemoryRequestFlow';
import { StepDagGraph } from './visuals/StepDagGraph';
import { useSimulatorId } from '../context/SimulatorTelemetryContext';
import { SIMULATOR_STEP_SPECS } from '../data/simulatorStepSpecs';
import { getSimulatorStepDag } from '../data/stepDagSpecs';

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
  const simulatorId = useSimulatorId();
  const [showStepDag, setShowStepDag] = useState(true);
  const [showMemoryFlow, setShowMemoryFlow] = useState(true);
  const [showCodeSplit, setShowCodeSplit] = useState(true);

  const simBundle = simulatorId ? SIMULATOR_STEP_SPECS[simulatorId] : undefined;
  const telemetry =
    simBundle?.steps[Math.min(step, (simBundle?.steps.length ?? 1) - 1)] ||
    simBundle?.steps[0];
  const codeLines = simBundle?.codeLines;
  const stepDag = simulatorId ? getSimulatorStepDag(simulatorId, step) : undefined;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 px-3.5 py-2.5">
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
            className="ml-0.5 inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 font-mono text-[11px] font-medium text-[var(--text-secondary)] transition hover:border-indigo-500/40"
          >
            <Gauge className="h-3 w-3 text-indigo-500" />
            {speed}x
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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

          {codeLines && codeLines.length > 0 && (
            <button
              type="button"
              onClick={() => setShowCodeSplit((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 font-mono text-[10.5px] font-semibold transition ${
                showCodeSplit
                  ? 'border-indigo-500/45 bg-indigo-500/12 text-indigo-700 dark:text-indigo-300'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
              }`}
            >
              <Code2 className="h-3 w-3" />
              Code
            </button>
          )}

          {stepDag && (
            <button
              type="button"
              onClick={() => setShowStepDag((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 font-mono text-[10.5px] font-semibold transition ${
                showStepDag
                  ? 'border-indigo-500/45 bg-indigo-500/12 text-indigo-700 dark:text-indigo-300'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
              }`}
            >
              <GitBranch className="h-3 w-3" />
              Step DAG
            </button>
          )}

          {telemetry && (
            <button
              type="button"
              onClick={() => setShowMemoryFlow((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 font-mono text-[10.5px] font-semibold transition ${
                showMemoryFlow
                  ? 'border-cyan-500/45 bg-cyan-500/12 text-cyan-700 dark:text-cyan-300'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
              }`}
            >
              <Cpu className="h-3 w-3" />
              Memory Flow
            </button>
          )}
        </div>

        {extraControls && (
          <div className="flex w-full flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-2 lg:w-auto lg:border-t-0 lg:pt-0">
            {extraControls}
          </div>
        )}
      </div>

      {/* Synced Code Snippet + Step Narrative */}
      <div className={`grid gap-3 ${codeLines && showCodeSplit ? 'lg:grid-cols-12' : ''}`}>
        {codeLines && showCodeSplit && (
          <div className="min-w-0 overflow-x-auto rounded-xl border border-slate-800 bg-[var(--bg-code)] p-3 lg:col-span-5">
            <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              <Code2 className="h-3 w-3 text-indigo-400" />
              Synced PySpark Code
            </div>
            <div className="space-y-1 font-mono text-[11px] leading-relaxed">
              {codeLines.map((line, i) => {
                const isActive = telemetry?.activeLine === i;
                return (
                  <div
                    key={i}
                    className={`rounded px-2 py-1 transition ${
                      isActive
                        ? 'bg-indigo-500/25 text-indigo-100 ring-1 ring-indigo-400/50 font-semibold'
                        : 'text-slate-400'
                    }`}
                  >
                    <span className="mr-2 text-[10px] opacity-45">{i + 1}</span>
                    <span className="whitespace-pre">{line}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div
          className={`rounded-xl border border-indigo-500/20 bg-indigo-50/70 px-4 py-3 dark:bg-indigo-500/10 ${
            codeLines && showCodeSplit ? 'lg:col-span-7' : ''
          }`}
        >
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

      {/* Live Per-Step Spark Execution DAG + Driver Request & Memory Telemetry */}
      {showStepDag && stepDag && <StepDagGraph spec={stepDag} />}
      {showMemoryFlow && telemetry && (
        <LiveMemoryRequestFlow
          stepLabel={`Step ${step + 1}/${totalSteps}`}
          stageTag={telemetry.stageTag}
          requestSummary={telemetry.requestSummary}
          memory={telemetry.memory}
          compact
        />
      )}
    </div>
  );
};

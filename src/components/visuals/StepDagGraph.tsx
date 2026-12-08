import React from 'react';
import { GitBranch, ArrowRight } from 'lucide-react';
import { RichInlineText } from '../RichInlineText';

export type DagOperatorKind =
  | 'scan'
  | 'narrow'
  | 'codegen'
  | 'shuffle'
  | 'broadcast'
  | 'python'
  | 'sink';

export type DagStageState = 'lazy' | 'active' | 'done' | 'skipped' | 'warning';

export interface DagOperatorNode {
  label: string;
  sub?: string;
  kind: DagOperatorKind;
  active?: boolean;
}

export interface DagStageNode {
  id: string;
  title: string;
  state: DagStageState;
  operators: DagOperatorNode[];
}

export interface StepDagSpec {
  modeBadge: string;
  caption: string;
  sideBranch?: {
    title: string;
    state: DagStageState;
    nodes: DagOperatorNode[];
  };
  stages: DagStageNode[];
}

const OP_STYLES: Record<DagOperatorKind, string> = {
  scan: 'border-amber-500/45 bg-amber-500/10 text-amber-800 dark:text-amber-200',
  narrow: 'border-sky-500/45 bg-sky-500/10 text-sky-800 dark:text-sky-200',
  codegen: 'border-blue-600/60 bg-blue-600/12 text-blue-900 dark:text-blue-100 ring-1 ring-blue-500/30',
  shuffle: 'border-violet-500/55 bg-violet-500/15 text-violet-800 dark:text-violet-200',
  broadcast: 'border-emerald-500/50 bg-emerald-500/12 text-emerald-800 dark:text-emerald-200',
  python: 'border-orange-500/55 bg-orange-500/14 text-orange-800 dark:text-orange-200',
  sink: 'border-emerald-600/55 bg-emerald-600/14 text-emerald-900 dark:text-emerald-100',
};

const STAGE_FRAME: Record<DagStageState, string> = {
  lazy: 'border-dashed border-slate-400/50 bg-[var(--bg-surface)]/65 opacity-85',
  active: 'border-2 border-indigo-500 bg-[var(--bg-surface)] shadow-sm ring-2 ring-indigo-500/20',
  done: 'border border-emerald-500/50 bg-emerald-500/5',
  skipped: 'border-2 border-dashed border-amber-500/55 bg-amber-500/8',
  warning: 'border-2 border-rose-500/65 bg-rose-500/10 ring-2 ring-rose-500/20',
};

const STAGE_PILL: Record<DagStageState, string> = {
  lazy: 'bg-slate-500/15 text-[var(--text-muted)]',
  active: 'bg-indigo-600 text-white',
  done: 'bg-emerald-600 text-white',
  skipped: 'bg-amber-500 text-white',
  warning: 'bg-rose-600 text-white',
};

const STAGE_STATE_LABEL: Record<DagStageState, string> = {
  lazy: 'LAZY PLAN',
  active: 'EXECUTING',
  done: 'COMPLETED',
  skipped: 'SKIPPED (REUSED)',
  warning: 'BOTTLENECK',
};

const OperatorBox: React.FC<{ op: DagOperatorNode; stageActive: boolean }> = ({
  op,
  stageActive,
}) => (
  <div
    className={`relative rounded-lg border px-2.5 py-1.5 font-mono text-[10.5px] transition-all duration-300 ${
      OP_STYLES[op.kind]
    } ${
      op.active
        ? 'ring-2 ring-indigo-500 dark:ring-cyan-400 scale-[1.03] shadow-xs font-bold'
        : stageActive
          ? 'opacity-95'
          : 'opacity-80'
    }`}
  >
    <div className="flex items-center gap-1.5">
      {op.active && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500 animate-ping" />}
      <span className="whitespace-nowrap">{op.label}</span>
    </div>
    {op.sub && (
      <div className="mt-0.5 text-[9px] opacity-80 whitespace-nowrap">{op.sub}</div>
    )}
  </div>
);

/** Animated Spark DAG Diagram showing Stage boxes, Narrow Operators, Wide Shuffle Cuts & Side Broadcasts */
export const StepDagGraph: React.FC<{ spec: StepDagSpec }> = ({ spec }) => {
  return (
    <div className="overflow-hidden rounded-2xl border border-indigo-500/30 bg-[var(--bg-stage)] stage-dots">
      {/* Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 px-4 py-2">
        <div className="flex items-center gap-2 font-mono text-[11px]">
          <GitBranch className="h-3.5 w-3.5 text-indigo-500" />
          <span className="font-bold text-[var(--text-primary)]">Spark Execution DAG (This Step)</span>
          <span className="rounded bg-indigo-500/15 px-2 py-0.5 text-[9.5px] font-bold text-indigo-700 dark:text-indigo-300">
            {spec.modeBadge}
          </span>
        </div>
        <div className="flex items-center gap-2 font-mono text-[9.5px] text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-xs bg-amber-500" /> Scan
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-xs bg-blue-600" /> Codegen *(N)
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-xs bg-violet-500" /> Shuffle Cut
          </span>
        </div>
      </div>

      <div className="p-3.5 space-y-2.5">
        {/* Optional Parallel Side Branch (e.g., Broadcast Lookup Table feeding Stage 1/2 Join) */}
        {spec.sideBranch && (
          <div
            className={`rounded-xl border p-2.5 space-y-1.5 ${STAGE_FRAME[spec.sideBranch.state]}`}
          >
            <div className="flex items-center justify-between font-mono text-[10px]">
              <span className="font-bold text-emerald-700 dark:text-emerald-300">
                {spec.sideBranch.title}
              </span>
              <span
                className={`rounded px-1.5 py-[1px] text-[9px] font-bold ${STAGE_PILL[spec.sideBranch.state]}`}
              >
                {STAGE_STATE_LABEL[spec.sideBranch.state]}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {spec.sideBranch.nodes.map((op, i) => (
                <React.Fragment key={op.label + i}>
                  <OperatorBox op={op} stageActive={spec.sideBranch!.state === 'active'} />
                  {i < spec.sideBranch!.nodes.length - 1 && (
                    <ArrowRight className="h-3 w-3 text-emerald-500 shrink-0" />
                  )}
                </React.Fragment>
              ))}
              <span className="ml-auto font-mono text-[9.5px] font-semibold text-emerald-600 dark:text-emerald-300">
                ↳ broadcasts hash table into Downstream Join Stage
              </span>
            </div>
          </div>
        )}

        {/* Stage Sequence Left-to-Right (or Stacked on small screens) Connected by Shuffle Cuts */}
        <div className="flex flex-col xl:flex-row xl:items-stretch gap-2">
          {spec.stages.map((st, sIdx) => {
            const stageActive = st.state === 'active' || st.state === 'warning';
            return (
              <React.Fragment key={st.id + st.title}>
                <div
                  className={`flex-1 rounded-xl p-2.5 space-y-2 transition-all duration-300 ${STAGE_FRAME[st.state]}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-1 font-mono text-[10px]">
                    <span className="font-bold text-[var(--text-primary)]">{st.title}</span>
                    <span
                      className={`rounded px-1.5 py-[1px] text-[9px] font-bold ${STAGE_PILL[st.state]}`}
                    >
                      {STAGE_STATE_LABEL[st.state]}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {st.operators.map((op, oIdx) => (
                      <React.Fragment key={op.label + oIdx}>
                        <OperatorBox op={op} stageActive={stageActive} />
                        {oIdx < st.operators.length - 1 && (
                          <svg
                            viewBox="0 0 22 12"
                            className="h-3 w-5 shrink-0"
                            aria-hidden="true"
                          >
                            <line
                              x1="1"
                              y1="6"
                              x2="16"
                              y2="6"
                              stroke={stageActive ? '#6366f1' : '#94a3b8'}
                              strokeWidth="1.8"
                              className={stageActive ? 'animate-flow' : ''}
                            />
                            <polygon
                              points="15,3 21,6 15,9"
                              fill={stageActive ? '#6366f1' : '#94a3b8'}
                            />
                          </svg>
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                </div>

                {/* Shuffle Boundary Cut Connector Between Stages */}
                {sIdx < spec.stages.length - 1 && (
                  <div className="flex xl:flex-col items-center justify-center gap-1 px-1 py-0.5 shrink-0">
                    <div className="h-px w-8 xl:h-7 xl:w-px border-t-2 xl:border-t-0 xl:border-l-2 border-dashed border-violet-500/60" />
                    <span className="rounded-full border border-violet-500/45 bg-violet-500/12 px-2 py-0.5 font-mono text-[8.5px] font-bold text-violet-700 dark:text-violet-300 whitespace-nowrap">
                      SHUFFLE CUT
                    </span>
                    <div className="h-px w-8 xl:h-7 xl:w-px border-t-2 xl:border-t-0 xl:border-l-2 border-dashed border-violet-500/60" />
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>

        {/* Step DAG Takeaway Note */}
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-[11.5px] leading-snug text-[var(--text-secondary)]">
          <strong className="font-semibold text-indigo-700 dark:text-indigo-300">
            DAG Topology:{' '}
          </strong>
          <RichInlineText text={spec.caption} />
        </div>
      </div>
    </div>
  );
};

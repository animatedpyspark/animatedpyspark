import React, { useState, useEffect } from 'react';
import { Play, Pause, ArrowRight, Sparkles } from 'lucide-react';
import { InlineAnimSpec } from '../../types/curriculum';
import { RichInlineText } from '../RichInlineText';

const ACCENT_STYLES: Record<string, string> = {
  indigo: 'border-indigo-500/50 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300',
  emerald: 'border-emerald-500/50 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  amber: 'border-amber-500/50 bg-amber-500/10 text-amber-700 dark:text-amber-300',
  rose: 'border-rose-500/50 bg-rose-500/10 text-rose-700 dark:text-rose-300',
  cyan: 'border-cyan-500/50 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300',
};

const ROW_STATUS_BADGE: Record<string, string> = {
  keep: 'border-emerald-500/35 bg-emerald-500/8 text-emerald-700 dark:text-emerald-300',
  transform: 'border-indigo-500/35 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300',
  drop: 'border-rose-500/35 bg-rose-500/8 text-rose-600 dark:text-rose-300 line-through opacity-75',
  skew: 'border-amber-500/45 bg-amber-500/12 text-amber-700 dark:text-amber-300',
};

export const InlineVisualBlock: React.FC<{ spec: InlineAnimSpec }> = ({ spec }) => {
  const count = spec.kind === 'pipeline' ? spec.steps.length : spec.rows.length;
  const [activeIdx, setActiveIdx] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (!playing || count <= 1) return;
    const id = window.setInterval(() => {
      setActiveIdx((i) => (i + 1) % count);
    }, 2000);
    return () => window.clearInterval(id);
  }, [playing, count]);

  if (spec.kind === 'pipeline') {
    const current = spec.steps[activeIdx] || spec.steps[0];
    return (
      <div className="my-5 overflow-hidden rounded-2xl border border-indigo-500/25 bg-[var(--bg-stage)] stage-dots">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 px-4 py-2.5">
          <div className="flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
            <span className="text-xs font-bold text-[var(--text-primary)]">
              <RichInlineText text={spec.title} />
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden sm:inline font-mono text-[10px] text-[var(--text-muted)]">
              {spec.subtitle}
            </span>
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 font-mono text-[10px] font-semibold text-[var(--text-secondary)] hover:border-indigo-500/40"
            >
              {playing ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
              {playing ? 'Pause' : 'Play'}
            </button>
          </div>
        </div>

        {/* Connected Animated Nodes */}
        <div className="p-4 space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-stretch gap-2">
            {spec.steps.map((st, idx) => {
              const isActive = idx === activeIdx;
              const accentClass = ACCENT_STYLES[st.accent || 'indigo'];
              return (
                <React.Fragment key={st.label}>
                  <button
                    type="button"
                    onClick={() => {
                      setPlaying(false);
                      setActiveIdx(idx);
                    }}
                    className={`flex-1 rounded-xl border p-3 text-left transition-all duration-300 ${
                      isActive
                        ? `-translate-y-0.5 shadow-md ring-2 ring-indigo-500/35 ${accentClass}`
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-indigo-500/30'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                      <span className="font-bold uppercase tracking-wider opacity-75">
                        Step {idx + 1}
                      </span>
                      {st.metric && (
                        <span className="rounded bg-black/5 px-1.5 py-0.5 text-[9.5px] font-semibold dark:bg-white/10">
                          {st.metric}
                        </span>
                      )}
                    </div>
                    <div className="mt-1 text-xs font-bold text-[var(--text-primary)]">
                      <RichInlineText text={st.label} />
                    </div>
                  </button>

                  {idx < spec.steps.length - 1 && (
                    <div className="flex items-center justify-center">
                      <svg
                        viewBox="0 0 36 16"
                        className="hidden h-4 w-7 lg:block"
                        aria-hidden="true"
                      >
                        <line
                          x1="2"
                          y1="8"
                          x2="28"
                          y2="8"
                          stroke="#6366f1"
                          strokeWidth="2"
                          className="animate-flow"
                        />
                        <polygon points="26,4 34,8 26,12" fill="#6366f1" />
                      </svg>
                      <ArrowRight className="h-3.5 w-3.5 rotate-90 text-indigo-500 lg:hidden" />
                    </div>
                  )}
                </React.Fragment>
              );
            })}
          </div>

          {current && (
            <div className="rounded-xl border border-indigo-500/20 bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--text-secondary)]">
              <strong className="font-semibold text-indigo-600 dark:text-indigo-300">
                <RichInlineText text={current.label} />:{' '}
              </strong>
              <RichInlineText text={current.detail} />
            </div>
          )}
        </div>
      </div>
    );
  }

  // kind === 'data-transform'
  const currentRow = spec.rows[activeIdx] || spec.rows[0];
  return (
    <div className="my-5 overflow-hidden rounded-2xl border border-indigo-500/25 bg-[var(--bg-stage)] stage-dots">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
          <span className="text-xs font-bold text-[var(--text-primary)]">
            <RichInlineText text={spec.title} />
          </span>
        </div>

        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-1 font-mono text-[10px] font-semibold text-[var(--text-secondary)] hover:border-indigo-500/40"
        >
          {playing ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
          {playing ? 'Pause Trace' : 'Animate Rows'}
        </button>
      </div>

      <div className="p-4 space-y-3 font-mono text-[11px]">
        <div className="grid gap-3 lg:grid-cols-11 lg:items-center">
          {/* Input Rows */}
          <div className="lg:col-span-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5 space-y-1.5">
            <div className="text-[10px] font-bold uppercase text-[var(--text-muted)]">
              Input ({spec.inputCols.join(' · ')})
            </div>
            {spec.rows.map((r, idx) => {
              const isCur = idx === activeIdx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setPlaying(false);
                    setActiveIdx(idx);
                  }}
                  className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-1.5 text-left transition ${
                    isCur
                      ? 'border-indigo-500 bg-indigo-500/12 font-semibold ring-1 ring-indigo-500/30'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-stage)] text-[var(--text-secondary)]'
                  }`}
                >
                  <span>({r.input.join(', ')})</span>
                  {isCur && <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 animate-ping" />}
                </button>
              );
            })}
          </div>

          {/* Operation Gate */}
          <div className="lg:col-span-3 flex flex-col items-center justify-center gap-1.5 py-1">
            <div className="rounded-xl border border-indigo-500/40 bg-indigo-50 px-3 py-1.5 text-center font-bold text-indigo-700 shadow-xs dark:bg-indigo-500/15 dark:text-indigo-200">
              {spec.operationTag}
            </div>
            <svg viewBox="0 0 110 20" className="hidden h-4 w-24 lg:block" aria-hidden="true">
              <line
                x1="4"
                y1="10"
                x2="98"
                y2="10"
                stroke="#6366f1"
                strokeWidth="2"
                className="animate-flow"
              />
              <polygon points="94,5 104,10 94,15" fill="#6366f1" />
            </svg>
          </div>

          {/* Output Rows */}
          <div className="lg:col-span-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5 space-y-1.5">
            <div className="text-[10px] font-bold uppercase text-[var(--text-muted)]">
              Output ({spec.outputCols.join(' · ')})
            </div>
            {spec.rows.map((r, idx) => {
              const isCur = idx === activeIdx;
              const style = ROW_STATUS_BADGE[r.status] || ROW_STATUS_BADGE.keep;
              return (
                <div
                  key={idx}
                  className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 transition ${style} ${
                    isCur ? 'scale-[1.01] ring-2 ring-indigo-500/35' : ''
                  }`}
                >
                  <span>
                    {r.output ? `(${r.output.join(', ')})` : 'Filtered / Dropped'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {currentRow?.note && (
          <div className="rounded-xl border border-indigo-500/20 bg-[var(--bg-surface)] px-3 py-2 font-sans text-xs text-[var(--text-secondary)]">
            <strong className="text-indigo-600 dark:text-indigo-300">Row Trace: </strong>
            <RichInlineText text={currentRow.note} />
          </div>
        )}
      </div>
    </div>
  );
};

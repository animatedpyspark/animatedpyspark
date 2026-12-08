import React, { useState } from 'react';
import { Database, ShieldAlert, CheckCircle2, Layers } from 'lucide-react';
import { SimulatorControls } from '../SimulatorControls';
import { useStepAnimation } from '../../hooks/useStepAnimation';

const STEPS = [
  {
    title: '1. Parallel JDBC Partitioning (`lowerBound`..`upperBound` + `numPartitions`)',
    narrative:
      'Without `partitionColumn`, Spark opens ONE single JDBC connection and pulls 100M rows sequentially! Adding bounds splits the table into 4 disjoint SQL WHERE ranges running concurrently.',
  },
  {
    title: '2. Handling Corrupt Rows (`PERMISSIVE` + `_corrupt_record` vs `FAILFAST`)',
    narrative:
      'Dirty CSV/JSON rows happen in real lakes. `PERMISSIVE` routes malformed records into `_corrupt_record` for a dead-letter quarantine table while clean rows continue.',
  },
  {
    title: '3. Aligning Drifted Schemas (`unionByName` + `allowMissingColumns=True`)',
    narrative:
      'Positional `.union()` silently scrambles misaligned columns! `unionByName(..., allowMissingColumns=True)` matches column names safely and fills absent fields with NULL.',
  },
];

export const DataIngestionSim: React.FC = () => {
  const anim = useStepAnimation(STEPS.length, 2400);
  const [parallelJdbc, setParallelJdbc] = useState(true);
  const [readMode, setReadMode] = useState<'PERMISSIVE' | 'FAILFAST'>('PERMISSIVE');

  const jdbcPartitions = parallelJdbc
    ? [
        { id: 'Part 0', clause: 'id IS NULL OR id < 25000', rows: '250k rows' },
        { id: 'Part 1', clause: 'id >= 25000 AND id < 50000', rows: '250k rows' },
        { id: 'Part 2', clause: 'id >= 50000 AND id < 75000', rows: '250k rows' },
        { id: 'Part 3', clause: 'id >= 75000', rows: '250k rows' },
      ]
    : [{ id: 'Part 0 (ONLY)', clause: 'SELECT * FROM orders (1 connection!)', rows: '1,000k rows' }];

  return (
    <div className="space-y-4">
      <SimulatorControls
        isPlaying={anim.isPlaying}
        onTogglePlay={anim.togglePlay}
        onStepBack={anim.stepBack}
        onStepForward={anim.stepForward}
        onReset={anim.reset}
        step={anim.step}
        totalSteps={STEPS.length}
        stepTitle={STEPS[anim.step].title}
        stepNarrative={STEPS[anim.step].narrative}
        speed={anim.speed}
        onCycleSpeed={anim.cycleSpeed}
        extraControls={
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setParallelJdbc((v) => !v)}
              className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold transition ${
                parallelJdbc
                  ? 'border-emerald-500/45 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                  : 'border-rose-500/45 bg-rose-500/12 text-rose-700 dark:text-rose-300'
              }`}
            >
              JDBC: {parallelJdbc ? '4 Parallel Bounds' : '1 Single Connection'}
            </button>
            <button
              type="button"
              onClick={() =>
                setReadMode((m) => (m === 'PERMISSIVE' ? 'FAILFAST' : 'PERMISSIVE'))
              }
              className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold transition ${
                readMode === 'PERMISSIVE'
                  ? 'border-indigo-500/45 bg-indigo-500/12 text-indigo-700 dark:text-indigo-300'
                  : 'border-amber-500/45 bg-amber-500/12 text-amber-700 dark:text-amber-300'
              }`}
            >
              CSV mode: {readMode}
            </button>
          </div>
        }
      />

      <div className="stage-dots rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-4 sm:p-5">
        <div className="grid gap-4 lg:grid-cols-3">
          {/* Panel 1: JDBC Bounds */}
          <div
            className={`rounded-xl border p-4 transition ${
              anim.step === 0
                ? 'border-indigo-500/50 bg-[var(--bg-node)] shadow-sm'
                : 'border-[var(--border-subtle)] bg-[var(--bg-node)]/80 opacity-85'
            }`}
          >
            <div className="flex items-center justify-between font-mono text-xs font-bold text-indigo-600 dark:text-indigo-300">
              <span className="flex items-center gap-1.5">
                <Database className="h-4 w-4" /> JDBC Reader Slices
              </span>
              <span className="rounded bg-[var(--bg-stage)] px-2 py-0.5 text-[10px]">
                {parallelJdbc ? '4 Tasks' : '1 Task'}
              </span>
            </div>
            <div className="mt-3 space-y-2 font-mono text-[10.5px]">
              {jdbcPartitions.map((p) => (
                <div
                  key={p.id}
                  className={`rounded-lg border px-2.5 py-2 ${
                    parallelJdbc
                      ? 'border-emerald-500/35 bg-emerald-500/8 text-[var(--text-primary)]'
                      : 'border-rose-500/45 bg-rose-500/10 text-rose-700 dark:text-rose-200'
                  }`}
                >
                  <div className="flex justify-between font-bold">
                    <span>{p.id}</span>
                    <span>{p.rows}</span>
                  </div>
                  <div className="mt-0.5 truncate text-[10px] text-[var(--text-muted)]">
                    WHERE {p.clause}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Panel 2: CSV Bad Record Quarantine */}
          <div
            className={`rounded-xl border p-4 transition ${
              anim.step === 1
                ? 'border-amber-500/50 bg-[var(--bg-node)] shadow-sm'
                : 'border-[var(--border-subtle)] bg-[var(--bg-node)]/80 opacity-85'
            }`}
          >
            <div className="flex items-center justify-between font-mono text-xs font-bold text-amber-600 dark:text-amber-300">
              <span className="flex items-center gap-1.5">
                <ShieldAlert className="h-4 w-4" /> CSV Malformed Routing
              </span>
              <span className="rounded bg-[var(--bg-stage)] px-2 py-0.5 text-[10px]">
                {readMode}
              </span>
            </div>
            <div className="mt-3 space-y-2 font-mono text-[10.5px]">
              <div className="rounded-lg border border-emerald-500/35 bg-emerald-500/8 p-2">
                <div className="font-bold text-emerald-700 dark:text-emerald-300">
                  Row 1: 101, "Maya", 4500
                </div>
                <div className="text-[10px] text-[var(--text-muted)]">
                  Parsed cleanly → Silver Table
                </div>
              </div>
              <div
                className={`rounded-lg border p-2 ${
                  readMode === 'PERMISSIVE'
                    ? 'border-amber-500/45 bg-amber-500/10 text-amber-800 dark:text-amber-200'
                    : 'border-rose-500/50 bg-rose-500/15 text-rose-700 dark:text-rose-200'
                }`}
              >
                <div className="font-bold">Row 2: "BAD_LINE_CORRUPT_TEXT"</div>
                <div className="mt-0.5 text-[10px]">
                  {readMode === 'PERMISSIVE'
                    ? 'Captured in _corrupt_record → Quarantine Sink (Job stays alive!)'
                    : 'FAILFAST throws SparkException & aborts entire pipeline immediately!'}
                </div>
              </div>
            </div>
          </div>

          {/* Panel 3: Union vs UnionByName */}
          <div
            className={`rounded-xl border p-4 transition ${
              anim.step === 2
                ? 'border-cyan-500/50 bg-[var(--bg-node)] shadow-sm'
                : 'border-[var(--border-subtle)] bg-[var(--bg-node)]/80 opacity-85'
            }`}
          >
            <div className="flex items-center justify-between font-mono text-xs font-bold text-cyan-600 dark:text-cyan-300">
              <span className="flex items-center gap-1.5">
                <Layers className="h-4 w-4" /> unionByName Align
              </span>
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            </div>
            <div className="mt-3 space-y-2 font-mono text-[10.5px]">
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-2">
                <div className="text-[10px] text-[var(--text-muted)]">Batch A columns:</div>
                <div className="font-semibold text-[var(--text-primary)]">
                  [id, dept, gender]
                </div>
              </div>
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-2">
                <div className="text-[10px] text-[var(--text-muted)]">Batch B (reordered + extra):</div>
                <div className="font-semibold text-[var(--text-primary)]">
                  [dept, id, salary]
                </div>
              </div>
              <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-2 text-emerald-800 dark:text-emerald-200">
                <div className="font-bold">Output (<code>allowMissingColumns=True</code>):</div>
                <div className="mt-0.5">[id, dept, gender, salary (NULL/val)]</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

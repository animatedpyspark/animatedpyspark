import React, { useState } from 'react';
import { Cloud, Cpu, Layers, Sliders } from 'lucide-react';
import { SimulatorControls } from '../SimulatorControls';
import { useStepAnimation } from '../../hooks/useStepAnimation';

const STEPS = [
  {
    title: '1. Control Plane vs Data Plane + Read Split Math (`T = Size ÷ Split`)',
    narrative:
      'Control Plane (notebooks, jobs, auth) sends execution DAG to Data Plane clusters inside your cloud VPC. `1 TB` at `256 MB` splits creates `~3,906` parallel tasks.',
  },
  {
    title: '2. Executor Waves (`R = T ÷ (E × C)`) & Memory Budget',
    narrative:
      'With `100` executors × `5` cores (`500` total slots), `3,906` tasks complete in `~8` waves. Reserve `~10–25%` `memoryOverhead` for off-heap, shuffle & Python workers.',
  },
  {
    title: '3. Delta OPTIMIZE + Z-ORDER & Unity Catalog Governance',
    narrative:
      'Compact thousands of small files into `~1 GB` Delta files (`OPTIMIZE ... ZORDER BY`) while Unity Catalog enforces `catalog.schema.table` RBAC & lineage.',
  },
];

export const ClusterSizing1TbSim: React.FC = () => {
  const anim = useStepAnimation(STEPS.length, 2600);
  const [dataGb, setDataGb] = useState(1000);
  const [splitMb, setSplitMb] = useState<128 | 256>(256);
  const [executors, setExecutors] = useState(100);
  const [coresPerExec, setCoresPerExec] = useState(5);

  const totalTasks = Math.ceil((dataGb * 1024) / splitMb);
  const totalCores = executors * coresPerExec;
  const waves = Math.max(1, Math.ceil(totalTasks / totalCores));
  const recShuffle = Math.max(totalCores * 2, Math.min(4000, Math.ceil((dataGb * 1024) / 200)));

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
          <button
            type="button"
            onClick={() => setSplitMb((s) => (s === 256 ? 128 : 256))}
            className="rounded-lg border border-indigo-500/45 bg-indigo-500/12 px-2.5 py-1 font-mono text-[11px] font-semibold text-indigo-700 dark:text-indigo-300"
          >
            maxPartitionBytes: {splitMb} MB
          </button>
        }
      />

      <div className="stage-dots rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-4 sm:p-5 space-y-4">
        {/* Interactive 1 TB Sizing Sliders */}
        <div className="grid gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-node)] p-4 md:grid-cols-3">
          <label className="space-y-1 text-xs">
            <div className="flex justify-between font-mono">
              <span className="flex items-center gap-1 text-[var(--text-secondary)]">
                <Sliders className="h-3 w-3" /> Input Volume
              </span>
              <strong className="text-indigo-600 dark:text-indigo-400">{dataGb} GB</strong>
            </div>
            <input
              type="range"
              min={100}
              max={5000}
              step={100}
              value={dataGb}
              onChange={(e) => setDataGb(Number(e.target.value))}
              className="w-full accent-indigo-600"
            />
          </label>

          <label className="space-y-1 text-xs">
            <div className="flex justify-between font-mono">
              <span className="text-[var(--text-secondary)]">Executors (E)</span>
              <strong className="text-emerald-600 dark:text-emerald-400">{executors}</strong>
            </div>
            <input
              type="range"
              min={10}
              max={250}
              step={10}
              value={executors}
              onChange={(e) => setExecutors(Number(e.target.value))}
              className="w-full accent-emerald-600"
            />
          </label>

          <label className="space-y-1 text-xs">
            <div className="flex justify-between font-mono">
              <span className="text-[var(--text-secondary)]">Cores / Exec (C)</span>
              <strong className="text-orange-500">{coresPerExec} cores</strong>
            </div>
            <input
              type="range"
              min={2}
              max={8}
              step={1}
              value={coresPerExec}
              onChange={(e) => setCoresPerExec(Number(e.target.value))}
              className="w-full accent-orange-500"
            />
          </label>
        </div>

        {/* Live Formulas Readout */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 font-mono text-xs">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-node)] p-3.5">
            <div className="text-[10px] uppercase text-[var(--text-muted)]">Input Tasks (T)</div>
            <div className="mt-1 text-lg font-extrabold text-indigo-600 dark:text-indigo-300">
              ~{totalTasks.toLocaleString()}
            </div>
            <div className="text-[10px] text-[var(--text-muted)]">
              {dataGb} GB ÷ {splitMb} MB split
            </div>
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-node)] p-3.5">
            <div className="text-[10px] uppercase text-[var(--text-muted)]">Total Slots (E × C)</div>
            <div className="mt-1 text-lg font-extrabold text-emerald-600 dark:text-emerald-300">
              {totalCores} cores
            </div>
            <div className="text-[10px] text-[var(--text-muted)]">
              {executors} execs × {coresPerExec} cores
            </div>
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-node)] p-3.5">
            <div className="text-[10px] uppercase text-[var(--text-muted)]">Execution Waves (R)</div>
            <div className="mt-1 text-lg font-extrabold text-orange-500">
              ~{waves} waves
            </div>
            <div className="text-[10px] text-[var(--text-muted)]">
              T ÷ (E × C) concurrent rounds
            </div>
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-node)] p-3.5">
            <div className="text-[10px] uppercase text-[var(--text-muted)]">AQE Shuffle Baseline</div>
            <div className="mt-1 text-lg font-extrabold text-violet-600 dark:text-violet-300">
              {recShuffle}
            </div>
            <div className="text-[10px] text-[var(--text-muted)]">
              ~1–2× cores, auto-coalesced
            </div>
          </div>
        </div>

        {/* Plane Separation Visual */}
        <div className="grid gap-3 md:grid-cols-3 font-mono text-[11px]">
          <div className="rounded-xl border border-indigo-500/35 bg-indigo-500/8 p-3">
            <div className="flex items-center gap-1.5 font-bold text-indigo-700 dark:text-indigo-300">
              <Cloud className="h-4 w-4" /> Control Plane (Brain)
            </div>
            <div className="mt-1 text-[var(--text-secondary)]">
              Notebooks, Workflows, Unity Catalog Governance & Cluster Policies (Databricks Cloud)
            </div>
          </div>
          <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/8 p-3">
            <div className="flex items-center gap-1.5 font-bold text-emerald-700 dark:text-emerald-300">
              <Cpu className="h-4 w-4" /> Data Plane (Muscles)
            </div>
            <div className="mt-1 text-[var(--text-secondary)]">
              {executors} Executors (10g heap + 2g overhead), DBR + Photon inside YOUR VPC
            </div>
          </div>
          <div className="rounded-xl border border-cyan-500/35 bg-cyan-500/8 p-3">
            <div className="flex items-center gap-1.5 font-bold text-cyan-700 dark:text-cyan-300">
              <Layers className="h-4 w-4" /> Lakehouse Storage
            </div>
            <div className="mt-1 text-[var(--text-secondary)]">
              S3 / ADLS / GCS stays in your account · Delta OPTIMIZE + ZORDER + VACUUM
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

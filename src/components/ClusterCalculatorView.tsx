import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  HardDrive,
  Info,
  Sliders,
  Sparkles,
  Zap,
} from 'lucide-react';
import {
  calculateSparkSizing,
  CoreChoice,
  WorkloadProfile,
} from '../utils/sparkCalculator';

interface ClusterCalculatorViewProps {
  embedded?: boolean;
  onOpenFullCalculator?: () => void;
  onOpenLesson1Tb?: () => void;
}

const PRESETS = [
  {
    id: 'small',
    label: '100 GB · 32 Cores',
    dataGb: 100,
    totalCores: 32,
    splitSizeMb: 128 as const,
    shufflePct: 50,
    workload: 'standard' as WorkloadProfile,
  },
  {
    id: '1tb',
    label: '1 TB Playbook · 500 Cores',
    dataGb: 1000,
    totalCores: 500,
    splitSizeMb: 256 as const,
    shufflePct: 100,
    workload: 'standard' as WorkloadProfile,
  },
  {
    id: '4.85tb',
    label: '4,850 GB · 312 Cores (Exact Test)',
    dataGb: 4850,
    totalCores: 312,
    splitSizeMb: 128 as const,
    shufflePct: 100,
    workload: 'heavy-join' as WorkloadProfile,
  },
];

export const ClusterCalculatorView: React.FC<ClusterCalculatorViewProps> = ({
  embedded = false,
  onOpenFullCalculator,
  onOpenLesson1Tb,
}) => {
  const [dataGb, setDataGb] = useState(1000);
  const [totalCores, setTotalCores] = useState(500);
  const [splitSizeMb, setSplitSizeMb] = useState<128 | 256>(128);
  const [shufflePct, setShufflePct] = useState(100);
  const [workload, setWorkload] = useState<WorkloadProfile>('standard');
  const [coreChoice, setCoreChoice] = useState<CoreChoice>('auto');
  const [adaptiveEnabled, setAdaptiveEnabled] = useState(true);
  const [copiedMode, setCopiedMode] = useState<'conf' | 'cli' | null>(null);

  const calc = useMemo(
    () =>
      calculateSparkSizing({
        dataGb,
        totalCores,
        splitSizeMb,
        shufflePct,
        workload,
        coreChoice,
        adaptiveEnabled,
      }),
    [dataGb, totalCores, splitSizeMb, shufflePct, workload, coreChoice, adaptiveEnabled]
  );

  const applyPreset = (p: (typeof PRESETS)[number]) => {
    setDataGb(p.dataGb);
    setTotalCores(p.totalCores);
    setSplitSizeMb(p.splitSizeMb);
    setShufflePct(p.shufflePct);
    setWorkload(p.workload);
    setCoreChoice('auto');
    setAdaptiveEnabled(true);
  };

  const copyText = (text: string, mode: 'conf' | 'cli') => {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopiedMode(mode);
    setTimeout(() => setCopiedMode(null), 1500);
  };

  return (
    <div className={embedded ? 'space-y-6' : 'animate-view-enter space-y-8 pb-20'}>
      {!embedded && (
        <header className="space-y-3 border-b border-[var(--border-subtle)] pb-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
            <Sliders className="h-3.5 w-3.5" />
            Interactive Capacity Planner · Always Accessible
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-4xl">
            Spark Cluster, Executor &amp; Shuffle Calculator
          </h1>
          <p className="max-w-3xl text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
            Calculate exact Executor count, core slots, JVM heap (&lt;31 GB Compressed Oops), container overhead, task waves, and AQE-safe{' '}
            <code>spark.sql.shuffle.partitions</code> for datasets from{' '}
            <span className="whitespace-nowrap">10 GB to 10 TB+.</span>
          </p>
        </header>
      )}

      {/* Main Interactive Card */}
      <section className="elevated-card overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        {/* Top Bar with Quick Presets */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-stage)] px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
              <Cpu className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[var(--text-primary)] sm:text-base">
                Spark Cluster &amp; Shuffle Calculator
              </h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                Targets ~{splitSizeMb} MB partitions · &lt;31 GB JVM heap (Compressed Oops) · 20% off-heap overhead
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-[var(--text-muted)] mr-1">
              Try Preset:
            </span>
            {PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p)}
                className={`cursor-pointer rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold transition ${
                  dataGb === p.dataGb && totalCores === p.totalCores
                    ? 'border-emerald-500 bg-emerald-600 text-white shadow-xs dark:border-emerald-400 dark:bg-emerald-500/25 dark:text-emerald-200'
                    : 'border-slate-300 bg-white text-slate-700 hover:border-emerald-500/60 dark:border-slate-700 dark:bg-[#182032] dark:text-slate-100 dark:hover:border-emerald-400/60'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-5 sm:p-6 space-y-6">
          {/* Primary Sliders + Direct Numeric Inputs */}
          <div className="grid gap-5 md:grid-cols-2">
            <div className="space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-4">
              <div className="flex items-center justify-between gap-2 text-xs">
                <label htmlFor="calc-data-gb" className="font-semibold text-[var(--text-primary)]">
                  Input / Pipeline Data Volume (GB)
                </label>
                <div className="flex items-center gap-1 font-mono">
                  <input
                    id="calc-data-gb"
                    type="number"
                    min={10}
                    max={20000}
                    step={10}
                    value={dataGb}
                    onChange={(e) => setDataGb(Math.max(10, Math.min(20000, Number(e.target.value) || 10)))}
                    className="w-20 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-right text-xs font-bold text-emerald-600 dark:text-emerald-400 focus:border-emerald-500 focus:outline-none"
                  />
                  <span className="text-[11px] text-[var(--text-muted)]">GB</span>
                </div>
              </div>
              <input
                type="range"
                min={10}
                max={10000}
                step={10}
                value={Math.min(10000, dataGb)}
                onChange={(e) => setDataGb(Number(e.target.value))}
                className="w-full accent-emerald-600"
              />
              <div className="flex justify-between font-mono text-[10px] text-[var(--text-muted)]">
                <span>10 GB</span>
                <span>1 TB (1000 GB)</span>
                <span>5 TB</span>
                <span>10 TB</span>
              </div>
            </div>

            <div className="space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-4">
              <div className="flex items-center justify-between gap-2 text-xs">
                <label htmlFor="calc-cores" className="font-semibold text-[var(--text-primary)]">
                  Cluster Total CPU Cores
                </label>
                <div className="flex items-center gap-1 font-mono">
                  <input
                    id="calc-cores"
                    type="number"
                    min={4}
                    max={4096}
                    step={4}
                    value={totalCores}
                    onChange={(e) => setTotalCores(Math.max(4, Math.min(4096, Number(e.target.value) || 4)))}
                    className="w-20 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-right text-xs font-bold text-sky-600 dark:text-sky-400 focus:border-sky-500 focus:outline-none"
                  />
                  <span className="text-[11px] text-[var(--text-muted)]">cores</span>
                </div>
              </div>
              <input
                type="range"
                min={8}
                max={1024}
                step={4}
                value={Math.min(1024, totalCores)}
                onChange={(e) => setTotalCores(Number(e.target.value))}
                className="w-full accent-sky-500"
              />
              <div className="flex justify-between font-mono text-[10px] text-[var(--text-muted)]">
                <span>8 cores</span>
                <span>128 cores</span>
                <span>512 cores</span>
                <span>1024 cores</span>
              </div>
            </div>
          </div>

          {/* Fine Controls Strip */}
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] px-4 py-3 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-[var(--text-muted)]">Target Split:</span>
              {([128, 256] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setSplitSizeMb(sz)}
                  className={`cursor-pointer rounded-lg px-2.5 py-1 font-mono text-[11px] font-bold transition ${
                    splitSizeMb === sz
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'border border-slate-300 bg-white text-slate-700 hover:border-emerald-500/50 dark:border-slate-700 dark:bg-[#182032] dark:text-slate-100'
                  }`}
                >
                  {sz} MB
                </button>
              ))}
            </div>

            <span className="hidden h-4 w-px bg-[var(--border-subtle)] sm:inline-block" />

            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-[var(--text-muted)]">Shuffle %:</span>
              {[25, 50, 100].map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => setShufflePct(pct)}
                  className={`cursor-pointer rounded-lg px-2.5 py-1 font-mono text-[11px] font-bold transition ${
                    shufflePct === pct
                      ? 'bg-sky-600 text-white shadow-xs'
                      : 'border border-slate-300 bg-white text-slate-700 hover:border-sky-500/50 dark:border-slate-700 dark:bg-[#182032] dark:text-slate-100'
                  }`}
                >
                  {pct}%
                </button>
              ))}
            </div>

            <span className="hidden h-4 w-px bg-[var(--border-subtle)] sm:inline-block" />

            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-[var(--text-muted)]">Workload:</span>
              {(
                [
                  ['standard', 'Standard ETL'],
                  ['heavy-join', 'Heavy Join / Skew'],
                  ['streaming', 'Streaming + RocksDB'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setWorkload(id)}
                  className={`cursor-pointer rounded-lg px-2.5 py-1 font-mono text-[11px] font-semibold transition ${
                    workload === id
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'border border-slate-300 bg-white text-slate-700 hover:border-indigo-500/50 dark:border-slate-700 dark:bg-[#182032] dark:text-slate-100'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setAdaptiveEnabled((v) => !v)}
              className={`ml-auto cursor-pointer inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-[11px] font-bold transition ${
                adaptiveEnabled
                  ? 'border-emerald-500/45 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                  : 'border-amber-500/45 bg-amber-500/12 text-amber-700 dark:text-amber-300'
              }`}
            >
              <Zap className="h-3 w-3" />
              AQE: {adaptiveEnabled ? 'ON' : 'OFF'}
            </button>
          </div>

          {/* Computed Live Outputs Grid */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 font-mono">
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3.5">
              <div className="text-[10px] text-[var(--text-muted)]">num-executors</div>
              <div className="mt-1 text-xl font-extrabold text-emerald-600 dark:text-emerald-400">
                {calc.executorCount}
              </div>
              <div className="text-[10px] text-[var(--text-secondary)]">
                {calc.activeSlots} active slots
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3.5">
              <div className="text-[10px] text-[var(--text-muted)]">executor.cores</div>
              <div className="mt-1 text-xl font-extrabold text-indigo-600 dark:text-indigo-400">
                {calc.executorCores} cores
              </div>
              <div className="text-[10px] text-[var(--text-secondary)]">
                {calc.unallocatedCores === 0 ? 'Exact fit (0 idle)' : `${calc.unallocatedCores} headroom`}
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3.5">
              <div className="text-[10px] text-[var(--text-muted)]">executor.memory</div>
              <div className="mt-1 text-xl font-extrabold text-sky-600 dark:text-sky-400">
                {calc.executorHeapGb} GB
              </div>
              <div className="text-[10px] text-[var(--text-secondary)]">
                + {calc.memoryOverheadGb}g overhead
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3.5">
              <div className="text-[10px] text-[var(--text-muted)]">Input Scan Tasks</div>
              <div className="mt-1 text-xl font-extrabold text-[var(--text-primary)]">
                {calc.inputTasks.toLocaleString()}
              </div>
              <div className="text-[10px] text-[var(--text-secondary)]">
                ~{calc.wavesPerScan} waves @ {splitSizeMb}M
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3.5">
              <div className="text-[10px] text-[var(--text-muted)]">shuffle.partitions</div>
              <div className="mt-1 text-xl font-extrabold text-amber-600 dark:text-amber-400">
                {calc.recommendedShufflePartitions.toLocaleString()}
              </div>
              <div className="text-[10px] text-[var(--text-secondary)]">
                raw {splitSizeMb}M: {calc.rawTargetPartitions.toLocaleString()}
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3.5">
              <div className="text-[10px] text-[var(--text-muted)]">Total Cluster RAM</div>
              <div className="mt-1 text-xl font-extrabold text-violet-600 dark:text-violet-400">
                {calc.totalClusterRamGb.toLocaleString()} GB
              </div>
              <div className="text-[10px] text-[var(--text-secondary)]">
                {calc.totalContainerGb} GB / executor pod
              </div>
            </div>
          </div>

          {/* Executor Memory Anatomy Bar */}
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-bold text-[var(--text-primary)]">
                <HardDrive className="h-3.5 w-3.5 text-emerald-500" />
                Single Executor Pod Memory Map ({calc.totalContainerGb} GB Total Pod)
              </span>
              <span className="font-mono text-[11px] text-[var(--text-muted)]">
                Unified Execution + Storage Pool = {calc.unifiedPoolGb} GB (Floor: {calc.storageFloorGb} GB)
              </span>
            </div>

            <div className="flex h-8 w-full overflow-hidden rounded-xl border border-[var(--border-subtle)] font-mono text-[10px] font-bold">
              <div
                style={{ width: '5%' }}
                className="flex items-center justify-center bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                title="Reserved 300 MB"
              >
                0.3G
              </div>
              <div
                style={{ width: '27%' }}
                className="flex items-center justify-center bg-indigo-500/20 text-indigo-800 dark:text-indigo-200 border-l border-[var(--border-subtle)]"
              >
                User RAM (~{(calc.executorHeapGb * 0.4).toFixed(1)}G)
              </div>
              <div
                style={{ width: '48%' }}
                className="flex items-center justify-center bg-emerald-500/25 text-emerald-900 dark:text-emerald-200 border-l border-emerald-500/35"
              >
                Unified Exec/Cache ({calc.unifiedPoolGb}G)
              </div>
              <div
                style={{ width: '20%' }}
                className="flex items-center justify-center bg-amber-500/25 text-amber-900 dark:text-amber-200 border-l border-amber-500/35"
              >
                Overhead ({calc.memoryOverheadGb}G)
              </div>
            </div>
          </div>

          {/* Live Diagnostics & Advice */}
          <div className="grid gap-3 md:grid-cols-2">
            {calc.warnings.map((w) => (
              <div
                key={w.title}
                className={`flex items-start gap-2.5 rounded-2xl border p-3.5 text-xs ${
                  w.level === 'warn'
                    ? 'border-amber-500/45 bg-amber-500/8 text-[var(--text-secondary)]'
                    : w.level === 'tip'
                      ? 'border-sky-500/45 bg-sky-500/8 text-[var(--text-secondary)]'
                      : 'border-emerald-500/35 bg-emerald-500/6 text-[var(--text-secondary)]'
                }`}
              >
                {w.level === 'warn' ? (
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                ) : w.level === 'tip' ? (
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-500" />
                ) : (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                )}
                <div>
                  <div className="font-bold text-[var(--text-primary)]">{w.title}</div>
                  <div className="mt-0.5 leading-relaxed">{w.detail}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Ready-to-Paste Config Snippet */}
          {!embedded ? (
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[#090d16]">
                <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5">
                  <span className="font-mono text-[11px] font-bold text-emerald-300">
                    PySpark Session Configs (Copy &amp; Paste)
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText(calc.sparkConfCode, 'conf')}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-white/15 bg-white/5 px-2.5 py-1 font-mono text-[10px] font-semibold text-slate-200 hover:bg-white/10"
                  >
                    {copiedMode === 'conf' ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                    {copiedMode === 'conf' ? 'Copied' : 'Copy Config'}
                  </button>
                </div>
                <pre className="overflow-x-auto p-4 font-mono text-[11.5px] leading-relaxed text-slate-200">
                  {calc.sparkConfCode}
                </pre>
              </div>

              <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[#090d16]">
                <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5">
                  <span className="font-mono text-[11px] font-bold text-sky-300">
                    spark-submit Production CLI Command
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText(calc.sparkSubmitCmd, 'cli')}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-white/15 bg-white/5 px-2.5 py-1 font-mono text-[10px] font-semibold text-slate-200 hover:bg-white/10"
                  >
                    {copiedMode === 'cli' ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                    {copiedMode === 'cli' ? 'Copied' : 'Copy CLI'}
                  </button>
                </div>
                <pre className="overflow-x-auto p-4 font-mono text-[11.5px] leading-relaxed text-slate-200">
                  {calc.sparkSubmitCmd}
                </pre>
              </div>

              {/* Beginner vs Senior Reading Guide */}
              <div className="lg:col-span-2 grid gap-4 md:grid-cols-2 border-t border-[var(--border-subtle)] pt-5">
                <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/[0.05] p-4 space-y-2">
                  <div className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                    Beginner Reading Order (Start Here)
                  </div>
                  <ul className="space-y-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    <li>• <strong>1. Total Task Slots:</strong> <code>num-executors × executor.cores</code> equals how many partitions run at the exact same second.</li>
                    <li>• <strong>2. Safe Heap Ceiling:</strong> Keep JVM heap <code>&lt;= 31 GB</code> so 32-bit Compressed Oops pointers save ~20% RAM.</li>
                    <li>• <strong>3. Partition Baseline:</strong> Target ~128–256 MB per shuffle partition so tasks neither starve cores nor drown the Driver.</li>
                  </ul>
                </div>

                <div className="rounded-2xl border border-indigo-500/30 bg-indigo-500/[0.05] p-4 space-y-2">
                  <div className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                    Senior Tuning Lens (Where Math Bends)
                  </div>
                  <ul className="space-y-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    <li>• <strong>Wave Tail Waste:</strong> Avoid running <code>1.1</code> waves — that leaves ~90% of executors idle while the final 10% stragglers finish.</li>
                    <li>• <strong>Native RSS &amp; Exit 137:</strong> Python UDFs, Arrow vectors, and RocksDB state live inside <code>memoryOverhead</code>, never JVM heap.</li>
                    <li>• <strong>AQE Strategy:</strong> Overshoot <code>shuffle.partitions</code> modestly with AQE ON so Spark coalesces empty buckets dynamically after Stage 0.</li>
                  </ul>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
              <button
                type="button"
                onClick={() => copyText(calc.sparkConfCode, 'conf')}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] px-3.5 py-2 font-mono text-xs font-semibold text-[var(--text-primary)] hover:border-emerald-500/50"
              >
                {copiedMode === 'conf' ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5 text-emerald-500" />}
                {copiedMode === 'conf' ? 'Copied Spark Configs!' : 'Copy Computed Spark Configs'}
              </button>

              <div className="flex flex-wrap items-center gap-2.5">
                {onOpenLesson1Tb && (
                  <button
                    type="button"
                    onClick={onOpenLesson1Tb}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] px-3.5 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                    Read 1 TB Playbook Lesson
                  </button>
                )}
                {onOpenFullCalculator && (
                  <button
                    type="button"
                    onClick={onOpenFullCalculator}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500"
                  >
                    Open Dedicated Calculator Page <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

import React, { useState } from 'react';
import {
  Activity,
  ArrowRight,
  BookMarked,
  Code2,
  Cpu,
  Layers,
  Monitor,
  Sliders,
  Sparkles,
} from 'lucide-react';
import { calculateSparkSizing } from '../../utils/sparkCalculator';

interface LearningExperiencePreviewProps {
  onSelectTopic: (topicId: string) => void;
  onOpenFunctionsLab: (fnId?: string) => void;
  onOpenSqlFunctions: (targetId?: string) => void;
  onOpenStudyHub: (tab?: 'sheets' | 'triage' | 'qa') => void;
  onOpenCalculator: () => void;
}

type FeatureTabId =
  | 'simulators'
  | 'xray'
  | 'sparkui'
  | 'levels'
  | 'sql'
  | 'sizing';

interface FeatureTab {
  id: FeatureTabId;
  num: string;
  label: string;
  sublabel: string;
  badgeColor: string;
  icon: React.FC<{ className?: string }>;
}

const FEATURE_TABS: FeatureTab[] = [
  {
    id: 'simulators',
    num: '01',
    label: 'Step-by-Step Engine Simulators',
    sublabel: 'Play, pause & inspect every stage cut live',
    badgeColor: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30',
    icon: Cpu,
  },
  {
    id: 'xray',
    num: '02',
    label: 'Line-by-Line Code X-Ray',
    sublabel: 'Trace Driver RPC, Heap & Arrow Python IPC',
    badgeColor: 'bg-sky-500/15 text-sky-600 dark:text-sky-300 border-sky-500/30',
    icon: Code2,
  },
  {
    id: 'sparkui',
    num: '03',
    label: 'Real Spark UI & Forensics',
    sublabel: 'Read Jobs, Stages, Spill & GC before production crashes',
    badgeColor: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border-indigo-500/30',
    icon: Monitor,
  },
  {
    id: 'levels',
    num: '04',
    label: '4-Level Progressive Depth',
    sublabel: 'Switch cleanly from Zero-Experience to Principal',
    badgeColor: 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30',
    icon: Layers,
  },
  {
    id: 'sql',
    num: '05',
    label: '288 Animated SQL Problems',
    sublabel: 'Watch rows filter, window-rank & explode visually',
    badgeColor: 'bg-teal-500/15 text-teal-600 dark:text-teal-300 border-teal-500/30',
    icon: Sparkles,
  },
  {
    id: 'sizing',
    num: '06',
    label: '1 TB Sizing Calc & Cheat Sheets',
    sublabel: 'Calculate exact waves, cores & shuffle partitions live',
    badgeColor: 'bg-violet-500/15 text-violet-600 dark:text-violet-300 border-violet-500/30',
    icon: Sliders,
  },
];

export const LearningExperiencePreview: React.FC<LearningExperiencePreviewProps> = ({
  onSelectTopic,
  onOpenFunctionsLab,
  onOpenSqlFunctions,
  onOpenStudyHub,
  onOpenCalculator,
}) => {
  const [activeTab, setActiveTab] = useState<FeatureTabId>('simulators');
  const [depthPreview, setDepthPreview] = useState<'Zero' | 'Junior' | 'Senior' | 'Principal'>('Zero');
  const [dataGb, setDataGb] = useState(1000);
  const [totalCores, setTotalCores] = useState(312);

  const sizing = calculateSparkSizing({
    dataGb,
    totalCores,
    splitSizeMb: 128,
    shufflePct: 100,
    workload: 'standard',
    coreChoice: 'auto',
    adaptiveEnabled: true,
  });

  const currentTab = FEATURE_TABS.find((t) => t.id === activeTab) || FEATURE_TABS[0];

  return (
    <div className="grid gap-6 lg:grid-cols-12 lg:items-stretch">
      {/* Left Tab Rail */}
      <div className="space-y-2 lg:col-span-4">
        {FEATURE_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`group flex w-full cursor-pointer items-center gap-3 rounded-2xl border p-3.5 text-left transition ${
                isActive
                  ? 'border-emerald-500/50 bg-[var(--bg-surface)] shadow-sm ring-1 ring-emerald-500/20'
                  : 'border-transparent bg-[var(--bg-stage)]/65 hover:border-[var(--border-subtle)] hover:bg-[var(--bg-surface)]'
              }`}
            >
              <span className="font-mono text-xs font-bold text-[var(--text-muted)] w-5 shrink-0">
                {tab.num}
              </span>
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${tab.badgeColor}`}
              >
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div
                  className={`text-sm font-bold leading-snug ${
                    isActive
                      ? 'text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]'
                  }`}
                >
                  {tab.label}
                </div>
                <div className="truncate text-xs text-[var(--text-muted)]">{tab.sublabel}</div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Right Interactive Mock Browser Window */}
      <div className="elevated-card flex flex-col overflow-hidden rounded-3xl border border-[var(--border-subtle)] lg:col-span-8">
        {/* Window Chrome */}
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-stage)] px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
            <span className="ml-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-0.5 font-mono text-[11px] text-[var(--text-muted)]">
              animatedpyspark.app · {currentTab.num} {currentTab.label}
            </span>
          </div>
          <span className="hidden sm:inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
            <Activity className="h-3.5 w-3.5" /> Interactive Preview
          </span>
        </div>

        {/* Dynamic Preview Body */}
        <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
          {activeTab === 'simulators' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                    Live Execution Stage Simulator
                  </span>
                  <h4 className="text-lg font-bold text-[var(--text-primary)]">
                    Trace Shuffle Boundaries &amp; Task Waves Visually
                  </h4>
                </div>
                <span className="rounded-full bg-emerald-500/12 px-2.5 py-1 font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                  Step 3 of 5 · Shuffle Write
                </span>
              </div>

              <div className="grid gap-3 rounded-2xl border border-white/10 bg-[#090d16] p-4 font-mono text-xs text-slate-200 sm:grid-cols-3">
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3">
                  <div className="text-[10px] text-emerald-300">STAGE 0 · NARROW</div>
                  <div className="mt-1 font-bold text-white">Scan + Filter</div>
                  <div className="mt-2 text-[11px] text-slate-300">4,096 vectorized rows/batch · 0 network</div>
                </div>
                <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3">
                  <div className="text-[10px] text-amber-300">STAGE BOUNDARY</div>
                  <div className="mt-1 font-bold text-white">Exchange Hash(key)</div>
                  <div className="mt-2 text-[11px] text-slate-300">Map-side combine → disk .data + .index</div>
                </div>
                <div className="rounded-xl border border-sky-500/35 bg-sky-500/10 p-3">
                  <div className="text-[10px] text-sky-300">STAGE 1 · REDUCE</div>
                  <div className="mt-1 font-bold text-white">AQE Coalesce</div>
                  <div className="mt-2 text-[11px] text-slate-300">200 parts merged → 16 clean partitions</div>
                </div>
              </div>

              <p className="text-sm text-[var(--text-secondary)]">
                Every core lesson embeds a synchronized DAG simulator paired with real PySpark code lines and live telemetry counters.
              </p>
            </div>
          )}

          {activeTab === 'xray' && (
            <div className="space-y-4">
              <div>
                <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">
                  26 Deep PySpark API Labs
                </span>
                <h4 className="text-lg font-bold text-[var(--text-primary)]">
                  Click Any Line to Inspect JVM vs Python Memory
                </h4>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[#090d16] p-3.5 font-mono text-xs text-slate-200">
                  <div className="text-[10px] text-slate-400"># Line-by-line probe</div>
                  <div className="rounded bg-white/5 px-2 py-1 text-slate-300">1  df = spark.read.parquet(path)</div>
                  <div className="rounded border border-sky-400/50 bg-sky-500/20 px-2 py-1 text-sky-100">
                    2  out = df.join(broadcast(dim), &quot;id&quot;)
                  </div>
                  <div className="rounded bg-white/5 px-2 py-1 text-slate-300">3  out.write.mode(&quot;overwrite&quot;).parquet(...)</div>
                </div>

                <div className="space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3.5 text-xs">
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <span className="font-bold text-sky-600 dark:text-sky-300">Line 2 Diagnosis</span>
                    <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-emerald-700 dark:text-emerald-300">Zero Shuffle</span>
                  </div>
                  <p className="text-[var(--text-secondary)] leading-relaxed">
                    Driver collects <code>dim</code> once into a <code>HashedRelation</code>, then TorrentBroadcasts chunks peer-to-peer to executors.
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'sparkui' && (
            <div className="space-y-4">
              <div>
                <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  Production Forensics Emulator
                </span>
                <h4 className="text-lg font-bold text-[var(--text-primary)]">
                  Spot Skew Stragglers, Spill &amp; Red GC Bars Immediately
                </h4>
              </div>

              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-4 space-y-2.5 text-xs">
                <div className="grid grid-cols-4 font-mono text-[11px] font-bold text-[var(--text-muted)] border-b border-[var(--border-subtle)] pb-2">
                  <span>Metric</span>
                  <span>Min</span>
                  <span>Median</span>
                  <span className="text-rose-500">Max (Straggler!)</span>
                </div>
                <div className="grid grid-cols-4 font-mono items-center py-1">
                  <span className="font-semibold text-[var(--text-primary)]">Task Duration</span>
                  <span>0.4s</span>
                  <span>1.8s</span>
                  <span className="font-bold text-rose-500">44m 12s</span>
                </div>
                <div className="grid grid-cols-4 font-mono items-center py-1">
                  <span className="font-semibold text-[var(--text-primary)]">Spill (Disk)</span>
                  <span>0 B</span>
                  <span>0 B</span>
                  <span className="font-bold text-amber-500">18.4 GB</span>
                </div>
              </div>

              <p className="text-sm text-[var(--text-secondary)]">
                Learn exactly which Spark UI column proves hot-key skew vs off-heap Exit 137 OOMKill vs Driver GC stalls.
              </p>
            </div>
          )}

          {activeTab === 'levels' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                    Grow At Your Own Pace
                  </span>
                  <h4 className="text-lg font-bold text-[var(--text-primary)]">
                    Same Concept — Explained From Beginner to Principal
                  </h4>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(['Zero', 'Junior', 'Senior', 'Principal'] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setDepthPreview(lvl)}
                    className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      depthPreview === lvl
                        ? 'bg-amber-500 text-slate-950 shadow-2xs'
                        : 'border border-[var(--border-subtle)] bg-[var(--bg-stage)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>

              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-4 text-sm leading-relaxed text-[var(--text-secondary)]">
                {depthPreview === 'Zero' &&
                  'Plain-English Analogy: Spark partitions work like slicing a 1,000-page book into 100 chapters so 10 readers finish 10 chapters simultaneously instead of 1 person reading all 1,000 pages.'}
                {depthPreview === 'Junior' &&
                  'Practical Coding Rule: Use df.repartition(cols) to balance keys before big joins, and df.coalesce(N) at the end before .write so your sink does not flood S3 with tiny files.'}
                {depthPreview === 'Senior' &&
                  'Shuffle Mechanics: Wide boundaries trigger SortShuffleWriter, sorting records into PartitionedAppendOnlyMap and merging map-side segments into .data and .index files.'}
                {depthPreview === 'Principal' &&
                  'Capacity & Tungsten Tuning: Size partitions around 128–256 MB (maxPartitionBytes), keep executor heaps <= 30 GB for Compressed Oops, and monitor spill ratios in AQE ShuffleQueryStage.'}
              </div>
            </div>
          )}

          {activeTab === 'sql' && (
            <div className="space-y-4">
              <div>
                <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-teal-600 dark:text-teal-400">
                  Interactive Row Workbench
                </span>
                <h4 className="text-lg font-bold text-[var(--text-primary)]">
                  36 SQL Functions × 8 Difficulty Problems Each
                </h4>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-sky-500/30 bg-sky-500/5 p-3.5 font-mono text-xs">
                  <div className="mb-2 font-bold text-sky-600 dark:text-sky-300">Window(dept, sal.desc())</div>
                  <div className="space-y-1 text-[var(--text-secondary)]">
                    <div>Eng · $200k  vs  Eng · $200k</div>
                    <div>Eng · $180k  vs  Sales · $150k</div>
                  </div>
                </div>
                <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-3.5 font-mono text-xs">
                  <div className="mb-2 font-bold text-emerald-600 dark:text-emerald-300">rank() vs dense_rank()</div>
                  <div className="space-y-1 text-[var(--text-secondary)]">
                    <div>rank: 1, 1, 3 (skips 2!)</div>
                    <div>dense_rank: 1, 1, 2 (no gaps)</div>
                  </div>
                </div>
              </div>

              <p className="text-sm text-[var(--text-secondary)]">
                Covers Null safety (<code>coalesce</code>, <code>fillna</code>), Strings/Regex, Dates, Group Aggs, Windows (<code>row_number</code>, <code>lag</code>, <code>ntile</code>), and Nested Arrays/JSON (<code>explode</code>, <code>create_map</code>).
              </p>
            </div>
          )}

          {activeTab === 'sizing' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400">
                    Interactive 1 TB Capacity Calculator
                  </span>
                  <h4 className="text-lg font-bold text-[var(--text-primary)]">
                    Instant Task, Wave &amp; Shuffle Sizing
                  </h4>
                </div>
                <span className="rounded-full bg-violet-500/12 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-violet-700 dark:text-violet-300">
                  128 MB Target Split
                </span>
              </div>

              <div className="grid gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-4 sm:grid-cols-2">
                <label className="space-y-1.5 text-xs">
                  <div className="flex justify-between font-mono">
                    <span className="text-[var(--text-secondary)]">Data Volume</span>
                    <strong className="text-emerald-600 dark:text-emerald-400">{dataGb} GB</strong>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={10000}
                    step={10}
                    value={dataGb}
                    onChange={(e) => setDataGb(Number(e.target.value))}
                    className="w-full accent-emerald-500"
                  />
                </label>
                <label className="space-y-1.5 text-xs">
                  <div className="flex justify-between font-mono">
                    <span className="text-[var(--text-secondary)]">Cluster Cores (E × C)</span>
                    <strong className="text-sky-600 dark:text-sky-400">{totalCores} cores</strong>
                  </div>
                  <input
                    type="range"
                    min={8}
                    max={1024}
                    step={4}
                    value={totalCores}
                    onChange={(e) => setTotalCores(Number(e.target.value))}
                    className="w-full accent-sky-500"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3 font-mono text-xs sm:grid-cols-4">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3">
                  <div className="text-[10px] text-[var(--text-muted)]">Executors × Cores</div>
                  <div className="mt-0.5 text-sm font-bold text-emerald-600 dark:text-emerald-400">
                    {sizing.executorCount} × {sizing.executorCores}
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3">
                  <div className="text-[10px] text-[var(--text-muted)]">Scan Waves</div>
                  <div className="mt-0.5 text-sm font-bold text-sky-600 dark:text-sky-400">{sizing.wavesPerScan} waves</div>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3">
                  <div className="text-[10px] text-[var(--text-muted)]">AQE shuffle.partitions</div>
                  <div className="mt-0.5 text-sm font-bold text-amber-600 dark:text-amber-400">
                    {sizing.recommendedShufflePartitions.toLocaleString()}
                  </div>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3">
                  <div className="text-[10px] text-[var(--text-muted)]">JVM Heap / Exec</div>
                  <div className="mt-0.5 text-sm font-bold text-violet-600 dark:text-violet-400">
                    {sizing.executorHeapGb} GB (+{sizing.memoryOverheadGb}G)
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Footer Action Row inside Preview Window */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
            <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
              <BookMarked className="h-3.5 w-3.5 text-emerald-500" />
              Ready to try in the full workspace?
            </span>

            {activeTab === 'simulators' && (
              <button
                type="button"
                onClick={() => onSelectTopic('shuffle-mechanics')}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500"
              >
                Launch Shuffle Simulator <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
            {activeTab === 'xray' && (
              <button
                type="button"
                onClick={() => onOpenFunctionsLab('fn-joins-union')}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-sky-500"
              >
                Open Code X-Ray Lab <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
            {activeTab === 'sparkui' && (
              <button
                type="button"
                onClick={() => onSelectTopic('spark-ui-anatomy')}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500"
              >
                Explore Real Spark UI <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
            {activeTab === 'levels' && (
              <button
                type="button"
                onClick={() => onSelectTopic('what-is-spark-and-history')}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-amber-400"
              >
                Start Lesson 01 <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
            {activeTab === 'sql' && (
              <button
                type="button"
                onClick={() => onOpenSqlFunctions('fn-row-number')}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-teal-500"
              >
                Practice 288 SQL Problems <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
            {activeTab === 'sizing' && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onOpenCalculator}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500"
                >
                  Open Full Cluster Calculator <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenStudyHub('sheets')}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-violet-500"
                >
                  Cheat Sheets <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

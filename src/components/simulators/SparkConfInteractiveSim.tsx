import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Database,
  HardDrive,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Zap,
} from 'lucide-react';
import { SparkConfArticle } from '../../data/sparkConfArticles';
import { FlowPipe } from '../visuals/FlowPipe';

interface SparkConfInteractiveSimProps {
  article: SparkConfArticle;
}

export const SparkConfInteractiveSim: React.FC<SparkConfInteractiveSimProps> = ({ article }) => {
  const cfg = article.simInitial;
  const [valA, setValA] = useState<number>(cfg.defaultGoodA);
  const [valB, setValB] = useState<number>(cfg.defaultGoodB ?? 50);
  const [flag, setFlag] = useState<boolean>(cfg.defaultToggle ?? true);

  const applyGood = () => {
    setValA(cfg.defaultGoodA);
    if (cfg.defaultGoodB !== undefined) setValB(cfg.defaultGoodB);
    if (cfg.defaultToggle !== undefined) setFlag(cfg.defaultToggle);
  };

  const applyBad = () => {
    setValA(cfg.defaultBadA);
    if (cfg.defaultBadB !== undefined) setValB(cfg.defaultBadB);
    if (cfg.defaultBadToggle !== undefined) {
      setFlag(cfg.defaultBadToggle);
    } else if (article.confId === 'conf-driver-memory' || article.confId === 'conf-memory-fraction') {
      setFlag(true);
    } else if (cfg.defaultToggle !== undefined) {
      setFlag(!cfg.defaultToggle);
    }
  };

  const expectedBadFlag =
    cfg.defaultBadToggle !== undefined
      ? cfg.defaultBadToggle
      : article.confId === 'conf-driver-memory' || article.confId === 'conf-memory-fraction'
        ? true
        : cfg.defaultToggle !== undefined
          ? !cfg.defaultToggle
          : flag;

  const isProblemPreset =
    valA === cfg.defaultBadA &&
    (cfg.defaultBadB === undefined || valB === cfg.defaultBadB) &&
    flag === expectedBadFlag;

  return (
    <section className="overflow-hidden rounded-2xl border border-indigo-500/35 bg-[var(--bg-surface)] shadow-sm">
      {/* Header + Quick Preset Switch */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-5 py-3.5">
        <div className="space-y-0.5">
          <div className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
            <Sparkles className="h-3.5 w-3.5" />
            Interactive Real-Time Spark Conf Lab
          </div>
          <h4 className="text-sm font-bold text-[var(--text-primary)]">
            Drag Sliders Below to Trigger Failures &amp; Verify the Production Fix Live
          </h4>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={applyBad}
            className={`inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1.5 font-mono text-[11px] font-bold transition ${
              isProblemPreset
                ? 'border-rose-500 bg-rose-500 text-white shadow-xs'
                : 'border-rose-500/40 bg-rose-500/10 text-rose-700 hover:bg-rose-500/20 dark:text-rose-300'
            }`}
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            Simulate Problem
          </button>
          <button
            type="button"
            onClick={applyGood}
            className={`inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1.5 font-mono text-[11px] font-bold transition ${
              !isProblemPreset
                ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs'
                : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300'
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Optimal Config
          </button>
          <button
            type="button"
            onClick={applyGood}
            title="Reset simulator"
            className="cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Interactive Controls */}
      <div className="grid gap-4 border-b border-[var(--border-subtle)] bg-[var(--bg-stage)] px-5 py-4 sm:grid-cols-2 lg:grid-cols-3">
        <label className="space-y-1.5 text-xs">
          <div className="flex justify-between font-mono">
            <span className="font-semibold text-[var(--text-secondary)]">{cfg.labelA}</span>
            <strong className="text-indigo-600 dark:text-indigo-300 whitespace-nowrap">
              {article.simMode === 'official-prop-sandbox'
                ? valA === 1
                  ? '1 · Code'
                  : valA === 2
                    ? '2 · CLI'
                    : '3 · Default'
                : `${valA} ${cfg.unitA}`}
            </strong>
          </div>
          <input
            type="range"
            min={cfg.minA}
            max={cfg.maxA}
            step={cfg.stepA}
            value={valA}
            onChange={(e) => setValA(Number(e.target.value))}
            className="w-full accent-indigo-500 cursor-pointer"
          />
          <div className="flex justify-between font-mono text-[9.5px] text-[var(--text-muted)]">
            <span>
              {article.simMode === 'official-prop-sandbox'
                ? '1 · Code'
                : `${cfg.minA} ${cfg.unitA}`}
            </span>
            <span>
              {article.simMode === 'official-prop-sandbox'
                ? '3 · Default'
                : `${cfg.maxA} ${cfg.unitA}`}
            </span>
          </div>
        </label>

        {cfg.labelB && (
          <label className="space-y-1.5 text-xs">
            <div className="flex justify-between font-mono">
              <span className="font-semibold text-[var(--text-secondary)]">{cfg.labelB}</span>
              <strong className="text-sky-600 dark:text-sky-300">
                {valB} {cfg.unitB}
              </strong>
            </div>
            <input
              type="range"
              min={cfg.minB}
              max={cfg.maxB}
              step={cfg.stepB}
              value={valB}
              onChange={(e) => setValB(Number(e.target.value))}
              className="w-full accent-sky-500 cursor-pointer"
            />
            <div className="flex justify-between font-mono text-[9.5px] text-[var(--text-muted)]">
              <span>
                {cfg.minB} {cfg.unitB}
              </span>
              <span>
                {cfg.maxB} {cfg.unitB}
              </span>
            </div>
          </label>
        )}

        {cfg.toggleLabel && (
          <div className="flex items-center">
            <button
              type="button"
              onClick={() => setFlag((v) => !v)}
              className={`flex w-full cursor-pointer items-center justify-between rounded-xl border px-3.5 py-2.5 text-left font-mono text-[11px] font-bold transition ${
                flag
                  ? 'border-emerald-500/50 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
              }`}
            >
              <span className="pr-2">{cfg.toggleLabel}</span>
              <span
                className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] ${
                  flag ? 'bg-emerald-500 text-slate-950' : 'bg-[var(--bg-elevated)]'
                }`}
              >
                {flag ? 'ON' : 'OFF'}
              </span>
            </button>
          </div>
        )}
      </div>

      {/* Mode-Specific Live Animated Visual Canvas */}
      <div className="stage-dots bg-[var(--bg-stage)] p-5">
        {article.simMode === 'pod-memory-ram' && (
          <PodMemorySimCanvas confId={article.confId} valA={valA} valB={valB} flag={flag} />
        )}
        {article.simMode === 'shuffle-dag-aqe' && (
          <ShuffleAqeSimCanvas confId={article.confId} valA={valA} valB={valB} flag={flag} />
        )}
        {article.simMode === 'join-broadcast' && (
          <JoinBroadcastSimCanvas confId={article.confId} valA={valA} valB={valB} flag={flag} />
        )}
        {article.simMode === 'io-pruning-files' && (
          <IoPruningSimCanvas confId={article.confId} valA={valA} valB={valB} flag={flag} />
        )}
        {article.simMode === 'elasticity-ipc-speculation' && (
          <ElasticityIpcSimCanvas confId={article.confId} valA={valA} valB={valB} flag={flag} />
        )}
        {article.simMode === 'official-prop-sandbox' && article.simOfficialMeta && (
          <OfficialPropSimCanvas
            meta={article.simOfficialMeta}
            valA={valA}
            valB={valB}
            flag={flag}
          />
        )}
      </div>
    </section>
  );
};

/* ============================================================================
 * ENGINE 1: Pod, JVM Heap, Compressed Oops, Driver & Overhead Simulator
 * ========================================================================== */
const PodMemorySimCanvas: React.FC<{
  confId: string;
  valA: number;
  valB: number;
  flag: boolean;
}> = ({ confId, valA, valB, flag }) => {
  // Compute realistic diagnostics per confId
  let heapGb = 20;
  let overheadPct = 20;
  let cores = 5;
  let storageFracPct = 50;
  let memFracPct = 60;
  let alertMsg: string | null = null;
  let statusTone: 'good' | 'warn' | 'bad' = 'good';
  let metrics: [string, string][] = [];

  if (confId === 'conf-executor-cores') {
    cores = valA;
    heapGb = valB;
    const oopsOk = heapGb <= 31;
    const gcPct = cores > 7 ? Math.min(45, (cores - 5) * 4 + (oopsOk ? 0 : 12)) : oopsOk ? 2 : 9;
    if (cores >= 8) {
      statusTone = 'bad';
      alertMsg = `Fat Executor GC Storm (${cores} threads!): Stop-The-World pauses hit ${gcPct}% & starve NIC I/O.`;
    } else if (!oopsOk) {
      statusTone = 'bad';
      alertMsg = `Heap ${heapGb} GB > 31 GB Cliff: Compressed Oops OFF — 64-bit pointer bloat loses ~20% RAM!`;
    } else if (cores <= 2) {
      statusTone = 'warn';
      alertMsg = `Tiny Executor (${cores} core): Broadcast variables replicated 4x more across redundant JVMs.`;
    }
    metrics = [
      ['Concurrent Task Slots', `${cores} slots / JVM`],
      ['Compressed Oops (32-bit)', oopsOk ? 'SAFE ✓' : 'OFF (BLOAT!)'],
      ['Estimated GC Overhead', `${gcPct}% task time`],
      ['Recommended Target', '4–5 cores · <= 29 GB'],
    ];
  } else if (confId === 'conf-executor-overhead') {
    overheadPct = valA;
    heapGb = valB;
    cores = 4;
    const overheadGb = Number(((heapGb * overheadPct) / 100).toFixed(1));
    const nativeNeedGb = flag ? 4.4 : 1.5; // Arrow/Python requires ~4.4 GB OS RAM
    const exit137 = nativeNeedGb > overheadGb;
    if (exit137) {
      statusTone = 'bad';
      alertMsg = `💥 LINUX SIGKILL EXIT CODE 137! Native Python/Arrow (${nativeNeedGb} GB) exceeds Overhead (${overheadGb} GB)!`;
    } else if (heapGb > 30) {
      statusTone = 'warn';
      alertMsg = `Heap approaching 32 GB Compressed Oops boundary.`;
    }
    metrics = [
      ['JVM Heap (spark.executor.memory)', `${heapGb} GB`],
      ['Allocated memoryOverhead', `${overheadGb} GB (${overheadPct}%)`],
      ['Actual Native/Python/Arrow Demand', `${nativeNeedGb} GB`],
      ['Total Kubernetes Pod Ceiling', `${(heapGb + overheadGb).toFixed(1)} GB`],
    ];
  } else if (confId === 'conf-driver-memory') {
    heapGb = valA;
    const resultGb = Number((valB / 1024).toFixed(2));
    const oomDriver = resultGb > heapGb * 0.65 || (flag && resultGb >= 1.2 && heapGb < 8);
    if (oomDriver) {
      statusTone = 'bad';
      alertMsg = `💥 DRIVER OutOfMemoryError! Result/Broadcast (${resultGb} GB) + AST Plans overwhelmed ${heapGb} GB Driver!`;
    } else if (heapGb <= 2) {
      statusTone = 'warn';
      alertMsg = `Thin ${heapGb} GB Driver vulnerable on Delta metadata logs & concurrent broadcasts.`;
    }
    metrics = [
      ['Driver Heap', `${heapGb} GB`],
      ['Broadcast / Result Pressure', `${valB} MB`],
      ['Catalyst + Delta Metadata Headroom', `${Math.max(0.2, heapGb - resultGb).toFixed(1)} GB`],
      ['Guardrail Advice', 'Keep .collect() off · maxResultSize=4g'],
    ];
  } else if (confId === 'conf-memory-fraction') {
    storageFracPct = valA;
    memFracPct = valB;
    const cacheDemand = flag ? 55 : 15;
    const spillGb = storageFracPct >= 60 ? 64 : cacheDemand > 45 && storageFracPct > 40 ? 32 : 0;
    if (spillGb > 0) {
      statusTone = 'bad';
      alertMsg = `Execution Starvation -> ${spillGb} GB Shuffle Disk Spill! Lower storageFraction or unpersist unused DFs.`;
    }
    metrics = [
      ['Unified Memory Pool', `${memFracPct}% of Heap`],
      ['Protected Storage Floor', `${storageFracPct}% of Unified`],
      ['Guaranteed Execution Buffer', `${100 - storageFracPct}% of Unified`],
      ['Projected Shuffle Disk Spill', spillGb > 0 ? `${spillGb} GB (SLOW!)` : '0 GB ✓'],
    ];
  } else {
    // conf-g1gc-oops
    heapGb = valA;
    const ihop = valB;
    const oopsOk = heapGb <= 31;
    const maxPauseMs = !flag ? (heapGb > 30 ? 14200 : 6500) : ihop > 45 ? 1800 : 180;
    if (!oopsOk || maxPauseMs > 5000) {
      statusTone = 'bad';
      alertMsg = !oopsOk
        ? `Crossed 32 GB Compressed Oops Cliff (${heapGb} GB)! + ${flag ? '' : 'Legacy Full-GC '}stalls (${(maxPauseMs / 1000).toFixed(1)}s pauses).`
        : `Stop-The-World Full GC pause (${(maxPauseMs / 1000).toFixed(1)}s) triggers Executor Heartbeat Timeout!`;
    }
    metrics = [
      ['Heap Size (-Xmx)', `${heapGb} GB`],
      ['32-bit Compressed Oops', oopsOk ? 'Active (Compact) ✓' : 'Disabled (64-bit bloat)'],
      ['Garbage Collector', flag ? `G1GC (IHOP=${ihop}%)` : 'ParallelGC (Full Sweeps)'],
      ['Max GC Pause Latency', maxPauseMs >= 1000 ? `${(maxPauseMs / 1000).toFixed(1)}s (DANGER)` : `${maxPauseMs} ms ✓`],
    ];
  }

  return (
    <div className="space-y-4 font-mono text-xs">
      <div className="grid items-center gap-3 md:grid-cols-11">
        {/* Left Node: Driver */}
        <div className="md:col-span-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-node)] p-3.5 space-y-1.5">
          <div className="font-bold text-orange-600 dark:text-orange-400">Driver / Control</div>
          <div className="text-[10px] text-[var(--text-secondary)]">
            {confId === 'conf-driver-memory'
              ? `Heap: ${valA} GB · Result: ${valB} MB`
              : 'DAGScheduler & MapTracker'}
          </div>
        </div>

        {/* Center Animated FlowPipe */}
        <div className="md:col-span-2">
          <FlowPipe
            label={
              statusTone === 'bad' && confId === 'conf-driver-memory'
                ? 'ALL Data Floods Driver!'
                : statusTone === 'bad'
                  ? 'Heartbeat Stalled!'
                  : 'Task Stream OK'
            }
            tone={statusTone === 'bad' ? 'rose' : statusTone === 'warn' ? 'amber' : 'emerald'}
            reverse={statusTone === 'bad' && confId === 'conf-driver-memory'}
            active
            packets={statusTone === 'bad' ? 3 : 2}
            durationSec={statusTone === 'bad' ? 0.9 : 1.5}
          />
        </div>

        {/* Right Node: Live Executor Pod Anatomy */}
        <div
          className={`md:col-span-6 rounded-xl border p-4 space-y-3 transition-all ${
            statusTone === 'bad'
              ? 'border-rose-500 bg-rose-500/10 ring-2 ring-rose-500/20'
              : statusTone === 'warn'
                ? 'border-amber-500 bg-amber-500/10'
                : 'border-emerald-500/50 bg-[var(--bg-node)]'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 font-bold text-[var(--text-primary)]">
              <Cpu className="h-4 w-4 text-emerald-500" />
              Pod / JVM Memory Anatomy
            </span>
            <span
              className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                statusTone === 'bad'
                  ? 'bg-rose-500 text-white'
                  : statusTone === 'warn'
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
              }`}
            >
              {statusTone === 'bad' ? 'FAILURE TRIGGERED' : statusTone === 'warn' ? 'SUBOPTIMAL' : 'HEALTHY ✓'}
            </span>
          </div>

          {/* Segmented Memory Bar */}
          <div className="h-6 w-full overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-stage)] flex text-[9.5px] font-bold">
            <div
              className="flex items-center justify-center bg-indigo-500/80 text-white transition-all duration-300"
              style={{ width: `${Math.round((memFracPct * (100 - storageFracPct)) / 100)}%` }}
              title="Execution Shuffle/Sort Pool"
            >
              Exec
            </div>
            <div
              className="flex items-center justify-center bg-sky-500/75 text-white transition-all duration-300"
              style={{ width: `${Math.round((memFracPct * storageFracPct) / 100)}%` }}
              title="Storage Cache Floor"
            >
              Cache
            </div>
            <div
              className="flex items-center justify-center bg-slate-500/50 text-white transition-all duration-300"
              style={{ width: `${Math.max(15, 80 - memFracPct)}%` }}
              title="User & Reserved RAM"
            >
              User
            </div>
            <div
              className={`flex items-center justify-center text-white transition-all duration-300 ${
                statusTone === 'bad' && confId === 'conf-executor-overhead' ? 'bg-rose-500 animate-pulse' : 'bg-amber-500/85'
              }`}
              style={{ width: `${Math.min(35, Math.max(12, overheadPct))}%` }}
              title="Off-Heap Container Overhead"
            >
              Off-Heap
            </div>
          </div>

          {confId === 'conf-executor-cores' && (
            <div className="flex flex-wrap gap-1 pt-0.5">
              {Array.from({ length: cores }).map((_, idx) => (
                <span
                  key={idx}
                  className={`rounded border px-1.5 py-0.5 text-[9.5px] font-bold ${
                    cores > 7
                      ? 'border-rose-500/50 bg-rose-500/15 text-rose-600 dark:text-rose-300'
                      : 'border-emerald-500/40 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                  }`}
                >
                  C{idx + 1}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {alertMsg && (
        <div
          className={`flex items-start gap-2 rounded-xl border p-3 text-xs font-semibold ${
            statusTone === 'bad'
              ? 'border-rose-500/50 bg-rose-500/12 text-rose-700 dark:text-rose-200'
              : 'border-amber-500/50 bg-amber-500/12 text-amber-800 dark:text-amber-200'
          }`}
        >
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{alertMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {metrics.map(([k, v]) => (
          <div key={k} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-node)] p-2.5">
            <div className="text-[9.5px] text-[var(--text-muted)]">{k}</div>
            <div className="mt-0.5 text-[11.5px] font-bold text-[var(--text-primary)]">{v}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ============================================================================
 * ENGINE 2: Shuffle Partitions, Netty Retries & AQE Skew Simulator
 * ========================================================================== */
const ShuffleAqeSimCanvas: React.FC<{
  confId: string;
  valA: number;
  valB: number;
  flag: boolean;
}> = ({ confId, valA, valB, flag }) => {
  const isSkewMode = confId === 'conf-aqe-skew';
  const isRetryMode = confId === 'conf-reducer-in-flight';
  const isAqeCoalesce = confId === 'conf-aqe-enabled';

  let bars = [35, 40, 38, 42, 36, 39];
  let statusText = 'Healthy Balanced Shuffle ✓';
  let statusBad = false;
  let metrics: [string, string][] = [];

  if (confId === 'conf-shuffle-partitions') {
    const mbPerPart = Math.round((valB * 1024) / Math.max(1, valA));
    const spillGb = mbPerPart > 1500 ? Math.round(((mbPerPart - 1200) * valA) / 1024 / 8) : 0;
    const heightPct = Math.min(100, Math.max(15, Math.round((mbPerPart / 2500) * 100)));
    bars = [heightPct, heightPct - 4, heightPct + 2, heightPct - 2, heightPct + 3, heightPct - 3];
    statusBad = spillGb > 0 || valA > 8500;
    statusText =
      spillGb > 0
        ? `⚠️ ${mbPerPart} MB/partition overflows slot RAM -> ${spillGb} GB Disk Spill!`
        : valA > 8500
          ? `⚠️ ${valA.toLocaleString()} partitions bloat Driver MapOutputTracker RPC!`
          : `Smooth ${mbPerPart} MB/partition · 0 Disk Spill ✓`;
    metrics = [
      ['Partition Size Target', `${mbPerPart} MB / task`],
      ['Driver RPC Tracking', valA > 8000 ? 'Bloated ⚠️' : 'Lean ✓'],
      ['Shuffle Disk Spill', spillGb > 0 ? `${spillGb} GB (SLOW!)` : '0 GB ✓'],
      ['AQE Post-Shrink', flag ? 'Auto-Coalesced ✓' : 'Fixed Output Files'],
    ];
  } else if (isRetryMode) {
    const windowSec = valB * 10;
    const survived = !flag || (valB >= 6 && valA <= 4);
    statusBad = !survived;
    bars = survived ? [40, 42, 38, 45, 41, 39] : [40, 95, 42, 95, 40, 38];
    statusText = survived
      ? `Spot/GC glitch survived smoothly (${valA} concurrent reqs · ${windowSec}s backoff runway ✓)`
      : `💥 FetchFailedException! Concurrency=${valA} overwhelmed Netty & ${windowSec}s retry window expired!`;
    metrics = [
      ['Netty Socket Bursts', `${valA} parallel reqs`],
      ['Max Retry Patience', `${windowSec}s (${valB} retries)`],
      ['Off-Heap Buffer Stress', valA > 5 ? 'High Risk ⚠️' : 'Low & Safe ✓'],
      ['Stage Outcome', survived ? 'Succeeded ✓' : 'Stage Aborted ❌'],
    ];
  } else if (isAqeCoalesce) {
    // Filtering 500 GB -> 200 MB post filter
    const outputFiles = flag ? Math.max(2, Math.ceil(200 / valB)) : valA;
    statusBad = !flag && outputFiles >= 400;
    bars = flag ? [55, 52, 0, 0, 0, 0] : [18, 16, 17, 15, 19, 14];
    statusText = flag
      ? `AQE merged ${valA} sparse slices into ${outputFiles} clean ~${valB} MB files ✓`
      : `AQE OFF: Wrote ${valA} tiny ~100 KB files choking cloud S3 metadata!`;
    metrics = [
      ['Pre-Shuffle Slices', `${valA} slices`],
      ['Actual Data After Filter', '~200 MB'],
      ['Final S3 Files Written', `${outputFiles.toLocaleString()} files`],
      ['Cloud Listing Speed', flag ? 'Instant ✓' : 'Sluggish (Small-File Trap!)'],
    ];
  } else {
    // conf-aqe-skew
    const skewTriggered = valA > valB;
    if (flag && skewTriggered) {
      bars = [35, 38, 42, 42, 40, 36]; // Skew split evenly into balanced chunks!
      statusBad = false;
      statusText = `AQE Detected ${valA}x > ${valB}x Factor: Auto-split Giant Task #3 into Balanced Chunks ✓`;
    } else {
      bars = [24, 22, 100, 26, 25, 21];
      statusBad = true;
      statusText = flag
        ? `Skew Factor ${valB}x too high for ${valA}x skew -> Task #3 remains giant & spills!`
        : `💥 99% STUCK TASK: Partition #3 takes ${valA}x longer than peers while cluster sits idle!`;
    }
    metrics = [
      ['Measured Max/Median Skew', `${valA}x`],
      ['Skew Split Threshold', `${valB}x factor`],
      ['Task #3 Execution Shape', flag && skewTriggered ? 'Split Across Cores ✓' : '1 Giant Straggler!'],
      ['Join Spill Risk', statusBad ? '48 GB Spill ❌' : 'Eliminated ✓'],
    ];
  }

  return (
    <div className="space-y-4 font-mono text-xs">
      <div className="grid items-center gap-3 md:grid-cols-11">
        <div className="md:col-span-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-node)] p-3.5 text-center space-y-1">
          <div className="font-bold text-indigo-600 dark:text-indigo-300">Stage 0 Mappers</div>
          <div className="text-[10px] text-[var(--text-muted)]">Writes `.data` + `.index`</div>
        </div>

        <div className="md:col-span-2">
          <FlowPipe
            label={statusBad ? 'Congested / Heavy!' : 'Netty Exchange ✓'}
            tone={statusBad ? 'rose' : 'indigo'}
            active
            packets={statusBad ? 3 : 2}
            durationSec={statusBad ? 0.8 : 1.4}
          />
        </div>

        <div
          className={`md:col-span-6 rounded-xl border p-4 space-y-3 ${
            statusBad ? 'border-rose-500/60 bg-rose-500/8' : 'border-emerald-500/45 bg-[var(--bg-node)]'
          }`}
        >
          <div className="flex justify-between font-bold text-[11px]">
            <span>Stage 1 Reducer Tasks</span>
            <span className={statusBad ? 'text-rose-500' : 'text-emerald-600 dark:text-emerald-400'}>
              {isSkewMode && flag && valA > valB ? 'Skew Split Active' : 'Partition Load'}
            </span>
          </div>

          <div className="flex h-24 items-end gap-2 pt-2">
            {bars.map((pct, i) => (
              <div key={i} className="flex flex-1 flex-col items-center gap-1 h-full justify-end">
                {pct > 0 ? (
                  <div
                    className={`w-full rounded-t-md transition-all duration-300 ${
                      pct >= 85
                        ? 'bg-rose-500 animate-pulse'
                        : pct <= 20 && isAqeCoalesce && !flag
                          ? 'bg-amber-400'
                          : 'bg-emerald-500'
                    }`}
                    style={{ height: `${pct}%` }}
                  />
                ) : (
                  <div className="w-full h-1 rounded bg-slate-500/20" title="Coalesced away!" />
                )}
                <span className="text-[9.5px] text-[var(--text-muted)]">
                  {pct === 0 ? 'Merged' : `P${i}`}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div
        className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
          statusBad
            ? 'border-rose-500/50 bg-rose-500/12 text-rose-700 dark:text-rose-200'
            : 'border-emerald-500/45 bg-emerald-500/12 text-emerald-700 dark:text-emerald-200'
        }`}
      >
        {statusText}
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {metrics.map(([k, v]) => (
          <div key={k} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-node)] p-2.5">
            <div className="text-[9.5px] text-[var(--text-muted)]">{k}</div>
            <div className="mt-0.5 text-[11.5px] font-bold text-[var(--text-primary)]">{v}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ============================================================================
 * ENGINE 3: Broadcast vs SortMergeJoin & Timeout Simulator
 * ========================================================================== */
const JoinBroadcastSimCanvas: React.FC<{
  confId: string;
  valA: number;
  valB: number;
  flag: boolean;
}> = ({ confId, valA, valB, flag }) => {
  const isTimeout = confId === 'conf-broadcast-timeout';

  if (isTimeout) {
    const effectiveBuildSec = flag ? Math.round(valB * 0.25) : valB;
    const timedOut = effectiveBuildSec > valA;
    return (
      <div className="space-y-4 font-mono text-xs">
        <div className="grid items-center gap-3 md:grid-cols-11">
          <div className="md:col-span-3 rounded-xl border border-indigo-500/40 bg-[var(--bg-node)] p-3.5">
            <div className="font-bold text-indigo-600 dark:text-indigo-300">Subquery Cohort Branch</div>
            <div className="mt-1 text-[10.5px] text-[var(--text-secondary)]">
              Build duration: <strong>{effectiveBuildSec}s</strong>
              {flag ? ' (Pre-cached ✓)' : ''}
            </div>
          </div>

          <div className="md:col-span-3">
            <FlowPipe
              label={timedOut ? `Timed Out @ ${valA}s!` : `Collected < ${valA}s ✓`}
              tone={timedOut ? 'rose' : 'emerald'}
              active
              packets={timedOut ? 1 : 3}
            />
          </div>

          <div
            className={`md:col-span-5 rounded-xl border p-4 ${
              timedOut
                ? 'border-rose-500 bg-rose-500/12 text-rose-700 dark:text-rose-200'
                : 'border-emerald-500/50 bg-[var(--bg-node)]'
            }`}
          >
            <div className="font-bold">Driver Broadcast Future Timer</div>
            <p className="mt-1 text-[11px]">
              {timedOut
                ? `💥 SparkException: Could not execute broadcast in ${valA} secs! Subquery needed ${effectiveBuildSec}s.`
                : `Succeeded comfortably in ${effectiveBuildSec}s out of ${valA}s allowed budget ✓`}
            </p>
          </div>
        </div>
      </div>
    );
  }

  // conf-auto-broadcast
  const willBroadcast = valB <= valA;
  const heapUsageMb = flag ? valB * 5 : valB * 1.6;
  const oomBroadcast = willBroadcast && heapUsageMb > 450;

  return (
    <div className="space-y-4 font-mono text-xs">
      <div className="grid items-center gap-3 md:grid-cols-12">
        <div className="md:col-span-4 space-y-2">
          <div className="rounded-xl border border-orange-500/40 bg-[var(--bg-node)] p-3">
            <div className="font-bold text-orange-600 dark:text-orange-300">Shipments Fact (900 GB)</div>
            <div className="text-[10px] text-[var(--text-muted)]">
              {willBroadcast ? '0 GB Network Shuffle ✓' : '⚠️ Full 900 GB Network Shuffle!'}
            </div>
          </div>
          <div className="rounded-xl border border-indigo-500/40 bg-[var(--bg-node)] p-3">
            <div className="font-bold text-indigo-600 dark:text-indigo-300">
              Hub Dim ({valB} MB on disk)
            </div>
            <div className="text-[10px] text-[var(--text-muted)]">
              Threshold = {valA} MB · RAM Map ≈ {Math.round(heapUsageMb)} MB
            </div>
          </div>
        </div>

        <div className="md:col-span-4 space-y-2.5">
          <FlowPipe
            label={willBroadcast ? 'Fact Stays Local ✓' : '900 GB SortMerge Shuffle!'}
            tone={willBroadcast ? 'emerald' : 'amber'}
            active={!willBroadcast}
            packets={3}
          />
          <FlowPipe
            label={
              oomBroadcast
                ? 'Heap Map Bloat -> OOM!'
                : willBroadcast
                  ? 'TorrentBroadcast Copy →'
                  : 'Dim SortMerge Shuffle'
            }
            tone={oomBroadcast ? 'rose' : willBroadcast ? 'indigo' : 'amber'}
            active
            packets={2}
          />
        </div>

        <div
          className={`md:col-span-4 rounded-xl border p-4 space-y-1.5 ${
            oomBroadcast
              ? 'border-rose-500 bg-rose-500/12 text-rose-700 dark:text-rose-200'
              : willBroadcast
                ? 'border-emerald-500/50 bg-emerald-500/10'
                : 'border-amber-500/50 bg-amber-500/10'
          }`}
        >
          <div className="font-bold text-[var(--text-primary)]">
            {oomBroadcast
              ? 'Driver / Executor Heap OOM!'
              : willBroadcast
                ? 'Strategy: BroadcastHashJoin'
                : 'Strategy: SortMergeJoin'}
          </div>
          <p className="text-[11px] text-[var(--text-secondary)]">
            {oomBroadcast
              ? `Uncompressed ${Math.round(heapUsageMb)} MB HashedRelation overflows Driver/Executor heap! Lower threshold or force SortMerge.`
              : willBroadcast
                ? `Because ${valB} MB <= ${valA} MB, zero Fact bytes cross the network (~4 min runtime)!`
                : `Because ${valB} MB > ${valA} MB, Spark shuffles BOTH 900 GB Fact + ${valB} MB Dim (~34 min)!`}
          </p>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * ENGINE 4: Cloud I/O Bin-Packing, Pruning & Delta OptimizeWrite Simulator
 * ========================================================================== */
const IoPruningSimCanvas: React.FC<{
  confId: string;
  valA: number;
  valB: number;
  flag: boolean;
}> = ({ confId, valA, valB, flag }) => {
  let leftTitle = 'S3 Source Layout';
  let leftDesc = '';
  let pipeLabel = '';
  let rightTitle = '';
  let rightDesc = '';
  let tone: 'emerald' | 'amber' | 'rose' = 'emerald';

  if (confId === 'conf-max-partition-bytes') {
    const fileCount = flag ? 62000 : 1000;
    const avgFileMb = flag ? 2 : 1024;
    const tasks = flag
      ? Math.max(1, Math.ceil((fileCount * (avgFileMb + valB)) / valA))
      : Math.max(1, Math.ceil((fileCount * avgFileMb) / valA));
    const filesPerTask = Math.max(1, Math.round(fileCount / tasks));
    const tooManyTasks = tasks > 4000;
    const unpaddedOpenStall = flag && valB < 2 && filesPerTask >= 25;
    const hasStall = tooManyTasks || unpaddedOpenStall;

    tone = hasStall ? 'rose' : tasks > 3000 ? 'amber' : 'emerald';
    leftTitle = `${fileCount.toLocaleString()} S3 Files (${avgFileMb} MB avg)`;
    leftDesc = `maxPartitionBytes=${valA}M · openCost=${valB}M`;
    pipeLabel = `${tasks.toLocaleString()} Read Tasks Scheduled`;
    rightTitle = hasStall ? 'S3 Open/Close Metadata Stall!' : 'Clean Balanced Tasks ✓';
    rightDesc = tooManyTasks
      ? `Spawns ${tasks.toLocaleString()} tiny read tasks -> Driver scheduler & S3 GET metadata stall!`
      : unpaddedOpenStall
        ? `openCost=${valB}M jams ${filesPerTask} tiny files sequentially inside every single task -> S3 HTTP handshake stall!`
        : `Balanced into ${tasks.toLocaleString()} tasks (~${filesPerTask} files/task · ~${Math.round((fileCount * avgFileMb) / tasks)} MB/task) ✓`;
  } else if (confId === 'conf-parquet-pushdown-dpp') {
    const scannedFolders = flag ? Math.max(1, Math.round((valB * valA) / 100)) : valB;
    const skippedPct = Math.round(((valB - scannedFolders) / valB) * 100);
    tone = skippedPct >= 50 ? 'emerald' : 'rose';
    leftTitle = `${valB} Partition Folders (14 TB)`;
    leftDesc = `Query needs ${valA}% of folders`;
    pipeLabel = flag ? `Pruned ${skippedPct}% I/O ✓` : '100% Full Scan!';
    rightTitle = `Reading ${scannedFolders} Folders Only`;
    rightDesc = flag
      ? `Dynamic Partition Pruning skipped ${valB - scannedFolders} unrelated S3 folders completely!`
      : `DPP disabled or column wrapped in UDF -> Brute-force scanning ALL ${valB} folders!`;
  } else {
    // conf-delta-optimize-write
    const filesPerRun = flag ? valB * 2 : valA * valB;
    tone = filesPerRun > 2000 ? 'rose' : 'emerald';
    leftTitle = `${valA} Active Writers`;
    leftDesc = `partitionBy() across ${valB} folders`;
    pipeLabel = flag ? 'OptimizeWrite Pre-Pack ✓' : 'Unaligned Direct Dump!';
    rightTitle = `${filesPerRun.toLocaleString()} Cloud Files Created/Run`;
    rightDesc = flag
      ? `Pre-write bin-packing produces ~2 clean 128 MB+ files per folder (${filesPerRun} total) ✓`
      : `P × K multiplication dumps ${filesPerRun.toLocaleString()} tiny fragmented files -> Dashboard timeout!`;
  }

  return (
    <div className="space-y-4 font-mono text-xs">
      <div className="grid items-center gap-3 md:grid-cols-11">
        <div className="md:col-span-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-node)] p-4 space-y-1">
          <div className="flex items-center gap-1.5 font-bold text-sky-600 dark:text-sky-300">
            <HardDrive className="h-4 w-4" />
            {leftTitle}
          </div>
          <div className="text-[10.5px] text-[var(--text-secondary)]">{leftDesc}</div>
        </div>

        <div className="md:col-span-3">
          <FlowPipe label={pipeLabel} tone={tone} active packets={tone === 'rose' ? 3 : 2} />
        </div>

        <div
          className={`md:col-span-4 rounded-xl border p-4 space-y-1.5 ${
            tone === 'rose'
              ? 'border-rose-500 bg-rose-500/12 text-rose-700 dark:text-rose-200'
              : tone === 'amber'
                ? 'border-amber-500 bg-amber-500/12 text-amber-800 dark:text-amber-200'
                : 'border-emerald-500/50 bg-emerald-500/10'
          }`}
        >
          <div className="flex items-center gap-1.5 font-bold">
            <Database className="h-4 w-4" />
            {rightTitle}
          </div>
          <p className="text-[11px]">{rightDesc}</p>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * ENGINE 5: Dynamic Allocation, Kryo, Arrow IPC & Speculation Simulator
 * ========================================================================== */
const ElasticityIpcSimCanvas: React.FC<{
  confId: string;
  valA: number;
  valB: number;
  flag: boolean;
}> = ({ confId, valA, valB, flag }) => {
  let titleLeft = '';
  let bodyLeft = '';
  let pipeLabel = '';
  let tone: 'emerald' | 'amber' | 'rose' | 'indigo' = 'emerald';
  let titleRight = '';
  let bodyRight = '';

  if (confId === 'conf-dynamic-allocation') {
    titleLeft = `K8s Burst: 4 → ${valA} Executors`;
    bodyLeft = `Idle timeout: ${valB}s`;
    if (flag) {
      tone = 'emerald';
      pipeLabel = 'shuffleTracking Pinnning ✓';
      titleRight = '58% Cost Saved · 0 Lost Shuffles';
      bodyRight = 'Driver pins Executors holding live Stage 0–2 shuffle blocks and scales idle ones down safely!';
    } else {
      tone = 'rose';
      pipeLabel = 'No Shuffle Service / Tracking!';
      titleRight = '💥 FetchFailedException on Scale-Down!';
      bodyRight = 'Kubernetes kills idle pods whose local ephemeral NVMe still holds active Stage 0 shuffle files!';
    }
  } else if (confId === 'conf-kryo-serializer') {
    const bufferTooSmall = flag && valB < 256 && valA > 150;
    titleLeft = `${valA}M Graph / ML Objects`;
    bodyLeft = `Kryo Max Buffer: ${valB} MB`;
    if (bufferTooSmall) {
      tone = 'rose';
      pipeLabel = 'Buffer Overflow!';
      titleRight = '💥 KryoException: Buffer Overflow';
      bodyRight = `Large broadcast/ML objects exceed ${valB} MB kryoserializer.buffer.max! Raise to 512m.`;
    } else if (flag) {
      const sizeGb = Math.round(valA * 0.39);
      tone = 'emerald';
      pipeLabel = 'Kryo Compact Stream ✓';
      titleRight = `${sizeGb} GB Compact Footprint (4x Smaller)`;
      bodyRight = 'Eliminates Java class descriptors; GraphX & RDD caches run 3.2x faster!';
    } else {
      const sizeGb = Math.round(valA * 1.55);
      tone = 'amber';
      pipeLabel = 'Slow Java ObjectOutputStream';
      titleRight = `${sizeGb} GB Java Bloat (Spilling!)`;
      bodyRight = 'Default JavaSerializer wastes CPU & 4x cache RAM compared to Kryo.';
    }
  } else if (confId === 'conf-arrow-ipc') {
    const oomArrow = flag && valA > 50000;
    titleLeft = `Processing ${valB}M Rows in Python`;
    bodyLeft = flag ? `Arrow Vector Batch = ${valA.toLocaleString()} rows` : 'Pickle Row-by-Row Loop';
    if (oomArrow) {
      tone = 'rose';
      pipeLabel = 'Native Batch Too Wide!';
      titleRight = '⚠️ High Native RSS Risk (Exit 137)';
      bodyRight = `${valA.toLocaleString()} rows/batch buffers excess off-heap RAM! Keep maxRecordsPerBatch ~10,000.`;
    } else if (flag) {
      const mins = Math.max(0.8, Number(((valB / 40) * 3.2).toFixed(1)));
      tone = 'emerald';
      pipeLabel = 'Columnar Arrow IPC (13.7x!)';
      titleRight = `Completed in ~${mins} min ✓`;
      bodyRight = 'Vectorized @pandas_udf crunches 10,000-row NumPy/Pandas chunks with zero row pickling!';
    } else {
      const mins = Math.round((valB / 40) * 44);
      tone = 'rose';
      pipeLabel = '40M Single-Row Pickles!';
      titleRight = `Stalled ~${mins} min (Pickle Bottleneck)`;
      bodyRight = 'Row-by-row @udf burns 90% CPU serializing strings individually across JVM <-> Python!';
    }
  } else if (confId === 'conf-speculation') {
    titleLeft = `Degraded Node A (128 MB Task #88)`;
    bodyLeft = `Trigger after ${valB}% done @ ${valA}x median`;
    if (flag && valA <= 2.1) {
      tone = 'emerald';
      pipeLabel = 'Duplicate Race Launched →';
      titleRight = 'Healthy Node B Wins in <30s ✓';
      bodyRight = 'Spark detects Node A NVMe stall fast, finishes duplicate attempt on Node B, & commits once safely.';
    } else {
      tone = 'amber';
      pipeLabel = flag ? 'Multiplier Too Loose!' : 'Speculation OFF!';
      titleRight = 'Cluster Held Hostage by 1 Slow Disk';
      bodyRight = '400 cores sit idle waiting 40 min for degraded Task #88 (never use for non-idempotent JDBC!).';
    }
  } else if (confId === 'conf-network-timeout') {
    const rpcTooSmall = valB < 256;
    const timeoutTooShort = valA < 180;
    titleLeft = `20,000 Shuffle Blocks · GC Pause 90s`;
    bodyLeft = `network.timeout=${valA}s · rpc.max=${valB} MiB`;
    if (flag && (timeoutTooShort || rpcTooSmall)) {
      tone = 'rose';
      pipeLabel = timeoutTooShort ? 'Heartbeat Window Expired!' : 'RPC Envelope Overflow!';
      titleRight = timeoutTooShort ? 'ExecutorLost: False Death at 90s' : 'SparkException: RPC > maxSize!';
      bodyRight = timeoutTooShort
        ? `GC pause or Netty burst exceeded network.timeout=${valA}s — Driver tore down a healthy executor!`
        : `Serialized MapOutputTracker status (>180 MiB) burst rpc.message.maxSize=${valB} MiB! Raise to 512.`;
    } else {
      tone = 'emerald';
      pipeLabel = 'Healthy Control Plane';
      titleRight = 'Zero False Kills · RPC Safe';
      bodyRight = `10s heartbeats survive bursts comfortably inside ${valA}s timeout and ${valB} MiB RPC ceiling.`;
    }
  } else if (confId === 'conf-task-blacklist') {
    titleLeft = `${valB} Failing Host${valB === 1 ? '' : 's'} on Rack`;
    bodyLeft = `maxFailures=${valA} · excludeOnFailure=${flag ? 'ON' : 'OFF'}`;
    if (valB > 0 && !flag) {
      tone = 'rose';
      pipeLabel = 'Retries Landing on Bad Host!';
      titleRight = `Stage Aborts After ${valA} Retries`;
      bodyRight = 'Free slots on the broken worker keep grabbing retried Task #19 until maxFailures exhausts!';
    } else if (valB > 0 && flag) {
      tone = valA >= 3 ? 'emerald' : 'amber';
      pipeLabel = 'Host Quarantined in 15s';
      titleRight = valA >= 3 ? 'Bad Host Excluded · Stage Succeeds' : 'Low maxFailures Margin';
      bodyRight =
        valA >= 3
          ? 'TaskScheduler sidesteps sick host and routes retries onto healthy peers with zero wasted job hours.'
          : `Broken worker quarantined, though maxFailures=${valA} leaves minimal retry margin.`;
    } else {
      tone = 'emerald';
      pipeLabel = 'All Workers Healthy';
      titleRight = 'Zero Task Failures';
      bodyRight = 'Zero task failures; excludeOnFailure stands guard automatically if a worker disk turns read-only.';
    }
  } else if (confId === 'conf-decommission') {
    const copyEstSec = Math.round(valB * 3.5);
    const fitsGrace = copyEstSec <= valA;
    titleLeft = `Spot Shutdown (${valB} GB Shuffle / Node)`;
    bodyLeft = `Needs ~${copyEstSec}s · forceKill=${valA}s`;
    if (!flag) {
      tone = 'rose';
      pipeLabel = 'Hard SIGKILL Eviction!';
      titleRight = 'FetchFailedException Cascade!';
      bodyRight = `${valB} GB of Stage 0 shuffle outputs vanished with the pod — replaying completed upstream stages!`;
    } else if (!fitsGrace) {
      tone = 'amber';
      pipeLabel = 'Grace Window Too Short!';
      titleRight = 'Partial Migration (Spill Risk)';
      bodyRight = `Transferring ${valB} GB takes ~${copyEstSec}s > ${valA}s kill timeout; bump timeout or attach fallbackStorage!`;
    } else {
      tone = 'emerald';
      pipeLabel = 'Blocks Migrated to Peers';
      titleRight = '0 FetchFailed Replays';
      bodyRight = `${valB} GB of shuffle & RDD blocks evacuated before spot termination (${copyEstSec}s < ${valA}s).`;
    }
  } else if (confId === 'conf-pyspark-worker') {
    const forkOverheadMin = flag ? 3.5 : Math.round((valB / 100) * 3.4);
    const spillRisk = valA < 512;
    titleLeft = `${valB} Python UDF / RDD Tasks`;
    bodyLeft = `worker.memory=${valA} MiB · reuse=${flag ? 'true' : 'false'}`;
    if (!flag || spillRisk) {
      tone = 'rose';
      pipeLabel = !flag ? 'Repeated OS fork() Storm!' : 'Frequent Worker Disk Spill!';
      titleRight = !flag ? `~${forkOverheadMin}m Wasted Importing Python` : 'Worker Spilling Past RAM Cap!';
      bodyRight = !flag
        ? 'Every single task forks fresh python.daemon & reloads libraries; keep worker.reuse=true!'
        : `Aggregations exceed worker.memory=${valA}m -> spilling pickled Python blocks onto worker disk!`;
    } else {
      tone = 'emerald';
      pipeLabel = 'Warm Daemon Pool';
      titleRight = `Completed in ~${forkOverheadMin}m (0 Forks)`;
      bodyRight = `Warm pooled Python workers execute with ${valA}m headroom (ensure overhead >= cores x ${valA}m).`;
    }
  } else if (confId === 'conf-eventlog-ui') {
    const uiHeapMb = Math.round(valA * 4.5 + valB * 0.35);
    const heapDanger = uiHeapMb > 1200 && !flag;
    titleLeft = `${valA}k Tasks · ${valB} Stages Retained`;
    bodyLeft = `Estimated UI Heap: ~${uiHeapMb} MB`;
    if (!flag) {
      tone = heapDanger ? 'rose' : 'amber';
      pipeLabel = 'No EventLog · Pure Driver RAM!';
      titleRight = heapDanger ? '4040 Lost on Crash + Driver UI OOM!' : 'Zero History After Job Exit!';
      bodyRight = heapDanger
        ? `Keeping ${valA}k tasks in Driver JVM without ui.store.path bloats Old Gen until crash — AND no EventLog survives!`
        : 'Once this Driver stops or crashes, localhost:4040 vanishes completely with zero History Server replay.';
    } else {
      tone = valA > 300 ? 'amber' : 'emerald';
      pipeLabel = 'Rolling EventLog + Disk UI';
      titleRight = valA > 300 ? 'Logs Saved (Tighten UI Caps)' : 'History Forever · Flat Driver Heap';
      bodyRight =
        valA > 300
          ? 'History Server has full forensics, though lowering ui.retainedTasks <= 100k keeps Driver heap even leaner.'
          : 'Rolling zstd logs + disk KVStore preserve every stage metric in History Server without Driver bloat.';
    }
  } else if (confId === 'conf-spark-connect') {
    const batchWarn = valA > 12 || valB < 128;
    titleLeft = `Thin Python Client (gRPC :15002)`;
    bodyLeft = `Arrow Batch=${valA} MiB · Inbound=${valB} MiB`;
    if (!flag) {
      tone = 'rose';
      pipeLabel = 'NAT / ALB Idle Socket Dropped!';
      titleRight = 'UNAVAILABLE: TCP Reset at 300s!';
      bodyRight = 'With grpc.keepAlive disabled, cloud load balancers drop quiet Connect streams mid-query without warning!';
    } else if (batchWarn) {
      tone = 'amber';
      pipeLabel = valA > 12 ? 'Heavy Arrow Client Buffer' : 'Tight Proto Inbound Cap';
      titleRight = valA > 12 ? 'Wide 70%-Buffered Chunks' : 'Medium Payloads Risk Cap';
      bodyRight =
        valA > 12
          ? `arrow.maxBatchSize=${valA} MiB streams fewer chunks but spikes Arrow RAM per worker — 4–8 MiB is safer.`
          : `Inbound proto cap (${valB} MiB) risks rejecting large local createDataFrame() plans — bump to 256+ MiB.`;
    } else {
      tone = 'emerald';
      pipeLabel = '60s HTTP2 PING + Arrow IPC';
      titleRight = 'Resilient Remote Connect Stream';
      bodyRight = `HTTP2 keepalives beat NAT timeouts while ${valA} MiB Arrow batches stream results back efficiently.`;
    }
  } else {
    tone = 'amber';
    pipeLabel = 'Simulation Active';
    titleRight = 'Adjust sliders above';
    bodyRight = 'Compare problem presets against optimal configuration values.';
  }

  return (
    <div className="space-y-4 font-mono text-xs">
      <div className="grid items-center gap-3 md:grid-cols-11">
        <div className="md:col-span-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-node)] p-4 space-y-1">
          <div className="flex items-center gap-1.5 font-bold text-indigo-600 dark:text-indigo-300">
            <Zap className="h-4 w-4" />
            {titleLeft}
          </div>
          <div className="text-[10.5px] text-[var(--text-secondary)]">{bodyLeft}</div>
        </div>

        <div className="md:col-span-3">
          <FlowPipe label={pipeLabel} tone={tone} active packets={3} />
        </div>

        <div
          className={`md:col-span-4 rounded-xl border p-4 space-y-1.5 ${
            tone === 'rose'
              ? 'border-rose-500 bg-rose-500/12 text-rose-700 dark:text-rose-200'
              : tone === 'amber'
                ? 'border-amber-500 bg-amber-500/12 text-amber-800 dark:text-amber-200'
                : 'border-emerald-500/50 bg-emerald-500/10'
          }`}
        >
          <div className="font-bold">{titleRight}</div>
          <p className="text-[11px]">{bodyRight}</p>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * ENGINE 6: Official Catalog Property Precedence, Scope & Load Simulator
 * ========================================================================== */
const OfficialPropSimCanvas: React.FC<{
  meta: NonNullable<SparkConfArticle['simOfficialMeta']>;
  valA: number;
  valB: number;
  flag: boolean;
}> = ({ meta, valA, valB, flag }) => {
  const layerName =
    valA === 1
      ? 'Layer #1: SparkConf.set() / Code'
      : valA === 2
        ? 'Layer #2: spark-submit --conf CLI'
        : 'Layer #3: spark-defaults.conf';

  const isBootLocked =
    meta.mutability === 'JVM / Deploy-Time' ||
    meta.mutability === 'Static SQL' ||
    meta.mutability === 'Env Variable';

  const codeAfterBootViolation = flag && valA === 1 && isBootLocked;
  const highScaleUnconfigured = !flag && valB >= 70;

  let tone: 'emerald' | 'amber' | 'rose' = 'emerald';
  let pipeLabel = ':4040 Environment Verified';
  let rightTitle = `${meta.subsystemName} Tuned`;
  let rightDesc = `${meta.propKey} active from ${layerName} handling ${valB}% cluster load.`;

  if (codeAfterBootViolation) {
    tone = 'rose';
    pipeLabel =
      meta.mutability === 'Static SQL' ? 'AnalysisException (Static)!' : 'Boot-Time Only (Ignored)!';
    rightTitle =
      meta.mutability === 'Env Variable'
        ? 'Put Inside conf/spark-env.sh!'
        : `Cannot Mutate ${meta.mutability} After Launch`;
    rightDesc =
      meta.mutability === 'Static SQL'
        ? `Calling spark.conf.set("${meta.propKey}", ...) throws StaticSQLConf error. Move to spark-submit --conf (Layer #2) or Builder.`
        : `JVMs booted before Python code ran. Pass ${meta.propKey} via CLI flags (--conf) or cluster spec before startup.`;
  } else if (!flag) {
    tone = highScaleUnconfigured ? 'rose' : 'amber';
    pipeLabel = `Running Default (${meta.defaultVal})`;
    rightTitle = highScaleUnconfigured ? `Default Bottleneck at ${valB}% Load` : 'Baseline Default Active';
    rightDesc = highScaleUnconfigured
      ? `${meta.subsystemName} relies on fallback (${meta.defaultVal}) under heavy ${valB}% load; explicit tuning recommended.`
      : `Property absent from :4040 Environment tab — Spark evaluates default (${meta.defaultVal}).`;
  } else if (valA === 3 && valB >= 80) {
    tone = 'amber';
    pipeLabel = 'Overridable by Layers #1 & #2';
    rightTitle = 'Active Baseline File (Watch Precedence)';
    rightDesc = `Cluster spark-defaults applies unless --properties-file is passed without --load-spark-defaults.`;
  }

  return (
    <div className="space-y-4 font-mono text-xs">
      <div className="grid items-center gap-3 md:grid-cols-11">
        <div className="md:col-span-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-node)] p-4 space-y-1.5">
          <div className="flex items-center gap-1.5 font-bold text-sky-600 dark:text-sky-300">
            <Cpu className="h-4 w-4 shrink-0" />
            <span className="break-all">{meta.propKey}</span>
          </div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10.5px] text-[var(--text-secondary)]">
            <span>{flag ? layerName : 'Override: OFF (Default)'}</span>
            <span className="whitespace-nowrap text-[var(--text-muted)]">· Load: {valB}%</span>
          </div>
          <div className="text-[10px] text-[var(--text-muted)]">Scope: {meta.mutability}</div>
        </div>

        <div className="md:col-span-3">
          <FlowPipe label={pipeLabel} tone={tone} active packets={tone === 'rose' ? 3 : 2} />
        </div>

        <div
          className={`md:col-span-4 rounded-xl border p-4 space-y-1.5 ${
            tone === 'rose'
              ? 'border-rose-500 bg-rose-500/12 text-rose-700 dark:text-rose-200'
              : tone === 'amber'
                ? 'border-amber-500 bg-amber-500/12 text-amber-800 dark:text-amber-200'
                : 'border-emerald-500/50 bg-emerald-500/10'
          }`}
        >
          <div className="font-bold">{rightTitle}</div>
          <p className="text-[11px] leading-relaxed">{rightDesc}</p>
        </div>
      </div>
    </div>
  );
};

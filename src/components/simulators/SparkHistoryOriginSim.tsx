import React, { useState } from 'react';
import { StoryboardFrame, StoryStep } from '../visuals/StoryboardFrame';
import { FlowPipe } from '../visuals/FlowPipe';
import { useStepAnimation } from '../../hooks/useStepAnimation';
import { Cpu, Database, HardDrive, Layers, Sparkles, Zap } from 'lucide-react';

const CODE = [
  'from pyspark.sql import SparkSession',
  'spark = SparkSession.builder.appName("FirstApp").master("local[*]").getOrCreate()',
  'df = spark.read.parquet("s3a://lake/sales_2025/")',
  'summary = df.filter("amount > 0").groupBy("region").sum("amount")',
  'summary.show()',
];

const STEPS: StoryStep[] = [
  {
    title: '1. The Problem Statement (Pre-2009): MapReduce Disk Bottleneck',
    caption:
      'Hadoop MapReduce scaled across servers, BUT wrote intermediate results to slow HDFS disk on EVERY step — making iterative ML loops and interactive SQL painfully slow.',
    activeLines: [0],
    deepNote:
      'Around 2005 CPU clock speeds stalled while data volume exploded. Hadoop MapReduce solved multi-node storage/compute, yet forced 3x HDFS disk replication between every single Map -> Reduce pass.',
  },
  {
    title: '2. Apache Spark Solution: Keep Working Sets in Cluster RAM',
    caption:
      'Matei Zaharia at UC Berkeley AMPLab built Spark to keep intermediate slices inside Cluster RAM (~100x faster in-memory) and schedule parallel Worker JVMs directly.',
    activeLines: [1, 2],
    deepNote:
      'Instead of replicating every intermediate hop on slow HDFS disk, Spark tracks immutable transformation lineage across distributed partitions — recomputing lost slices automatically while computing in RAM.',
  },
  {
    title: '3. How PySpark Drives SparkSession & Native JVM Execution',
    caption:
      'Your Python script talks over Py4J / Spark Connect to the JVM Driver, which sends lightweight Task specs to Executors reading storage directly and writing final results.',
    activeLines: [1, 3, 4],
    deepNote:
      'Spark is a pure computing engine — it does NOT need Hadoop HDFS! You can run PySpark on a laptop (local[*]), Kubernetes, YARN, Standalone, or Databricks against S3, ADLS, GCS, Kafka, or JDBC.',
  },
];

const TIMELINE = [
  { yr: '2003–06', label: 'Google MapReduce → Hadoop', tag: 'Disk I/O Era' },
  { yr: '2009', label: 'Matei Zaharia @ UC Berkeley AMPLab', tag: 'Spark Born' },
  { yr: '2013–14', label: 'Apache TLP + Databricks + Spark 1.0', tag: 'Unified Stack' },
  { yr: '2016', label: 'Spark 2.0 (SparkSession + Catalyst + Tungsten)', tag: 'DataFrame Era' },
  { yr: '2020–25', label: 'Spark 3.x AQE → Spark 4.0 Connect', tag: 'Adaptive Cloud' },
];

export const SparkHistoryOriginSim: React.FC = () => {
  const anim = useStepAnimation(STEPS.length, 2600);
  const [eraMode, setEraMode] = useState<'mapreduce' | 'spark' | 'stack'>('spark');

  return (
    <StoryboardFrame
      codeLines={CODE}
      steps={STEPS}
      step={anim.step}
      onSelectStep={(i) => {
        anim.setIsPlaying(false);
        anim.setStep(i);
      }}
      isPlaying={anim.isPlaying}
      onTogglePlay={anim.togglePlay}
      onStepBack={anim.stepBack}
      onStepForward={anim.stepForward}
      onReset={anim.reset}
      speed={anim.speed}
      onCycleSpeed={anim.cycleSpeed}
      controls={
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['spark', 'Spark In-Memory Flow'],
              ['mapreduce', 'Before Spark: MapReduce Disk Loop'],
              ['stack', 'Unified 4-Library Stack & Timeline'],
            ] as const
          ).map(([m, label]) => (
            <button
              key={m}
              type="button"
              onClick={() => setEraMode(m)}
              className={`cursor-pointer rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold transition ${
                eraMode === m
                  ? m === 'mapreduce'
                    ? 'border-amber-500/50 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    : 'border-emerald-500/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      }
    >
      {eraMode === 'mapreduce' && (
        <div className="space-y-4 rounded-xl border border-rose-500/35 bg-rose-500/8 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-rose-700 dark:text-rose-300">
              <HardDrive className="h-4 w-4" />
              Hadoop MapReduce Bottleneck (Slow Disk Write After Every Stage)
            </span>
            <span className="rounded bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-800 dark:text-rose-200">
              10x–100x Slower · 3x HDFS Disk Copies
            </span>
          </div>

          <div className="grid items-center gap-2 font-mono text-[11px] md:grid-cols-9">
            <div className="md:col-span-2 rounded-xl border border-indigo-500/40 bg-[var(--bg-node)] p-3 text-center">
              <div className="font-bold text-indigo-600 dark:text-indigo-300">Step 1: Map</div>
              <div className="mt-0.5 text-[10px] text-[var(--text-muted)]">Reads HDFS block</div>
            </div>
            <FlowPipe label="Spill to Disk" tone="rose" active durationSec={2.4} packets={2} />
            <div className="md:col-span-2 rounded-xl border border-rose-500/50 bg-rose-500/15 p-3 text-center">
              <div className="font-bold text-rose-700 dark:text-rose-200">HDFS Disk #1</div>
              <div className="mt-0.5 text-[10px] text-rose-600/80 dark:text-rose-300/80">Slow disk I/O + 3x replication</div>
            </div>
            <FlowPipe label="Re-Read Disk" tone="amber" active durationSec={2.4} packets={2} />
            <div className="md:col-span-2 rounded-xl border border-amber-500/40 bg-[var(--bg-node)] p-3 text-center">
              <div className="font-bold text-amber-700 dark:text-amber-300">Step 2: Reduce → Disk</div>
              <div className="mt-0.5 text-[10px] text-[var(--text-muted)]">Repeats 10x for ML!</div>
            </div>
          </div>

          <p className="text-xs text-[var(--text-secondary)]">
            Every query stage serialized to spinning disks instead of staying in RAM — and teams had to stitch 5 separate engines: <strong>MapReduce</strong> + <strong>Hive</strong> + <strong>Storm</strong> + <strong>Mahout</strong> + <strong>Giraph</strong>.
          </p>
        </div>
      )}

      {eraMode === 'spark' && (
        <div className="space-y-4">
          {/* End-to-End Animated PySpark -> Spark Driver -> Worker RAM -> Storage Flow */}
          <div className="grid items-center gap-3 md:grid-cols-11">
            {/* 1. Python Client */}
            <div
              className={`md:col-span-3 rounded-xl border p-3.5 transition-all duration-300 ${
                anim.step === 0
                  ? 'border-sky-500 bg-sky-500/12 shadow-sm ring-2 ring-sky-500/20'
                  : 'border-sky-500/35 bg-[var(--bg-node)]'
              }`}
            >
              <div className="flex items-center gap-1.5 font-mono text-xs font-bold text-sky-700 dark:text-sky-300">
                <Code2IconFallback />
                1. Your PySpark Script
              </div>
              <div className="mt-2 rounded-lg bg-[#090d16] px-2.5 py-2 font-mono text-[10.5px] text-sky-200">
                df.filter(&quot;amount &gt; 0&quot;)
                <br />
                &nbsp;&nbsp;.groupBy(&quot;region&quot;).sum()
              </div>
              <div className="mt-1.5 font-mono text-[10px] text-[var(--text-muted)]">
                Zero raw rows touch Python!
              </div>
            </div>

            {/* Py4J / Connect Pipe */}
            <div className="md:col-span-2">
              <FlowPipe
                label={anim.step === 0 ? 'Py4J / Connect Plan' : 'Task Specs RPC'}
                tone="sky"
                active={anim.step >= 0}
                durationSec={1.3}
                packets={2}
              />
            </div>

            {/* 2. Worker RAM Cluster */}
            <div
              className={`md:col-span-4 rounded-xl border p-3.5 transition-all duration-300 ${
                anim.step >= 1
                  ? 'border-emerald-500 bg-emerald-500/12 shadow-sm ring-2 ring-emerald-500/20'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-node)] opacity-75'
              }`}
            >
              <div className="flex items-center justify-between font-mono text-xs">
                <span className="inline-flex items-center gap-1.5 font-bold text-emerald-700 dark:text-emerald-300">
                  <Zap className="h-4 w-4" />
                  2. JVM Workers (RAM-First)
                </span>
                <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9.5px] font-bold text-emerald-700 dark:text-emerald-300">
                  {anim.step >= 1 ? 'EXECUTING IN RAM' : 'STANDBY'}
                </span>
              </div>

              <div className="mt-2.5 grid grid-cols-3 gap-1.5 font-mono text-[10px] text-center">
                {[1, 2, 3].map((w) => (
                  <div
                    key={w}
                    className={`rounded-lg border py-2 font-bold transition ${
                      anim.step >= 1
                        ? 'border-emerald-500/50 bg-[var(--bg-stage)] text-emerald-600 dark:text-emerald-300'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-stage)] text-[var(--text-muted)]'
                    }`}
                  >
                    Worker {w} RAM
                  </div>
                ))}
              </div>
              <div className="mt-2 font-mono text-[10px] text-[var(--text-secondary)]">
                {anim.step === 0
                  ? 'Driver plans optimal DAG recipe before reading a single byte.'
                  : anim.step === 1
                    ? 'Filters + Partial Sums stay fused inside JVM RAM (~100x faster!).'
                    : 'Tungsten compiles CPU bytecode & streams final results directly.'}
              </div>
            </div>

            {/* Output Storage Pipe */}
            <div className="md:col-span-2">
              <FlowPipe
                label={anim.step === 2 ? 'Parallel Result ✓' : 'Awaiting Action'}
                tone={anim.step === 2 ? 'emerald' : 'indigo'}
                active={anim.step === 2}
                durationSec={1.2}
                packets={3}
              />
            </div>
          </div>

          {/* Speed Comparison Bar + Cloud Storage Strip */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-node)] p-3 font-mono text-[11px] space-y-2">
              <div className="flex justify-between text-[10px] text-[var(--text-muted)]">
                <span>10-Iteration Job Comparison (RAM vs Disk)</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">~100x speedup</span>
              </div>
              <div className="space-y-1.5">
                <div>
                  <div className="flex justify-between text-[10px]">
                    <span className="text-rose-500">MapReduce (HDFS Disk Loop)</span>
                    <span className="text-rose-500">420s</span>
                  </div>
                  <div className="mt-0.5 h-2 overflow-hidden rounded-full bg-[var(--bg-stage)]">
                    <div className="h-full w-full rounded-full bg-rose-500/75" />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-[10px]">
                    <span className="text-emerald-600 dark:text-emerald-400">Apache Spark (Cluster RAM)</span>
                    <span className="text-emerald-600 dark:text-emerald-400">4.2s</span>
                  </div>
                  <div className="mt-0.5 h-2 overflow-hidden rounded-full bg-[var(--bg-stage)]">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all duration-700"
                      style={{ width: anim.step >= 1 ? '6%' : '2%' }}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-node)] px-3.5 py-2.5 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                <Database className="h-3.5 w-3.5 text-emerald-500" />
                Storage Agnostic Compute Engine
              </span>
              <span className="font-mono text-[10.5px] text-[var(--text-muted)]">
                Reads/Writes: S3 · ADLS · GCS · Delta · Kafka · JDBC (No HDFS required!)
              </span>
              <span className="font-mono text-[10.5px] text-[var(--text-muted)]">
                Runs on: Laptop local[*] · Kubernetes · YARN · Databricks
              </span>
            </div>
          </div>
        </div>
      )}

      {eraMode === 'stack' && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 font-mono text-[11px]">
            {[
              ['Spark SQL', 'DataFrames & Catalyst', 'border-emerald-500/35 text-emerald-600 dark:text-emerald-300'],
              ['Streaming', 'Micro-batch Watermarks', 'border-sky-500/35 text-sky-600 dark:text-sky-300'],
              ['MLlib', 'Pipelines & SparseVectors', 'border-amber-500/35 text-amber-600 dark:text-amber-300'],
              ['GraphX / Frames', 'PageRank & Motifs', 'border-violet-500/35 text-violet-600 dark:text-violet-300'],
            ].map(([name, desc, cls]) => (
              <div key={name} className={`rounded-xl border ${cls} bg-[var(--bg-node)] p-2.5`}>
                <div className="font-bold">{name}</div>
                <div className="mt-0.5 text-[10px] text-[var(--text-muted)]">{desc}</div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-center gap-2 rounded-xl border border-indigo-500/35 bg-indigo-500/10 py-2 font-mono text-xs font-bold text-indigo-700 dark:text-indigo-300">
            <Cpu className="h-4 w-4" />
            SPARK CORE ENGINE (DAG Scheduler · Unified Memory · Py4J/Connect)
          </div>

          <div className="grid gap-1.5 sm:grid-cols-5 font-mono text-[10px]">
            {TIMELINE.map((t) => (
              <div key={t.yr} className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-node)] p-2">
                <div className="font-bold text-emerald-600 dark:text-emerald-400">{t.yr}</div>
                <div className="font-semibold text-[var(--text-primary)] leading-tight mt-0.5">{t.label}</div>
                <div className="text-[9.5px] text-[var(--text-muted)] mt-0.5">{t.tag}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </StoryboardFrame>
  );
};

const Code2IconFallback: React.FC = () => (
  <span className="inline-flex items-center gap-1">
    <Layers className="h-3.5 w-3.5" />
    <Sparkles className="h-3 w-3" />
  </span>
);

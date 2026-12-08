import React, { useState } from 'react';
import { StoryboardFrame, StoryStep } from '../visuals/StoryboardFrame';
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
      'Hadoop MapReduce scaled across servers, BUT wrote intermediate results to slow HDFS disk on EVERY step — making 10-iteration ML loops and ad-hoc analytics painfully slow.',
    activeLines: [0],
    deepNote:
      'Around 2005 CPU clock speeds stalled while data volume exploded. Hadoop MapReduce solved multi-node storage/compute, yet forced 3x HDFS disk writes between every single Map -> Reduce pass and pushed users into a "tool zoo" (Hive + Storm + Mahout + Giraph).',
  },
  {
    title: '2. 2009 UC Berkeley Solution: Apache Spark In-Memory Engine',
    caption:
      'Matei Zaharia at UC Berkeley AMPLab built Spark to keep intermediate working sets inside Cluster RAM (~100x faster in-memory, ~10x faster on disk) and unify SQL, Streaming, ML, & Graphs.',
    activeLines: [1, 2],
    deepNote:
      'Instead of replicating every intermediate step on HDFS disk, Spark tracks immutable transformation lineage across distributed partitions — recomputing lost slices automatically while flying in RAM.',
  },
  {
    title: '3. What Is PySpark & SparkSession? (Python -> JVM Engine)',
    caption:
      'Apache Spark core runs in the JVM (Scala). PySpark is its Python interface: your script calls SparkSession, which talks over Py4J (or Spark Connect gRPC) to run at native cluster speed!',
    activeLines: [1, 3, 4],
    deepNote:
      'Spark is a pure computing engine — it does NOT need Hadoop! You can run PySpark on a laptop (local[*]), Kubernetes, YARN, Standalone, or Databricks reading S3, ADLS, GCS, Kafka, or JDBC.',
  },
];

const TIMELINE = [
  { yr: '2003–06', label: 'Google GFS/MapReduce -> Hadoop', tag: 'Disk I/O Era' },
  { yr: '2009', label: 'Matei Zaharia @ UC Berkeley AMPLab', tag: 'Spark Born' },
  { yr: '2013–14', label: 'Apache SF + Databricks + Spark 1.0', tag: 'Unified Stack' },
  { yr: '2016', label: 'Spark 2.0 (SparkSession + Catalyst + Tungsten)', tag: 'DataFrame Era' },
  { yr: '2020–25', label: 'Spark 3.x AQE -> Spark 4.0 Connect', tag: 'Adaptive Cloud' },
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
              ['mapreduce', 'Before Spark: MapReduce Disk Loop'],
              ['spark', 'Spark Solution: In-Memory + PySpark'],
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
        <div className="space-y-3 rounded-xl border border-amber-500/40 bg-amber-500/8 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-amber-700 dark:text-amber-300">
              <HardDrive className="h-4 w-4" />
              Hadoop MapReduce Iterative Bottleneck (Pre-Spark)
            </span>
            <span className="rounded bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:text-amber-200">
              10x–100x Slower · Disk Read/Write Every Hop
            </span>
          </div>

          <div className="grid gap-2 font-mono text-[11px] sm:grid-cols-5">
            {['Step 1: Map', 'Write HDFS Disk', 'Step 2: Reduce', 'Write HDFS Disk', 'Repeat x10 Loops'].map(
              (box, i) => (
                <div
                  key={box}
                  className={`rounded-lg border p-2.5 text-center ${
                    i % 2 === 1
                      ? 'border-rose-400/50 bg-rose-500/12 text-rose-700 dark:text-rose-200 font-bold'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-node)] text-[var(--text-secondary)]'
                  }`}
                >
                  {box}
                </div>
              )
            )}
          </div>

          <p className="text-xs text-[var(--text-secondary)]">
            Plus separate fragmented systems to operate: <strong>Hadoop</strong> (batch) + <strong>Hive</strong> (SQL) + <strong>Storm</strong> (streaming) + <strong>Mahout</strong> (ML) + <strong>Giraph</strong> (graphs).
          </p>
        </div>
      )}

      {eraMode === 'spark' && (
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-sky-500/35 bg-sky-500/8 p-3.5 space-y-1.5">
              <div className="flex items-center gap-1.5 font-mono text-xs font-bold text-sky-700 dark:text-sky-300">
                <Code2IconFallback />
                Your Code: PySpark (Python API)
              </div>
              <div className="rounded-lg bg-[#090d16] px-2.5 py-2 font-mono text-[11px] text-sky-200">
                spark = SparkSession.builder.getOrCreate()
                <br />
                df.filter(&quot;amount &gt; 0&quot;).groupBy(&quot;region&quot;).sum()
              </div>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Python builds the query recipe lazily and sends compact instructions over <strong>Py4J / Spark Connect</strong>.
              </p>
            </div>

            <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/8 p-3.5 space-y-1.5">
              <div className="flex items-center gap-1.5 font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300">
                <Zap className="h-4 w-4" />
                Apache Spark Engine (RAM-First JVM Cluster)
              </div>
              <div className="grid grid-cols-3 gap-1.5 font-mono text-[10px] text-center">
                <div className="rounded border border-emerald-500/30 bg-[var(--bg-node)] py-1.5 font-bold text-emerald-600 dark:text-emerald-300">
                  Worker 1 RAM
                </div>
                <div className="rounded border border-emerald-500/30 bg-[var(--bg-node)] py-1.5 font-bold text-emerald-600 dark:text-emerald-300">
                  Worker 2 RAM
                </div>
                <div className="rounded border border-emerald-500/30 bg-[var(--bg-node)] py-1.5 font-bold text-emerald-600 dark:text-emerald-300">
                  Worker N RAM
                </div>
              </div>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Executes compiled bytecode directly in cluster RAM (~100x faster than MapReduce; recovers via lineage!).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-node)] px-3.5 py-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
              <Database className="h-3.5 w-3.5 text-emerald-500" />
              Storage agnostic: S3 · ADLS · GCS · HDFS · Kafka · Delta · JDBC
            </span>
            <span className="font-mono text-[11px] text-[var(--text-muted)]">
              Managers: Local · K8s · YARN · Standalone
            </span>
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
            SPARK CORE ENGINE (RDDs · DAG Scheduler · Unified Memory · Py4J/Connect)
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

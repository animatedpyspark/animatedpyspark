import React, { useState } from 'react';
import { StoryboardFrame, StoryStep } from '../visuals/StoryboardFrame';
import { useStepAnimation } from '../../hooks/useStepAnimation';
import { AlertTriangle, CheckCircle2, Database, FolderTree, Layers } from 'lucide-react';

const CODE = [
  'df.createOrReplaceTempView("orders_view")',
  'df.write.partitionBy("dt").bucketBy(8, "user_id").sortBy("user_id").saveAsTable("prod.gold.orders")',
  'DROP TABLE prod.gold.orders;  -- Managed deletes files! External keeps files on S3!',
];

const STEPS: StoryStep[] = [
  {
    title: '1. Temp Views vs Global Temp Views (Memory-Only Session Recipes)',
    caption:
      'createOrReplaceTempView() stores a zero-copy lazy query alias strictly inside ONE SparkSession; createOrReplaceGlobalTempView() registers under global_temp.* across sessions.',
    activeLines: [0],
    deepNote:
      'Views store zero data files on S3/HDFS. In Unity Catalog (Databricks), objects sit in a 3-level namespace: catalog.schema.table_or_view.',
  },
  {
    title: '2. partitionBy() Directories vs bucketBy() Hash Files',
    caption:
      'partitionBy("dt") creates physical sub-folders for coarse date pruning; bucketBy(8, "user_id") pre-hashes high-cardinality keys inside files so future joins skip the shuffle!',
    activeLines: [1],
    deepNote:
      'Never use partitionBy("user_id") on millions of IDs — that triggers millions of tiny 1 KB files! Bucket high-cardinality join keys using saveAsTable().',
  },
  {
    title: '3. Managed vs Unmanaged (External) DROP TABLE Safety',
    caption:
      'Dropping a Managed table permanently deletes BOTH Catalog metadata AND underlying Parquet/Delta data files. Dropping an External table deletes metadata ONLY!',
    activeLines: [2],
  },
];

export const CatalogTablesSim: React.FC = () => {
  const anim = useStepAnimation(STEPS.length, 2500);
  const [tableMode, setTableMode] = useState<'managed' | 'external' | 'bucketing'>('managed');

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
              ['managed', 'Managed Table (DROP = Wipe)'],
              ['external', 'External Table (Safe S3/ADLS)'],
              ['bucketing', 'partitionBy vs bucketBy Shuffle Skip'],
            ] as const
          ).map(([m, label]) => (
            <button
              key={m}
              type="button"
              onClick={() => setTableMode(m)}
              className={`cursor-pointer rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold transition ${
                tableMode === m
                  ? m === 'managed'
                    ? 'border-rose-500/50 bg-rose-500/15 text-rose-700 dark:text-rose-300'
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
      {tableMode !== 'bucketing' ? (
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-indigo-500/35 bg-[var(--bg-node)] p-3.5 space-y-2">
              <div className="flex items-center gap-1.5 font-mono text-xs font-bold text-indigo-600 dark:text-indigo-300">
                <FolderTree className="h-4 w-4" />
                Metastore / Unity Catalog Hierarchy
              </div>
              <div className="font-mono text-[11px] text-[var(--text-secondary)] space-y-1">
                <div>Catalog: <strong>prod</strong> → Schema: <strong>gold</strong></div>
                <div
                  className={`rounded px-2 py-1 border ${
                    anim.step >= 2
                      ? 'border-rose-400/50 bg-rose-500/10 text-rose-600 dark:text-rose-300 line-through'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-stage)]'
                  }`}
                >
                  Metadata Entry: prod.gold.orders
                </div>
              </div>
            </div>

            <div
              className={`rounded-xl border p-3.5 space-y-2 ${
                tableMode === 'managed' && anim.step >= 2
                  ? 'border-rose-500/60 bg-rose-500/10'
                  : 'border-emerald-500/35 bg-[var(--bg-node)]'
              }`}
            >
              <div className="flex items-center gap-1.5 font-mono text-xs font-bold text-[var(--text-primary)]">
                <Database className="h-4 w-4 text-emerald-500" />
                Cloud Storage Files ({tableMode === 'managed' ? 'warehouse/' : 'LOCATION s3://ext/'})
              </div>
              {tableMode === 'managed' && anim.step >= 2 ? (
                <div className="flex items-center gap-2 font-mono text-xs font-bold text-rose-600 dark:text-rose-300">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  Parquet Files PERMANENTLY DELETED by DROP TABLE!
                </div>
              ) : (
                <div className="flex items-center gap-2 font-mono text-xs text-emerald-600 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  {anim.step >= 2
                    ? 'External Files PRESERVED safely on S3/ADLS!'
                    : 'part-0000.parquet, part-0001.parquet intact'}
                </div>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-node)] px-3.5 py-2 font-mono text-[11px] text-[var(--text-secondary)]">
            {tableMode === 'managed'
              ? 'Managed SQL: saveAsTable("orders") -> Spark owns BOTH catalog entry & warehouse directory.'
              : 'External SQL: CREATE TABLE orders USING delta LOCATION "s3://bucket/orders" -> Safe metadata detach!'}
          </div>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-amber-500/35 bg-amber-500/8 p-3.5 space-y-1.5 font-mono text-xs">
            <div className="flex items-center gap-1.5 font-bold text-amber-700 dark:text-amber-300">
              <Layers className="h-4 w-4" />
              partitionBy(&quot;dt&quot;) — Folder Layout
            </div>
            <div className="text-[11px] text-[var(--text-secondary)]">
              orders/dt=2026-12-01/part-00.parquet
              <br />
              orders/dt=2026-12-02/part-00.parquet
            </div>
            <div className="text-[10.5px] text-amber-700 dark:text-amber-200">
              Best for low-cardinality filter keys (dates, regions). High-cardinality creates file explosion!
            </div>
          </div>

          <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/8 p-3.5 space-y-1.5 font-mono text-xs">
            <div className="flex items-center gap-1.5 font-bold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
              bucketBy(8, &quot;user_id&quot;).sortBy(&quot;user_id&quot;)
            </div>
            <div className="text-[11px] text-[var(--text-secondary)]">
              hash(user_id) % 8 -&gt; pre-aligned bucket files!
            </div>
            <div className="text-[10.5px] text-emerald-700 dark:text-emerald-200">
              Joining two equally bucketed Metastore tables skips BOTH Shuffle Exchanges!
            </div>
          </div>
        </div>
      )}
    </StoryboardFrame>
  );
};

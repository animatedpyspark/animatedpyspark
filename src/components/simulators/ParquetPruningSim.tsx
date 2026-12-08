import React, { useState } from 'react';
import { Lock, Unlock, ShieldCheck, AlertTriangle, FileCode2, Layers } from 'lucide-react';
import { SimulatorControls } from '../SimulatorControls';
import { useStepAnimation } from '../../hooks/useStepAnimation';

type SimViewMode = 'pruning' | 'formats' | 'encryption';

const MODE_STEPS: Record<SimViewMode, { title: string; narrative: string }[]> = {
  pruning: [
    {
      title: '0. Unfiltered Scan Baseline & File Footer Seek (`EOF - 8 bytes`)',
      narrative:
        'Spark NEVER reads Parquet top-down! An Executor seeks straight to EOF - 8 bytes (`PAR1`), reads Footer length + Thrift `FileMetaData`, and learns every Row Group offset & Min/Max bound first.',
    },
    {
      title: '1. Layer 1 — Folder Partition Pruning (`PartitionFilters`)',
      narrative:
        'Driver `InMemoryFileIndex` matches `event_date = "2026-12-01"` and eliminates 75% of S3 directories BEFORE launching tasks.',
    },
    {
      title: '2. Layer 2 — Row Group Min/Max & Dictionary Skipping',
      narrative:
        'Comparing Footer `[min, max]` against `amount > 900`: Sorted/Z-Ordered layout skips RG 0 & RG 1 completely in microseconds!',
    },
    {
      title: '3. Layer 3 — Selective Columnar Range GET → Off-Heap Batch',
      narrative:
        'Executor issues HTTP Range GETs ONLY for `tx_id` & `amount` pages, decompresses Zstd into Off-Heap `DirectByteBuffer`, and decodes 4,096 rows/batch straight into Tungsten!',
    },
  ],
  formats: [
    {
      title: '0. Apache Parquet (`PAR1`) — Hybrid Columnar Byte Layout',
      narrative:
        'File splits into ~128 MB Row Groups → Column Chunks → Dictionary & Data Pages encoded with Dremel Repetition (`R`) / Definition (`D`) levels for nested structs. Footer sits at EOF.',
    },
    {
      title: '1. Apache ORC (`Stripe` + `Postscript`) — Hive Vectorized Columnar',
      narrative:
        'Groups rows into `64–256 MB Stripes`, embedding lightweight `10,000-row RowIndex` Min/Max strides & Bloom filters inside each Stripe + RLE v2 integer encoding.',
    },
    {
      title: '2. Apache Avro (`Obj\\x01` + `16B SyncMarker`) — Splittable Binary Row Format',
      narrative:
        'Stores full schema JSON in Header followed by row-major blocks separated by a 16-byte `SyncMarker` so Spark can `FileSplit` large Avro files cleanly! Ideal for Kafka streaming writes.',
    },
    {
      title: '3. CSV / JSON Lines — UTF-8 Row Text (And Why `.gz` Breaks Spark)',
      narrative:
        'Bytes parsed linearly on CPU for commas/newlines. `multiLine=true` or `.gz` compression prevents byte-splitting, trapping all GBs on 1 Executor core!',
    },
  ],
  encryption: [
    {
      title: '0. Envelope Key Hierarchy: Master KEK (KMS) → Per-File / Column DEK',
      narrative:
        'Master Key (`KEK`) NEVER leaves AWS KMS / Vault! Spark Driver generates compact 128/256-bit Data Encryption Keys (`DEK`) wrapped by KEK and caches wrapped DEKs locally to avoid KMS throttling.',
    },
    {
      title: '1. Magic Byte Switch (`PAR1` → `PARE`) & Encrypted Footer Metadata',
      narrative:
        'Enabling Parquet Modular Encryption (`footer.key`) switches magic bytes to `PARE`, encrypting schema names, row counts, and Min/Max statistics against metadata sniffing.',
    },
    {
      title: '2. Per-Column AES-GCM Encryption + 16-Byte AAD Tamper Proofing',
      narrative:
        'Column `ssn` encrypts with `Key_PII` (`AES_GCM_V1`), `amount` uses `Key_Finance`, and `country` stays plaintext. Each Page signs `AAD` (File ID + RowGroup + Column + Page) stopping byte-swap attacks!',
    },
    {
      title: '3. Executor AES-NI Hardware Decryption → Vectorized ColumnarBatch',
      narrative:
        'Executors unwrap authorized DEKs via KmsClient cache, validate GCM auth tags (`AEADBadTagException` on tamper), decrypt directly in hardware AES-NI registers into off-heap vectors!',
    },
  ],
};

export const ParquetPruningSim: React.FC = () => {
  const [mode, setMode] = useState<SimViewMode>('pruning');
  const [sortedLayout, setSortedLayout] = useState(true);
  const [authorizedPii, setAuthorizedPii] = useState(true);

  const steps = MODE_STEPS[mode];
  const anim = useStepAnimation(steps.length, 2300);

  const partitions = ['2026-11-28', '2026-11-29', '2026-11-30', '2026-12-01'];
  const rowGroups = sortedLayout
    ? [
        { id: 'RG 0', min: 10, max: 240, matches: false },
        { id: 'RG 1', min: 250, max: 880, matches: false },
        { id: 'RG 2', min: 890, max: 1450, matches: true },
      ]
    : [
        { id: 'RG 0', min: 12, max: 1320, matches: true },
        { id: 'RG 1', min: 18, max: 1400, matches: true },
        { id: 'RG 2', min: 10, max: 1450, matches: true },
      ];

  const scannedGb =
    anim.step === 0
      ? '1,200 GB (Footer inspected at EOF - 8B)'
      : anim.step === 1
        ? '300 GB (75% folders pruned)'
        : anim.step === 2
          ? sortedLayout
            ? '100 GB (Row Groups 0 & 1 skipped!)'
            : '300 GB (Unsorted -> 0 RG skipped!)'
          : sortedLayout
            ? '6.6 GB (99.4% I/O Eliminated!)'
            : '20.0 GB (Columns pruned, RGs unskipped)';

  const handleModeChange = (nextMode: SimViewMode) => {
    setMode(nextMode);
    anim.setIsPlaying(false);
    anim.setStep(0);
  };

  return (
    <div className="space-y-4">
      <SimulatorControls
        isPlaying={anim.isPlaying}
        onTogglePlay={anim.togglePlay}
        onStepBack={anim.stepBack}
        onStepForward={anim.stepForward}
        onReset={anim.reset}
        step={anim.step}
        totalSteps={steps.length}
        stepTitle={steps[anim.step].title}
        stepNarrative={steps[anim.step].narrative}
        speed={anim.speed}
        onCycleSpeed={anim.cycleSpeed}
        extraControls={
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['pruning', '1. 3-Layer Pruning'],
                ['formats', '2. Parquet vs ORC vs Avro'],
                ['encryption', '3. Encryption & KMS'],
              ] as const
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                onClick={() => handleModeChange(m)}
                className={`rounded-lg border px-2.5 py-1 font-mono text-[10.5px] font-semibold transition ${
                  mode === m
                    ? 'border-indigo-500 bg-indigo-600 text-white'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {label}
              </button>
            ))}

            {mode === 'pruning' && (
              <button
                type="button"
                onClick={() => setSortedLayout((v) => !v)}
                className={`rounded-lg border px-2.5 py-1 font-mono text-[10.5px] font-semibold transition ${
                  sortedLayout
                    ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'border-rose-500/50 bg-rose-500/15 text-rose-700 dark:text-rose-300'
                }`}
              >
                {sortedLayout ? 'Sorted / Z-Order' : 'Unsorted Random'}
              </button>
            )}

            {mode === 'encryption' && (
              <button
                type="button"
                onClick={() => setAuthorizedPii((v) => !v)}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-mono text-[10.5px] font-semibold transition ${
                  authorizedPii
                    ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'border-rose-500/50 bg-rose-500/15 text-rose-700 dark:text-rose-300'
                }`}
              >
                {authorizedPii ? <Unlock className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
                {authorizedPii ? 'IAM Role: PII Key Allowed' : 'IAM Role: No PII Key'}
              </button>
            )}
          </div>
        }
      />

      {/* ================= MODE 1: PARQUET 3-LAYER PRUNING ================= */}
      {mode === 'pruning' && (
        <div className="stage-dots rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-4 sm:p-5 space-y-4">
          <div className="space-y-1.5">
            <div className="font-mono text-[11px] font-bold uppercase text-indigo-600 dark:text-indigo-300">
              Layer 1: Date Partition Directories (WHERE event_date = '2026-12-01')
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-xs">
              {partitions.map((p) => {
                const pruned = anim.step >= 1 && p !== '2026-12-01';
                return (
                  <div
                    key={p}
                    className={`rounded-xl border p-2.5 text-center transition-all ${
                      pruned
                        ? 'border-[var(--border-subtle)] bg-[var(--bg-node)]/40 text-[var(--text-muted)] line-through opacity-50'
                        : 'border-indigo-500 bg-indigo-50 text-indigo-800 font-bold dark:bg-indigo-500/15 dark:text-indigo-200'
                    }`}
                  >
                    <div>event_date={p}</div>
                    <div className="mt-0.5 text-[10px] font-normal">
                      {pruned ? 'PRUNED (0 bytes)' : 'Active (300 GB)'}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="font-mono text-[11px] font-bold uppercase text-amber-600 dark:text-amber-300">
              Layer 2 &amp; 3: Parquet Row Groups + Footer Seek (`EOF - 8B` → `amount &gt; 900`)
            </div>
            <div className="grid gap-2.5 sm:grid-cols-3 font-mono text-xs">
              {rowGroups.map((rg) => {
                const skipped = anim.step >= 2 && !rg.matches;
                return (
                  <div
                    key={rg.id}
                    className={`rounded-xl border p-3 transition-all ${
                      skipped
                        ? 'border-[var(--border-subtle)] bg-[var(--bg-node)]/45 text-[var(--text-muted)] opacity-55'
                        : 'border-amber-500/50 bg-amber-50/70 text-amber-900 dark:bg-amber-500/10 dark:text-amber-100'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold">{rg.id} (128MB)</span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${
                          skipped
                            ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                            : 'bg-amber-500/25 text-amber-800 dark:text-amber-200'
                        }`}
                      >
                        {skipped ? 'SKIPPED VIA FOOTER' : 'MUST READ'}
                      </span>
                    </div>
                    <div className="mt-1.5 text-[11px]">
                      Footer: min=<strong>{rg.min}</strong>, max=<strong>{rg.max}</strong>
                    </div>

                    {!skipped && anim.step >= 3 && (
                      <div className="mt-2 flex gap-1 text-[9px]">
                        <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-emerald-700 dark:text-emerald-200">
                          tx_id ✓
                        </span>
                        <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-emerald-700 dark:text-emerald-200">
                          amount ✓
                        </span>
                        <span className="rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[var(--text-muted)]">
                          +28 skipped
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-node)] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
            <span>Total S3/Disk Bytes Read:</span>
            <strong className="text-sm text-emerald-600 dark:text-emerald-400">{scannedGb}</strong>
          </div>
        </div>
      )}

      {/* ================= MODE 2: FORMAT BINARY ARCHITECTURES ================= */}
      {mode === 'formats' && (
        <div className="stage-dots rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-4 sm:p-5 space-y-3 font-mono text-xs">
          {[
            {
              stepIdx: 0,
              name: 'Apache Parquet (.parquet)',
              tag: 'Hybrid Columnar · OLAP / Data Lakes',
              blocks: [
                { label: 'PAR1 (4B)', color: 'bg-indigo-600 text-white' },
                { label: 'RowGroup 0 [ColChunks → Dict/Data Pages (R/D Levels)]', color: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40' },
                { label: 'Footer FileMetaData (Min/Max/Bloom)', color: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/40' },
                { label: 'Len + PAR1', color: 'bg-indigo-600 text-white' },
              ],
              why: 'Spark reads Footer first (`EOF - 8B`), skips RowGroups & unopened columns. Best universal analytics format.',
            },
            {
              stepIdx: 1,
              name: 'Apache ORC (.orc)',
              tag: 'Stripe Columnar · Hive / Max Compression',
              blocks: [
                { label: 'ORC Header', color: 'bg-cyan-600 text-white' },
                { label: 'Stripe [Index 10k-Stride + RLE v2 Columns + Footer]', color: 'bg-cyan-500/15 text-cyan-800 dark:text-cyan-300 border border-cyan-500/40' },
                { label: 'File Footer + Postscript (1B len)', color: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/40' },
              ],
              why: 'Granular 10,000-row index strides inside stripes + aggressive string/RLE_v2 compression.',
            },
            {
              stepIdx: 2,
              name: 'Apache Avro (.avro)',
              tag: 'Binary Row + Schema · Kafka / CDC Streams',
              blocks: [
                { label: 'Obj\\x01 + JSON Schema + 16B SyncMarker', color: 'bg-violet-600 text-white' },
                { label: 'Block 0 Rows + 16B SyncMarker', color: 'bg-violet-500/15 text-violet-800 dark:text-violet-300 border border-violet-500/40' },
                { label: 'Block 1 Rows + SyncMarker', color: 'bg-violet-500/15 text-violet-800 dark:text-violet-300 border border-violet-500/40' },
              ],
              why: 'SyncMarkers make binary Avro splittable across Spark tasks; ultra-fast row writes & schema evolution, slow column projection.',
            },
            {
              stepIdx: 3,
              name: 'CSV / JSON Lines (.csv / .json)',
              tag: 'UTF-8 Text · Landing Zones Only',
              blocks: [
                { label: 'Row 1 UTF-8\\n', color: 'bg-slate-600 text-white' },
                { label: 'Row 2 UTF-8\\n (All columns parsed!)', color: 'bg-slate-500/15 text-[var(--text-secondary)] border border-slate-500/35' },
                { label: '.gz = Unsplittable 1-Task Trap!', color: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/40' },
              ],
              why: 'Zero binary stats, zero column skipping, repeated schema inference scans.',
            },
          ].map((fmt) => {
            const active = anim.step === fmt.stepIdx;
            return (
              <div
                key={fmt.name}
                className={`rounded-xl border p-3 space-y-2 transition-all ${
                  active
                    ? 'border-indigo-500 bg-[var(--bg-surface)] ring-2 ring-indigo-500/25 shadow-sm'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-node)]/70 opacity-75'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-bold text-[var(--text-primary)]">
                    <FileCode2 className="h-3.5 w-3.5 text-indigo-500" />
                    {fmt.name}
                  </span>
                  <span className="text-[10px] text-indigo-600 dark:text-indigo-300 font-semibold">
                    {fmt.tag}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5 text-[10px]">
                  {fmt.blocks.map((b) => (
                    <span key={b.label} className={`rounded-md px-2 py-1 font-semibold ${b.color}`}>
                      {b.label}
                    </span>
                  ))}
                </div>

                <div className="font-sans text-[11px] text-[var(--text-secondary)]">{fmt.why}</div>
              </div>
            );
          })}
        </div>
      )}

      {/* ================= MODE 3: PARQUET MODULAR ENCRYPTION & KMS ================= */}
      {mode === 'encryption' && (
        <div className="stage-dots rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-4 sm:p-5 space-y-4 font-mono text-xs">
          {/* Envelope Encryption Hierarchy */}
          <div className="grid gap-3 md:grid-cols-3">
            <div
              className={`rounded-xl border p-3 transition-all ${
                anim.step === 0
                  ? 'border-amber-500 bg-amber-500/10 ring-2 ring-amber-500/30'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-node)]'
              }`}
            >
              <div className="text-[10px] font-bold uppercase text-amber-600 dark:text-amber-300">
                1. Cloud KMS Master Key (KEK)
              </div>
              <div className="mt-1 font-bold">AWS KMS / Vault HSM</div>
              <div className="mt-1 font-sans text-[11px] text-[var(--text-secondary)]">
                Never leaves KMS hardware! Unwraps compact per-file DEK tokens once &amp; caches in Executor RAM.
              </div>
            </div>

            <div
              className={`rounded-xl border p-3 transition-all ${
                anim.step === 1
                  ? 'border-indigo-500 bg-indigo-500/10 ring-2 ring-indigo-500/30'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-node)]'
              }`}
            >
              <div className="text-[10px] font-bold uppercase text-indigo-600 dark:text-indigo-300">
                2. PARE Header &amp; Encrypted Footer
              </div>
              <div className="mt-1 font-bold">Magic: PAR1 → PARE</div>
              <div className="mt-1 font-sans text-[11px] text-[var(--text-secondary)]">
                Footer Thrift metadata (`min/max/schema`) encrypted with `footer.key` — prevents salary range sniffing!
              </div>
            </div>

            <div
              className={`rounded-xl border p-3 transition-all ${
                anim.step >= 2
                  ? 'border-cyan-500 bg-cyan-500/10 ring-2 ring-cyan-500/30'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-node)]'
              }`}
            >
              <div className="text-[10px] font-bold uppercase text-cyan-700 dark:text-cyan-300">
                3. AES-GCM + 16B AAD Tag
              </div>
              <div className="mt-1 font-bold">Page-Level Auth Encryption</div>
              <div className="mt-1 font-sans text-[11px] text-[var(--text-secondary)]">
                Each compressed Page binds `AAD` (file + rowGroup + col + pageIdx) before `AES-NI` decrypts to Off-Heap!
              </div>
            </div>
          </div>

          {/* Column-Level Access Simulation */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-node)] p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-bold text-[var(--text-primary)]">
                <Layers className="h-3.5 w-3.5 text-indigo-500" />
                Live Executor Column Decryption Outcome (Per-Column Keys)
              </span>
              <span className="text-[10px] text-[var(--text-muted)]">
                {authorizedPii ? 'Finance Admin Principal' : 'Standard Analyst Role'}
              </span>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-3 text-[11px]">
              <div className="rounded-lg border border-emerald-500/35 bg-emerald-500/8 p-2.5">
                <div className="flex items-center justify-between font-bold text-emerald-700 dark:text-emerald-300">
                  <span>country (Plaintext)</span>
                  <ShieldCheck className="h-3.5 w-3.5" />
                </div>
                <div className="mt-1">"US", "JP", "IN" (Pruned freely!)</div>
              </div>

              <div className="rounded-lg border border-indigo-500/35 bg-indigo-500/8 p-2.5">
                <div className="flex items-center justify-between font-bold text-indigo-700 dark:text-indigo-300">
                  <span>amount (Key_Finance)</span>
                  <Unlock className="h-3.5 w-3.5" />
                </div>
                <div className="mt-1">
                  {anim.step >= 3 ? '$120,000 (AES-NI Unwrapped ✓)' : 'Ciphertext [AES-GCM Page]'}
                </div>
              </div>

              <div
                className={`rounded-lg border p-2.5 ${
                  authorizedPii
                    ? 'border-emerald-500/40 bg-emerald-500/8 text-emerald-800 dark:text-emerald-200'
                    : 'border-rose-500/50 bg-rose-500/12 text-rose-700 dark:text-rose-200'
                }`}
              >
                <div className="flex items-center justify-between font-bold">
                  <span>ssn (Key_PII)</span>
                  {authorizedPii ? (
                    <Unlock className="h-3.5 w-3.5" />
                  ) : (
                    <AlertTriangle className="h-3.5 w-3.5 text-rose-500" />
                  )}
                </div>
                <div className="mt-1">
                  {authorizedPii
                    ? anim.step >= 3
                      ? '123-45-6789 (Verified AAD ✓)'
                      : 'Ciphertext [Key_PII Required]'
                    : 'BLOCKED: KeyAccessDeniedException (cannot unwrap PII DEK!)'}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

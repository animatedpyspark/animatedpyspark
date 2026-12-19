import React, { useState } from 'react';
import { StoryboardFrame, StoryStep } from '../visuals/StoryboardFrame';
import { useStepAnimation } from '../../hooks/useStepAnimation';
import { HardDrive } from 'lucide-react';

const CODE = [
  'df = spark.read.parquet("clicks/")',
  'res = df.groupBy("tenant")',
  '        .agg(F.sum("bytes"))  # vs collect_list!',
  'res.write.parquet("tenant_totals/")',
];

const STEPS: StoryStep[] = [
  {
    title: '1. Map Tasks Buffer Records & Combine Locally (partial_sum)',
    caption:
      'Mappers read rows. With Map-Side Combine ON, thousands of identical tenant rows collapse into 1 tiny partial sum per tenant BEFORE touching disk!',
    activeLines: [0, 1],
  },
  {
    title: '2. SortShuffleWriter Writes One .data + .index File Per Mapper',
    caption:
      'SortShuffleManager sorts buffered records by target reducer partition ID and flushes ONE .data file + ONE .index offset file to Mapper SSD.',
    activeLines: [2],
  },
  {
    title: '3. Netty BlockTransferService Fetches Byte Slices Across Network',
    caption:
      'Each Reducer uses .index offsets to pull ONLY its partition’s slice over Netty (max 48 MB in flight) and merges final totals.',
    activeLines: [2, 3],
  },
];

export const ShuffleMechanicsSim: React.FC = () => {
  const anim = useStepAnimation(STEPS.length, 2300);
  const [mapCombine, setMapCombine] = useState(true);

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
        <button
          type="button"
          onClick={() => setMapCombine((v) => !v)}
          className={`cursor-pointer rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold transition ${
            mapCombine
              ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
              : 'border-rose-500/50 bg-rose-500/15 text-rose-700 dark:text-rose-300'
          }`}
        >
          Map-Side Combine: {mapCombine ? 'ON (18MB)' : 'OFF (640MB!)'}
        </button>
      }
    >
      <div className="grid gap-4 md:grid-cols-11 items-center font-mono text-xs">
        <div className="md:col-span-5 space-y-2.5">
          {[0, 1].map((m) => (
            <div
              key={m}
              className={`rounded-xl border p-3 space-y-2 transition-all ${
                anim.step === 0
                  ? 'border-indigo-500/60 bg-[var(--bg-node)] shadow-sm ring-2 ring-indigo-500/15'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-node)] shadow-xs'
              }`}
            >
              <div className="flex justify-between">
                <span className="font-bold text-indigo-700 dark:text-indigo-300">Mapper #{m}</span>
                <span className="text-[10px] text-[var(--text-muted)]">
                  {mapCombine ? '500K rows → 2 sums' : '500K raw rows!'}
                </span>
              </div>

              <div className="flex flex-wrap gap-1 text-[10px]">
                {mapCombine ? (
                  <>
                    <span className="rounded bg-indigo-50 px-2 py-1 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200">
                      ("T1", partial=900)
                    </span>
                    <span className="rounded bg-orange-50 px-2 py-1 text-orange-700 dark:bg-orange-500/20 dark:text-orange-200">
                      ("T2", partial=400)
                    </span>
                  </>
                ) : (
                  <span className="rounded bg-rose-50 px-2 py-1 text-rose-700 dark:bg-rose-500/20 dark:text-rose-200">
                    [500,000 raw uncompressed payloads...]
                  </span>
                )}
              </div>

              {anim.step >= 1 && (
                <div className="flex items-center justify-between rounded-lg border border-amber-500/40 bg-amber-50/70 px-2.5 py-1.5 text-[10px] text-amber-800 dark:bg-amber-500/15 dark:text-amber-200">
                  <span className="flex items-center gap-1.5">
                    <HardDrive className="h-3.5 w-3.5" />
                    shuffle_0_{m}.data + .index
                  </span>
                  <span className="font-bold">{mapCombine ? '9 MB' : '320 MB'}</span>
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="md:col-span-2 flex flex-col items-center justify-center text-center gap-1">
          <svg className="h-24 w-28" viewBox="0 0 112 80" aria-hidden="true">
            {[20, 60].map((y1, i) =>
              [20, 60].map((y2, j) => {
                const pathD = `M 6 ${y1} L 106 ${y2}`;
                const active = anim.step >= 2;
                return (
                  <g key={`${i}-${j}`}>
                    <line
                      x1="6"
                      y1={y1}
                      x2="106"
                      y2={y2}
                      stroke={active ? (mapCombine ? '#6366f1' : '#f43f5e') : '#64748b'}
                      strokeOpacity={active ? 0.8 : 0.25}
                      strokeWidth={active ? (mapCombine ? '2' : '3.8') : '1.2'}
                      strokeDasharray={active ? '5 4' : undefined}
                    />
                    {active && (
                      <>
                        <circle
                          r={mapCombine ? '3.5' : '5.5'}
                          fill={mapCombine ? '#818cf8' : '#fb7185'}
                        >
                          <animateMotion
                            dur={mapCombine ? '1.3s' : '0.85s'}
                            begin={`${(i * 0.2 + j * 0.3).toFixed(2)}s`}
                            repeatCount="indefinite"
                            path={pathD}
                          />
                        </circle>
                        {!mapCombine && (
                          <circle r="4.5" fill="#f43f5e">
                            <animateMotion
                              dur="0.85s"
                              begin={`${(0.42 + i * 0.15 + j * 0.25).toFixed(2)}s`}
                              repeatCount="indefinite"
                              path={pathD}
                            />
                          </circle>
                        )}
                      </>
                    )}
                  </g>
                );
              })
            )}
          </svg>
          <span
            className={`whitespace-nowrap rounded border px-2 py-0.5 text-[10px] font-bold ${
              anim.step >= 2
                ? mapCombine
                  ? 'border-indigo-500/40 bg-indigo-500/10 text-indigo-600 dark:text-indigo-300'
                  : 'border-rose-500/50 bg-rose-500/15 text-rose-600 dark:text-rose-300'
                : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
            }`}
          >
            Netty: {mapCombine ? '18 MB' : '640 MB!'}
          </span>
        </div>

        <div className="md:col-span-4 space-y-2.5">
          {[
            {
              id: 0,
              key: 'Tenant T1',
              color:
                'border-indigo-500/50 bg-indigo-50 text-indigo-900 dark:bg-indigo-500/15 dark:text-indigo-100',
            },
            {
              id: 1,
              key: 'Tenant T2',
              color:
                'border-orange-500/50 bg-orange-50 text-orange-900 dark:bg-orange-500/15 dark:text-orange-100',
            },
          ].map((r) => (
            <div
              key={r.id}
              className={`rounded-xl border p-3 transition ${
                anim.step >= 2
                  ? r.color
                  : 'border-[var(--border-subtle)] bg-[var(--bg-node)] text-[var(--text-muted)]'
              }`}
            >
              <div className="font-bold">Reducer R{r.id}</div>
              <div className="mt-1 text-[10.5px]">
                {anim.step >= 2 ? `Merged ${r.key} -> S3 ✓` : 'Waiting on Stage 0'}
              </div>
            </div>
          ))}
        </div>
      </div>
    </StoryboardFrame>
  );
};

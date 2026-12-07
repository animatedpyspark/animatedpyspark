import React, { useState } from 'react';
import { SimulatorControls } from '../SimulatorControls';
import { useStepAnimation } from '../../hooks/useStepAnimation';
import { HardDrive, Network } from 'lucide-react';

const STEPS = [
  {
    title: '1. Map Tasks Read & Buffer Records in PartitionedAppendOnlyMap',
    narrative:
      'Mappers read Parquet input splits. With Map-Side Combine ON, partial_sum aggregates duplicate keys right inside RAM before touching disk or network!',
  },
  {
    title: '2. ExternalSorter Sorts by Target PartitionID & Writes .data + .index',
    narrative:
      'SortShuffleWriter sorts buffer entries by target reducer partition (if buffer fills, spills sorted temp runs) and merges into ONE .data file + ONE .index offset file per mapper.',
  },
  {
    title: '3. Netty BlockTransferService Serves Byte Slices Across Network',
    narrative:
      'Reducers do not pull whole mapper files—each Reducer reads the .index offset and pulls ONLY its partition slice (max 48 MB in flight) over Netty TCP!',
  },
  {
    title: '4. Reducers Merge & Emit Final Aggregated Partitions',
    narrative:
      'Each Reducer task combines incoming partial blocks for its assigned keys and emits the final Stage 1 output.',
  },
];

export const ShuffleMechanicsSim: React.FC = () => {
  const anim = useStepAnimation(STEPS.length, 1900);
  const [mapCombine, setMapCombine] = useState(true);
  const [reducerCount, setReducerCount] = useState<2 | 4 | 200>(4);

  const networkMb = mapCombine ? 18 : 640;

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
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => setMapCombine((v) => !v)}
              className={`rounded-lg border px-2.5 py-1 font-mono text-[11px] transition ${
                mapCombine
                  ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                  : 'border-rose-500/50 bg-rose-500/15 text-rose-300'
              }`}
            >
              Map-Side Combine (partial_sum): {mapCombine ? 'ON' : 'OFF (collect_list)'}
            </button>
            <button
              type="button"
              onClick={() =>
                setReducerCount((r) => (r === 4 ? 200 : r === 200 ? 2 : 4))
              }
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-mono text-[11px] text-[var(--text-secondary)] hover:border-violet-400"
            >
              shuffle.partitions: <span className="font-bold text-violet-400">{reducerCount}</span>
            </button>
          </div>
        }
      />

      <div className="sim-grid-bg rounded-xl border border-[var(--border-subtle)] bg-[#080d18] p-4 sm:p-5 text-slate-100">
        <div className="grid gap-4 lg:grid-cols-12 items-center">
          {/* Mappers + Local Disk */}
          <div className="lg:col-span-5 space-y-2.5">
            <div className="font-mono text-[11px] font-bold uppercase text-cyan-400">
              Stage 0 Mappers (Local Executor NVMe)
            </div>
            {[0, 1].map((m) => (
              <div
                key={m}
                className="rounded-xl border border-slate-700 bg-slate-900/80 p-3 space-y-2"
              >
                <div className="flex items-center justify-between font-mono text-xs">
                  <span className="font-bold text-cyan-300">Map Task #{m}</span>
                  <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] text-slate-300">
                    {mapCombine ? '500K rows -> 400 partial keys' : '500K raw rows buffered'}
                  </span>
                </div>

                {/* Sort Buffer */}
                <div
                  className={`rounded-lg border p-2 font-mono text-[10px] transition ${
                    anim.step === 0
                      ? 'border-cyan-400 bg-cyan-500/15 text-cyan-100'
                      : 'border-slate-800 bg-slate-950/70 text-slate-400'
                  }`}
                >
                  RAM Buffer: {mapCombine ? 'AppendOnlyMap (42 KB)' : 'ExternalSorter (320 MB + Spill!)'}
                </div>

                {/* .data + .index files */}
                <div
                  className={`flex items-center justify-between rounded-lg border px-2.5 py-2 font-mono text-[10px] transition ${
                    anim.step >= 1
                      ? 'border-amber-400/60 bg-amber-500/15 text-amber-200'
                      : 'border-slate-800 bg-slate-950/50 text-slate-500'
                  }`}
                >
                  <span className="flex items-center gap-1.5">
                    <HardDrive className="h-3.5 w-3.5 text-amber-400" />
                    shuffle_0_{m}.data + .index
                  </span>
                  <span>{mapCombine ? '9 MB' : '320 MB'}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Netty Shuffle Fabric */}
          <div className="lg:col-span-3 flex flex-col items-center justify-center rounded-xl border border-violet-500/30 bg-violet-950/10 p-3 text-center">
            <Network className="h-5 w-5 text-violet-400" />
            <div className="mt-1 font-mono text-xs font-bold text-violet-300">
              Netty Shuffle Fetch
            </div>

            <svg className="my-2 h-14 w-full" viewBox="0 0 120 48">
              <line
                x1="8"
                y1="12"
                x2="112"
                y2="36"
                stroke={anim.step >= 2 ? '#a855f7' : '#334155'}
                strokeWidth={mapCombine ? '1.8' : '4'}
                className={anim.step >= 2 ? 'animate-flow' : ''}
              />
              <line
                x1="8"
                y1="36"
                x2="112"
                y2="12"
                stroke={anim.step >= 2 ? '#c084fc' : '#334155'}
                strokeWidth={mapCombine ? '1.8' : '4'}
                className={anim.step >= 2 ? 'animate-flow' : ''}
              />
            </svg>

            <div className="rounded-lg border border-slate-800 bg-slate-950/80 px-3 py-1.5 font-mono text-[11px]">
              Network Bytes:{' '}
              <span className={mapCombine ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                {networkMb} MB
              </span>
            </div>
            <div className="mt-1 text-[10px] text-slate-400">
              {reducerCount === 200
                ? 'Warning: 200 tiny 90KB tasks = high scheduling overhead!'
                : reducerCount === 2
                  ? 'Warning: Only 2 huge tasks = under-utilized cluster + spill!'
                  : 'Balanced: ~128MB ideal per reducer partition'}
            </div>
          </div>

          {/* Reducers */}
          <div className="lg:col-span-4 space-y-2">
            <div className="font-mono text-[11px] font-bold uppercase text-orange-400">
              Stage 1 Reducers ({reducerCount} partitions)
            </div>
            {Array.from({ length: Math.min(reducerCount, 4) }).map((_, r) => (
              <div
                key={r}
                className={`rounded-lg border px-3 py-2 font-mono text-xs transition ${
                  anim.step >= 2
                    ? 'border-orange-500/60 bg-orange-500/15 text-orange-100'
                    : 'border-slate-800 bg-slate-900/50 text-slate-500'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold">Reducer R{r}</span>
                  <span className="text-[10px]">
                    {anim.step >= 3
                      ? 'Merged & Output Ready'
                      : anim.step === 2
                        ? 'Pulling slice via .index...'
                        : 'Waiting'}
                  </span>
                </div>
              </div>
            ))}
            {reducerCount === 200 && (
              <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-2 font-mono text-[10px] text-amber-200">
                + 196 more sparse reducer tasks spinning up across cluster (Scheduler tax)!
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

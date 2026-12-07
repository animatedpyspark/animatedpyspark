import React, { useState, useRef } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Play,
  Sparkles,
  Sliders,
} from 'lucide-react';
import { Topic, Track, TrackId } from '../types/curriculum';
import { ParticleCanvas, drawRoundedBox } from './simulators/ParticleCanvas';

interface CurriculumAtlasProps {
  tracks: Track[];
  topics: Topic[];
  completedIds: Set<string>;
  onSelectTopic: (topicId: string) => void;
}

type MapMode = 'balanced' | 'skew' | 'aqe';

interface EngineZone {
  id: string;
  title: string;
  subtitle: string;
  trackId: TrackId;
  topicIds: string[];
  accent: string;
  box: { xPct: number; yPct: number; wPct: number; hPct: number };
}

const ENGINE_ZONES: EngineZone[] = [
  {
    id: 'driver',
    title: 'Driver, Py4J & Spark Connect',
    subtitle: 'Python → Py4J / gRPC → Catalyst AST → DAGScheduler',
    trackId: 'core-architecture',
    topicIds: ['cluster-anatomy', 'dag-lineage', 'spark-connect'],
    accent: '#f97316',
    box: { xPct: 31, yPct: 5, wPct: 38, hPct: 22 },
  },
  {
    id: 'storage',
    title: 'Parquet & Lakehouse Storage',
    subtitle: 'Partition Pruning, Row-Group Min/Max & _delta_log MVCC',
    trackId: 'vectorization-lakehouse',
    topicIds: ['single-vs-distributed', 'parquet-pruning', 'lakehouse-acid'],
    accent: '#f59e0b',
    box: { xPct: 3, yPct: 36, wPct: 19, hPct: 54 },
  },
  {
    id: 'catalyst',
    title: 'Catalyst & Tungsten',
    subtitle: 'Predicate Pushdown, UnsafeRow & Whole-Stage CodeGen',
    trackId: 'engine-optimizer',
    topicIds: ['catalyst-optimizer', 'tungsten-codegen', 'complex-types'],
    accent: '#06b6d4',
    box: { xPct: 26, yPct: 36, wPct: 21, hPct: 54 },
  },
  {
    id: 'shuffle',
    title: 'Shuffle, Joins & AQE',
    subtitle: 'SortShuffle .data/.index, Key Salting, BHJ/SMJ & AQE',
    trackId: 'shuffles-joins',
    topicIds: ['shuffle-mechanics', 'partition-salting', 'join-strategies', 'aqe-runtime'],
    accent: '#a855f7',
    box: { xPct: 51, yPct: 36, wPct: 22, hPct: 54 },
  },
  {
    id: 'memory',
    title: 'Executors, Memory & Spark UI',
    subtitle: 'Unified RAM Spill, Arrow IPC, Watermarks & Complete Spark UI',
    trackId: 'streaming-forensics',
    topicIds: ['memory-spill', 'caching-checkpoint', 'arrow-udf', 'structured-streaming', 'spark-ui-anatomy', 'spark-ui-forensics'],
    accent: '#10b981',
    box: { xPct: 77, yPct: 36, wPct: 20, hPct: 54 },
  },
];

interface MapParticle {
  x: number;
  y: number;
  lane: number;
  speed: number;
  color: string;
  pruned: boolean;
  skewed: boolean;
}

export const CurriculumAtlas: React.FC<CurriculumAtlasProps> = ({
  tracks,
  topics,
  completedIds,
  onSelectTopic,
}) => {
  const [mapMode, setMapMode] = useState<MapMode>('balanced');
  const [hoveredZoneId, setHoveredZoneId] = useState<string>('catalyst');
  const [trackFilter, setTrackFilter] = useState<TrackId | 'all'>('all');
  const [showCalc, setShowCalc] = useState(false);
  const [dataGb, setDataGb] = useState(500);
  const [totalCores, setTotalCores] = useState(64);

  const particlesRef = useRef<MapParticle[]>([]);
  if (particlesRef.current.length === 0) {
    for (let i = 0; i < 65; i++) {
      const lane = i % 4;
      particlesRef.current.push({
        x: Math.random(),
        y: lane,
        lane,
        speed: 0.12 + (i % 5) * 0.018,
        color: ['#38bdf8', '#fb923c', '#34d399', '#c084fc'][lane],
        pruned: i % 4 === 0,
        skewed: i % 5 !== 0,
      });
    }
  }

  const activeZone = ENGINE_ZONES.find((z) => z.id === hoveredZoneId) || ENGINE_ZONES[2];
  const activeTopics = activeZone.topicIds
    .map((id) => topics.find((t) => t.id === id))
    .filter((t): t is Topic => Boolean(t));

  const nextTopic = topics.find((t) => !completedIds.has(t.id)) || topics[0];
  const recShuffleParts = Math.max(totalCores * 2, Math.ceil((dataGb * 1024) / 128));

  const drawArchitectureMap = ({
    ctx,
    width,
    height,
    timeSec,
    dtSec,
  }: {
    ctx: CanvasRenderingContext2D;
    width: number;
    height: number;
    timeSec: number;
    dtSec: number;
  }) => {
    // Background dot grid inside canvas
    ctx.fillStyle = 'rgba(148, 163, 184, 0.12)';
    for (let gx = 16; gx < width; gx += 24) {
      for (let gy = 16; gy < height; gy += 24) {
        ctx.fillRect(gx, gy, 1, 1);
      }
    }

    // Draw connecting flow tracks between zones
    const laneYs = [0.46, 0.56, 0.66, 0.76].map((p) => p * height);
    laneYs.forEach((ly) => {
      ctx.beginPath();
      ctx.moveTo(width * 0.18, ly);
      ctx.lineTo(width * 0.88, ly);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
      ctx.lineWidth = 2;
      ctx.stroke();
    });

    // Control plane vertical pulse from Driver down to Catalyst & Shuffle
    const pulseY = ((timeSec * 0.65) % 1) * (height * 0.14) + height * 0.25;
    [0.37, 0.5, 0.62].forEach((px) => {
      ctx.beginPath();
      ctx.moveTo(width * px, height * 0.26);
      ctx.lineTo(width * px, height * 0.38);
      ctx.strokeStyle = 'rgba(249, 115, 22, 0.35)';
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.beginPath();
      ctx.arc(width * px, pulseY, 3, 0, Math.PI * 2);
      ctx.fillStyle = '#fb923c';
      ctx.fill();
    });

    // Update & render 60fps data row particles
    const shuffleStartX = 0.52;
    const shuffleEndX = 0.72;

    for (const p of particlesRef.current) {
      p.x += p.speed * dtSec;
      if (p.x > 0.96) p.x = 0.05;

      // Catalyst drops pruned rows cleanly at x=0.35
      if (p.pruned && p.x > 0.35 && p.x < 0.42) {
        ctx.globalAlpha = Math.max(0, 1 - (p.x - 0.35) / 0.07);
      } else if (p.pruned && p.x >= 0.42) {
        continue;
      } else {
        ctx.globalAlpha = 0.95;
      }

      let targetLane = p.lane;
      if (mapMode === 'skew' && p.skewed && p.x > shuffleStartX) {
        targetLane = 2; // 80% pile onto Executor lane #2!
      } else if (mapMode === 'aqe' && p.x > shuffleEndX) {
        targetLane = p.lane % 2 === 0 ? 1 : 2; // AQE balances & coalesces cleanly
      }

      const startY = laneYs[p.lane];
      const endY = laneYs[targetLane];

      let py = startY;
      if (p.x > shuffleStartX && p.x < shuffleEndX) {
        const t = (p.x - shuffleStartX) / (shuffleEndX - shuffleStartX);
        const smooth = t * t * (3 - 2 * t);
        py = startY + (endY - startY) * smooth;
      } else if (p.x >= shuffleEndX) {
        py = endY;
      }

      const px = p.x * width;
      const isHot = mapMode === 'skew' && p.skewed && p.x > shuffleStartX;

      ctx.beginPath();
      ctx.arc(px, py, isHot ? 4.2 : 3.2, 0, Math.PI * 2);
      ctx.fillStyle = isHot ? '#f43f5e' : p.color;
      ctx.fill();

      // Subtle motion trail
      ctx.beginPath();
      ctx.moveTo(px - 10, py);
      ctx.lineTo(px, py);
      ctx.strokeStyle = isHot ? 'rgba(244, 63, 94, 0.4)' : 'rgba(56, 189, 248, 0.3)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Draw interactive subsystem boxes
    for (const z of ENGINE_ZONES) {
      const bx = (z.box.xPct / 100) * width;
      const by = (z.box.yPct / 100) * height;
      const bw = (z.box.wPct / 100) * width;
      const bh = (z.box.hPct / 100) * height;
      const isHovered = z.id === hoveredZoneId;

      drawRoundedBox(
        ctx,
        bx,
        by,
        bw,
        bh,
        10,
        isHovered ? 'rgba(15, 23, 42, 0.88)' : 'rgba(15, 23, 42, 0.66)',
        isHovered ? z.accent : 'rgba(148, 163, 184, 0.28)'
      );
    }

    // Mode HUD label at bottom left
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px JetBrains Mono, monospace';
    const hud =
      mapMode === 'balanced'
        ? 'FLOW: Balanced Parallel Execution (Catalyst pruning dropped 25% early)'
        : mapMode === 'skew'
          ? 'INCIDENT: 80% Skewed Keys Jamming Executor Lane #2 (Needs Salting or AQE!)'
          : 'AQE ACTIVE: Runtime Re-Planner Coalescing & Splitting Skew Automatically';
    ctx.fillText(hud, 16, height - 10);
  };

  const visibleTracks =
    trackFilter === 'all' ? tracks : tracks.filter((t) => t.id === trackFilter);

  return (
    <div className="animate-view-enter space-y-12 pb-20">
      {/* Crisp Editorial Header (No heavy card wrapper!) */}
      <section className="max-w-3xl space-y-4 pt-2">
        <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wide text-orange-500 uppercase">
          <Sparkles className="h-3.5 w-3.5" />
          Interactive Visual Curriculum · Zero to 40-Year Principal
        </div>

        <h1 className="text-3xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-5xl leading-[1.12]">
          Apache Spark,{' '}
          <span className="text-orange-500">Visually Explained.</span>
        </h1>

        <p className="text-base leading-relaxed text-[var(--text-secondary)]">
          Watch actual data rows slice into partitions, optimize inside Catalyst trees,
          pack into <code className="font-mono text-sm text-cyan-500">UnsafeRow</code> bytes,
          shuffle across Netty, spill from Unified Memory, and commit atomically to Lakehouses—step
          by step from your very first DataFrame to 40-year distributed systems mastery.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => onSelectTopic(nextTopic.id)}
            className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-400 active:scale-[0.98]"
          >
            <Play className="h-4 w-4" />
            {completedIds.size > 0
              ? `Resume #${String(nextTopic.number).padStart(2, '0')} ${nextTopic.shortTitle}`
              : 'Start Lesson 01: From Zero'}
            <ArrowRight className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setShowCalc((v) => !v)}
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)] transition hover:border-cyan-500/50"
          >
            <Sliders className="h-3.5 w-3.5 text-cyan-500" />
            {showCalc ? 'Hide Sizing Calculator' : 'Cluster Sizing Calculator'}
          </button>
        </div>
      </section>

      {/* Optional Spark Cluster Sizing Calculator */}
      {showCalc && (
        <section className="animate-view-enter rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
            <div>
              <h2 className="text-sm font-bold text-[var(--text-primary)]">
                Spark Config Calculator
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Calculate safe shuffle partitions and executor sizing (~128 MB/partition, &lt;31 GB heap for Compressed Oops)
              </p>
            </div>
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <label className="text-xs space-y-1.5">
              <div className="flex justify-between font-mono">
                <span>Working / Shuffle Volume</span>
                <strong className="text-cyan-500">{dataGb} GB</strong>
              </div>
              <input
                type="range"
                min={10}
                max={5000}
                step={10}
                value={dataGb}
                onChange={(e) => setDataGb(Number(e.target.value))}
                className="w-full accent-orange-500"
              />
            </label>
            <label className="text-xs space-y-1.5">
              <div className="flex justify-between font-mono">
                <span>Total Cluster Cores</span>
                <strong className="text-orange-500">{totalCores} cores</strong>
              </div>
              <input
                type="range"
                min={8}
                max={512}
                step={4}
                value={totalCores}
                onChange={(e) => setTotalCores(Number(e.target.value))}
                className="w-full accent-cyan-500"
              />
            </label>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-4 font-mono text-xs pt-3 border-t border-[var(--border-subtle)]">
            <div>
              <div className="text-[10px] text-[var(--text-muted)]">executor.cores</div>
              <div className="font-bold text-emerald-500">4–5 cores</div>
            </div>
            <div>
              <div className="text-[10px] text-[var(--text-muted)]">executor.memory</div>
              <div className="font-bold text-cyan-500">16–24 GB</div>
            </div>
            <div>
              <div className="text-[10px] text-[var(--text-muted)]">shuffle.partitions</div>
              <div className="font-bold text-orange-500">{recShuffleParts}</div>
            </div>
            <div>
              <div className="text-[10px] text-[var(--text-muted)]">adaptive.enabled</div>
              <div className="font-bold text-violet-500">true</div>
            </div>
          </div>
        </section>
      )}

      {/* Interactive 60fps Spark Engine Architecture Map */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-[var(--text-primary)]">
              Interactive Spark Engine Map
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Hover or click any subsystem below to inspect its topics, or switch live simulation flows
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['balanced', 'Normal Flow'],
                ['skew', '80% Hot-Key Skew'],
                ['aqe', 'AQE Auto-Rescue'],
              ] as [MapMode, string][]
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                onClick={() => setMapMode(m)}
                className={`rounded-lg border px-3 py-1.5 font-mono text-[11px] font-semibold transition ${
                  mapMode === m
                    ? m === 'skew'
                      ? 'border-rose-500 bg-rose-500/15 text-rose-400'
                      : 'border-cyan-500 bg-cyan-500/15 text-cyan-400'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Live Canvas + Interactive Clickable Zones Overlay */}
        <div className="relative overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[#070b14] shadow-lg">
          <ParticleCanvas height={320} onFrame={drawArchitectureMap} />

          {/* Interactive HTML Hotspots aligned cleanly over the canvas boxes */}
          <div className="pointer-events-none absolute inset-0 hidden md:block">
            {ENGINE_ZONES.map((zone) => {
              const isSelected = zone.id === hoveredZoneId;
              return (
                <button
                  key={zone.id}
                  type="button"
                  onMouseEnter={() => setHoveredZoneId(zone.id)}
                  onClick={() => onSelectTopic(zone.topicIds[0])}
                  style={{
                    left: `${zone.box.xPct}%`,
                    top: `${zone.box.yPct}%`,
                    width: `${zone.box.wPct}%`,
                    height: `${zone.box.hPct}%`,
                  }}
                  className="pointer-events-auto absolute flex flex-col justify-between p-3 text-left transition focus:outline-none"
                >
                  <div>
                    <span
                      className="inline-block font-mono text-[11px] font-bold"
                      style={{ color: zone.accent }}
                    >
                      {zone.title}
                    </span>
                    <p className="mt-0.5 text-[10px] leading-snug text-slate-300/90">
                      {zone.subtitle}
                    </p>
                  </div>

                  <span
                    className={`self-start rounded px-1.5 py-0.5 font-mono text-[9.5px] font-semibold transition ${
                      isSelected
                        ? 'bg-white/15 text-white'
                        : 'bg-white/5 text-slate-400'
                    }`}
                  >
                    {zone.topicIds.length} modules →
                  </span>
                </button>
              );
            })}
          </div>

          {/* Mobile Zone Buttons Fallback */}
          <div className="flex flex-wrap gap-1.5 border-t border-slate-800 bg-slate-950/90 p-3 md:hidden">
            {ENGINE_ZONES.map((zone) => (
              <button
                key={zone.id}
                type="button"
                onClick={() => setHoveredZoneId(zone.id)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                  zone.id === hoveredZoneId
                    ? 'border-orange-500 bg-orange-500/20 text-white'
                    : 'border-slate-800 bg-slate-900 text-slate-400'
                }`}
              >
                {zone.title}
              </button>
            ))}
          </div>
        </div>

        {/* Selected Subsystem Quick-Launch Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3">
          <div className="flex items-center gap-2 text-xs">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: activeZone.accent }}
            />
            <span className="font-bold text-[var(--text-primary)]">{activeZone.title}:</span>
          </div>

          <div className="flex flex-wrap gap-2">
            {activeTopics.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => onSelectTopic(t.id)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 px-3 py-1 text-xs font-medium text-[var(--text-primary)] transition hover:border-orange-500/50 hover:text-orange-500"
              >
                <span className="font-mono text-[10px] text-[var(--text-muted)]">
                  #{String(t.number).padStart(2, '0')}
                </span>
                {t.shortTitle}
                <ArrowRight className="h-3 w-3 opacity-60" />
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Clean Editorial Syllabus List (No Bloated Card Grid!) */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-[var(--text-primary)]">
              Complete {topics.length}-Module Curriculum
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Ordered cleanly from absolute beginner foundations to 40-year systems architecture
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setTrackFilter('all')}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                trackFilter === 'all'
                  ? 'bg-[var(--text-primary)] text-[var(--bg-canvas)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              All Tracks ({topics.length})
            </button>
            {tracks.map((tr) => (
              <button
                key={tr.id}
                type="button"
                onClick={() => setTrackFilter(tr.id)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                  trackFilter === tr.id
                    ? 'bg-[var(--text-primary)] text-[var(--bg-canvas)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {tr.badgeText}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-8">
          {visibleTracks.map((track) => {
            const trackTopics = topics.filter((t) => t.trackId === track.id);

            return (
              <div key={track.id} className="space-y-2">
                <div className="flex flex-wrap items-baseline justify-between gap-2 pb-1">
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-mono text-xs font-bold text-orange-500">
                      {track.badgeText}
                    </span>
                    <h3 className="text-base font-bold text-[var(--text-primary)]">
                      {track.title}
                    </h3>
                  </div>
                  <span className="font-mono text-[11px] text-[var(--text-muted)]">
                    {track.experienceRange}
                  </span>
                </div>

                <div className="divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
                  {trackTopics.map((topic) => {
                    const isDone = completedIds.has(topic.id);

                    return (
                      <button
                        key={topic.id}
                        type="button"
                        onClick={() => onSelectTopic(topic.id)}
                        className="group flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left transition hover:bg-[var(--bg-elevated)]/55"
                      >
                        <div className="flex min-w-0 items-start gap-3.5">
                          <span className="mt-0.5 font-mono text-xs font-bold text-[var(--text-muted)] group-hover:text-orange-500">
                            {String(topic.number).padStart(2, '0')}
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-semibold text-[var(--text-primary)] group-hover:text-orange-500 transition">
                                {topic.title}
                              </span>
                              {isDone && (
                                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                              )}
                            </div>
                            <p className="mt-0.5 truncate text-xs text-[var(--text-muted)]">
                              {topic.tagline}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-3">
                          <span className="hidden sm:inline-block font-mono text-[11px] text-[var(--text-muted)]">
                            {topic.readMinutes}m
                          </span>
                          <ArrowRight className="h-4 w-4 text-[var(--text-muted)] transition group-hover:translate-x-0.5 group-hover:text-orange-500" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};

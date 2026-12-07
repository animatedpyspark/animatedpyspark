import React, { useState } from 'react';
import {
  ArrowRight,
  Cpu,
  Clock,
  CheckCircle2,
  Sparkles,
  Terminal,
  Zap,
  Play,
} from 'lucide-react';
import { Topic, Track, TrackId } from '../types/curriculum';

interface CurriculumAtlasProps {
  tracks: Track[];
  topics: Topic[];
  completedIds: Set<string>;
  onSelectTopic: (topicId: string) => void;
}

const TRACK_BORDER: Record<string, string> = {
  orange: 'border-orange-500/30 hover:border-orange-400/60',
  cyan: 'border-cyan-500/30 hover:border-cyan-400/60',
  violet: 'border-violet-500/30 hover:border-violet-400/60',
  emerald: 'border-emerald-500/30 hover:border-emerald-400/60',
  rose: 'border-rose-500/30 hover:border-rose-400/60',
};

const TRACK_PILL: Record<string, string> = {
  orange: 'bg-orange-500/15 text-orange-400 border-orange-500/30',
  cyan: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30',
  violet: 'bg-violet-500/15 text-violet-400 border-violet-500/30',
  emerald: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  rose: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
};

export const CurriculumAtlas: React.FC<CurriculumAtlasProps> = ({
  tracks,
  topics,
  completedIds,
  onSelectTopic,
}) => {
  const [selectedTrack, setSelectedTrack] = useState<TrackId | 'all'>('all');

  const visibleTracks =
    selectedTrack === 'all' ? tracks : tracks.filter((t) => t.id === selectedTrack);

  const nextTopic = topics.find((t) => !completedIds.has(t.id)) || topics[0];

  return (
    <div className="space-y-8 pb-16">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-gradient-to-br from-slate-950 via-[#0d1526] to-[#121a2f] p-6 sm:p-10 text-slate-100 shadow-xl">
        <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-orange-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-cyan-500/15 blur-3xl" />

        <div className="relative z-10 max-w-3xl space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-orange-500/30 bg-orange-500/10 px-3 py-1 text-xs font-medium text-orange-300">
            <Sparkles className="h-3.5 w-3.5" />
            14 Interactive Simulators · Staff-Level PySpark Internals
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl">
            Master PySpark{' '}
            <span className="bg-gradient-to-r from-orange-400 via-amber-300 to-cyan-400 bg-clip-text text-transparent">
              Under the Hood
            </span>
          </h1>

          <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
            Go far beyond syntax. Step interactively through Catalyst AST rewrites,
            Tungsten off-heap <code className="text-cyan-300">UnsafeRow</code> byte layouts,
            SortShuffle disk mechanics, AQE runtime re-planning, memory spill eviction,
            Apache Arrow vectorization, Parquet data skipping, and Structured Streaming watermarks.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onSelectTopic(nextTopic.id)}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-orange-500/25 transition hover:brightness-110 active:scale-[0.98]"
            >
              <Play className="h-4 w-4" />
              {completedIds.size > 0
                ? `Continue: #${nextTopic.number} ${nextTopic.shortTitle}`
                : 'Start Module 01: Cluster & Py4J'}
              <ArrowRight className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-4 rounded-xl border border-slate-700/70 bg-slate-900/60 px-4 py-2 text-xs text-slate-300">
              <span className="flex items-center gap-1.5">
                <Cpu className="h-3.5 w-3.5 text-cyan-400" />
                14 Custom Animations
              </span>
              <span className="flex items-center gap-1.5">
                <Terminal className="h-3.5 w-3.5 text-orange-400" />
                Annotated Physical Plans
              </span>
              <span className="hidden sm:flex items-center gap-1.5">
                <Zap className="h-3.5 w-3.5 text-emerald-400" />
                Production Tuning Knobs
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Track Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSelectedTrack('all')}
          className={`rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition ${
            selectedTrack === 'all'
              ? 'border-orange-500/50 bg-orange-500/15 text-orange-400'
              : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          All 5 Tracks ({topics.length})
        </button>

        {tracks.map((track) => (
          <button
            key={track.id}
            type="button"
            onClick={() => setSelectedTrack(track.id)}
            className={`rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition ${
              selectedTrack === track.id
                ? TRACK_PILL[track.accentColor]
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {track.badgeText}: {track.title.split('&')[0].trim()}
          </button>
        ))}
      </div>

      {/* Topic Grid Grouped by Track */}
      <div className="space-y-10">
        {visibleTracks.map((track) => {
          const trackTopics = topics.filter((t) => t.trackId === track.id);

          return (
            <section key={track.id} className="space-y-4">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between border-b border-[var(--border-subtle)] pb-3">
                <div>
                  <span
                    className={`inline-block rounded border px-2 py-0.5 font-mono text-[11px] font-semibold ${
                      TRACK_PILL[track.accentColor]
                    }`}
                  >
                    {track.badgeText}
                  </span>
                  <h2 className="mt-1.5 text-xl font-bold text-[var(--text-primary)]">
                    {track.title}
                  </h2>
                  <p className="text-xs text-[var(--text-muted)]">{track.subtitle}</p>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {trackTopics.map((topic) => {
                  const isDone = completedIds.has(topic.id);

                  return (
                    <button
                      key={topic.id}
                      type="button"
                      onClick={() => onSelectTopic(topic.id)}
                      className={`group flex flex-col justify-between rounded-2xl border bg-[var(--bg-surface)] p-5 text-left transition duration-200 hover:-translate-y-0.5 hover:shadow-lg ${
                        TRACK_BORDER[track.accentColor]
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-xs font-bold text-orange-400">
                            MODULE {String(topic.number).padStart(2, '0')}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="rounded-md bg-[var(--bg-elevated)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-muted)]">
                              {topic.difficulty}
                            </span>
                            {isDone && (
                              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                            )}
                          </div>
                        </div>

                        <h3 className="text-base font-bold leading-snug text-[var(--text-primary)] group-hover:text-orange-400 transition">
                          {topic.title}
                        </h3>

                        <p className="text-xs leading-relaxed text-[var(--text-secondary)] line-clamp-3">
                          {topic.tagline}
                        </p>
                      </div>

                      <div className="mt-5 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-[11px] text-[var(--text-muted)]">
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {topic.readMinutes} min · Interactive Sim
                        </span>
                        <span className="inline-flex items-center gap-1 font-semibold text-cyan-400 group-hover:translate-x-0.5 transition">
                          Explore <ArrowRight className="h-3 w-3" />
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};

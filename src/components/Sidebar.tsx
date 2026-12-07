import React from 'react';
import { CheckCircle2, Circle, Layers } from 'lucide-react';
import { Topic, Track } from '../types/curriculum';

interface SidebarProps {
  tracks: Track[];
  topics: Topic[];
  activeTopicId: string | null;
  completedIds: Set<string>;
  onSelectTopic: (topicId: string) => void;
  onGoHome: () => void;
  isOpen: boolean;
  onClose: () => void;
}

const ACCENT_MAP: Record<string, string> = {
  orange: 'text-orange-400 border-orange-500/30 bg-orange-500/10',
  cyan: 'text-cyan-400 border-cyan-500/30 bg-cyan-500/10',
  violet: 'text-violet-400 border-violet-500/30 bg-violet-500/10',
  emerald: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10',
  rose: 'text-rose-400 border-rose-500/30 bg-rose-500/10',
};

export const Sidebar: React.FC<SidebarProps> = ({
  tracks,
  topics,
  activeTopicId,
  completedIds,
  onSelectTopic,
  onGoHome,
  isOpen,
  onClose,
}) => {
  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-xs lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed top-14 bottom-0 left-0 z-30 w-72 shrink-0 overflow-y-auto border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-4 transition-transform duration-200 lg:sticky lg:top-14 lg:h-[calc(100vh-3.5rem)] lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <button
          type="button"
          onClick={() => {
            onGoHome();
            onClose();
          }}
          className={`mb-4 flex w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
            activeTopicId === null
              ? 'border-orange-500/40 bg-orange-500/10 text-orange-400'
              : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <Layers className="h-4 w-4" />
          Curriculum Atlas Overview
        </button>

        <nav className="space-y-5">
          {tracks.map((track) => {
            const trackTopics = topics.filter((t) => t.trackId === track.id);
            const doneCount = trackTopics.filter((t) => completedIds.has(t.id)).length;

            return (
              <div key={track.id} className="space-y-1.5">
                <div className="flex items-center justify-between px-2">
                  <span
                    className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                      ACCENT_MAP[track.accentColor] || ACCENT_MAP.orange
                    }`}
                  >
                    {track.badgeText}
                  </span>
                  <span className="font-mono text-[10px] text-[var(--text-muted)]">
                    {doneCount}/{trackTopics.length}
                  </span>
                </div>
                <div className="px-2 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  {track.title}
                </div>

                <div className="space-y-1">
                  {trackTopics.map((topic) => {
                    const isActive = activeTopicId === topic.id;
                    const isDone = completedIds.has(topic.id);

                    return (
                      <button
                        key={topic.id}
                        type="button"
                        onClick={() => {
                          onSelectTopic(topic.id);
                          onClose();
                        }}
                        className={`group flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2 text-left transition ${
                          isActive
                            ? 'bg-gradient-to-r from-orange-500/15 to-amber-500/5 text-[var(--text-primary)] ring-1 ring-orange-500/35'
                            : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <span className="mt-0.5 shrink-0">
                          {isDone ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                          ) : (
                            <Circle
                              className={`h-3.5 w-3.5 ${
                                isActive ? 'text-orange-400' : 'text-[var(--text-muted)]/60'
                              }`}
                            />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-[10px] font-semibold text-[var(--text-muted)]">
                              {String(topic.number).padStart(2, '0')}
                            </span>
                            <span className="truncate text-xs font-medium leading-snug">
                              {topic.shortTitle}
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>
      </aside>
    </>
  );
};

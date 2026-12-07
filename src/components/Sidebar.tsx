import React from 'react';
import { CheckCircle2, Map } from 'lucide-react';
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
          className="fixed inset-0 z-30 bg-black/40 backdrop-blur-xs lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed top-14 bottom-0 left-0 z-30 w-64 shrink-0 overflow-y-auto border-r border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-5 transition-transform duration-200 lg:sticky lg:top-14 lg:h-[calc(100vh-3.5rem)] lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <button
          type="button"
          onClick={() => {
            onGoHome();
            onClose();
          }}
          className={`mb-5 flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-semibold transition ${
            activeTopicId === null
              ? 'bg-[var(--bg-elevated)] text-orange-500'
              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]/60 hover:text-[var(--text-primary)]'
          }`}
        >
          <Map className="h-3.5 w-3.5" />
          Engine Map &amp; Syllabus
        </button>

        <nav className="space-y-6">
          {tracks.map((track) => {
            const trackTopics = topics.filter((t) => t.trackId === track.id);

            return (
              <div key={track.id} className="space-y-1">
                <div className="flex items-center justify-between px-2.5 pb-1">
                  <span className="text-[11px] font-bold tracking-tight text-[var(--text-primary)]">
                    {track.title}
                  </span>
                </div>

                <div className="space-y-0.5 border-l border-[var(--border-subtle)] ml-2.5 pl-2">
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
                        className={`flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-xs transition ${
                          isActive
                            ? 'bg-orange-500/10 font-semibold text-orange-500'
                            : 'text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]/50 hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <span className="truncate">
                          <span className="mr-1.5 font-mono text-[10px] opacity-65">
                            {String(topic.number).padStart(2, '0')}
                          </span>
                          {topic.shortTitle}
                        </span>
                        {isDone && (
                          <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-500" />
                        )}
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

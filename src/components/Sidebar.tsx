import React from 'react';
import { CheckCircle2, Compass, Code2, Sparkles, BookMarked, Sliders, Settings2 } from 'lucide-react';
import { Topic, Track } from '../types/curriculum';

interface SidebarProps {
  tracks: Track[];
  topics: Topic[];
  activeTopicId: string | null;
  isFunctionsLab: boolean;
  isSqlFunctions: boolean;
  isStudyHub: boolean;
  isCalculator: boolean;
  isSparkConf: boolean;
  completedIds: Set<string>;
  onSelectTopic: (topicId: string) => void;
  onGoHome: () => void;
  onOpenFunctionsLab: () => void;
  onOpenSqlFunctions: () => void;
  onOpenStudyHub: () => void;
  onOpenCalculator: () => void;
  onOpenSparkConf: () => void;
  isOpen: boolean;
  onClose: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  tracks,
  topics,
  activeTopicId,
  isFunctionsLab,
  isSqlFunctions,
  isStudyHub,
  isCalculator,
  isSparkConf,
  completedIds,
  onSelectTopic,
  onGoHome,
  onOpenFunctionsLab,
  onOpenSqlFunctions,
  onOpenStudyHub,
  onOpenCalculator,
  onOpenSparkConf,
  isOpen,
  onClose,
}) => {
  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/35 backdrop-blur-xs lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed top-14 bottom-0 left-0 z-30 w-64 shrink-0 overflow-y-auto border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-5 transition-transform duration-200 lg:sticky lg:top-14 lg:h-[calc(100vh-3.5rem)] lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="mb-5 space-y-1.5">
          <button
            type="button"
            onClick={() => {
              onGoHome();
              onClose();
            }}
            className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition ${
              activeTopicId === null && !isFunctionsLab && !isSqlFunctions && !isStudyHub && !isCalculator && !isSparkConf
                ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Compass className="h-3.5 w-3.5" />
            Course Overview
          </button>

          <button
            type="button"
            onClick={() => {
              onOpenFunctionsLab();
              onClose();
            }}
            className={`flex w-full items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
              isFunctionsLab
                ? 'border-indigo-500 bg-indigo-600 text-white shadow-xs'
                : 'border-indigo-500/25 bg-indigo-500/8 text-indigo-700 hover:bg-indigo-500/15 dark:text-indigo-300'
            }`}
          >
            <Code2 className="h-3.5 w-3.5" />
            Functions Internals Lab
          </button>

          <button
            type="button"
            onClick={() => {
              onOpenSqlFunctions();
              onClose();
            }}
            className={`flex w-full items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
              isSqlFunctions
                ? 'border-emerald-500 bg-emerald-600 text-white shadow-xs'
                : 'border-emerald-500/25 bg-emerald-500/8 text-emerald-700 hover:bg-emerald-500/15 dark:text-emerald-300'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            36 SQL Functions (288 Qs)
          </button>

          <button
            type="button"
            onClick={() => {
              onOpenStudyHub();
              onClose();
            }}
            className={`flex w-full items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
              isStudyHub
                ? 'border-teal-500 bg-teal-600 text-white shadow-xs'
                : 'border-teal-500/25 bg-teal-500/8 text-teal-700 hover:bg-teal-500/15 dark:text-teal-300'
            }`}
          >
            <BookMarked className="h-3.5 w-3.5" />
            Cheat Sheets &amp; Q&amp;A
          </button>

          <button
            type="button"
            onClick={() => {
              onOpenCalculator();
              onClose();
            }}
            className={`flex w-full items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
              isCalculator
                ? 'border-emerald-500 bg-emerald-600 text-white shadow-xs'
                : 'border-emerald-500/25 bg-emerald-500/8 text-emerald-700 hover:bg-emerald-500/15 dark:text-emerald-300'
            }`}
          >
            <Sliders className="h-3.5 w-3.5" />
            Cluster &amp; Shuffle Calc
          </button>

          <button
            type="button"
            onClick={() => {
              onOpenSparkConf();
              onClose();
            }}
            className={`flex w-full items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
              isSparkConf
                ? 'border-sky-500 bg-sky-600 text-white shadow-xs'
                : 'border-sky-500/25 bg-sky-500/8 text-sky-700 hover:bg-sky-500/15 dark:text-sky-300'
            }`}
          >
            <Settings2 className="h-3.5 w-3.5" />
            Spark Conf Playbook
          </button>
        </div>

        <nav className="space-y-6">
          {tracks.map((track) => {
            const trackTopics = topics.filter((t) => t.trackId === track.id);

            return (
              <div key={track.id} className="space-y-1">
                <div className="px-2.5 pb-1 text-[11px] font-bold tracking-tight text-[var(--text-primary)]">
                  {track.title}
                </div>

                <div className="ml-2.5 space-y-0.5 border-l border-[var(--border-subtle)] pl-2">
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
                        className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition ${
                          isActive
                            ? 'bg-indigo-50 font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'
                            : 'text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]/60 hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <span className="truncate">
                          <span className="mr-1.5 font-mono text-[10px] opacity-60">
                            {String(topic.number).padStart(2, '0')}
                          </span>
                          {topic.shortTitle}
                        </span>
                        {isDone && (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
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

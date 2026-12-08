import React, { useState, useEffect, useRef } from 'react';
import { Search, X, ArrowRight, Terminal, BookMarked, Sliders, Settings2 } from 'lucide-react';
import { Topic } from '../types/curriculum';
import { CHEAT_SHEET_CARDS, INTERVIEW_QA_BANK } from '../data/studyHubData';
import { SPARK_CONF_ENTRIES } from '../data/sparkConfData';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  topics: Topic[];
  onSelectTopic: (topicId: string) => void;
  onOpenStudyHub: () => void;
  onOpenCalculator: () => void;
  onOpenSparkConf: (confId?: string) => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({
  isOpen,
  onClose,
  topics,
  onSelectTopic,
  onOpenStudyHub,
  onOpenCalculator,
  onOpenSparkConf,
}) => {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const q = query.trim().toLowerCase();
  const matches = topics.filter((t) => {
    if (!q) return true;
    const haystack = [
      t.title,
      t.shortTitle,
      t.tagline,
      t.mentalModel,
      ...t.tuningKnobs.map((k) => `${k.key} ${k.impact}`),
      ...t.physicalPlan.lines.map((l) => l.operator),
      ...t.deepSections.map((s) => `${s.title} ${s.summary}`),
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });

  const showCalcAction =
    !q ||
    'cluster shuffle partition sizing calculator executor cores memory oops heap aqe'
      .includes(q) ||
    /calc|shuffle|partition|executor|sizing|core|oops|heap|aqe/.test(q);

  const showConfAction =
    !q ||
    'spark conf settings configuration properties spark.conf kryo overhead broadcast speculation arrow'
      .includes(q) ||
    /conf|kryo|overhead|speculation|broadcast|shuffle|aqe|arrow|oom|137/.test(q);

  const confMatches = q
    ? SPARK_CONF_ENTRIES.filter((c) =>
        `${c.key} ${c.categoryLabel} ${c.whyImportant} ${c.useCase} ${c.problemStatement}`
          .toLowerCase()
          .includes(q)
      ).slice(0, 4)
    : [];

  const studyMatches = q
    ? [
        ...CHEAT_SHEET_CARDS.filter((c) =>
          `${c.title} ${c.subtitle} ${c.plainRule}`.toLowerCase().includes(q)
        ).map((c) => ({ id: c.id, tag: c.badge, title: c.title, subtitle: c.plainRule })),
        ...INTERVIEW_QA_BANK.filter((qa) =>
          `${qa.question} ${qa.plainSummary} ${qa.category}`.toLowerCase().includes(q)
        ).map((qa) => ({ id: qa.id, tag: qa.category, title: qa.question, subtitle: qa.plainSummary })),
      ].slice(0, 6)
    : [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/65 p-4 pt-16 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] px-4 py-3">
          <Search className="h-4 w-4 text-indigo-500" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search PySpark topics, Spark configs (e.g. aqe, UnsafeRow, spill, watermark)..."
            className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-2">
          {matches.length === 0 && studyMatches.length === 0 && confMatches.length === 0 && !showCalcAction && !showConfAction ? (
            <div className="py-10 text-center text-xs text-[var(--text-muted)]">
              No matching PySpark topics, configs, or study notes found for "{query}".
            </div>
          ) : (
            <div className="space-y-1">
              {showConfAction && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenSparkConf();
                    onClose();
                  }}
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-sky-500/30 bg-sky-500/8 px-3 py-2.5 text-left transition hover:bg-sky-500/15"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded bg-sky-500/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-sky-700 dark:text-sky-300">
                        <Settings2 className="h-2.5 w-2.5" />
                        CONF PLAYBOOK
                      </span>
                      <span className="truncate text-xs font-bold text-[var(--text-primary)]">
                        Spark Configurations (spark.*) Types, Use Cases &amp; Case Studies
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-[var(--text-muted)]">
                      Precedence order, Static vs Runtime rules, Problem → Solution &amp; Production Bundles
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-sky-500" />
                </button>
              )}
              {confMatches.map((cm) => (
                <button
                  key={cm.id}
                  type="button"
                  onClick={() => {
                    onOpenSparkConf(cm.id);
                    onClose();
                  }}
                  className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition hover:bg-[var(--bg-elevated)]"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded bg-sky-500/12 px-1.5 py-0.5 font-mono text-[10px] font-bold text-sky-700 dark:text-sky-300">
                        CONF
                      </span>
                      <span className="truncate font-mono text-xs font-semibold text-[var(--text-primary)]">
                        {cm.key}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-[var(--text-muted)]">
                      {cm.categoryLabel} · {cm.realWorldScenario.title}
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                </button>
              ))}
              {showCalcAction && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenCalculator();
                    onClose();
                  }}
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/8 px-3 py-2.5 text-left transition hover:bg-emerald-500/15"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded bg-emerald-500/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                        <Sliders className="h-2.5 w-2.5" />
                        TOOL
                      </span>
                      <span className="truncate text-xs font-bold text-[var(--text-primary)]">
                        Spark Cluster &amp; Shuffle Calculator
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-[var(--text-muted)]">
                      Size executors, JVM heap (&lt;32 GB Compressed Oops), shuffle partitions &amp; AQE safely
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-emerald-500" />
                </button>
              )}
              {studyMatches.map((sm) => (
                <button
                  key={sm.id}
                  type="button"
                  onClick={() => {
                    onOpenStudyHub();
                    onClose();
                  }}
                  className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition hover:bg-[var(--bg-elevated)]"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded bg-teal-500/12 px-1.5 py-0.5 font-mono text-[10px] font-bold text-teal-700 dark:text-teal-300">
                        <BookMarked className="h-2.5 w-2.5" />
                        {sm.tag}
                      </span>
                      <span className="truncate text-xs font-semibold text-[var(--text-primary)]">
                        {sm.title}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-[var(--text-muted)]">
                      {sm.subtitle}
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                </button>
              ))}
              {matches.map((topic) => (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => {
                    onSelectTopic(topic.id);
                    onClose();
                  }}
                  className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-[var(--bg-elevated)]"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
                        #{String(topic.number).padStart(2, '0')}
                      </span>
                      <span className="truncate text-sm font-semibold text-[var(--text-primary)]">
                        {topic.title}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-[var(--text-muted)]">
                      {topic.tagline}
                    </p>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {topic.tuningKnobs.slice(0, 2).map((k) => (
                        <span
                          key={k.key}
                          className="inline-flex items-center gap-1 rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[10px] text-indigo-600 dark:text-indigo-300"
                        >
                          <Terminal className="h-2.5 w-2.5" />
                          {k.key}
                        </span>
                      ))}
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

import React, { useMemo, useState } from 'react';
import {
  BookMarked,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Eye,
  EyeOff,
  HelpCircle,
  Search,
  Sparkles,
  Wrench,
  ArrowRight,
} from 'lucide-react';
import {
  CHEAT_SHEET_CARDS,
  INTERVIEW_QA_BANK,
  STUDY_CATEGORIES,
  TROUBLESHOOTING_ROWS,
} from '../data/studyHubData';
import { StudyCategory } from '../types/studyHub';
import { RichInlineText } from './RichInlineText';

interface StudyHubViewProps {
  onSelectTopic: (topicId: string) => void;
  initialTab?: 'sheets' | 'triage' | 'qa' | null;
}

const ACCENT_MAP = {
  indigo: 'border-t-indigo-500',
  emerald: 'border-t-emerald-500',
  amber: 'border-t-amber-500',
  cyan: 'border-t-cyan-500',
  violet: 'border-t-violet-500',
  rose: 'border-t-rose-500',
};

export const StudyHubView: React.FC<StudyHubViewProps> = ({ onSelectTopic, initialTab }) => {
  const [activeTab, setActiveTab] = useState<'sheets' | 'triage' | 'qa'>(initialTab || 'sheets');
  const [category, setCategory] = useState<StudyCategory>('All');
  const [search, setSearch] = useState('');
  const [selfTestMode, setSelfTestMode] = useState(false);
  const [revealedIds, setRevealedIds] = useState<Set<string>>(() => new Set());
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set(['qa-1']));
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const q = search.trim().toLowerCase();

  const filteredSheets = useMemo(() => {
    if (!q) return CHEAT_SHEET_CARDS;
    return CHEAT_SHEET_CARDS.filter((c) =>
      [c.title, c.subtitle, c.plainRule, ...c.bullets.map((b) => `${b.label} ${b.detail}`)]
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [q]);

  const filteredTriage = useMemo(() => {
    if (!q) return TROUBLESHOOTING_ROWS;
    return TROUBLESHOOTING_ROWS.filter((r) =>
      `${r.symptom} ${r.whatYouSee} ${r.rootCause} ${r.exactFix}`.toLowerCase().includes(q)
    );
  }, [q]);

  const filteredQa = useMemo(() => {
    return INTERVIEW_QA_BANK.filter((item) => {
      if (category !== 'All' && item.category !== category) return false;
      if (!q) return true;
      return `${item.question} ${item.plainSummary} ${item.deepAnswer} ${item.tradeOff} ${item.code ?? ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [category, q]);

  const copySnippet = (id: string, code: string) => {
    navigator.clipboard.writeText(code).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const toggleReveal = (id: string) => {
    setRevealedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="animate-view-enter space-y-8 pb-24">
      <header className="space-y-4 border-b border-[var(--border-subtle)] pb-6">
        <div className="inline-flex items-center gap-2 rounded-full border border-teal-500/30 bg-teal-500/10 px-3.5 py-1 font-mono text-[11px] font-bold text-teal-700 dark:text-teal-300">
          <Sparkles className="h-3.5 w-3.5" />
          HUMAN-FRIENDLY STUDY HUB · CHEAT SHEETS · 1 TB PLAYBOOK · SCENARIO Q&amp;A
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-4xl">
          PySpark Quick Reference, Troubleshooting &amp; Interview Mastery
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
          Plain-English visual cheat sheets, the 1 TB sizing formulas, Spark UI symptom-to-fix lookup, and {INTERVIEW_QA_BANK.length} concise scenario Q&amp;As with production trade-offs and runnable code.
        </p>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['sheets', `Cheat Sheets (${CHEAT_SHEET_CARDS.length})`, BookMarked],
                ['triage', `Symptom → Fix Matrix (${TROUBLESHOOTING_ROWS.length})`, Wrench],
                ['qa', `Scenario & Interview Q&A (${INTERVIEW_QA_BANK.length})`, HelpCircle],
              ] as const
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                  activeTab === id
                    ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-indigo-500/40'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search cheat sheets, spill, SCD, JDBC..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-2 pl-9 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>
      </header>

      {/* TAB 1: PLAIN-ENGLISH CHEAT SHEETS */}
      {activeTab === 'sheets' && (
        <section className="space-y-6">
          {filteredSheets.map((card) => (
            <article
              key={card.id}
              className={`elevated-card rounded-2xl border border-[var(--border-subtle)] border-t-4 p-6 space-y-5 ${ACCENT_MAP[card.accent]}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <span className="inline-block rounded-md bg-[var(--bg-elevated)] px-2.5 py-0.5 font-mono text-[10.5px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
                    {card.badge}
                  </span>
                  <h2 className="text-xl font-extrabold text-[var(--text-primary)]">{card.title}</h2>
                  <p className="text-xs text-[var(--text-muted)]">{card.subtitle}</p>
                </div>

                {card.linkedTopicId && (
                  <button
                    type="button"
                    onClick={() => onSelectTopic(card.linkedTopicId!)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-500/20 dark:text-indigo-300"
                  >
                    Open Interactive Lesson <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="rounded-xl border border-amber-500/25 bg-amber-50/70 px-4 py-3 text-sm leading-relaxed text-[var(--text-secondary)] dark:bg-amber-500/10">
                <strong className="font-mono text-[11px] uppercase tracking-wider text-amber-700 dark:text-amber-300">
                  Plain-English Rule:{' '}
                </strong>
                <RichInlineText text={card.plainRule} />
              </div>

              {card.comparisonRows && card.comparisonHeaders && (
                <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)]">
                  <table className="w-full min-w-[520px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-stage)] text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                        {card.comparisonHeaders.map((h) => (
                          <th key={h} className="px-4 py-2.5">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {card.comparisonRows.map((row) => (
                        <tr key={row.item}>
                          <td className="px-4 py-2.5 font-mono font-bold text-[var(--text-primary)]">
                            {row.item}
                          </td>
                          <td className="px-4 py-2.5 text-[var(--text-secondary)]">
                            <RichInlineText text={row.left} />
                          </td>
                          <td className="px-4 py-2.5 text-[var(--text-secondary)]">
                            <RichInlineText text={row.right} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="grid gap-3 md:grid-cols-2">
                {card.bullets.map((b) => (
                  <div
                    key={b.label}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)]/70 p-3.5 space-y-1"
                  >
                    <div className="text-xs font-bold text-[var(--text-primary)]">
                      <RichInlineText text={b.label} />
                    </div>
                    <div className="text-xs leading-relaxed text-[var(--text-secondary)]">
                      <RichInlineText text={b.detail} />
                    </div>
                  </div>
                ))}
              </div>

              {card.codeSnippet && (
                <div className="overflow-hidden rounded-xl border border-indigo-500/25 bg-[var(--bg-code)]">
                  <div className="flex items-center justify-between border-b border-white/10 bg-white/5 px-4 py-2">
                    <span className="font-mono text-[11px] font-semibold text-cyan-200">
                      {card.codeSnippet.title}
                    </span>
                    <button
                      type="button"
                      onClick={() => copySnippet(card.id, card.codeSnippet!.code)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded px-2 py-0.5 font-mono text-[10.5px] text-slate-300 hover:bg-white/10"
                    >
                      {copiedId === card.id ? (
                        <Check className="h-3 w-3 text-emerald-400" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      {copiedId === card.id ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <pre className="overflow-x-auto p-4 font-mono text-[11.5px] leading-relaxed text-slate-100">
                    <code>{card.codeSnippet.code}</code>
                  </pre>
                </div>
              )}
            </article>
          ))}
        </section>
      )}

      {/* TAB 2: SYMPTOM -> ROOT CAUSE -> EXACT FIX */}
      {activeTab === 'triage' && (
        <section className="elevated-card rounded-2xl border border-[var(--border-subtle)] p-4 sm:p-5">
          <div className="mb-4 space-y-1">
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Spark UI &amp; 1 TB Production Symptom → Fix Playbook
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Spot a symptom in Spark UI or job logs, find the root cause immediately, and jump to the matching deep lesson.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                  <th className="py-3 pr-4">Symptom</th>
                  <th className="py-3 pr-4">What You See</th>
                  <th className="py-3 pr-4">Root Cause</th>
                  <th className="py-3 pr-4">Exact Fix</th>
                  <th className="py-3 text-right">Lesson</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {filteredTriage.map((row) => (
                  <tr key={row.symptom} className="align-top">
                    <td className="py-3.5 pr-4 font-bold text-rose-600 dark:text-rose-300">
                      {row.symptom}
                    </td>
                    <td className="py-3.5 pr-4 text-[var(--text-secondary)]">
                      <RichInlineText text={row.whatYouSee} />
                    </td>
                    <td className="py-3.5 pr-4 text-[var(--text-secondary)]">
                      <RichInlineText text={row.rootCause} />
                    </td>
                    <td className="py-3.5 pr-4 font-medium text-emerald-700 dark:text-emerald-300">
                      <RichInlineText text={row.exactFix} />
                    </td>
                    <td className="py-3.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onSelectTopic(row.linkedTopicId)}
                        className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-1 font-mono text-[10.5px] font-semibold text-indigo-700 hover:bg-indigo-500/20 dark:text-indigo-300"
                      >
                        Deep Dive <ArrowRight className="h-3 w-3 shrink-0" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 3: INTERACTIVE SCENARIO & INTERVIEW Q&A */}
      {activeTab === 'qa' && (
        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {STUDY_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                    category === cat
                      ? 'border-indigo-600 bg-indigo-600 text-white'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-indigo-500/40'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setSelfTestMode((v) => !v);
                setRevealedIds(new Set());
              }}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                selfTestMode
                  ? 'border-amber-500/50 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
              }`}
            >
              {selfTestMode ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              {selfTestMode ? 'Self-Test Mode: Answers Hidden' : 'Practice Self-Test Mode'}
            </button>
          </div>

          <div className="rounded-xl border border-indigo-500/25 bg-indigo-50/70 px-4 py-3 text-xs leading-relaxed text-[var(--text-secondary)] dark:bg-indigo-500/10">
            <strong className="text-indigo-700 dark:text-indigo-300">
              60–120s Answer Blueprint:{' '}
            </strong>
            (1) State the direct answer in 1–2 sentences → (2) Explain the Spark/Delta mechanism → (3) Call out production scale, skew, or retry edge cases → (4) Mention the trade-off.
          </div>

          <div className="space-y-4">
            {filteredQa.map((item, idx) => {
              const showAnswer = !selfTestMode || revealedIds.has(item.id);
              const isExpanded = expandedIds.has(item.id);

              return (
                <div
                  key={item.id}
                  className="elevated-card rounded-2xl border border-[var(--border-subtle)] p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 font-mono text-[10.5px]">
                        <span className="font-bold text-indigo-600 dark:text-indigo-400">
                          Q{String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="rounded bg-[var(--bg-elevated)] px-2 py-0.5 text-[var(--text-muted)]">
                          {item.category}
                        </span>
                        <span className="rounded bg-emerald-500/10 px-2 py-0.5 font-semibold text-emerald-700 dark:text-emerald-300">
                          {item.difficulty}
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-[var(--text-primary)]">
                        <RichInlineText text={item.question} />
                      </h3>
                    </div>

                    {selfTestMode && (
                      <button
                        type="button"
                        onClick={() => toggleReveal(item.id)}
                        className="cursor-pointer rounded-lg border border-indigo-500/35 bg-indigo-500/10 px-3 py-1 text-xs font-semibold text-indigo-700 dark:text-indigo-300"
                      >
                        {showAnswer ? 'Hide Answer' : 'Reveal Answer'}
                      </button>
                    )}
                  </div>

                  {showAnswer && (
                    <>
                      <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/8 px-3.5 py-2.5 text-xs leading-relaxed text-[var(--text-primary)]">
                        <strong className="font-mono text-[10.5px] uppercase text-emerald-700 dark:text-emerald-300">
                          TL;DR Answer:{' '}
                        </strong>
                        <RichInlineText text={item.plainSummary} />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => toggleExpand(item.id)}
                          className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                        >
                          {isExpanded ? (
                            <>
                              Hide Deep Explanation &amp; Trade-Offs <ChevronUp className="h-3.5 w-3.5" />
                            </>
                          ) : (
                            <>
                              Read Deep Mechanism, Trade-Off &amp; Code <ChevronDown className="h-3.5 w-3.5" />
                            </>
                          )}
                        </button>

                        {item.linkedTopicId && (
                          <button
                            type="button"
                            onClick={() => onSelectTopic(item.linkedTopicId!)}
                            className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[var(--text-muted)] hover:text-indigo-600 dark:hover:text-indigo-300"
                          >
                            Animate Concept <ArrowRight className="h-3 w-3" />
                          </button>
                        )}
                      </div>

                      {isExpanded && (
                        <div className="space-y-3 border-t border-[var(--border-subtle)] pt-3">
                          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                            <strong className="text-[var(--text-primary)]">How It Works: </strong>
                            <RichInlineText text={item.deepAnswer} />
                          </p>
                          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                            <strong className="text-amber-700 dark:text-amber-300">
                              Production Trade-Off:{' '}
                            </strong>
                            <RichInlineText text={item.tradeOff} />
                          </p>

                          {item.code && (
                            <div className="overflow-hidden rounded-xl border border-indigo-500/25 bg-[var(--bg-code)]">
                              <div className="flex items-center justify-between border-b border-white/10 bg-white/5 px-3.5 py-1.5">
                                <span className="font-mono text-[10.5px] text-cyan-200">
                                  Production Snippet
                                </span>
                                <button
                                  type="button"
                                  onClick={() => copySnippet(item.id, item.code!)}
                                  className="inline-flex cursor-pointer items-center gap-1 rounded px-2 py-0.5 font-mono text-[10px] text-slate-300 hover:bg-white/10"
                                >
                                  {copiedId === item.id ? (
                                    <Check className="h-3 w-3 text-emerald-400" />
                                  ) : (
                                    <Copy className="h-3 w-3" />
                                  )}
                                  {copiedId === item.id ? 'Copied' : 'Copy'}
                                </button>
                              </div>
                              <pre className="overflow-x-auto p-3.5 font-mono text-[11px] leading-relaxed text-slate-100">
                                <code>{item.code}</code>
                              </pre>
                            </div>
                          )}
                        </div>
                      )}
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};

import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Circle,
  Code2,
  Copy,
  Database,
  Eye,
  EyeOff,
  Filter,
  GitBranch,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Search,
  SkipForward,
  Sparkles,
  Table2,
  Zap,
} from 'lucide-react';
import { SQL_BANK_PART_1 } from '../data/sqlBankPart1';
import { SQL_BANK_PART_2 } from '../data/sqlBankPart2';
import { SQL_BANK_PART_3 } from '../data/sqlBankPart3';
import { SQL_BANK_PART_4 } from '../data/sqlBankPart4';
import type {
  SqlBankQuestion,
  SqlDifficulty,
  SqlFunctionCategory,
  SqlFunctionModule,
  SqlTableData,
} from '../types/sqlBank';
import { RichInlineText } from './RichInlineText';

const SOLVED_STORAGE_KEY = 'sparkforge_sql224_solved';

const ALL_SQL_FUNCTIONS: SqlFunctionModule[] = [
  ...SQL_BANK_PART_1,
  ...SQL_BANK_PART_2,
  ...SQL_BANK_PART_3,
  ...SQL_BANK_PART_4,
];

const CATEGORIES: ('All' | SqlFunctionCategory)[] = [
  'All',
  'Columns & Conditions',
  'Strings & Regex',
  'Casting & Dates',
  'Aggregations',
  'Window & Ranking',
  'Arrays & JSON',
];

const DIFFICULTIES: ('All' | SqlDifficulty)[] = ['All', 'Easy', 'Medium', 'Hard'];

const DAG_META: Record<
  SqlFunctionModule['dagPattern'],
  {
    label: string;
    badgeClass: string;
    stageLeft: string;
    connector: string;
    hasShuffle: boolean;
    stageRight: string;
    summary: string;
  }
> = {
  narrow: {
    label: 'Narrow Transform',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
    stageLeft: 'Stage 0 · Partition Scan + WholeStageCodegen',
    connector: '1:1 Pipelined (In-Memory Register)',
    hasShuffle: false,
    stageRight: 'Emit Row in Same Task',
    summary: 'Zero network shuffle. Every row stays inside the executor core pipeline.',
  },
  shuffle: {
    label: 'Shuffle Exchange',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
    stageLeft: 'Stage 0 · Map-Side Partial HashAggregate',
    connector: 'SHUFFLE EXCHANGE (Hash Partition Network I/O)',
    hasShuffle: true,
    stageRight: 'Stage 1 · Merge Partial Buffers',
    summary: 'Cross-stage shuffle aligns identical grouping keys onto the same reduce partition.',
  },
  window: {
    label: 'Shuffle + Sort Window',
    badgeClass: 'bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-500/35',
    stageLeft: 'Stage 0 · Exchange by PARTITION BY Key',
    connector: 'SHUFFLE + TIMSORT (Executor Spill Guard)',
    hasShuffle: true,
    stageRight: 'Stage 1 · WindowExec Frame Scan',
    summary: 'Partitions keys over network, sorts each partition in memory, then scans peer frames.',
  },
  explode: {
    label: '1-to-N GenerateExec',
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/35',
    stageLeft: 'Stage 0 · Read Array / Map Element Buffer',
    connector: 'Generator Iterator (Row Expansion)',
    hasShuffle: false,
    stageRight: 'Emit 0, 1, or N Child Rows',
    summary: 'Narrow row multiplier. Watch cardinality amplification and null-drop behavior.',
  },
  distinct: {
    label: '2-Phase Hash Distinct',
    badgeClass: 'bg-orange-500/15 text-orange-300 border-orange-500/35',
    stageLeft: 'Stage 0 · Local Map-Side Dedup Set',
    connector: 'SHUFFLE BY HASH(expr) (Wide Exchange)',
    hasShuffle: true,
    stageRight: 'Stage 1 · Global Exact Count / Dedup',
    summary: 'First drops local duplicates per partition, then shuffles surviving keys once.',
  },
};

function difficultyStyles(difficulty: SqlDifficulty, active = false): string {
  if (difficulty === 'Easy') {
    return active
      ? 'bg-emerald-500/25 text-emerald-200 border-emerald-400/60 shadow-sm shadow-emerald-900/40'
      : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30 hover:border-emerald-400/50';
  }
  if (difficulty === 'Medium') {
    return active
      ? 'bg-amber-500/25 text-amber-200 border-amber-400/60 shadow-sm shadow-amber-900/40'
      : 'bg-amber-500/10 text-amber-300 border-amber-500/30 hover:border-amber-400/50';
  }
  return active
    ? 'bg-rose-500/25 text-rose-200 border-rose-400/60 shadow-sm shadow-rose-900/40'
    : 'bg-rose-500/10 text-rose-300 border-rose-500/30 hover:border-rose-400/50';
}

function loadSolvedSet(): Set<string> {
  try {
    const raw = window.localStorage.getItem(SOLVED_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.filter((v) => typeof v === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

function saveSolvedSet(set: Set<string>) {
  try {
    window.localStorage.setItem(SOLVED_STORAGE_KEY, JSON.stringify(Array.from(set)));
  } catch {
    // Ignore storage quota / private mode failures
  }
}

function DataTableCard({
  table,
  activeRowIndex,
  revealedUpToIndex,
  accent,
  emptyLabel,
}: {
  table: SqlTableData;
  activeRowIndex?: number;
  revealedUpToIndex?: number;
  accent: 'sky' | 'emerald' | 'indigo';
  emptyLabel?: string;
}) {
  const borderAccent =
    accent === 'emerald'
      ? 'border-emerald-500/35 bg-emerald-950/15'
      : accent === 'indigo'
        ? 'border-indigo-500/35 bg-indigo-950/15'
        : 'border-sky-500/35 bg-sky-950/15';

  const activeRowClass =
    accent === 'emerald'
      ? 'bg-emerald-500/20 text-emerald-100 ring-1 ring-inset ring-emerald-400/50'
      : 'bg-sky-500/20 text-sky-100 ring-1 ring-inset ring-sky-400/50';

  return (
    <div className={`rounded-xl border ${borderAccent} overflow-hidden`}>
      {table.name && (
        <div className="flex items-center justify-between px-3 py-1.5 bg-slate-900/80 border-b border-slate-800/80">
          <span className="text-[11px] font-mono font-semibold text-slate-300 flex items-center gap-1.5">
            <Table2 className="w-3.5 h-3.5 text-slate-400" />
            {table.name}
          </span>
          <span className="text-[10px] font-mono text-slate-500">
            {table.rows.length} {table.rows.length === 1 ? 'row' : 'rows'}
          </span>
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs font-mono">
          <thead>
            <tr className="bg-slate-900/70 border-b border-slate-800 text-slate-300">
              {table.columns.map((colName) => (
                <th key={colName} className="px-3 py-2 font-semibold whitespace-nowrap">
                  {colName}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.length === 0 ? (
              <tr>
                <td
                  colSpan={Math.max(1, table.columns.length)}
                  className="px-3 py-3 text-slate-500 italic text-center"
                >
                  {emptyLabel ?? '(0 rows)'}
                </td>
              </tr>
            ) : (
              table.rows.map((row, idx) => {
                const isActive = activeRowIndex === idx;
                const isHidden =
                  revealedUpToIndex !== undefined && idx > revealedUpToIndex;
                return (
                  <tr
                    key={idx}
                    className={`border-b border-slate-800/60 last:border-b-0 transition-all duration-300 ${
                      isActive
                        ? activeRowClass
                        : isHidden
                          ? 'opacity-25 bg-slate-950/30 text-slate-600'
                          : 'text-slate-200 hover:bg-slate-900/50'
                    }`}
                  >
                    {row.map((cell, cIdx) => {
                      const isNull = cell === 'null' || cell === 'None';
                      return (
                        <td
                          key={cIdx}
                          className={`px-3 py-1.5 whitespace-nowrap ${
                            isNull ? 'text-rose-300/80 italic' : ''
                          }`}
                        >
                          {isHidden ? '···' : cell}
                        </td>
                      );
                    })}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function SqlFunctionsPracticeView() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | SqlFunctionCategory>('All');
  const [selectedDifficulty, setSelectedDifficulty] = useState<'All' | SqlDifficulty>('All');
  const [activeFunctionId, setActiveFunctionId] = useState<string>(ALL_SQL_FUNCTIONS[0].id);
  const [activeQuestionId, setActiveQuestionId] = useState<string>(
    ALL_SQL_FUNCTIONS[0].questions[0].id
  );
  const [solvedIds, setSolvedIds] = useState<Set<string>>(() => loadSolvedSet());
  const [showSolution, setShowSolution] = useState(false);
  const [copiedKey, setCopiedKey] = useState<'input' | 'solution' | null>(null);

  // Animation state
  const [animStep, setAnimStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState<900 | 550>(900);

  const totalQuestions = useMemo(
    () => ALL_SQL_FUNCTIONS.reduce((acc, fn) => acc + fn.questions.length, 0),
    []
  );

  const filteredFunctions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ALL_SQL_FUNCTIONS.filter((fn) => {
      if (selectedCategory !== 'All' && fn.category !== selectedCategory) return false;
      if (!q) return true;
      const inMeta =
        fn.name.toLowerCase().includes(q) ||
        fn.signature.toLowerCase().includes(q) ||
        fn.category.toLowerCase().includes(q) ||
        fn.sparkNote.toLowerCase().includes(q);
      const inQuestions = fn.questions.some(
        (item) =>
          item.prompt.toLowerCase().includes(q) ||
          item.solutionCode.toLowerCase().includes(q)
      );
      return inMeta || inQuestions;
    });
  }, [searchQuery, selectedCategory]);

  const activeFn: SqlFunctionModule = useMemo(() => {
    const exact = filteredFunctions.find((f) => f.id === activeFunctionId);
    if (exact) return exact;
    if (filteredFunctions.length > 0) return filteredFunctions[0];
    return ALL_SQL_FUNCTIONS.find((f) => f.id === activeFunctionId) ?? ALL_SQL_FUNCTIONS[0];
  }, [filteredFunctions, activeFunctionId]);

  const visibleQuestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeFn.questions.filter((item) => {
      if (selectedDifficulty !== 'All' && item.difficulty !== selectedDifficulty) return false;
      if (!q) return true;
      if (
        activeFn.name.toLowerCase().includes(q) ||
        activeFn.category.toLowerCase().includes(q)
      ) {
        return true;
      }
      return (
        item.prompt.toLowerCase().includes(q) ||
        item.solutionCode.toLowerCase().includes(q)
      );
    });
  }, [activeFn, selectedDifficulty, searchQuery]);

  const questionListForRender =
    visibleQuestions.length > 0 ? visibleQuestions : activeFn.questions;

  const activeQuestion: SqlBankQuestion = useMemo(() => {
    return (
      questionListForRender.find((item) => item.id === activeQuestionId) ??
      questionListForRender[0]
    );
  }, [questionListForRender, activeQuestionId]);

  const primaryInputTable = activeQuestion.inputTables[0] ?? {
    name: 'df',
    columns: [],
    rows: [],
  };

  const totalAnimSteps = useMemo(() => {
    const inCount = primaryInputTable.rows.length;
    const outCount = activeQuestion.expectedOutput.rows.length;
    return Math.max(2, Math.max(inCount, outCount) + 1);
  }, [primaryInputTable.rows.length, activeQuestion.expectedOutput.rows.length]);

  // Reset animation & solution toggle when switching question
  useEffect(() => {
    setAnimStep(0);
    setIsPlaying(true);
    setShowSolution(false);
  }, [activeQuestion.id]);

  // Auto-advance animation timer
  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setAnimStep((prev) => {
        if (prev + 1 >= totalAnimSteps) {
          setIsPlaying(false);
          return totalAnimSteps - 1;
        }
        return prev + 1;
      });
    }, speedMs);
    return () => window.clearInterval(timer);
  }, [isPlaying, totalAnimSteps, speedMs]);

  const masteredFunctionsCount = useMemo(
    () =>
      ALL_SQL_FUNCTIONS.filter((fn) =>
        fn.questions.every((q) => solvedIds.has(q.id))
      ).length,
    [solvedIds]
  );

  const dagMeta = DAG_META[activeFn.dagPattern];

  const selectFunction = (fn: SqlFunctionModule) => {
    setActiveFunctionId(fn.id);
    const matching =
      selectedDifficulty === 'All'
        ? fn.questions
        : fn.questions.filter((q) => q.difficulty === selectedDifficulty);
    setActiveQuestionId((matching[0] ?? fn.questions[0]).id);
  };

  const toggleSolved = (qId: string) => {
    setSolvedIds((prev) => {
      const next = new Set(prev);
      if (next.has(qId)) {
        next.delete(qId);
      } else {
        next.add(qId);
      }
      saveSolvedSet(next);
      return next;
    });
  };

  const handleCopy = (kind: 'input' | 'solution', text: string) => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedKey(kind);
    window.setTimeout(() => setCopiedKey(null), 1600);
  };

  const isAnimationDone = animStep >= totalAnimSteps - 1;
  const activeInputRow =
    primaryInputTable.rows.length === 0
      ? undefined
      : Math.min(animStep, primaryInputTable.rows.length - 1);
  const revealedOutputRowCount =
    animStep === 0 && totalAnimSteps > 2 ? 0 : Math.min(animStep, activeQuestion.expectedOutput.rows.length - 1);

  return (
    <div className="space-y-6 pb-12">
      {/* Focus Topic Header */}
      <section className="rounded-2xl border border-indigo-500/30 bg-gradient-to-br from-slate-900 via-slate-900/95 to-indigo-950/60 p-6 shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-2 max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-400/35 text-indigo-300 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              Focused Practice Arena · Dedicated PySpark SQL Track
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              28 Core PySpark SQL Functions{' '}
              <span className="text-indigo-400">· {totalQuestions} Animated Problems</span>
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Master all <strong className="text-white">28 essential functions</strong> (8 curated problems each: 5 Easy, 2 Medium, 1 Hard) with runnable{' '}
              <code className="px-1.5 py-0.5 rounded bg-slate-800 text-sky-300 font-mono text-xs">
                spark.createDataFrame(...)
              </code>{' '}
              inputs, live row-by-row Catalyst &amp; DAG execution animations, and verified solutions.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 shrink-0">
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 px-4 py-3 text-center">
              <div className="text-xl font-extrabold text-emerald-400 font-mono">
                {solvedIds.size}
                <span className="text-xs text-slate-500 font-normal">/{totalQuestions}</span>
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">Questions Solved</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 px-4 py-3 text-center">
              <div className="text-xl font-extrabold text-indigo-400 font-mono">
                {masteredFunctionsCount}
                <span className="text-xs text-slate-500 font-normal">/{ALL_SQL_FUNCTIONS.length}</span>
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">Functions 8/8</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 px-4 py-3 text-center">
              <div className="text-xl font-extrabold text-amber-400 font-mono">
                {Math.round((solvedIds.size / totalQuestions) * 100)}%
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">Mastery</div>
            </div>
          </div>
        </div>

        {/* Search & Filter Controls */}
        <div className="mt-5 pt-5 border-t border-slate-800/80 flex flex-col gap-3">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search function (e.g. coalesce, lag, explode) or question keyword..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-950/80 border border-slate-700/80 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-indigo-400"
              />
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs text-slate-400 flex items-center gap-1 mr-1">
                <Filter className="w-3.5 h-3.5" />
                Difficulty:
              </span>
              {DIFFICULTIES.map((diff) => {
                const active = selectedDifficulty === diff;
                return (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => setSelectedDifficulty(diff)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                      diff === 'All'
                        ? active
                          ? 'bg-indigo-500/25 text-indigo-200 border-indigo-400/60'
                          : 'bg-slate-900/70 text-slate-400 border-slate-700/70 hover:text-slate-200'
                        : difficultyStyles(diff, active)
                    }`}
                  >
                    {diff}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition cursor-pointer ${
                    active
                      ? 'bg-sky-500/20 text-sky-200 border-sky-400/60'
                      : 'bg-slate-900/60 text-slate-400 border-slate-800 hover:border-slate-700 hover:text-slate-200'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 28-Function Compact Focus Strip */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-2">
            <Layers className="w-3.5 h-3.5 text-indigo-400" />
            Select Function ({filteredFunctions.length} matching of {ALL_SQL_FUNCTIONS.length})
          </div>
          <span className="text-[11px] text-slate-500">
            8 questions per function · click any pill to focus
          </span>
        </div>

        {filteredFunctions.length === 0 ? (
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-6 text-center text-sm text-slate-400">
            No functions match &ldquo;{searchQuery}&rdquo; in {selectedCategory}.{' '}
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('All');
              }}
              className="text-indigo-400 underline ml-1 cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
            {filteredFunctions.map((fn) => {
              const isSelected = fn.id === activeFn.id;
              const solvedCount = fn.questions.filter((q) => solvedIds.has(q.id)).length;
              const allDone = solvedCount === fn.questions.length;
              return (
                <button
                  key={fn.id}
                  type="button"
                  onClick={() => selectFunction(fn)}
                  className={`group rounded-xl border px-3 py-2 text-left transition cursor-pointer ${
                    isSelected
                      ? 'bg-indigo-600/20 border-indigo-400 shadow-md shadow-indigo-950/50'
                      : 'bg-slate-950/60 border-slate-800/90 hover:border-slate-600 hover:bg-slate-900'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`font-mono text-xs font-bold truncate ${
                        isSelected ? 'text-indigo-200' : 'text-slate-200'
                      }`}
                    >
                      {fn.name}()
                    </span>
                    <span
                      className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                        allDone
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : solvedCount > 0
                            ? 'bg-sky-500/15 text-sky-300'
                            : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {solvedCount}/8
                    </span>
                  </div>
                  <div className="mt-1.5 h-1 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        allDone ? 'bg-emerald-400' : 'bg-indigo-400'
                      }`}
                      style={{ width: `${(solvedCount / fn.questions.length) * 100}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Active Function Signature & Catalyst Note */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xl font-extrabold font-mono text-white">
                {activeFn.name}()
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-800 text-slate-300 border border-slate-700">
                {activeFn.category}
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${dagMeta.badgeClass}`}
              >
                {dagMeta.label}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                {activeFn.internalsTag}
              </span>
            </div>

            <div className="inline-block rounded-lg bg-slate-950 border border-slate-800 px-3 py-1.5 text-xs font-mono text-sky-300">
              {activeFn.signature}
            </div>

            <p className="text-sm text-slate-300 leading-relaxed max-w-4xl">
              <RichInlineText text={activeFn.sparkNote} />
            </p>
          </div>
        </div>

        {/* Question Selector Tabs (Easy 1-5, Medium 1-2, Hard 1) */}
        <div className="pt-4 border-t border-slate-800/80 flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-400 mr-1">Questions:</span>
          {questionListForRender.map((item) => {
            const isSelected = item.id === activeQuestion.id;
            const isSolved = solvedIds.has(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveQuestionId(item.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                  isSelected
                    ? difficultyStyles(item.difficulty, true)
                    : 'bg-slate-950/70 text-slate-300 border-slate-800 hover:border-slate-600'
                }`}
              >
                {isSolved ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                ) : (
                  <Circle className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                )}
                <span>
                  {item.difficulty} Q{item.number}
                </span>
              </button>
            );
          })}
          {selectedDifficulty !== 'All' && visibleQuestions.length === 0 && (
            <span className="text-xs text-amber-300 ml-2">
              No search matches under {selectedDifficulty}; showing all 8 questions for{' '}
              <code>{activeFn.name}()</code>.
            </span>
          )}
        </div>
      </section>

      {/* Main Focused Question & Live Animation Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left: Prompt, Input Setup Code & Input Tables */}
        <div className="xl:col-span-5 space-y-5">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2.5 py-0.5 rounded-md text-xs font-bold border ${difficultyStyles(
                      activeQuestion.difficulty,
                      true
                    )}`}
                  >
                    {activeQuestion.difficulty} · Question {activeQuestion.number}
                  </span>
                  <span className="text-xs font-mono text-slate-500">
                    {activeFn.name}()
                  </span>
                </div>
                <h2 className="text-base font-bold text-white leading-snug">
                  <RichInlineText text={activeQuestion.prompt} />
                </h2>
              </div>

              <button
                type="button"
                onClick={() => toggleSolved(activeQuestion.id)}
                className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                  solvedIds.has(activeQuestion.id)
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50'
                    : 'bg-slate-800 text-slate-300 border-slate-700 hover:border-emerald-500/50 hover:text-emerald-200'
                }`}
              >
                {solvedIds.has(activeQuestion.id) ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Solved
                  </>
                ) : (
                  <>
                    <Circle className="w-3.5 h-3.5" />
                    Mark Solved
                  </>
                )}
              </button>
            </div>

            {/* Runnable Input Code */}
            <div className="rounded-xl border border-slate-800 bg-slate-950 overflow-hidden">
              <div className="flex items-center justify-between px-3 py-2 bg-slate-900/90 border-b border-slate-800">
                <span className="text-[11px] font-mono font-semibold text-slate-300 flex items-center gap-1.5">
                  <Database className="w-3.5 h-3.5 text-sky-400" />
                  Input DataFrame Setup (PySpark)
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy('input', activeQuestion.inputCode)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
                >
                  {copiedKey === 'input' ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-400" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      Copy Input
                    </>
                  )}
                </button>
              </div>
              <pre className="p-3 text-xs font-mono text-sky-200 overflow-x-auto leading-relaxed">
                <code>{activeQuestion.inputCode}</code>
              </pre>
            </div>

            {/* Visual Input Tables */}
            <div className="space-y-3">
              <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Rendered Input Table{activeQuestion.inputTables.length > 1 ? 's' : ''}
              </div>
              {activeQuestion.inputTables.map((tbl, idx) => (
                <DataTableCard
                  key={tbl.name ?? idx}
                  table={tbl}
                  accent="sky"
                  activeRowIndex={idx === 0 ? activeInputRow : undefined}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Right: Interactive Execution Animation + DAG + Solution */}
        <div className="xl:col-span-7 space-y-5">
          {/* Interactive Animation Theater */}
          <div className="rounded-2xl border border-indigo-500/35 bg-slate-900/90 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-indigo-300 flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5" />
                  Row-by-Row Execution &amp; Spark DAG Animation
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  <RichInlineText text={activeQuestion.animationHint} />
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    if (isAnimationDone && !isPlaying) {
                      setAnimStep(0);
                      setIsPlaying(true);
                    } else {
                      setIsPlaying((p) => !p);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white transition cursor-pointer"
                >
                  {isPlaying ? (
                    <>
                      <Pause className="w-3.5 h-3.5" />
                      Pause
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      {isAnimationDone ? 'Replay' : 'Play'}
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setAnimStep((s) => Math.min(totalAnimSteps - 1, s + 1));
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                  title="Advance 1 row step"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                  Step
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setAnimStep(0);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                  title="Reset animation"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setSpeedMs((s) => (s === 900 ? 550 : 900))}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-mono font-semibold bg-slate-800 hover:bg-slate-700 text-sky-300 cursor-pointer"
                  title="Toggle animation speed"
                >
                  {speedMs === 900 ? '1x' : '1.6x'}
                </button>
              </div>
            </div>

            {/* Stage DAG Visualizer Strip */}
            <div className="rounded-xl border border-slate-800 bg-slate-950/90 p-3.5">
              <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2.5 text-xs">
                <div className="flex-1 rounded-lg border border-sky-500/35 bg-sky-500/10 px-3 py-2">
                  <div className="text-[10px] font-mono uppercase text-sky-400">Input Stage</div>
                  <div className="font-semibold text-slate-200 mt-0.5">{dagMeta.stageLeft}</div>
                </div>

                <div className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-dashed border-slate-700 bg-slate-900/80">
                  <GitBranch
                    className={`w-3.5 h-3.5 shrink-0 ${
                      dagMeta.hasShuffle ? 'text-amber-400' : 'text-emerald-400'
                    }`}
                  />
                  <span
                    className={`font-mono text-[11px] font-semibold ${
                      dagMeta.hasShuffle ? 'text-amber-300' : 'text-emerald-300'
                    }`}
                  >
                    {dagMeta.connector}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-500 shrink-0 hidden md:block" />
                </div>

                <div className="flex-1 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 py-2">
                  <div className="text-[10px] font-mono uppercase text-emerald-400">
                    Output Emit · {activeFn.name}()
                  </div>
                  <div className="font-semibold text-slate-200 mt-0.5">{dagMeta.stageRight}</div>
                </div>
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
                <span>{dagMeta.summary}</span>
                <span className="font-mono text-indigo-300 shrink-0 ml-3">
                  Frame {animStep + 1} / {totalAnimSteps}
                </span>
              </div>
            </div>

            {/* Live Row Transformation Stream */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
              <div className="space-y-2">
                <div className="text-xs font-semibold text-sky-300 flex items-center justify-between">
                  <span>1. Input Row Cursor</span>
                  <span className="font-mono text-[11px] text-slate-400">
                    {activeInputRow !== undefined
                      ? `Reading row #${activeInputRow + 1}`
                      : 'Empty partition'}
                  </span>
                </div>
                <DataTableCard
                  table={primaryInputTable}
                  activeRowIndex={activeInputRow}
                  accent="sky"
                />
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold text-emerald-300 flex items-center justify-between">
                  <span>2. Animated Output Result</span>
                  <span className="font-mono text-[11px] text-slate-400">
                    {isAnimationDone
                      ? `All ${activeQuestion.expectedOutput.rows.length} rows materialized`
                      : 'Streaming output...'}
                  </span>
                </div>
                <DataTableCard
                  table={activeQuestion.expectedOutput}
                  revealedUpToIndex={
                    isAnimationDone
                      ? activeQuestion.expectedOutput.rows.length - 1
                      : revealedOutputRowCount
                  }
                  activeRowIndex={
                    activeQuestion.expectedOutput.rows.length > 0 && !isAnimationDone
                      ? revealedOutputRowCount
                      : undefined
                  }
                  accent="emerald"
                  emptyLabel="(0 rows — filtered/empty result)"
                />
              </div>
            </div>
          </div>

          {/* Verified Solution Toggle Panel */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Code2 className="w-4 h-4 text-emerald-400" />
                <h3 className="text-sm font-bold text-white">PySpark Solution Code</h3>
                <span className="text-xs text-slate-500">
                  Try solving it first, then reveal to compare
                </span>
              </div>

              <div className="flex items-center gap-2">
                {showSolution && (
                  <button
                    type="button"
                    onClick={() => handleCopy('solution', activeQuestion.solutionCode)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 text-slate-200 hover:text-white border border-slate-700 cursor-pointer"
                  >
                    {copiedKey === 'solution' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Copy Solution
                      </>
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowSolution((s) => !s)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                    showSolution
                      ? 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
                      : 'bg-emerald-600/20 text-emerald-300 border-emerald-500/40 hover:bg-emerald-600/30'
                  }`}
                >
                  {showSolution ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5" />
                      Hide Solution
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5" />
                      Reveal Solution Code
                    </>
                  )}
                </button>
              </div>
            </div>

            {showSolution ? (
              <pre className="rounded-xl border border-emerald-500/30 bg-slate-950 p-4 text-xs sm:text-sm font-mono text-emerald-200 overflow-x-auto leading-relaxed">
                <code>{activeQuestion.solutionCode}</code>
              </pre>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-700/80 bg-slate-950/60 p-4 text-xs text-slate-400 flex items-center justify-between">
                <span>
                  Solution hidden for active recall. Check your expected columns{' '}
                  <code className="text-sky-300 font-mono">
                    [{activeQuestion.expectedOutput.columns.join(', ')}]
                  </code>{' '}
                  against the animated output above!
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

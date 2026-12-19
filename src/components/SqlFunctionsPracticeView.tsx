import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Clock,
  Code2,
  Copy,
  Cpu,
  Database,
  Eye,
  EyeOff,
  Filter,
  Flame,
  GitBranch,
  Layers,
  Monitor,
  Network,
  Pause,
  Play,
  RotateCcw,
  Search,
  Server,
  SkipForward,
  Sparkles,
  Table2,
  Zap,
} from 'lucide-react';
import { SQL_BANK_PART_1 } from '../data/sqlBankPart1';
import { SQL_BANK_PART_2 } from '../data/sqlBankPart2';
import { SQL_BANK_PART_3 } from '../data/sqlBankPart3';
import { SQL_BANK_PART_4 } from '../data/sqlBankPart4';
import { SQL_BANK_PART_5 } from '../data/sqlBankPart5';
import { SQL_FUNCTION_GUIDES } from '../data/sqlFunctionGuides';
import { SQL_FUNCTION_BLOGS } from '../data/sqlFunctionsBlogMeta';
import {
  RealSparkUiFunctionEmulator,
  SparkSessionCallScopeVisualizer,
  MemoryArchitectureDeepDive,
} from './visuals/FunctionSparkUiAndScope';
import type { MemoryTelemetrySnapshot, LineStageTag } from '../types/functionsLab';
import type {
  SqlBankQuestion,
  SqlDifficulty,
  SqlFunctionCategory,
  SqlFunctionModule,
  SqlTableData,
} from '../types/sqlBank';
import { RichInlineText, RichProseBlocks } from './RichInlineText';

const SOLVED_STORAGE_KEY = 'sparkforge_sql224_solved';

const CORE_28_IDS = new Set([
  ...SQL_BANK_PART_1.map((f) => f.id),
  ...SQL_BANK_PART_2.map((f) => f.id),
  ...SQL_BANK_PART_3.map((f) => f.id),
  ...SQL_BANK_PART_4.map((f) => f.id),
]);

const ALL_SQL_FUNCTIONS: SqlFunctionModule[] = [
  ...SQL_BANK_PART_1,
  ...SQL_BANK_PART_2,
  ...SQL_BANK_PART_3,
  ...SQL_BANK_PART_4,
  ...SQL_BANK_PART_5,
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
    badgeClass:
      'bg-emerald-500/12 text-emerald-700 border-emerald-500/35 dark:text-emerald-300',
    stageLeft: 'Stage 0 · Read Partition + WholeStageCodegen *(1)',
    connector: '1:1 Pipelined (In-Memory Register)',
    hasShuffle: false,
    stageRight: 'Emit Transformed Row in Same Core',
    summary: 'Zero network shuffle. Every row transforms locally inside the executor core pipeline.',
  },
  shuffle: {
    label: 'Shuffle Exchange',
    badgeClass:
      'bg-amber-500/12 text-amber-700 border-amber-500/35 dark:text-amber-300',
    stageLeft: 'Stage 0 · Map-Side Partial HashAggregate',
    connector: 'SHUFFLE EXCHANGE (Hash Key Network Write/Read)',
    hasShuffle: true,
    stageRight: 'Stage 1 · Final Merge Aggregation',
    summary: 'Wide shuffle moves partial aggregates for identical keys onto the same reduce partition.',
  },
  window: {
    label: 'Shuffle + Sort Window',
    badgeClass:
      'bg-fuchsia-500/12 text-fuchsia-700 border-fuchsia-500/35 dark:text-fuchsia-300',
    stageLeft: 'Stage 0 · Repartition by PARTITION BY Key',
    connector: 'SHUFFLE + TIMSORT (Order Within Partition)',
    hasShuffle: true,
    stageRight: 'Stage 1 · WindowExec Frame Scan',
    summary: 'Shuffles partition keys, sorts rows in memory, then slides peer/offset pointers per row.',
  },
  explode: {
    label: '1-to-N GenerateExec',
    badgeClass:
      'bg-sky-500/12 text-sky-700 border-sky-500/35 dark:text-sky-300',
    stageLeft: 'Stage 0 · Read Array / Map Element Buffer',
    connector: 'Generator Iterator (Row Expansion)',
    hasShuffle: false,
    stageRight: 'Emit 0, 1, or N Child Rows',
    summary: 'Narrow row multiplier. Watch output row expansion and null/empty array drop rules.',
  },
  distinct: {
    label: '2-Phase Hash Distinct',
    badgeClass:
      'bg-orange-500/12 text-orange-700 border-orange-500/35 dark:text-orange-300',
    stageLeft: 'Stage 0 · Local Map-Side Dedup Set',
    connector: 'SHUFFLE BY HASH(expr) (Wide Exchange)',
    hasShuffle: true,
    stageRight: 'Stage 1 · Global Exact Count / Dedup',
    summary: 'Deduplicates locally per partition first, then shuffles surviving unique keys once.',
  },
};

function difficultyStyles(difficulty: SqlDifficulty, active = false): string {
  if (difficulty === 'Easy') {
    return active
      ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
      : 'bg-emerald-500/10 text-emerald-700 border-emerald-500/30 hover:border-emerald-500/55 dark:text-emerald-300';
  }
  if (difficulty === 'Medium') {
    return active
      ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
      : 'bg-amber-500/10 text-amber-700 border-amber-500/30 hover:border-amber-500/55 dark:text-amber-300';
  }
  return active
    ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
    : 'bg-rose-500/10 text-rose-700 border-rose-500/30 hover:border-rose-500/55 dark:text-rose-300';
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
  accent: 'sky' | 'emerald';
  emptyLabel?: string;
}) {
  const borderAccent =
    accent === 'emerald'
      ? 'border-emerald-500/35 bg-emerald-500/[0.03]'
      : 'border-sky-500/35 bg-sky-500/[0.03]';

  const activeRowClass =
    accent === 'emerald'
      ? 'bg-emerald-500/15 text-[var(--text-primary)] ring-1 ring-inset ring-emerald-500/55 font-semibold'
      : 'bg-sky-500/15 text-[var(--text-primary)] ring-1 ring-inset ring-sky-500/55 font-semibold';

  return (
    <div className={`overflow-hidden rounded-xl border bg-[var(--bg-surface)] ${borderAccent}`}>
      {table.name && (
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/75 px-3 py-1.5">
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[var(--text-primary)]">
            <Table2 className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            {table.name}
          </span>
          <span className="font-mono text-[10px] text-[var(--text-muted)]">
            {table.rows.length} {table.rows.length === 1 ? 'row' : 'rows'}
          </span>
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left font-mono text-xs">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-stage)] text-[var(--text-secondary)]">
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
                  className="px-3 py-4 text-center italic text-[var(--text-muted)]"
                >
                  {emptyLabel ?? '(0 rows)'}
                </td>
              </tr>
            ) : (
              table.rows.map((row, idx) => {
                const isActive = activeRowIndex === idx;
                const isHidden = revealedUpToIndex !== undefined && idx > revealedUpToIndex;
                return (
                  <tr
                    key={idx}
                    className={`border-b border-[var(--border-subtle)] last:border-b-0 transition-all duration-300 ${
                      isActive
                        ? activeRowClass
                        : isHidden
                          ? 'opacity-30 bg-[var(--bg-stage)] text-[var(--text-muted)]'
                          : 'text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]/40'
                    }`}
                  >
                    {row.map((cell, cIdx) => {
                      const isNull = cell === 'null' || cell === 'None';
                      return (
                        <td
                          key={cIdx}
                          className={`px-3 py-1.5 whitespace-nowrap ${
                            isNull ? 'text-rose-600 dark:text-rose-300 italic font-medium' : ''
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

export function SqlFunctionsPracticeView({
  initialTarget,
  onSelectFunctionUrl,
}: {
  initialTarget?: string | null;
  onSelectFunctionUrl?: (fnId: string) => void;
} = {}) {
  const decodedTarget = initialTarget ? decodeURIComponent(initialTarget) : null;
  const matchedCat = decodedTarget?.startsWith('cat:')
    ? (decodedTarget.slice(4) as SqlFunctionCategory)
    : null;
  const matchedFn =
    decodedTarget && !decodedTarget.startsWith('cat:')
      ? ALL_SQL_FUNCTIONS.find((f) => f.id === decodedTarget)
      : matchedCat
        ? ALL_SQL_FUNCTIONS.find((f) => f.category === matchedCat)
        : undefined;

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBank, setSelectedBank] = useState<'all' | 'core28' | 'extras'>('all');
  const [selectedCategory, setSelectedCategory] = useState<'All' | SqlFunctionCategory>(
    matchedCat && CATEGORIES.includes(matchedCat) ? matchedCat : 'All'
  );
  const [selectedDifficulty, setSelectedDifficulty] = useState<'All' | SqlDifficulty>('All');
  const [statusFilter, setStatusFilter] = useState<'all' | 'todo' | 'solved'>('all');
  const [activeFunctionId, setActiveFunctionId] = useState<string>(
    matchedFn?.id ?? ALL_SQL_FUNCTIONS[0].id
  );
  const [activeQuestionId, setActiveQuestionId] = useState<string>(
    matchedFn?.questions[0].id ?? ALL_SQL_FUNCTIONS[0].questions[0].id
  );
  const [solvedIds, setSolvedIds] = useState<Set<string>>(() => loadSolvedSet());
  const [showConceptGuide, setShowConceptGuide] = useState(true);
  const [rightWorkspaceTab, setRightWorkspaceTab] = useState<
    'animation' | 'spark-ui' | 'scope-memory'
  >('animation');
  const [showSolution, setShowSolution] = useState(false);
  const [copiedKey, setCopiedKey] = useState<'input' | 'solution' | 'sig' | 'before' | 'after' | null>(null);

  // Animation state
  const [animStep, setAnimStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState<1050 | 600>(1050);

  const totalQuestions = useMemo(
    () => ALL_SQL_FUNCTIONS.reduce((acc, fn) => acc + fn.questions.length, 0),
    []
  );

  const filteredFunctions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ALL_SQL_FUNCTIONS.filter((fn) => {
      if (selectedBank === 'core28' && !CORE_28_IDS.has(fn.id)) return false;
      if (selectedBank === 'extras' && CORE_28_IDS.has(fn.id)) return false;
      if (selectedCategory !== 'All' && fn.category !== selectedCategory) return false;
      if (!q) return true;
      const inMeta =
        fn.name.toLowerCase().includes(q) ||
        fn.signature.toLowerCase().includes(q) ||
        fn.category.toLowerCase().includes(q) ||
        fn.sparkNote.toLowerCase().includes(q);
      const inQuestions = fn.questions.some(
        (item) =>
          item.prompt.toLowerCase().includes(q) || item.solutionCode.toLowerCase().includes(q)
      );
      return inMeta || inQuestions;
    });
  }, [searchQuery, selectedBank, selectedCategory]);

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
      const isSolved = solvedIds.has(item.id);
      if (statusFilter === 'todo' && isSolved) return false;
      if (statusFilter === 'solved' && !isSolved) return false;
      if (!q) return true;
      if (
        activeFn.name.toLowerCase().includes(q) ||
        activeFn.category.toLowerCase().includes(q)
      ) {
        return true;
      }
      return item.prompt.toLowerCase().includes(q) || item.solutionCode.toLowerCase().includes(q);
    });
  }, [activeFn, selectedDifficulty, statusFilter, solvedIds, searchQuery]);

  const questionListForRender =
    visibleQuestions.length > 0 ? visibleQuestions : activeFn.questions;

  const activeQuestionIndex = useMemo(() => {
    const idx = questionListForRender.findIndex((item) => item.id === activeQuestionId);
    return idx >= 0 ? idx : 0;
  }, [questionListForRender, activeQuestionId]);

  const activeQuestion: SqlBankQuestion = questionListForRender[activeQuestionIndex];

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

  useEffect(() => {
    if (!initialTarget) return;
    const dec = decodeURIComponent(initialTarget);
    if (dec.startsWith('cat:')) {
      const catName = dec.slice(4) as SqlFunctionCategory;
      if (CATEGORIES.includes(catName)) {
        setSelectedCategory(catName);
        const first = ALL_SQL_FUNCTIONS.find((f) => f.category === catName);
        if (first) {
          setActiveFunctionId(first.id);
          setActiveQuestionId(first.questions[0].id);
        }
      }
    } else {
      const targetFn = ALL_SQL_FUNCTIONS.find((f) => f.id === dec);
      if (targetFn) {
        setSelectedCategory('All');
        setSelectedBank('all');
        setActiveFunctionId(targetFn.id);
        setActiveQuestionId(targetFn.questions[0].id);
      }
    }
  }, [initialTarget]);

  useEffect(() => {
    setAnimStep(0);
    setIsPlaying(true);
    setShowSolution(false);
  }, [activeQuestion.id]);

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
    () => ALL_SQL_FUNCTIONS.filter((fn) => fn.questions.every((q) => solvedIds.has(q.id))).length,
    [solvedIds]
  );

  const dagMeta = DAG_META[activeFn.dagPattern];
  const fnGuide = SQL_FUNCTION_GUIDES[activeFn.id];
  const blogSpec = SQL_FUNCTION_BLOGS[activeFn.id];

  const sqlStageTag: LineStageTag =
    activeFn.dagPattern === 'narrow' || activeFn.dagPattern === 'explode'
      ? 'NARROW CPU'
      : 'SHUFFLE NET';

  const sqlMemSnapshot: MemoryTelemetrySnapshot = useMemo(() => {
    if (activeFn.dagPattern === 'window') {
      return {
        driverHeapPct: 14,
        driverNote: 'Catalyst Window planning + Exchange/Sort metadata on Driver JVM',
        executorJvmHeapPct: 24,
        jvmHeapNote: 'TimSort row pointers & partition metadata inside Executor heap',
        tungstenOffHeapPct: 68,
        tungstenNote: 'UnsafeExternalRowSorter + WindowExec frame buffers in Unified Execution RAM',
        pythonOverheadPct: 4,
        pythonNote: '0 Python UDF callbacks (native JVM WindowExec)',
        networkShufflePct: 58,
        diskSpillRisk: 'Medium',
        gcPressure: 'Moderate',
      };
    }
    if (activeFn.dagPattern === 'shuffle' || activeFn.dagPattern === 'distinct') {
      return {
        driverHeapPct: 14,
        driverNote: 'Tracks shuffle map output locations in MapOutputTrackerMaster',
        executorJvmHeapPct: 20,
        jvmHeapNote: 'Partial -> Merge hash aggregation state wrappers',
        tungstenOffHeapPct: 62,
        tungstenNote: 'BytesToBytesMap off-heap hash aggregation buffers & shuffle write blocks',
        pythonOverheadPct: 4,
        pythonNote: 'Native JVM aggregation (zero Python worker IPC)',
        networkShufflePct: 52,
        diskSpillRisk: 'Low',
        gcPressure: 'Minimal',
      };
    }
    if (activeFn.dagPattern === 'explode') {
      return {
        driverHeapPct: 8,
        driverNote: 'Lightweight LogicalPlan Generate rule in Driver JVM',
        executorJvmHeapPct: 22,
        jvmHeapNote: 'Creates N child row views per array element inside Task thread',
        tungstenOffHeapPct: 40,
        tungstenNote: 'Reads UnsafeArrayData off-heap slices with row cardinality amplification',
        pythonOverheadPct: 4,
        pythonNote: 'Native Catalyst GenerateExec (no Python fork)',
        networkShufflePct: 0,
        diskSpillRisk: 'Low',
        gcPressure: 'Minimal',
      };
    }
    return {
      driverHeapPct: 8,
      driverNote: 'Catalyst plans expression tree & sends compiled bytecode via TaskSet',
      executorJvmHeapPct: 12,
      jvmHeapNote: 'Minimal heap pressure — zero shuffle buffers allocated',
      tungstenOffHeapPct: 28,
      tungstenNote: 'Operates directly on UnsafeRow off-heap registers inside WholeStageCodegen *(1)',
      pythonOverheadPct: 3,
      pythonNote: 'Native JVM execution (0 Python workers forked)',
      networkShufflePct: 0,
      diskSpillRisk: 'None',
      gcPressure: 'Zero',
    };
  }, [activeFn.dagPattern]);

  const selectFunction = (fn: SqlFunctionModule) => {
    setActiveFunctionId(fn.id);
    const matching =
      selectedDifficulty === 'All'
        ? fn.questions
        : fn.questions.filter((q) => q.difficulty === selectedDifficulty);
    setActiveQuestionId((matching[0] ?? fn.questions[0]).id);
    onSelectFunctionUrl?.(fn.id);
  };

  const toggleSolved = (qId: string) => {
    setSolvedIds((prev) => {
      const next = new Set(prev);
      if (next.has(qId)) next.delete(qId);
      else next.add(qId);
      saveSolvedSet(next);
      return next;
    });
  };

  const handleCopy = (kind: 'input' | 'solution' | 'sig' | 'before' | 'after', text: string) => {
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
    animStep === 0 && totalAnimSteps > 2
      ? 0
      : Math.min(animStep, Math.max(0, activeQuestion.expectedOutput.rows.length - 1));

  const currentInputTuplePairs = useMemo(() => {
    if (activeInputRow === undefined) return [];
    const row = primaryInputTable.rows[activeInputRow] || [];
    return primaryInputTable.columns.map((colName, idx) => ({
      col: colName,
      val: row[idx] ?? 'null',
    }));
  }, [primaryInputTable, activeInputRow]);

  const activeOutRowValues = useMemo(() => {
    if (activeQuestion.expectedOutput.rows.length === 0) return [];
    const idx = isAnimationDone
      ? activeQuestion.expectedOutput.rows.length - 1
      : Math.min(revealedOutputRowCount, activeQuestion.expectedOutput.rows.length - 1);
    const row = activeQuestion.expectedOutput.rows[idx] || [];
    return activeQuestion.expectedOutput.columns.map((colName, i) => ({
      col: colName,
      val: row[i] ?? 'null',
    }));
  }, [activeQuestion.expectedOutput, isAnimationDone, revealedOutputRowCount]);

  return (
    <div className="animate-view-enter space-y-6 pb-16">
      {/* Unified Light/Dark Adaptive Studio Header */}
      <section className="elevated-card rounded-2xl border border-[var(--border-strong)] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-2 max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/35 bg-emerald-500/12 px-3 py-1 font-mono text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" />
              FOCUSED SQL PRACTICE ARENA · 28 CORE + 8 MOST-USED FUNCTIONS
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
              {ALL_SQL_FUNCTIONS.length} Essential PySpark SQL Functions{' '}
              <span className="text-emerald-600 dark:text-emerald-400">
                · {totalQuestions} Animated Problems
              </span>
            </h1>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              Study the clear concept guide, null rules, and animated row-by-row transformation for
              every function, then solve all 8 curated problems (Easy 1–5, Medium 1–2, Hard 1).
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 shrink-0">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] px-4 py-3 text-center">
              <div className="font-mono text-xl font-extrabold text-emerald-600 dark:text-emerald-400">
                {solvedIds.size}
                <span className="text-xs font-normal text-[var(--text-muted)]">
                  /{totalQuestions}
                </span>
              </div>
              <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">Questions Solved</div>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] px-4 py-3 text-center">
              <div className="font-mono text-xl font-extrabold text-indigo-600 dark:text-indigo-400">
                {masteredFunctionsCount}
                <span className="text-xs font-normal text-[var(--text-muted)]">
                  /{ALL_SQL_FUNCTIONS.length}
                </span>
              </div>
              <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">Mastered 8/8</div>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] px-4 py-3 text-center">
              <div className="font-mono text-xl font-extrabold text-amber-600 dark:text-amber-400">
                {Math.round((solvedIds.size / totalQuestions) * 100)}%
              </div>
              <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">Progress</div>
            </div>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search function or SQL keyword..."
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] py-2 pl-9 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 inline-flex items-center gap-1 text-xs font-medium text-[var(--text-muted)]">
                <Filter className="h-3.5 w-3.5" />
                Level:
              </span>
              {DIFFICULTIES.map((diff) => {
                const active = selectedDifficulty === diff;
                return (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => setSelectedDifficulty(diff)}
                    className={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                      diff === 'All'
                        ? active
                          ? 'border-indigo-600 bg-indigo-600 text-white'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-stage)] text-[var(--text-secondary)] hover:border-indigo-500/40'
                        : difficultyStyles(diff, active)
                    }`}
                  >
                    {diff}
                  </button>
                );
              })}

              <span className="mx-1 opacity-30">|</span>

              {(['all', 'todo', 'solved'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-semibold capitalize transition ${
                    statusFilter === st
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-stage)] text-[var(--text-secondary)] hover:border-emerald-500/40'
                  }`}
                >
                  {st === 'all' ? 'All Status' : st}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['all', `All (${ALL_SQL_FUNCTIONS.length})`],
                ['core28', 'Core 28 Bank'],
                ['extras', 'Popular Extras (8)'],
              ] as const
            ).map(([bankId, label]) => (
              <button
                key={bankId}
                type="button"
                onClick={() => setSelectedBank(bankId)}
                className={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
                  selectedBank === bankId
                    ? 'border-emerald-600 bg-emerald-600 text-white shadow-2xs'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-stage)] text-[var(--text-secondary)] hover:border-emerald-500/40'
                }`}
              >
                {label}
              </button>
            ))}

            <span className="mx-1 opacity-30">|</span>

            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11.5px] font-semibold transition ${
                    active
                      ? 'border-indigo-600 bg-indigo-600 text-white shadow-2xs'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-stage)] text-[var(--text-secondary)] hover:border-indigo-500/40 hover:text-[var(--text-primary)] dark:bg-[#151b2b] dark:border-slate-700 dark:text-slate-200'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 28-Function Compact Grid Switcher */}
      <section className="elevated-card rounded-2xl border border-[var(--border-subtle)] p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            <Layers className="h-3.5 w-3.5 text-indigo-500" />
            Select Function ({filteredFunctions.length} matching of {ALL_SQL_FUNCTIONS.length})
          </div>
          <span className="text-xs text-[var(--text-muted)]">
            8 curated questions per function · click any function pill to focus
          </span>
        </div>

        {filteredFunctions.length === 0 ? (
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-6 text-center text-sm text-[var(--text-muted)]">
            No functions match &ldquo;{searchQuery}&rdquo; in {selectedCategory}.{' '}
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('All');
              }}
              className="ml-1 cursor-pointer font-semibold text-indigo-600 underline dark:text-indigo-400"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-2">
            {filteredFunctions.map((fn) => {
              const isSelected = fn.id === activeFn.id;
              const solvedCount = fn.questions.filter((q) => solvedIds.has(q.id)).length;
              const allDone = solvedCount === fn.questions.length;
              return (
                <button
                  key={fn.id}
                  type="button"
                  onClick={() => selectFunction(fn)}
                  className={`cursor-pointer rounded-xl border px-3 py-2 text-left transition ${
                    isSelected
                      ? 'border-indigo-500 bg-indigo-500/12 ring-2 ring-indigo-500/20 dark:bg-indigo-500/20'
                      : 'border-slate-300/70 bg-slate-50/80 hover:border-indigo-500/50 dark:border-slate-700 dark:bg-[#161c2c] dark:hover:border-indigo-400/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span
                      className={`truncate font-mono text-xs font-bold ${
                        isSelected
                          ? 'text-indigo-700 dark:text-indigo-200'
                          : 'text-slate-800 dark:text-slate-100'
                      }`}
                    >
                      {fn.name}()
                    </span>
                    <span
                      className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                        allDone
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : solvedCount > 0
                            ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                            : 'bg-slate-200/80 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {solvedCount}/8
                    </span>
                  </div>
                  <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
                    <div
                      className={`h-full transition-all duration-300 ${
                        allDone ? 'bg-emerald-500' : 'bg-indigo-500'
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

      {/* Active Function Medium-Style Engineering Blog + Question Tabs */}
      <section className="elevated-card rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-6 sm:px-9 sm:py-8 space-y-8">
        <article className="space-y-8">
          {/* 1. Editorial Headline & API Spec Header */}
          <header className="space-y-4 border-b border-[var(--border-subtle)] pb-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                <span className="rounded-lg border border-emerald-500/35 bg-emerald-500/12 px-2.5 py-1 font-bold uppercase text-emerald-700 dark:text-emerald-300">
                  PySpark SQL Engineering Blog
                </span>
                <span className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-stage)] px-2.5 py-1 font-semibold text-[var(--text-secondary)]">
                  {activeFn.category}
                </span>
                {blogSpec && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/12 px-2.5 py-1 font-bold text-indigo-700 dark:text-indigo-300">
                    <Clock className="h-3 w-3" />
                    {blogSpec.readTimeMin} min read
                  </span>
                )}
                <span className={`rounded-lg border px-2.5 py-1 font-semibold ${dagMeta.badgeClass}`}>
                  {dagMeta.label}
                </span>
                <span className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-stage)] px-2.5 py-1 text-[var(--text-muted)]">
                  {activeFn.internalsTag}
                </span>
              </div>

              {fnGuide && (
                <button
                  type="button"
                  onClick={() => setShowConceptGuide((v) => !v)}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-indigo-500/35 bg-indigo-500/10 px-3.5 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-500/18 dark:text-indigo-300"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  {showConceptGuide ? 'Collapse Article' : 'Read Full Article'}
                  {showConceptGuide ? (
                    <ChevronUp className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" />
                  )}
                </button>
              )}
            </div>

            <div className="space-y-2.5 max-w-4xl">
              <h2 className="text-2xl font-extrabold leading-[1.2] tracking-tight text-[var(--text-primary)] sm:text-[32px]">
                {blogSpec?.headline ?? `${activeFn.name}(): PySpark SQL Deep Dive & Patterns`}
              </h2>
              {blogSpec?.subtitle && (
                <p className="text-base leading-relaxed text-[var(--text-secondary)] sm:text-[17px]">
                  {blogSpec.subtitle}
                </p>
              )}
            </div>

            {/* Copyable Signature Strip */}
            <div className="flex items-center justify-between gap-3 rounded-xl bg-[var(--bg-code)] px-4 py-2.5 font-mono text-xs text-cyan-200">
              <code className="min-w-0 overflow-x-auto whitespace-nowrap">{activeFn.signature}</code>
              <button
                type="button"
                onClick={() => handleCopy('sig', activeFn.signature)}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-slate-300 transition hover:bg-white/10"
                title="Copy signature"
              >
                {copiedKey === 'sig' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    <span className="text-emerald-300">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>

            <p className="border-l-2 border-indigo-500/50 pl-3.5 text-[14.5px] leading-relaxed text-[var(--text-secondary)] max-w-4xl">
              <RichInlineText text={activeFn.sparkNote} />
            </p>
          </header>

          {/* Medium Article Body */}
          {fnGuide && showConceptGuide && (
            <div className="space-y-8">
              {/* Executive Summary (TL;DR) + Inline Micro-Trace */}
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/[0.06] p-5 space-y-4">
                <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                  <Sparkles className="h-4 w-4" />
                  Executive Summary (TL;DR)
                </div>

                <ul className="space-y-2.5 text-[14.5px] leading-relaxed text-[var(--text-secondary)]">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-emerald-500" />
                    <span>
                      <strong className="text-[var(--text-primary)]">What it does: </strong>
                      <RichInlineText text={fnGuide.plainEnglish} />
                    </span>
                  </li>
                  {fnGuide.whyUseIt && (
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-emerald-500" />
                      <span>
                        <strong className="text-[var(--text-primary)]">Why engineers use it: </strong>
                        <RichInlineText text={fnGuide.whyUseIt} />
                      </span>
                    </li>
                  )}
                </ul>

                <div className="flex flex-wrap items-center gap-2 border-t border-emerald-500/20 pt-3 font-mono text-xs">
                  <span className="font-bold uppercase tracking-wider text-[10px] text-[var(--text-muted)]">
                    Quick Trace:
                  </span>
                  <span className="rounded-md border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 text-sky-700 dark:text-sky-300">
                    {fnGuide.sampleTrace.input}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-[var(--text-muted)] shrink-0" />
                  <span className="rounded-md border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-0.5 font-semibold text-indigo-700 dark:text-indigo-300">
                    {fnGuide.sampleTrace.operation}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-[var(--text-muted)] shrink-0" />
                  <span className="rounded-md border border-emerald-500/35 bg-emerald-500/12 px-2.5 py-0.5 font-bold text-emerald-700 dark:text-emerald-300">
                    {fnGuide.sampleTrace.output}
                  </span>
                </div>
              </div>

              {/* Section 1: Problem Statement + Before vs After Code */}
              {(fnGuide.problemStatement || blogSpec) && (
                <section className="space-y-4">
                  <h3 className="flex items-center gap-2 text-xl font-extrabold tracking-tight text-[var(--text-primary)]">
                    <Flame className="h-5 w-5 text-rose-500 shrink-0" />
                    <span>1. The Problem Statement: Why {activeFn.name}() Exists</span>
                  </h3>

                  {fnGuide.problemStatement && (
                    <RichProseBlocks
                      text={fnGuide.problemStatement}
                      className="space-y-3.5 text-[15.5px] leading-[1.78] text-[var(--text-secondary)] max-w-4xl"
                    />
                  )}

                  {blogSpec && (
                    <div className="grid gap-4 md:grid-cols-2 pt-1">
                      {/* Anti-Pattern / Problem Code */}
                      <div className="flex min-w-0 flex-col justify-between rounded-2xl border border-rose-500/35 bg-rose-500/[0.05] p-4 space-y-3">
                        <div className="min-w-0 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase text-rose-700 dark:text-rose-300">
                              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                              <span>Problem Pattern (Before)</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopy('before', blogSpec.beforeCode)}
                              className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-rose-500/40 bg-[var(--bg-surface)] px-2 py-1 font-mono text-[10px] font-bold text-rose-700 dark:text-rose-300"
                            >
                              {copiedKey === 'before' ? (
                                <Check className="h-3 w-3" />
                              ) : (
                                <Copy className="h-3 w-3" />
                              )}
                              {copiedKey === 'before' ? 'Copied' : 'Copy'}
                            </button>
                          </div>
                          <pre className="whitespace-pre-wrap break-words rounded-xl bg-[#090d16] p-3.5 font-mono text-[11.5px] leading-relaxed text-rose-200">
                            <code>{blogSpec.beforeCode}</code>
                          </pre>
                        </div>
                        <p className="text-[12.5px] leading-relaxed text-rose-800 dark:text-rose-200">
                          <strong>Why it breaks: </strong>
                          <RichInlineText text={blogSpec.beforeIssue} />
                        </p>
                      </div>

                      {/* Production Solution / After Code */}
                      <div className="flex min-w-0 flex-col justify-between rounded-2xl border border-emerald-500/40 bg-emerald-500/[0.06] p-4 space-y-3">
                        <div className="min-w-0 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                              <span>Production Solution ({activeFn.name})</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopy('after', blogSpec.afterCode)}
                              className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-emerald-500/40 bg-[var(--bg-surface)] px-2 py-1 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300"
                            >
                              {copiedKey === 'after' ? (
                                <Check className="h-3 w-3" />
                              ) : (
                                <Copy className="h-3 w-3" />
                              )}
                              {copiedKey === 'after' ? 'Copied' : 'Copy'}
                            </button>
                          </div>
                          <pre className="whitespace-pre-wrap break-words rounded-xl bg-[#090d16] p-3.5 font-mono text-[11.5px] leading-relaxed text-emerald-300">
                            <code>{blogSpec.afterCode}</code>
                          </pre>
                        </div>
                        <p className="text-[12.5px] leading-relaxed text-emerald-800 dark:text-emerald-200">
                          <strong>Why it wins: </strong>
                          <RichInlineText text={blogSpec.afterBenefit} />
                        </p>
                      </div>
                    </div>
                  )}
                </section>
              )}

              {/* Section 2: How It Evaluates + Backend Driver vs Executor Memory */}
              <section className="space-y-4 border-t border-[var(--border-subtle)] pt-7">
                <h3 className="flex items-center gap-2 text-xl font-extrabold tracking-tight text-[var(--text-primary)]">
                  <Zap className="h-5 w-5 text-indigo-500 shrink-0" />
                  <span>
                    2. How <code className="font-mono text-indigo-600 dark:text-indigo-300">{activeFn.name}()</code>{' '}
                    Executes Under the Hood
                  </span>
                </h3>

                <RichProseBlocks
                  text={fnGuide.howItTransforms}
                  className="space-y-3.5 text-[15.5px] leading-[1.78] text-[var(--text-secondary)] max-w-4xl"
                />

                {blogSpec && (
                  <div className="grid gap-4 md:grid-cols-2 pt-1">
                    <div className="min-w-0 rounded-2xl border border-amber-500/35 bg-amber-500/[0.05] p-5 space-y-2">
                      <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                        <Server className="h-4 w-4 shrink-0" />
                        <span>On the Driver Host (Catalyst &amp; JVM Heap)</span>
                      </div>
                      <p className="text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                        <RichInlineText text={blogSpec.driverBackend} />
                      </p>
                    </div>

                    <div className="min-w-0 rounded-2xl border border-indigo-500/35 bg-indigo-500/[0.05] p-5 space-y-2">
                      <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                        <Cpu className="h-4 w-4 shrink-0" />
                        <span>Inside Cluster Executors (Tasks &amp; Off-Heap)</span>
                      </div>
                      <p className="text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                        <RichInlineText text={blogSpec.executorBackend} />
                      </p>
                    </div>
                  </div>
                )}
              </section>

              {/* Section 3: Key Null Warning + Production Corner Cases */}
              <section className="space-y-5 border-t border-[var(--border-subtle)] pt-7">
                <h3 className="flex items-center gap-2 text-xl font-extrabold tracking-tight text-[var(--text-primary)]">
                  <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0" />
                  <span>
                    3. Critical Null Rules &amp; Corner Cases for {activeFn.name}()
                  </span>
                </h3>

                {/* Editorial Callout for Key Null / Edge Rule */}
                <blockquote className="rounded-r-2xl border-l-4 border-amber-500 bg-amber-500/[0.07] px-5 py-4 space-y-1">
                  <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                    Key Null &amp; Edge Rule to Remember
                  </div>
                  <p className="text-[14.5px] leading-relaxed text-[var(--text-primary)]">
                    <RichInlineText text={fnGuide.nullAndEdgeRule} />
                  </p>
                </blockquote>

                {/* Calm Vertical Editorial List of Corner Cases */}
                {fnGuide.cornerCases && fnGuide.cornerCases.length > 0 && (
                  <div className="divide-y divide-[var(--border-subtle)] rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-stage)]/60">
                    {fnGuide.cornerCases.map((cc, idx) => (
                      <div
                        key={cc.caseName}
                        className="flex items-start gap-3.5 px-4 py-4 sm:px-5"
                      >
                        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 font-mono text-[11px] font-bold text-amber-700 dark:text-amber-300">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="text-[14.5px] font-bold text-[var(--text-primary)] leading-snug">
                            <RichInlineText text={cc.caseName} />
                          </div>
                          <p className="text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                            <RichInlineText text={cc.behavior} />
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}
        </article>

        {/* Question Selector Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-semibold text-[var(--text-muted)]">
              Questions:
            </span>
            {questionListForRender.map((item) => {
              const isSelected = item.id === activeQuestion.id;
              const isSolved = solvedIds.has(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveQuestionId(item.id)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                    isSelected
                      ? difficultyStyles(item.difficulty, true)
                      : 'border-[var(--border-subtle)] bg-[var(--bg-stage)] text-[var(--text-secondary)] hover:border-indigo-500/45'
                  }`}
                >
                  {isSolved ? (
                    <CheckCircle2
                      className={`h-3.5 w-3.5 shrink-0 ${
                        isSelected ? 'text-white' : 'text-emerald-500'
                      }`}
                    />
                  ) : (
                    <Circle
                      className={`h-3.5 w-3.5 shrink-0 ${
                        isSelected ? 'text-white/75' : 'text-[var(--text-muted)]'
                      }`}
                    />
                  )}
                  <span>
                    {item.difficulty} Q{item.number}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={activeQuestionIndex <= 0}
              onClick={() =>
                setActiveQuestionId(questionListForRender[activeQuestionIndex - 1].id)
              }
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-stage)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:border-indigo-500/45 disabled:opacity-35"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Prev Q
            </button>
            <button
              type="button"
              disabled={activeQuestionIndex >= questionListForRender.length - 1}
              onClick={() =>
                setActiveQuestionId(questionListForRender[activeQuestionIndex + 1].id)
              }
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-stage)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:border-indigo-500/45 disabled:opacity-35"
            >
              Next Q
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Main Question & Interactive Transformation Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Prompt, Runnable Setup Code & Input Tables */}
        <div className="min-w-0 xl:col-span-5 space-y-5">
          <div className="elevated-card rounded-2xl border border-[var(--border-subtle)] p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-md border px-2.5 py-0.5 text-xs font-bold ${difficultyStyles(
                      activeQuestion.difficulty,
                      true
                    )}`}
                  >
                    {activeQuestion.difficulty} · Question {activeQuestion.number}
                  </span>
                  <span className="font-mono text-xs text-[var(--text-muted)]">
                    {activeFn.name}()
                  </span>
                </div>
                <h2 className="text-base font-bold leading-snug text-[var(--text-primary)]">
                  <RichInlineText text={activeQuestion.prompt} />
                </h2>
              </div>

              <button
                type="button"
                onClick={() => toggleSolved(activeQuestion.id)}
                className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                  solvedIds.has(activeQuestion.id)
                    ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-stage)] text-[var(--text-secondary)] hover:border-emerald-500/45'
                }`}
              >
                {solvedIds.has(activeQuestion.id) ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                    Solved
                  </>
                ) : (
                  <>
                    <Circle className="h-3.5 w-3.5" />
                    Mark Solved
                  </>
                )}
              </button>
            </div>

            {/* Runnable Input Code */}
            <div className="overflow-hidden rounded-xl border border-slate-700/60 bg-[var(--bg-code)]">
              <div className="flex items-center justify-between border-b border-white/10 bg-white/5 px-3 py-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-slate-200">
                  <Database className="h-3.5 w-3.5 text-sky-400" />
                  Input DataFrame Setup (PySpark)
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy('input', activeQuestion.inputCode)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-white/10 px-2 py-1 text-[11px] font-medium text-slate-200 hover:bg-white/20"
                >
                  {copiedKey === 'input' ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-400" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      Copy Input
                    </>
                  )}
                </button>
              </div>
              <pre className="whitespace-pre-wrap break-words p-3.5 font-mono text-xs leading-relaxed text-sky-200">
                <code>{activeQuestion.inputCode}</code>
              </pre>
            </div>

            {/* Visual Input Tables */}
            <div className="space-y-3">
              <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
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

        {/* Right: Code Opposite 3-Mode Studio (Row Animation | Real Spark UI Emulator | Call Scope & Memory Depth) */}
        <div className="min-w-0 xl:col-span-7 space-y-5">
          {/* Mode Switcher Bar Opposite Code Side */}
          <div className="elevated-card flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] p-2">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['animation', 'Row Transform & DAG', Zap],
                  ['spark-ui', 'Real Spark UI & DAG', Monitor],
                  ['scope-memory', 'SparkSession Scope & Memory', Network],
                ] as const
              ).map(([tabId, label, Icon]) => (
                <button
                  key={tabId}
                  type="button"
                  onClick={() => setRightWorkspaceTab(tabId)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                    rightWorkspaceTab === tabId
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-stage)]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </button>
              ))}
            </div>
            <span className="px-2 font-mono text-[10.5px] text-[var(--text-muted)]">
              Compare Left Code ↔ Right Live View
            </span>
          </div>

          {rightWorkspaceTab === 'spark-ui' && (
            <RealSparkUiFunctionEmulator
              functionName={activeFn.name}
              activeLineCode={
                activeQuestion.solutionCode.split('\n').pop()?.trim() ||
                `${activeFn.name}(...)`
              }
              stageTag={sqlStageTag}
              dagKind={activeFn.dagPattern}
              sparkUiAppearanceWhy={
                activeFn.dagPattern === 'narrow' || activeFn.dagPattern === 'explode'
                  ? `Running \`${activeFn.name}()\` + \`.show()\` triggers 1 Stage (\`Map-only\`) with a single solid blue \`#5bc0de\` task progress bar and **0 B Shuffle Read/Write** because every row is evaluated locally inside the partition.`
                  : activeFn.dagPattern === 'window'
                    ? `Window function \`${activeFn.name}()\` requires clustering & ordering rows by key, so Spark UI displays **2 Stages** (\`Exchange\` Shuffle Write -> \`Sort\` + \`WindowExec\` Shuffle Read) plus visible Shuffle Read/Write MB.`
                    : `Aggregation/Distinct \`${activeFn.name}()\` executes **2 Stages**: Stage 0 performs map-side partial combining inside Executors, crosses a **Shuffle Exchange**, and Stage 1 reduces final counts/sums per group.`
              }
              dagReadingGuide={activeQuestion.animationHint}
              memory={sqlMemSnapshot}
            />
          )}

          {rightWorkspaceTab === 'scope-memory' && (
            <div className="space-y-4">
              <SparkSessionCallScopeVisualizer
                stageTag={sqlStageTag}
                callBoundarySummary={`PySpark translates \`${activeFn.name}()\` lazily inside Driver \`SparkSession\` via Py4J into a Catalyst expression AST. Once \`.show()\` executes on this example, \`DAGScheduler\` & \`TaskScheduler\` dispatch compiled bytecode tasks to Executors, processing partition rows in parallel.`}
                sparkSessionScopeNote={`\`${activeFn.name}()\` expressions belong to the DataFrame built inside your \`SparkSession\`. Configs like \`spark.sql.shuffle.partitions\` & \`spark.sql.ansi.enabled\` come from \`SparkSession\`, cluster tasks execute under shared \`SparkContext\` Executors, and Tasks never touch Driver \`SparkSession\` directly.`}
              />

              <MemoryArchitectureDeepDive
                driverMemoryDepth={`Driver JVM Heap holds only the Catalyst AST plan and receives the final tiny \`.show(20)\` sample rows over Netty RPC (${sqlMemSnapshot.driverHeapPct}% load). Never swap \`.show()\` for unbounded \`.collect()\` on billion-row outputs!`}
                executorMemoryDepth={
                  activeFn.dagPattern === 'narrow' || activeFn.dagPattern === 'explode'
                    ? `Executors stream rows directly through WholeStageCodegen \`UnsafeRow\` registers in off-heap Execution memory. \`${activeFn.name}()\` avoids Shuffle Exchange buffers completely (0 B network spill).`
                    : `Executors allocate Unified Execution Memory (\`BytesToBytesMap\` or \`UnsafeExternalRowSorter\`) for shuffle/sort buffers (~${sqlMemSnapshot.tungstenOffHeapPct}% pressure) and spill sorted intermediate runs to local SSD if Partition memory exceeds container RAM.`
                }
                memory={sqlMemSnapshot}
              />
            </div>
          )}

          {/* Interactive Execution & Transformation Theater (Tab 1) */}
          {rightWorkspaceTab === 'animation' && (
          <div className="elevated-card rounded-2xl border border-indigo-500/35 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
                  <Zap className="h-3.5 w-3.5" />
                  Row-by-Row Transformation &amp; Spark DAG Animation
                </div>
                <p className="mt-1 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                  <RichInlineText text={activeQuestion.animationHint} />
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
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
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-500"
                >
                  {isPlaying ? (
                    <>
                      <Pause className="h-3.5 w-3.5" />
                      Pause
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" />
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
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-stage)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-indigo-500/45"
                  title="Advance 1 row step"
                >
                  <SkipForward className="h-3.5 w-3.5" />
                  Step
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsPlaying(false);
                    setAnimStep(0);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-stage)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-indigo-500/45"
                  title="Reset animation"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setSpeedMs((s) => (s === 1050 ? 600 : 1050))}
                  className="cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-stage)] px-2.5 py-1.5 font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-300"
                  title="Toggle animation speed"
                >
                  {speedMs === 1050 ? '1x' : '1.7x'}
                </button>
              </div>
            </div>

            {/* Live Active-Row Transformation Lens (Shows exact row entering operator -> transformed values) */}
            <div className="stage-dots rounded-xl border border-indigo-500/25 bg-[var(--bg-stage)] p-4">
              <div className="mb-2.5 flex items-center justify-between font-mono text-[11px]">
                <span className="font-bold text-indigo-600 dark:text-indigo-300">
                  LIVE ROW TRACE · FRAME {animStep + 1} / {totalAnimSteps}
                </span>
                <span className="text-[var(--text-muted)]">
                  {isAnimationDone
                    ? 'Execution Complete — Full Output Materialized'
                    : `Processing Row #${(activeInputRow ?? 0) + 1}`}
                </span>
              </div>

              <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2.5">
                {/* Active Input Tuple Pill */}
                <div className="flex-1 rounded-xl border border-sky-500/35 bg-[var(--bg-surface)] p-3">
                  <div className="font-mono text-[10px] font-bold uppercase text-sky-600 dark:text-sky-400">
                    Input Row #{(activeInputRow ?? 0) + 1}
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5 font-mono text-xs">
                    {currentInputTuplePairs.length > 0 ? (
                      currentInputTuplePairs.map((pair) => (
                        <span
                          key={pair.col}
                          className="rounded-md border border-sky-500/25 bg-sky-500/10 px-2 py-0.5 text-[var(--text-primary)]"
                        >
                          <span className="text-[var(--text-muted)]">{pair.col}=</span>
                          <strong>{pair.val}</strong>
                        </span>
                      ))
                    ) : (
                      <span className="text-[var(--text-muted)] italic">empty partition</span>
                    )}
                  </div>
                </div>

                {/* Animated Arrow + Function Operator Pill */}
                <div className="flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-indigo-500/45 bg-indigo-500/10 px-3 py-2 font-mono text-xs font-bold text-indigo-700 dark:text-indigo-300 shrink-0">
                  <svg viewBox="0 0 24 12" className="h-3 w-5 shrink-0" aria-hidden="true">
                    <line
                      x1="1"
                      y1="6"
                      x2="18"
                      y2="6"
                      stroke="#6366f1"
                      strokeWidth="2"
                      className="animate-flow"
                    />
                    <polygon points="17,3 23,6 17,9" fill="#6366f1" />
                  </svg>
                  <span>{activeFn.name}()</span>
                  <svg viewBox="0 0 24 12" className="h-3 w-5 shrink-0" aria-hidden="true">
                    <line
                      x1="1"
                      y1="6"
                      x2="18"
                      y2="6"
                      stroke="#10b981"
                      strokeWidth="2"
                      className="animate-flow"
                    />
                    <polygon points="17,3 23,6 17,9" fill="#10b981" />
                  </svg>
                </div>

                {/* Output Sample Tuple Pill */}
                <div className="flex-1 rounded-xl border border-emerald-500/35 bg-[var(--bg-surface)] p-3">
                  <div className="font-mono text-[10px] font-bold uppercase text-emerald-600 dark:text-emerald-400">
                    {isAnimationDone ? 'Final Output Row' : 'Emitted Stream Row'}
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5 font-mono text-xs">
                    {activeOutRowValues.length > 0 ? (
                      activeOutRowValues.map((pair) => (
                        <span
                          key={pair.col}
                          className="rounded-md border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-[var(--text-primary)]"
                        >
                          <span className="text-[var(--text-muted)]">{pair.col}=</span>
                          <strong>{pair.val}</strong>
                        </span>
                      ))
                    ) : (
                      <span className="text-[var(--text-muted)] italic">0 rows matched</span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Stage DAG Visualizer Strip */}
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-3.5">
              <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2.5 text-xs">
                <div className="flex-1 rounded-lg border border-sky-500/35 bg-sky-500/10 px-3 py-2">
                  <div className="font-mono text-[10px] font-bold uppercase text-sky-700 dark:text-sky-400">
                    Input Stage
                  </div>
                  <div className="mt-0.5 font-semibold text-[var(--text-primary)]">
                    {dagMeta.stageLeft}
                  </div>
                </div>

                <div className="flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5">
                  <GitBranch
                    className={`h-3.5 w-3.5 shrink-0 ${
                      dagMeta.hasShuffle ? 'text-amber-500' : 'text-emerald-500'
                    }`}
                  />
                  <span
                    className={`font-mono text-[11px] font-bold ${
                      dagMeta.hasShuffle
                        ? 'text-amber-700 dark:text-amber-300'
                        : 'text-emerald-700 dark:text-emerald-300'
                    }`}
                  >
                    {dagMeta.connector}
                  </span>
                </div>

                <div className="flex-1 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 py-2">
                  <div className="font-mono text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-400">
                    Output Emit · {activeFn.name}()
                  </div>
                  <div className="mt-0.5 font-semibold text-[var(--text-primary)]">
                    {dagMeta.stageRight}
                  </div>
                </div>
              </div>
              <div className="mt-2 text-xs text-[var(--text-muted)]">{dagMeta.summary}</div>
            </div>

            {/* Side-by-Side Live Table Reveal */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold text-sky-700 dark:text-sky-300">
                  <span>1. Input Partition Cursor</span>
                  <span className="font-mono text-[11px] text-[var(--text-muted)]">
                    {activeInputRow !== undefined
                      ? `Reading row #${activeInputRow + 1}`
                      : 'Empty'}
                  </span>
                </div>
                <DataTableCard
                  table={primaryInputTable}
                  activeRowIndex={activeInputRow}
                  accent="sky"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  <span>2. Animated Output Result</span>
                  <span className="font-mono text-[11px] text-[var(--text-muted)]">
                    {isAnimationDone
                      ? `${activeQuestion.expectedOutput.rows.length} row(s) materialized`
                      : 'Transforming...'}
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
          )}

          {/* Solution Reveal Card */}
          <div className="elevated-card rounded-2xl border border-[var(--border-subtle)] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Code2 className="h-4 w-4 text-emerald-500" />
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  PySpark Solution Code
                </h3>
                <span className="text-xs text-[var(--text-muted)]">
                  Try solving mentally first, then reveal to compare
                </span>
              </div>

              <div className="flex items-center gap-2">
                {showSolution && (
                  <button
                    type="button"
                    onClick={() => handleCopy('solution', activeQuestion.solutionCode)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-stage)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-indigo-500/45"
                  >
                    {copiedKey === 'solution' ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy Solution
                      </>
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowSolution((s) => !s)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition ${
                    showSolution
                      ? 'border-[var(--border-subtle)] bg-[var(--bg-stage)] text-[var(--text-primary)]'
                      : 'border-emerald-600 bg-emerald-600 text-white shadow-xs hover:bg-emerald-500'
                  }`}
                >
                  {showSolution ? (
                    <>
                      <EyeOff className="h-3.5 w-3.5" />
                      Hide Solution
                    </>
                  ) : (
                    <>
                      <Eye className="h-3.5 w-3.5" />
                      Reveal Solution Code
                    </>
                  )}
                </button>
              </div>
            </div>

            {showSolution ? (
              <pre className="overflow-x-auto rounded-xl border border-emerald-500/35 bg-[var(--bg-code)] p-4 font-mono text-xs sm:text-sm leading-relaxed text-emerald-200">
                <code>{activeQuestion.solutionCode}</code>
              </pre>
            ) : (
              <div className="rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-stage)] p-4 text-xs text-[var(--text-muted)]">
                Solution hidden for active recall. Check your output schema{' '}
                <code className="font-mono font-semibold text-indigo-600 dark:text-indigo-300">
                  [{activeQuestion.expectedOutput.columns.join(', ')}]
                </code>{' '}
                against the animated result above!
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

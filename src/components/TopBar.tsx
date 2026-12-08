import React from 'react';
import {
  Flame,
  Search,
  Sun,
  Moon,
  Menu,
  X,
  CheckCircle2,
  Code2,
  Sparkles,
  BookMarked,
} from 'lucide-react';

interface TopBarProps {
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  completedCount: number;
  totalCount: number;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  onOpenSearch: () => void;
  onGoHome: () => void;
  onOpenFunctionsLab: () => void;
  onOpenSqlFunctions: () => void;
  onOpenStudyHub: () => void;
  isHome: boolean;
  isFunctionsLab: boolean;
  isSqlFunctions: boolean;
  isStudyHub: boolean;
}

export const TopBar: React.FC<TopBarProps> = ({
  theme,
  onToggleTheme,
  completedCount,
  totalCount,
  sidebarOpen,
  onToggleSidebar,
  onOpenSearch,
  onGoHome,
  onOpenFunctionsLab,
  onOpenSqlFunctions,
  onOpenStudyHub,
  isHome,
  isFunctionsLab,
  isSqlFunctions,
  isStudyHub,
}) => {
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-4 lg:gap-6">
          {!isHome && (
            <button
              type="button"
              onClick={onToggleSidebar}
              aria-label="Toggle topic navigation"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] transition hover:text-[var(--text-primary)] lg:hidden"
            >
              {sidebarOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          )}

          <button
            type="button"
            onClick={onGoHome}
            className="flex shrink-0 cursor-pointer items-center gap-2.5 text-left group"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 via-teal-500 to-sky-500 text-slate-950 shadow-sm transition group-hover:scale-105">
              <Flame className="h-4 w-4" />
            </div>
            <span className="whitespace-nowrap text-[15px] font-extrabold tracking-tight text-[var(--text-primary)]">
              Animated<span className="text-emerald-600 dark:text-emerald-400">PySpark</span>
            </span>
          </button>

          <nav className="hidden lg:flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={onGoHome}
              className={`cursor-pointer whitespace-nowrap rounded-lg px-3 py-1.5 text-[13px] font-semibold transition ${
                isHome
                  ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
              }`}
            >
              Home
            </button>
            <button
              type="button"
              onClick={onOpenSqlFunctions}
              className={`inline-flex cursor-pointer whitespace-nowrap items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-semibold transition ${
                isSqlFunctions
                  ? 'bg-emerald-600 text-white shadow-2xs'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-emerald-500 dark:text-emerald-400" />
              <span>
                36 SQL Functions<span className="hidden xl:inline"> (288 Qs)</span>
              </span>
            </button>
            <button
              type="button"
              onClick={onOpenFunctionsLab}
              className={`inline-flex cursor-pointer whitespace-nowrap items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-semibold transition ${
                isFunctionsLab
                  ? 'bg-sky-600 text-white shadow-2xs'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Code2 className="h-3.5 w-3.5 shrink-0 text-sky-500 dark:text-sky-400" />
              <span>
                Code X-Ray<span className="hidden xl:inline"> Lab</span>
              </span>
            </button>
            <button
              type="button"
              onClick={onOpenStudyHub}
              className={`inline-flex cursor-pointer whitespace-nowrap items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-semibold transition ${
                isStudyHub
                  ? 'bg-teal-600 text-white shadow-2xs'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
              }`}
            >
              <BookMarked className="h-3.5 w-3.5 shrink-0 text-teal-500 dark:text-teal-400" />
              <span>
                Cheat Sheets<span className="hidden xl:inline"> &amp; Q&amp;A</span>
              </span>
            </button>
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onOpenSearch}
            className="flex shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-stage)] px-2.5 py-1.5 text-xs text-[var(--text-muted)] transition hover:border-emerald-500/45 hover:text-[var(--text-primary)]"
          >
            <Search className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden xl:inline">Search</span>
            <kbd className="hidden rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[10px] sm:inline-block">
              Ctrl K
            </kbd>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Toggle dark/light theme"
            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition hover:border-emerald-500/45 hover:text-[var(--text-primary)]"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4 text-slate-600" />
            )}
          </button>

          <div
            className="hidden sm:flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-xs font-mono font-semibold text-amber-700 dark:text-amber-300"
            title="Completed lessons"
          >
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
            <span>
              {completedCount}/{totalCount}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
};

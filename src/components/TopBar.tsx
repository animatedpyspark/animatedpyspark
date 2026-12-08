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
  isHome: boolean;
  isFunctionsLab: boolean;
  isSqlFunctions: boolean;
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
  isHome,
  isFunctionsLab,
  isSqlFunctions,
}) => {
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 backdrop-blur-lg">
      <div className="mx-auto flex h-14 max-w-[1520px] items-center justify-between px-4 lg:px-8">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label="Toggle topic navigation"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] transition hover:text-[var(--text-primary)] lg:hidden"
          >
            {sidebarOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={onGoHome}
            className="flex items-center gap-2.5 text-left group"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 via-indigo-500 to-orange-500 text-white shadow-sm transition group-hover:scale-105">
              <Flame className="h-4 w-4" />
            </div>
            <div>
              <span className="text-sm font-extrabold tracking-tight text-[var(--text-primary)]">
                AnimatedPySpark
              </span>
            </div>
          </button>

          <nav className="hidden md:flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] p-0.5">
            <button
              type="button"
              onClick={onGoHome}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                !isFunctionsLab && !isSqlFunctions
                  ? 'bg-[var(--bg-surface)] text-indigo-600 shadow-2xs dark:text-indigo-300'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {isHome ? 'Curriculum' : 'Lessons'}
            </button>
            <button
              type="button"
              onClick={onOpenFunctionsLab}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                isFunctionsLab
                  ? 'bg-indigo-600 text-white shadow-2xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Code2 className="h-3.5 w-3.5" />
              Functions X-Ray Lab
            </button>
            <button
              type="button"
              onClick={onOpenSqlFunctions}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                isSqlFunctions
                  ? 'bg-emerald-600 text-white shadow-2xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              36 SQL Functions (288 Qs)
            </button>
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenSearch}
            className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 px-3 py-1.5 text-xs text-[var(--text-muted)] transition hover:border-indigo-500/40 hover:text-[var(--text-primary)]"
          >
            <Search className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-400" />
            <span className="hidden md:inline">Search lessons &amp; configs...</span>
            <kbd className="hidden rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[10px] sm:inline-block">
              Ctrl K
            </kbd>
          </button>

          <div
            className="hidden md:flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-mono text-[var(--text-secondary)]"
            title="Completed lessons"
          >
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
            <span>
              {completedCount}/{totalCount}
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Toggle dark/light theme"
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition hover:border-indigo-500/40 hover:text-[var(--text-primary)]"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4 text-indigo-600" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
};

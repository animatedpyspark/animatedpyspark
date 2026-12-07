import React from 'react';
import {
  Flame,
  Search,
  Sun,
  Moon,
  Menu,
  X,
  CheckCircle2,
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
  isHome: boolean;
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
  isHome,
}) => {
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/90 backdrop-blur-md">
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
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-orange-500 text-white transition group-hover:scale-105">
              <Flame className="h-4 w-4" />
            </div>
            <span className="text-sm font-bold tracking-tight text-[var(--text-primary)]">
              AnimatedPySpark
            </span>
          </button>

          {!isHome && (
            <button
              type="button"
              onClick={onGoHome}
              className="hidden sm:inline-block rounded-md px-2 py-1 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              / Engine Map
            </button>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenSearch}
            className="flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-muted)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <Search className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Search topics &amp; configs</span>
            <kbd className="hidden rounded border border-[var(--border-subtle)] px-1.5 py-0.5 font-mono text-[10px] sm:inline-block">
              Ctrl K
            </kbd>
          </button>

          <div
            className="hidden md:flex items-center gap-1.5 px-2 text-xs font-mono text-[var(--text-muted)]"
            title="Completed modules"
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
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4 text-slate-700" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
};

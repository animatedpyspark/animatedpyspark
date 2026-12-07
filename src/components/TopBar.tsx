import React from 'react';
import {
  Flame,
  Search,
  Sun,
  Moon,
  Menu,
  X,
  Compass,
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
  const pct = Math.round((completedCount / totalCount) * 100);

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1600px] items-center justify-between px-4 lg:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label="Toggle topic navigation"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] transition hover:border-orange-500/40 hover:text-[var(--text-primary)] lg:hidden"
          >
            {sidebarOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={onGoHome}
            className="flex items-center gap-2.5 text-left group"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-orange-500 to-amber-600 text-white shadow-sm shadow-orange-500/25 transition group-hover:scale-105">
              <Flame className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-bold tracking-tight text-[var(--text-primary)]">
                  AnimatedPySpark
                </span>
                <span className="hidden rounded bg-orange-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-orange-400 sm:inline-block">
                  INTERNALS
                </span>
              </div>
              <p className="hidden text-[11px] text-[var(--text-muted)] sm:block">
                Animated Deep PySpark Architecture Atlas
              </p>
            </div>
          </button>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Quick Search Button */}
          <button
            type="button"
            onClick={onOpenSearch}
            className="flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs text-[var(--text-muted)] transition hover:border-cyan-500/40 hover:text-[var(--text-primary)]"
          >
            <Search className="h-3.5 w-3.5 text-cyan-400" />
            <span className="hidden md:inline">Search topics, configs, plans...</span>
            <span className="md:hidden">Search</span>
            <kbd className="hidden rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)] sm:inline-block">
              Ctrl K
            </kbd>
          </button>

          {/* Curriculum Atlas Pill */}
          <button
            type="button"
            onClick={onGoHome}
            className={`hidden sm:inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
              isHome
                ? 'border-orange-500/50 bg-orange-500/10 text-orange-400'
                : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Compass className="h-3.5 w-3.5" />
            Atlas
          </button>

          {/* Progress Indicator */}
          <div
            className="hidden md:flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5"
            title="Completed topics"
          >
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            <span className="font-mono text-xs font-semibold text-[var(--text-primary)]">
              {completedCount}/{totalCount}
            </span>
            <div className="h-1.5 w-14 overflow-hidden rounded-full bg-slate-700/40">
              <div
                className="h-full rounded-full bg-gradient-to-r from-orange-500 to-emerald-400 transition-all duration-500"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Toggle dark/light theme"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] transition hover:border-orange-500/40 hover:text-[var(--text-primary)]"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-slate-700" />}
          </button>
        </div>
      </div>
    </header>
  );
};

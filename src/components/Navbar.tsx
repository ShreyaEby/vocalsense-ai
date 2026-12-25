import React from 'react';
import {
  Activity,
  BookOpen,
  Dumbbell,
  Flame,
  History,
  Mic,
  Moon,
  Settings,
  Sun,
} from 'lucide-react';
import type { AppView } from '../types/session';

interface NavbarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onOpenSettings: () => void;
  streakDays: number;
  sessionCount: number;
  isRecording?: boolean;
}

const NAV_ITEMS: Array<{ id: AppView; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'setup', label: 'Studio', icon: Mic },
  { id: 'questions', label: 'Questions', icon: BookOpen },
  { id: 'drills', label: 'Drills', icon: Dumbbell },
  { id: 'history', label: 'Progress', icon: History },
];

export const Navbar: React.FC<NavbarProps> = ({
  activeView,
  onNavigate,
  theme,
  onToggleTheme,
  onOpenSettings,
  streakDays,
  sessionCount,
  isRecording,
}) => {
  return (
    <header className="no-print sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <button
          onClick={() => onNavigate('setup')}
          className="group flex items-center gap-2.5 text-left focus:outline-none"
        >
          <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-indigo-600 to-cyan-500 text-white shadow-lg shadow-indigo-500/25">
            <Activity className="h-5 w-5 transition-transform group-hover:scale-110" />
            {isRecording && (
              <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-rose-500 ring-2 ring-[var(--bg-canvas)]" />
            )}
          </div>
          <div className="leading-tight">
            <div className="font-display text-base font-bold tracking-tight text-[var(--text-primary)]">
              VocalSense <span className="text-indigo-500 dark:text-indigo-400">AI</span>
            </div>
            <div className="hidden text-[11px] font-medium text-[var(--text-muted)] sm:block">
              Confidence & Incongruence Coach
            </div>
          </div>
        </button>

        {/* Center Nav */}
        <nav className="hidden items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 md:flex">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeView === id || (activeView === 'studio' && id === 'setup') || (activeView === 'report' && id === 'history');
            return (
              <button
                key={id}
                onClick={() => onNavigate(id)}
                className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-medium transition-all ${
                  active
                    ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/30'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-elevated)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
                {id === 'history' && sessionCount > 0 && (
                  <span
                    className={`ml-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-mono-num font-semibold ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-[var(--bg-surface-elevated)] text-[var(--text-muted)]'
                    }`}
                  >
                    {sessionCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          <div
            title="Daily practice streak"
            className="hidden items-center gap-1 rounded-lg border border-amber-500/25 bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-amber-600 dark:text-amber-400 sm:flex"
          >
            <Flame className="h-3.5 w-3.5" />
            <span className="font-mono-num">{streakDays}d</span>
          </div>

          <button
            onClick={onToggleTheme}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] transition hover:bg-[var(--bg-surface-elevated)] hover:text-[var(--text-primary)]"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            onClick={onOpenSettings}
            title="Settings & Optional Gemini API"
            className="flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-sm font-medium text-[var(--text-secondary)] transition hover:bg-[var(--bg-surface-elevated)] hover:text-[var(--text-primary)]"
          >
            <Settings className="h-4 w-4" />
            <span className="hidden lg:inline">Settings</span>
          </button>
        </div>
      </div>

      {/* Mobile Nav */}
      <div className="flex items-center justify-around border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5 md:hidden">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = activeView === id;
          return (
            <button
              key={id}
              onClick={() => onNavigate(id)}
              className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                active ? 'bg-indigo-600 text-white' : 'text-[var(--text-secondary)]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    </header>
  );
};

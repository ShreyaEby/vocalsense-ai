import React, { useEffect, useState } from 'react';
import { CheckCircle2, Dumbbell, Pause, Play, RotateCcw } from 'lucide-react';
import { COACHING_DRILLS } from '../data/drills';
import type { CoachingDrill } from '../types/session';

export const DrillsView: React.FC = () => {
  const [activeDrill, setActiveDrill] = useState<CoachingDrill>(COACHING_DRILLS[0]);
  const [remaining, setRemaining] = useState(COACHING_DRILLS[0].durationSec);
  const [running, setRunning] = useState(false);
  const [completedIds, setCompletedIds] = useState<string[]>([]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          setRunning(false);
          setCompletedIds((c) => (c.includes(activeDrill.id) ? c : [...c, activeDrill.id]));
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, activeDrill.id]);

  const selectDrill = (drill: CoachingDrill) => {
    setRunning(false);
    setActiveDrill(drill);
    setRemaining(drill.durationSec);
  };

  const resetTimer = () => {
    setRunning(false);
    setRemaining(activeDrill.durationSec);
  };

  const pct = Math.round(((activeDrill.durationSec - remaining) / activeDrill.durationSec) * 100);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">
          Vocal Confidence & Congruence Drills
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          60-second deliberate practice exercises designed to eliminate uptalk, flat energy, fillers, and rushed metrics.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Drill Selector List */}
        <div className="space-y-3 lg:col-span-5">
          {COACHING_DRILLS.map((d) => {
            const active = d.id === activeDrill.id;
            const done = completedIds.includes(d.id);
            return (
              <button
                key={d.id}
                onClick={() => selectDrill(d)}
                className={`flex w-full items-start justify-between gap-3 rounded-2xl border p-4 text-left transition ${
                  active
                    ? 'border-indigo-500 bg-indigo-500/10'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
                }`}
              >
                <div>
                  <div className="mb-1 flex items-center gap-2">
                    <span className="rounded-md bg-[var(--bg-surface-elevated)] px-2 py-0.5 text-[10px] font-bold uppercase text-[var(--text-secondary)]">
                      {d.category}
                    </span>
                    <span className="font-mono-num text-[11px] text-[var(--text-muted)]">{d.durationSec}s</span>
                  </div>
                  <div className="text-sm font-bold text-[var(--text-primary)]">{d.title}</div>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">{d.summary}</p>
                </div>
                {done && <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />}
              </button>
            );
          })}
        </div>

        {/* Interactive Drill Runner */}
        <div className="lg:col-span-7">
          <div className="studio-card sticky top-24 rounded-3xl p-6 sm:p-8">
            <div className="mb-4 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-indigo-500">
              <Dumbbell className="h-4 w-4" />
              <span>{activeDrill.category} · {activeDrill.difficulty}</span>
            </div>

            <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">{activeDrill.title}</h2>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">{activeDrill.summary}</p>

            {/* Timer Box */}
            <div className="mt-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-6 text-center">
              <div className="font-mono-num text-5xl font-extrabold text-[var(--text-primary)]">
                {String(Math.floor(remaining / 60)).padStart(2, '0')}:{String(remaining % 60).padStart(2, '0')}
              </div>
              <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-surface)]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-cyan-400 transition-all duration-500"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="mt-5 flex items-center justify-center gap-3">
                <button
                  onClick={() => {
                    if (remaining === 0) setRemaining(activeDrill.durationSec);
                    setRunning((r) => !r);
                  }}
                  className="flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-bold text-white shadow-lg shadow-indigo-500/25 hover:bg-indigo-500"
                >
                  {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  <span>{running ? 'Pause' : remaining === 0 ? 'Run Again' : 'Start Drill'}</span>
                </button>
                <button
                  onClick={resetTimer}
                  className="flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Reset</span>
                </button>
              </div>
            </div>

            {/* Steps */}
            <div className="mt-6">
              <h3 className="mb-3 text-xs font-bold uppercase tracking-wide text-[var(--text-muted)]">
                Step-by-Step Instructions
              </h3>
              <ol className="space-y-2.5">
                {activeDrill.steps.map((step, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]/60 p-3 text-sm text-[var(--text-primary)]"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-indigo-600 font-mono-num text-xs font-bold text-white">
                      {i + 1}
                    </span>
                    <span className="leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              {activeDrill.targetMetrics.map((m) => (
                <span
                  key={m}
                  className="rounded-lg bg-cyan-500/12 px-2.5 py-1 text-[11px] font-semibold text-cyan-600 dark:text-cyan-300"
                >
                  Improves: {m}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

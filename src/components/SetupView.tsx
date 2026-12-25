import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  Clock,
  Eye,
  Flame,
  Mic,
  Plus,
  Sparkles,
  TrendingUp,
  Volume2,
  Waves,
} from 'lucide-react';
import type { AppSettings, InterviewTrack, Question, SessionRecord } from '../types/session';
import { TRACK_META } from '../data/questions';

interface SetupViewProps {
  questions: Question[];
  selectedQuestion: Question;
  onSelectQuestion: (q: Question) => void;
  onStartLive: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  settings: AppSettings;
  sessions: SessionRecord[];
  demoSessions: SessionRecord[];
  onOpenReport: (session: SessionRecord) => void;
  onAddCustomQuestion: (prompt: string, track: InterviewTrack, focusTag: string) => void;
  streakDays: number;
}

export const SetupView: React.FC<SetupViewProps> = ({
  questions,
  selectedQuestion,
  onSelectQuestion,
  onStartLive,
  onUpdateSettings,
  settings,
  sessions,
  demoSessions,
  onOpenReport,
  onAddCustomQuestion,
  streakDays,
}) => {
  const [activeTrack, setActiveTrack] = useState<InterviewTrack>(selectedQuestion.track);
  const [showCustom, setShowCustom] = useState(false);
  const [customText, setCustomText] = useState('');
  const [customTag, setCustomTag] = useState('Custom Practice');

  const trackQuestions = useMemo(
    () => questions.filter((q) => q.track === activeTrack),
    [questions, activeTrack]
  );

  const realSessions = useMemo(() => sessions.filter((s) => !s.isDemo), [sessions]);
  const avgReadiness = useMemo(() => {
    if (realSessions.length === 0) return null;
    return Math.round(realSessions.reduce((a, s) => a + s.metrics.readinessScore, 0) / realSessions.length);
  }, [realSessions]);
  const avgCongruence = useMemo(() => {
    if (realSessions.length === 0) return null;
    return Math.round(realSessions.reduce((a, s) => a + s.metrics.congruenceScore, 0) / realSessions.length);
  }, [realSessions]);

  const speakPreview = (text: string) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = settings.ttsRate;
    window.speechSynthesis.speak(utter);
  };

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (customText.trim().length < 10) return;
    onAddCustomQuestion(customText.trim(), activeTrack, customTag.trim() || 'Custom Practice');
    setCustomText('');
    setShowCustom(false);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Hero Banner */}
      <div className="studio-card studio-grid-bg relative mb-8 overflow-hidden rounded-3xl p-6 sm:p-8 lg:p-10">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-indigo-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-12 h-64 w-64 rounded-full bg-cyan-500/15 blur-3xl" />

        <div className="relative grid gap-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-semibold text-indigo-600 dark:text-indigo-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Real-Time Web Audio DSP · Verbal–Vocal Incongruence Engine</span>
            </div>
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-4xl lg:text-5xl">
              Sound as confident as your{' '}
              <span className="bg-gradient-to-r from-indigo-500 via-violet-500 to-cyan-400 bg-clip-text text-transparent">
                best answers.
              </span>
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
              Practice mock interviews with live pitch, energy, pace, and filler tracking—plus automatic detection of{' '}
              <strong className="text-[var(--text-primary)]">incongruence moments</strong> where flat tone, uptalk, or
              hedging undermine strong words.
            </p>

            {/* Quick actions */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                onClick={onStartLive}
                className="group flex items-center gap-2.5 rounded-2xl bg-gradient-to-r from-indigo-600 to-indigo-500 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-500/30 transition hover:from-indigo-500 hover:to-cyan-500"
              >
                <Mic className="h-4.5 w-4.5 transition-transform group-hover:scale-110" />
                <span>Start Live Mock Session</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </button>

              {demoSessions[0] && (
                <button
                  onClick={() => onOpenReport(demoSessions[0])}
                  className="flex items-center gap-2 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-3.5 text-sm font-semibold text-[var(--text-primary)] transition hover:bg-[var(--bg-surface-elevated)]"
                >
                  <Eye className="h-4 w-4 text-cyan-500" />
                  <span>Explore Sample Report</span>
                </button>
              )}
            </div>
          </div>

          {/* KPI Snapshot Strip */}
          <div className="grid grid-cols-2 gap-3 lg:col-span-5">
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 p-4 backdrop-blur">
              <div className="mb-1 flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)]">
                <TrendingUp className="h-3.5 w-3.5 text-emerald-500" />
                <span>Avg Readiness</span>
              </div>
              <div className="font-mono-num text-2xl font-bold text-[var(--text-primary)]">
                {avgReadiness !== null ? `${avgReadiness}%` : '—'}
              </div>
              <div className="mt-1 text-[11px] text-[var(--text-muted)]">
                {realSessions.length > 0 ? `${realSessions.length} live sessions` : 'Complete 1st take'}
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 p-4 backdrop-blur">
              <div className="mb-1 flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)]">
                <Waves className="h-3.5 w-3.5 text-cyan-500" />
                <span>Avg Congruence</span>
              </div>
              <div className="font-mono-num text-2xl font-bold text-[var(--text-primary)]">
                {avgCongruence !== null ? `${avgCongruence}%` : '—'}
              </div>
              <div className="mt-1 text-[11px] text-[var(--text-muted)]">Word ↔ Tone match</div>
            </div>

            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 p-4 backdrop-blur">
              <div className="mb-1 flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)]">
                <Flame className="h-3.5 w-3.5 text-amber-500" />
                <span>Practice Streak</span>
              </div>
              <div className="font-mono-num text-2xl font-bold text-[var(--text-primary)]">{streakDays} days</div>
              <div className="mt-1 text-[11px] text-[var(--text-muted)]">Daily momentum</div>
            </div>

            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 p-4 backdrop-blur">
              <div className="mb-1 flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)]">
                <Clock className="h-3.5 w-3.5 text-indigo-500" />
                <span>Target Pace</span>
              </div>
              <div className="font-mono-num text-xl font-bold text-[var(--text-primary)]">
                {settings.targetWpmMin}–{settings.targetWpmMax}
              </div>
              <div className="mt-1 text-[11px] text-[var(--text-muted)]">Optimal WPM band</div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Studio Config Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Track & Question Selector */}
        <div className="lg:col-span-8">
          <div className="studio-card rounded-2xl p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">Choose Interview Prompt</h2>
                <p className="text-xs text-[var(--text-muted)]">Select a track or add your own custom question.</p>
              </div>
              <button
                onClick={() => setShowCustom((v) => !v)}
                className="flex items-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3 py-1.5 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-500/20 dark:text-indigo-300"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Custom Question</span>
              </button>
            </div>

            {/* Track Pills */}
            <div className="mb-5 flex flex-wrap gap-2">
              {(Object.keys(TRACK_META) as InterviewTrack[]).map((track) => {
                const active = activeTrack === track;
                return (
                  <button
                    key={track}
                    onClick={() => {
                      setActiveTrack(track);
                      const first = questions.find((q) => q.track === track);
                      if (first) onSelectQuestion(first);
                    }}
                    className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                      active
                        ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-500/25'
                        : 'border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {TRACK_META[track].shortLabel}
                  </button>
                );
              })}
            </div>

            {showCustom && (
              <form
                onSubmit={handleCreateCustom}
                className="mb-5 space-y-3 rounded-2xl border border-indigo-500/30 bg-indigo-500/5 p-4"
              >
                <textarea
                  rows={2}
                  value={customText}
                  onChange={(e) => setCustomText(e.target.value)}
                  placeholder="Paste any interview question (e.g., from a job description or mock interview prep sheet)..."
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-indigo-500 focus:outline-none"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <input
                    type="text"
                    value={customTag}
                    onChange={(e) => setCustomTag(e.target.value)}
                    placeholder="Focus tag (e.g., System Design)"
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-primary)] focus:border-indigo-500 focus:outline-none"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowCustom(false)}
                      className="px-3 py-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
                    >
                      Save & Select
                    </button>
                  </div>
                </div>
              </form>
            )}

            {/* Question List */}
            <div className="space-y-2.5">
              {trackQuestions.map((q) => {
                const isSelected = q.id === selectedQuestion.id;
                const best = realSessions
                  .filter((s) => s.question.id === q.id)
                  .reduce((max, s) => Math.max(max, s.metrics.readinessScore), 0);

                return (
                  <button
                    key={q.id}
                    onClick={() => onSelectQuestion(q)}
                    className={`group flex w-full items-start justify-between gap-4 rounded-2xl border p-4 text-left transition ${
                      isSelected
                        ? 'border-indigo-500 bg-indigo-500/8 shadow-sm shadow-indigo-500/10'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]/40 hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-elevated)]'
                    }`}
                  >
                    <div className="flex-1">
                      <div className="mb-1.5 flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                            q.difficulty === 'Beginner'
                              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                              : q.difficulty === 'Intermediate'
                                ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                                : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {q.difficulty}
                        </span>
                        <span className="text-[11px] font-medium text-[var(--text-muted)]">{q.focusTag}</span>
                        <span className="text-[11px] font-mono-num text-[var(--text-muted)]">· ~{q.targetSeconds}s</span>
                        {q.starExpected && (
                          <span className="rounded bg-indigo-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-500 dark:text-indigo-300">
                            STAR
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-semibold leading-snug text-[var(--text-primary)]">{q.prompt}</p>
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-2">
                      {isSelected && <CheckCircle2 className="h-5 w-5 text-indigo-500" />}
                      {best > 0 && (
                        <span className="rounded-lg bg-emerald-500/15 px-2 py-0.5 font-mono-num text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                          Best {best}%
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Pre-Flight Controls & Sample Before/After Cards */}
        <div className="space-y-6 lg:col-span-4">
          {/* Selected Question Tips & Controls */}
          <div className="studio-card rounded-2xl p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">Pre-Flight Checklist</h3>
              <button
                onClick={() => speakPreview(selectedQuestion.prompt)}
                className="flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-2.5 py-1 text-[11px] font-semibold text-cyan-600 transition hover:bg-[var(--bg-surface-hover)] dark:text-cyan-400"
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>Hear Prompt</span>
              </button>
            </div>

            <div className="mb-4 space-y-2">
              {selectedQuestion.tips.map((tip, i) => (
                <div key={i} className="flex items-start gap-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                  <span>{tip}</span>
                </div>
              ))}
            </div>

            <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-4">
              <label className="flex cursor-pointer items-center justify-between rounded-xl bg-[var(--bg-surface-elevated)] px-3 py-2.5">
                <span className="flex items-center gap-2 text-xs font-medium text-[var(--text-primary)]">
                  <Camera className="h-4 w-4 text-indigo-500" />
                  Camera Self-View
                </span>
                <input
                  type="checkbox"
                  checked={settings.enableCamera}
                  onChange={(e) => onUpdateSettings({ enableCamera: e.target.checked })}
                  className="h-4 w-4 accent-indigo-500"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between rounded-xl bg-[var(--bg-surface-elevated)] px-3 py-2.5">
                <span className="flex items-center gap-2 text-xs font-medium text-[var(--text-primary)]">
                  <Volume2 className="h-4 w-4 text-cyan-500" />
                  AI Speaks Question Aloud
                </span>
                <input
                  type="checkbox"
                  checked={settings.enableTtsInterviewer}
                  onChange={(e) => onUpdateSettings({ enableTtsInterviewer: e.target.checked })}
                  className="h-4 w-4 accent-indigo-500"
                />
              </label>

              <div className="flex items-center justify-between rounded-xl bg-[var(--bg-surface-elevated)] px-3 py-2.5">
                <span className="flex items-center gap-2 text-xs font-medium text-[var(--text-primary)]">
                  <Clock className="h-4 w-4 text-amber-500" />
                  Prep Countdown
                </span>
                <select
                  value={settings.prepSeconds}
                  onChange={(e) => onUpdateSettings({ prepSeconds: Number(e.target.value) })}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-xs font-mono-num text-[var(--text-primary)] focus:outline-none"
                >
                  <option value={0}>Off</option>
                  <option value={5}>5s</option>
                  <option value={10}>10s</option>
                  <option value={15}>15s</option>
                  <option value={30}>30s</option>
                </select>
              </div>
            </div>

            <button
              onClick={onStartLive}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-500/25 transition hover:bg-indigo-500"
            >
              <Mic className="h-4 w-4" />
              <span>Enter Live Studio</span>
            </button>
          </div>

          {/* Sample Reports Comparison */}
          <div className="studio-card rounded-2xl p-5">
            <h3 className="mb-1 font-display text-sm font-bold text-[var(--text-primary)]">
              See Incongruence Detection in Action
            </h3>
            <p className="mb-3 text-xs text-[var(--text-muted)]">
              Compare two scored takes on the same question—no mic required.
            </p>
            <div className="space-y-2.5">
              {demoSessions.map((demo) => {
                const isStrong = demo.metrics.readinessScore >= 80;
                return (
                  <button
                    key={demo.id}
                    onClick={() => onOpenReport(demo)}
                    className="flex w-full items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3 text-left transition hover:border-indigo-500/50"
                  >
                    <div>
                      <div className="text-xs font-bold text-[var(--text-primary)]">{demo.demoLabel}</div>
                      <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                        {demo.alerts.length} incongruence flag{demo.alerts.length === 1 ? '' : 's'} ·{' '}
                        {demo.metrics.totalFillers} fillers
                      </div>
                    </div>
                    <span
                      className={`font-mono-num rounded-lg px-2.5 py-1 text-xs font-bold ${
                        isStrong
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                          : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {demo.metrics.readinessScore}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

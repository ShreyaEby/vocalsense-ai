import React, { useMemo, useState } from 'react';
import { Mic, Plus, Search, Trash2 } from 'lucide-react';
import type { InterviewTrack, Question, SessionRecord } from '../types/session';
import { TRACK_META } from '../data/questions';

interface QuestionBankViewProps {
  questions: Question[];
  sessions: SessionRecord[];
  onPracticeQuestion: (q: Question) => void;
  onAddCustomQuestion: (prompt: string, track: InterviewTrack, focusTag: string) => void;
  onDeleteCustomQuestion: (id: string) => void;
}

export const QuestionBankView: React.FC<QuestionBankViewProps> = ({
  questions,
  sessions,
  onPracticeQuestion,
  onAddCustomQuestion,
  onDeleteCustomQuestion,
}) => {
  const [query, setQuery] = useState('');
  const [trackFilter, setTrackFilter] = useState<InterviewTrack | 'all'>('all');
  const [newPrompt, setNewPrompt] = useState('');
  const [newTrack, setNewTrack] = useState<InterviewTrack>('behavioral');
  const [newTag, setNewTag] = useState('');

  const filtered = useMemo(() => {
    return questions.filter((q) => {
      if (trackFilter !== 'all' && q.track !== trackFilter) return false;
      if (query.trim()) {
        const ql = query.toLowerCase();
        return (
          q.prompt.toLowerCase().includes(ql) ||
          q.focusTag.toLowerCase().includes(ql) ||
          q.track.toLowerCase().includes(ql)
        );
      }
      return true;
    });
  }, [questions, trackFilter, query]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPrompt.trim().length < 8) return;
    onAddCustomQuestion(newPrompt.trim(), newTrack, newTag.trim() || 'Custom Focus');
    setNewPrompt('');
    setNewTag('');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">Interview Question Bank</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Track mastery across curated campus, behavioral, technical, data, and product prompts—or add your own.
        </p>
      </div>

      {/* Add Custom Prompt Bar */}
      <form onSubmit={handleAdd} className="studio-card mb-6 rounded-2xl p-5">
        <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-indigo-500">
          <Plus className="h-4 w-4" />
          <span>Add Custom Question from a Job Description</span>
        </div>
        <div className="grid gap-3 md:grid-cols-12">
          <input
            type="text"
            value={newPrompt}
            onChange={(e) => setNewPrompt(e.target.value)}
            placeholder="e.g., Tell me about a time you optimized a slow SQL query in production..."
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-indigo-500 focus:outline-none md:col-span-6"
          />
          <select
            value={newTrack}
            onChange={(e) => setNewTrack(e.target.value as InterviewTrack)}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:outline-none md:col-span-2"
          >
            {(Object.keys(TRACK_META) as InterviewTrack[]).map((t) => (
              <option key={t} value={t}>
                {TRACK_META[t].shortLabel}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={newTag}
            onChange={(e) => setNewTag(e.target.value)}
            placeholder="Focus tag"
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-indigo-500 focus:outline-none md:col-span-2"
          />
          <button
            type="submit"
            className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-indigo-500 md:col-span-2"
          >
            Add Prompt
          </button>
        </div>
      </form>

      {/* Search & Track Filter */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setTrackFilter('all')}
            className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
              trackFilter === 'all'
                ? 'bg-indigo-600 text-white'
                : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
            }`}
          >
            All ({questions.length})
          </button>
          {(Object.keys(TRACK_META) as InterviewTrack[]).map((track) => (
            <button
              key={track}
              onClick={() => setTrackFilter(track)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                trackFilter === track
                  ? 'bg-indigo-600 text-white'
                  : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
              }`}
            >
              {TRACK_META[track].shortLabel}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--text-muted)]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search prompts..."
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-2 pl-9 pr-3 text-xs text-[var(--text-primary)] focus:border-indigo-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Cards Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((q) => {
          const attempts = sessions.filter((s) => !s.isDemo && s.question.id === q.id);
          const best = attempts.reduce((m, s) => Math.max(m, s.metrics.readinessScore), 0);
          return (
            <div key={q.id} className="studio-card flex flex-col justify-between rounded-2xl p-5">
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="rounded-md bg-indigo-500/12 px-2 py-0.5 text-[10px] font-bold uppercase text-indigo-500 dark:text-indigo-300">
                    {TRACK_META[q.track].shortLabel}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {best > 0 && (
                      <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 font-mono-num text-[10px] font-bold text-emerald-500">
                        Best {best}%
                      </span>
                    )}
                    {q.isCustom && (
                      <button
                        onClick={() => onDeleteCustomQuestion(q.id)}
                        title="Delete custom question"
                        className="rounded p-1 text-[var(--text-muted)] hover:text-rose-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-sm font-semibold leading-snug text-[var(--text-primary)]">{q.prompt}</p>
                <div className="mt-2 text-[11px] text-[var(--text-muted)]">
                  {q.focusTag} · {q.difficulty} · ~{q.targetSeconds}s
                </div>
              </div>

              <button
                onClick={() => onPracticeQuestion(q)}
                className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--bg-surface-elevated)] py-2 text-xs font-bold text-[var(--text-primary)] transition hover:bg-indigo-600 hover:text-white"
              >
                <Mic className="h-3.5 w-3.5" />
                <span>Practice This Prompt</span>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { KeyRound, ShieldCheck, Trash2, Volume2, X } from 'lucide-react';
import type { AppSettings } from '../types/session';

interface SettingsModalProps {
  open: boolean;
  settings: AppSettings;
  onSave: (next: AppSettings) => void;
  onClose: () => void;
  onClearHistory: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  settings,
  onSave,
  onClose,
  onClearHistory,
}) => {
  const [draft, setDraft] = useState<AppSettings>(settings);
  const [confirmClear, setConfirmClear] = useState(false);

  if (!open) return null;

  const handleSave = () => {
    onSave(draft);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="studio-card max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl p-6">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">Studio Settings</h2>
            <p className="text-xs text-[var(--text-muted)]">Personalize pacing targets, voice coach, and optional AI key.</p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-[var(--text-muted)] transition hover:bg-[var(--bg-surface-elevated)] hover:text-[var(--text-primary)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5">
          {/* Student Profile */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Your Name</label>
              <input
                type="text"
                value={draft.studentName}
                onChange={(e) => setDraft({ ...draft, studentName: e.target.value })}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-indigo-500 focus:outline-none"
                placeholder="e.g., Alex"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">Target Role</label>
              <input
                type="text"
                value={draft.targetRole}
                onChange={(e) => setDraft({ ...draft, targetRole: e.target.value })}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-indigo-500 focus:outline-none"
                placeholder="e.g., Software Engineer Intern"
              />
            </div>
          </div>

          {/* Target WPM Band */}
          <div className="studio-surface-subtle rounded-xl p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--text-primary)]">Optimal Speaking Pace (WPM)</span>
              <span className="font-mono-num text-xs font-semibold text-indigo-500 dark:text-indigo-400">
                {draft.targetWpmMin} – {draft.targetWpmMax} WPM
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-[11px] text-[var(--text-muted)]">Minimum WPM</label>
                <input
                  type="range"
                  min={95}
                  max={140}
                  value={draft.targetWpmMin}
                  onChange={(e) => setDraft({ ...draft, targetWpmMin: Number(e.target.value) })}
                  className="mt-1 w-full accent-indigo-500"
                />
              </div>
              <div>
                <label className="text-[11px] text-[var(--text-muted)]">Maximum WPM</label>
                <input
                  type="range"
                  min={140}
                  max={185}
                  value={draft.targetWpmMax}
                  onChange={(e) => setDraft({ ...draft, targetWpmMax: Number(e.target.value) })}
                  className="mt-1 w-full accent-indigo-500"
                />
              </div>
            </div>
          </div>

          {/* Prep & Interviewer Voice */}
          <div className="studio-surface-subtle space-y-3 rounded-xl p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Volume2 className="h-4 w-4 text-cyan-500" />
                <span className="text-xs font-semibold text-[var(--text-primary)]">AI Voice Interviewer (TTS)</span>
              </div>
              <input
                type="checkbox"
                checked={draft.enableTtsInterviewer}
                onChange={(e) => setDraft({ ...draft, enableTtsInterviewer: e.target.checked })}
                className="h-4 w-4 accent-indigo-500"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-[11px] text-[var(--text-muted)]">Prep Countdown: {draft.prepSeconds}s</label>
                <input
                  type="range"
                  min={0}
                  max={30}
                  step={5}
                  value={draft.prepSeconds}
                  onChange={(e) => setDraft({ ...draft, prepSeconds: Number(e.target.value) })}
                  className="mt-1 w-full accent-indigo-500"
                />
              </div>
              <div>
                <label className="text-[11px] text-[var(--text-muted)]">Voice Speed: {draft.ttsRate.toFixed(1)}×</label>
                <input
                  type="range"
                  min={0.8}
                  max={1.3}
                  step={0.1}
                  value={draft.ttsRate}
                  onChange={(e) => setDraft({ ...draft, ttsRate: Number(e.target.value) })}
                  className="mt-1 w-full accent-indigo-500"
                />
              </div>
            </div>
          </div>

          {/* Optional Gemini API Key */}
          <div className="rounded-xl border border-indigo-500/25 bg-indigo-500/5 p-4">
            <div className="mb-1.5 flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-indigo-500 dark:text-indigo-400" />
              <span className="text-xs font-semibold text-[var(--text-primary)]">
                Optional Gemini API Key (Deep AI Critique)
              </span>
            </div>
            <p className="mb-2.5 text-[11px] leading-relaxed text-[var(--text-secondary)]">
              VocalSense works 100% locally with zero API key needed. Add a Gemini key only if you want LLM-powered
              rewrites and custom follow-up coaching.
            </p>
            <input
              type="password"
              value={draft.geminiApiKey}
              onChange={(e) => setDraft({ ...draft, geminiApiKey: e.target.value })}
              placeholder="AIza... (optional)"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-mono-num text-xs text-[var(--text-primary)] focus:border-indigo-500 focus:outline-none"
            />
            <div className="mt-2 flex items-center gap-1.5 text-[10px] text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Stored strictly in your browser&apos;s localStorage. Never sent to any third-party server.</span>
            </div>
          </div>

          {/* Clear Data */}
          <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-4">
            {!confirmClear ? (
              <button
                onClick={() => setConfirmClear(true)}
                className="flex items-center gap-1.5 text-xs font-medium text-rose-500 hover:text-rose-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Reset Practice History
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-xs text-rose-500">Delete saved sessions?</span>
                <button
                  onClick={() => {
                    onClearHistory();
                    setConfirmClear(false);
                  }}
                  className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-500"
                >
                  Confirm
                </button>
                <button
                  onClick={() => setConfirmClear(false)}
                  className="rounded-lg px-2 py-1 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  Cancel
                </button>
              </div>
            )}

            <div className="flex items-center gap-2">
              <button
                onClick={onClose}
                className="rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-surface-elevated)]"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-indigo-500/30 hover:bg-indigo-500"
              >
                Save Settings
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

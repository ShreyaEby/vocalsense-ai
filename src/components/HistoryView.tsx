import React, { useMemo } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, Eye, Trash2 } from 'lucide-react';
import type { SessionRecord } from '../types/session';
import { downloadTextFile } from '../engine/storage';

interface HistoryViewProps {
  sessions: SessionRecord[];
  demoSessions: SessionRecord[];
  onOpenReport: (session: SessionRecord) => void;
  onDeleteSession: (id: string) => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  sessions,
  demoSessions,
  onOpenReport,
  onDeleteSession,
}) => {
  const realSessions = useMemo(() => sessions.filter((s) => !s.isDemo), [sessions]);

  const chartData = useMemo(() => {
    const source = realSessions.length >= 2 ? [...realSessions].reverse() : [...demoSessions].reverse();
    return source.map((s, idx) => ({
      label: s.isDemo ? (s.id.includes('before') ? 'Sample A' : 'Sample B') : `#${idx + 1}`,
      readiness: s.metrics.readinessScore,
      confidence: s.metrics.vocalConfidenceScore,
      congruence: s.metrics.congruenceScore,
    }));
  }, [realSessions, demoSessions]);

  const handleExportAll = () => {
    downloadTextFile(
      `vocalsense-history-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(realSessions, null, 2),
      'application/json'
    );
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">Progress & Session History</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Monitor how your vocal confidence and verbal–vocal congruence improve across practice takes.
          </p>
        </div>

        {realSessions.length > 0 && (
          <button
            onClick={handleExportAll}
            className="flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export JSON Backup</span>
          </button>
        )}
      </div>

      {/* Progress Line Chart */}
      <div className="studio-card mb-6 rounded-2xl p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
              {realSessions.length >= 2 ? 'Your Growth Curve' : 'Sample Before / After Growth Curve'}
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              {realSessions.length >= 2
                ? `Showing ${realSessions.length} live sessions.`
                : 'Complete 2 live takes to populate your personal trend curve.'}
            </p>
          </div>
          <div className="flex items-center gap-3 text-[11px] font-semibold">
            <span className="text-indigo-500">● Readiness</span>
            <span className="text-emerald-500">● Confidence</span>
            <span className="text-cyan-500">● Congruence</span>
          </div>
        </div>

        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
              <XAxis dataKey="label" tick={{ fill: '#8b9ab0', fontSize: 12 }} />
              <YAxis domain={[30, 100]} tick={{ fill: '#8b9ab0', fontSize: 11 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  border: '1px solid rgba(148,163,184,0.2)',
                  borderRadius: '12px',
                  fontSize: '12px',
                  color: '#fff',
                }}
              />
              <Line type="monotone" dataKey="readiness" name="Readiness" stroke="#6366f1" strokeWidth={2.5} />
              <Line type="monotone" dataKey="confidence" name="Confidence" stroke="#10b981" strokeWidth={2} />
              <Line type="monotone" dataKey="congruence" name="Congruence" stroke="#22d3ee" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Your Saved Sessions */}
      <div className="studio-card mb-6 rounded-2xl p-6">
        <h2 className="mb-4 font-display text-sm font-bold text-[var(--text-primary)]">
          Your Live Sessions ({realSessions.length})
        </h2>

        {realSessions.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border-strong)] p-8 text-center text-sm text-[var(--text-muted)]">
            No live recordings saved yet. Head to <strong>Studio</strong> to record your first take!
          </div>
        ) : (
          <div className="space-y-2.5">
            {realSessions.map((s) => (
              <div
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]/50 p-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-muted)]">
                    <span className="rounded bg-indigo-500/15 px-1.5 py-0.5 font-semibold uppercase text-indigo-500">
                      {s.question.track}
                    </span>
                    <span>{new Date(s.createdAt).toLocaleString()}</span>
                    <span className="font-mono-num">· {s.durationSec}s · {s.metrics.avgWpm} WPM</span>
                  </div>
                  <p className="truncate text-sm font-semibold text-[var(--text-primary)]">{s.question.prompt}</p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2 font-mono-num text-xs font-bold">
                    <span className="rounded-lg bg-indigo-500/15 px-2 py-1 text-indigo-500">
                      R {s.metrics.readinessScore}
                    </span>
                    <span className="rounded-lg bg-emerald-500/15 px-2 py-1 text-emerald-500">
                      VC {s.metrics.vocalConfidenceScore}
                    </span>
                    <span className="rounded-lg bg-cyan-500/15 px-2 py-1 text-cyan-500">
                      CG {s.metrics.congruenceScore}
                    </span>
                  </div>

                  <button
                    onClick={() => onOpenReport(s)}
                    className="flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>Report</span>
                  </button>

                  <button
                    onClick={() => onDeleteSession(s.id)}
                    title="Delete session"
                    className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-500"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Reference Demo Sessions */}
      <div className="studio-card rounded-2xl p-6">
        <h2 className="mb-3 font-display text-sm font-bold text-[var(--text-primary)]">
          Reference Sample Reports (Before & After Comparison)
        </h2>
        <div className="grid gap-3 md:grid-cols-2">
          {demoSessions.map((demo) => (
            <button
              key={demo.id}
              onClick={() => onOpenReport(demo)}
              className="flex items-center justify-between gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-4 text-left transition hover:border-indigo-500/50"
            >
              <div>
                <div className="text-sm font-bold text-[var(--text-primary)]">{demo.demoLabel}</div>
                <div className="mt-0.5 text-xs text-[var(--text-muted)]">
                  {demo.alerts.length} incongruence flags · {demo.metrics.totalFillers} fillers · {demo.metrics.avgWpm} WPM
                </div>
              </div>
              <span
                className={`font-mono-num rounded-xl px-3 py-1.5 text-sm font-extrabold ${
                  demo.metrics.readinessScore >= 80
                    ? 'bg-emerald-500/15 text-emerald-500'
                    : 'bg-rose-500/15 text-rose-500'
                }`}
              >
                {demo.metrics.readinessScore}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

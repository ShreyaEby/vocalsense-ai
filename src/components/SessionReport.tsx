import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Download,
  Dumbbell,
  Loader2,
  Printer,
  RotateCcw,
  Sparkles,
  Volume2,
  XCircle,
} from 'lucide-react';
import type { AiCritiqueResult, AppSettings, SessionRecord } from '../types/session';
import { COACHING_DRILLS } from '../data/drills';
import { generateAiCritique } from '../engine/aiCoach';
import { buildMarkdownReport, downloadTextFile } from '../engine/storage';

interface SessionReportProps {
  session: SessionRecord;
  audioUrl: string | null;
  settings: AppSettings;
  onBack: () => void;
  onRetryQuestion: (session: SessionRecord) => void;
  onUpdateCritique: (sessionId: string, critique: AiCritiqueResult) => void;
  onOpenDrills: () => void;
}

function scoreColor(score: number): string {
  if (score >= 82) return 'text-emerald-500';
  if (score >= 65) return 'text-amber-500';
  return 'text-rose-500';
}

function scoreBadgeBg(score: number): string {
  if (score >= 82) return 'bg-emerald-500/12 border-emerald-500/30';
  if (score >= 65) return 'bg-amber-500/12 border-amber-500/30';
  return 'bg-rose-500/12 border-rose-500/30';
}

function fmtSec(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const SessionReport: React.FC<SessionReportProps> = ({
  session,
  audioUrl,
  settings,
  onBack,
  onRetryQuestion,
  onUpdateCritique,
  onOpenDrills,
}) => {
  const [transcriptFilter, setTranscriptFilter] = useState<'all' | 'flagged' | 'fillers' | 'strong'>('all');
  const [loadingAi, setLoadingAi] = useState(false);

  const { metrics, timeline, alerts, segments, question, aiCritique } = session;

  const radarData = useMemo(
    () => [
      { metric: 'Pace', value: metrics.confidenceBreakdown.paceScore },
      { metric: 'Filler Control', value: metrics.confidenceBreakdown.fillerScore },
      { metric: 'Pitch Variety', value: metrics.confidenceBreakdown.pitchExpressiveness },
      { metric: 'Energy', value: metrics.confidenceBreakdown.energyStability },
      { metric: 'Pauses', value: metrics.confidenceBreakdown.pauseControl },
      { metric: 'Congruence', value: metrics.congruenceScore },
    ],
    [metrics]
  );

  const filteredSegments = useMemo(() => {
    if (transcriptFilter === 'flagged') return segments.filter((s) => s.incongruenceIds.length > 0);
    if (transcriptFilter === 'fillers') return segments.filter((s) => s.fillers.length > 0 || s.hedges.length > 0);
    if (transcriptFilter === 'strong') return segments.filter((s) => s.hasMetric || s.strongWords.length > 0);
    return segments;
  }, [segments, transcriptFilter]);

  const recommendedDrills = useMemo(() => {
    const alertTypes = new Set(alerts.map((a) => a.type));
    const matched = COACHING_DRILLS.filter(
      (d) => d.mappedAlertTypes && d.mappedAlertTypes.some((t) => alertTypes.has(t))
    );
    return matched.length > 0 ? matched.slice(0, 3) : COACHING_DRILLS.slice(0, 2);
  }, [alerts]);

  const handleUpgradeCritique = async () => {
    setLoadingAi(true);
    try {
      const next = await generateAiCritique(
        settings.geminiApiKey,
        question,
        metrics,
        alerts,
        session.fullTranscript
      );
      onUpdateCritique(session.id, next);
    } finally {
      setLoadingAi(false);
    }
  };

  const handleExportMarkdown = () => {
    const md = buildMarkdownReport(session);
    downloadTextFile(`vocalsense-report-${session.id}.md`, md, 'text/markdown');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Top Action Bar */}
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleExportMarkdown}
            className="flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export MD</span>
          </button>
          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)]"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Print / PDF</span>
          </button>
          <button
            onClick={() => onRetryQuestion(session)}
            className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm shadow-indigo-500/25 hover:bg-indigo-500"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Re-attempt Prompt</span>
          </button>
        </div>
      </div>

      {/* Report Header Card */}
      <div className="studio-card print-break-inside-avoid mb-6 rounded-3xl p-6 sm:p-8">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          {session.isDemo && (
            <span className="rounded-full bg-cyan-500/15 px-2.5 py-0.5 text-[11px] font-bold text-cyan-600 dark:text-cyan-300">
              {session.demoLabel || 'Sample Report'}
            </span>
          )}
          <span className="rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-[11px] font-semibold uppercase text-indigo-600 dark:text-indigo-300">
            {question.track}
          </span>
          <span className="text-xs text-[var(--text-muted)]">
            {new Date(session.createdAt).toLocaleString()} · Duration {fmtSec(session.durationSec)} ·{' '}
            {metrics.totalWords} words
          </span>
        </div>

        <h1 className="font-display text-xl font-bold leading-snug text-[var(--text-primary)] sm:text-2xl">
          &ldquo;{question.prompt}&rdquo;
        </h1>

        {audioUrl && (
          <div className="no-print mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-4 py-2.5">
            <Volume2 className="h-4 w-4 text-indigo-500" />
            <span className="text-xs font-semibold text-[var(--text-secondary)]">Your Recorded Take</span>
            <audio controls src={audioUrl} className="h-8 flex-1 min-w-[200px]" />
          </div>
        )}

        {/* 4 Headline Composite Scores */}
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: 'Overall Readiness', value: metrics.readinessScore, sub: 'Composite interview score' },
            { label: 'Vocal Confidence', value: metrics.vocalConfidenceScore, sub: `${metrics.avgWpm} WPM · ${metrics.fillerRatePerMin} fillers/m` },
            { label: 'Verbal–Vocal Congruence', value: metrics.congruenceScore, sub: `${alerts.length} incongruence alert${alerts.length === 1 ? '' : 's'}` },
            { label: 'Clarity & Structure', value: metrics.clarityScore, sub: `STAR coverage ${metrics.starCoverage.score}%` },
          ].map((card) => (
            <div key={card.label} className={`rounded-2xl border p-4 ${scoreBadgeBg(card.value)}`}>
              <div className="text-xs font-semibold text-[var(--text-secondary)]">{card.label}</div>
              <div className={`mt-1 font-mono-num text-3xl font-extrabold ${scoreColor(card.value)}`}>
                {card.value}
                <span className="text-sm font-semibold opacity-70">/100</span>
              </div>
              <div className="mt-1 text-[11px] text-[var(--text-muted)]">{card.sub}</div>
            </div>
          ))}
        </div>

        {/* Key Numeric Telemetry Pills */}
        <div className="mt-5 flex flex-wrap gap-2 text-xs">
          {[
            `Avg Pitch: ${metrics.avgPitchHz || '—'} Hz`,
            `Pitch Range: ${metrics.pitchRangeHz} Hz`,
            `Avg Energy: ${metrics.avgEnergyDb} dB`,
            `Uptalk Flags: ${metrics.uptalkCount}`,
            `Trailing Off: ${metrics.trailingOffCount}`,
            `Thoughtful Pauses: ${metrics.thoughtfulPausesCount}`,
            `Long Silences: ${metrics.longPausesCount}`,
            `Hedges: ${metrics.totalHedges}`,
            `Talk Ratio: ${Math.round(metrics.talkRatio * 100)}%`,
          ].map((pill) => (
            <span
              key={pill}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-2.5 py-1 font-mono-num text-[11px] text-[var(--text-secondary)]"
            >
              {pill}
            </span>
          ))}
        </div>
      </div>

      {/* Charts Row 1: Timeline + Radar */}
      <div className="mb-6 grid gap-6 lg:grid-cols-12">
        <div className="studio-card print-break-inside-avoid rounded-2xl p-5 lg:col-span-8">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
                Confidence & Congruence Timeline
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Dips mark real-time verbal–vocal mismatches, fillers, or hesitation spikes.
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-semibold">
              <span className="flex items-center gap-1 text-emerald-500">
                <span className="h-2 w-2 rounded-full bg-emerald-500" /> Confidence
              </span>
              <span className="flex items-center gap-1 text-cyan-500">
                <span className="h-2 w-2 rounded-full bg-cyan-500" /> Congruence
              </span>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timeline}>
                <defs>
                  <linearGradient id="confGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="congGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#22d3ee" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
                <XAxis
                  dataKey="timeSec"
                  tickFormatter={(v) => fmtSec(Number(v))}
                  tick={{ fill: '#8b9ab0', fontSize: 11 }}
                />
                <YAxis domain={[20, 100]} tick={{ fill: '#8b9ab0', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: '1px solid rgba(148,163,184,0.2)',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: '#f8fafc',
                  }}
                  labelFormatter={(v) => `Time ${fmtSec(Number(v))}`}
                />
                <Area
                  type="monotone"
                  dataKey="confidence"
                  name="Confidence"
                  stroke="#10b981"
                  strokeWidth={2.2}
                  fill="url(#confGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="congruence"
                  name="Congruence"
                  stroke="#22d3ee"
                  strokeWidth={2.2}
                  fill="url(#congGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="studio-card print-break-inside-avoid rounded-2xl p-5 lg:col-span-4">
          <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">Vocal Skill Profile</h2>
          <p className="mb-2 text-xs text-[var(--text-muted)]">Six dimensions of interview delivery.</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="rgba(148,163,184,0.22)" />
                <PolarAngleAxis dataKey="metric" tick={{ fill: '#8b9ab0', fontSize: 11 }} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                <Radar
                  dataKey="value"
                  stroke="#6366f1"
                  strokeWidth={2}
                  fill="#6366f1"
                  fillOpacity={0.32}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: '1px solid rgba(148,163,184,0.2)',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: '#f8fafc',
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2: Pitch/Energy + Pace Zone + Filler Breakdown */}
      <div className="mb-6 grid gap-6 lg:grid-cols-3">
        <div className="studio-card print-break-inside-avoid rounded-2xl p-5">
          <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">Pitch Contour (Hz)</h3>
          <p className="mb-3 text-xs text-[var(--text-muted)]">Healthy pitch variation keeps listeners engaged.</p>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={timeline.filter((t) => t.pitchHz > 0)}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" />
                <XAxis dataKey="timeSec" tickFormatter={(v) => `${v}s`} tick={{ fill: '#8b9ab0', fontSize: 10 }} />
                <YAxis domain={['dataMin - 15', 'dataMax + 15']} tick={{ fill: '#8b9ab0', fontSize: 10 }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', border: 'none', borderRadius: '10px', fontSize: '11px', color: '#fff' }}
                />
                <Line type="monotone" dataKey="pitchHz" name="Pitch (Hz)" stroke="#818cf8" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="studio-card print-break-inside-avoid rounded-2xl p-5">
          <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">Speaking Pace (WPM)</h3>
          <p className="mb-3 text-xs text-[var(--text-muted)]">
            Shaded band = target {settings.targetWpmMin}–{settings.targetWpmMax} WPM.
          </p>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timeline.filter((t) => t.wpm > 0)}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" />
                <ReferenceArea
                  y1={settings.targetWpmMin}
                  y2={settings.targetWpmMax}
                  fill="#10b981"
                  fillOpacity={0.12}
                />
                <XAxis dataKey="timeSec" tickFormatter={(v) => `${v}s`} tick={{ fill: '#8b9ab0', fontSize: 10 }} />
                <YAxis domain={[80, 220]} tick={{ fill: '#8b9ab0', fontSize: 10 }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', border: 'none', borderRadius: '10px', fontSize: '11px', color: '#fff' }}
                />
                <Area type="monotone" dataKey="wpm" name="WPM" stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.18} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="studio-card print-break-inside-avoid rounded-2xl p-5">
          <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">Filler Word Breakdown</h3>
          <p className="mb-3 text-xs text-[var(--text-muted)]">
            {metrics.totalFillers === 0
              ? 'Zero filler words detected—crisp delivery!'
              : `${metrics.totalFillers} total (${metrics.fillerRatePerMin}/min)`}
          </p>
          {metrics.fillerBreakdown.length === 0 ? (
            <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-emerald-500/30 bg-emerald-500/5 text-xs font-semibold text-emerald-500">
              Clean Take — No Fillers Detected
            </div>
          ) : (
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={metrics.fillerBreakdown.slice(0, 6)}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.14)" />
                  <XAxis dataKey="word" tick={{ fill: '#8b9ab0', fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fill: '#8b9ab0', fontSize: 10 }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', border: 'none', borderRadius: '10px', fontSize: '11px', color: '#fff' }}
                  />
                  <Bar dataKey="count" name="Count" fill="#f43f5e" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Congruence Sub-Score Bars + STAR Coverage */}
      <div className="mb-6 grid gap-6 lg:grid-cols-12">
        <div className="studio-card print-break-inside-avoid rounded-2xl p-5 lg:col-span-7">
          <h2 className="mb-1 font-display text-sm font-bold text-[var(--text-primary)]">
            Incongruence Dimension Breakdown
          </h2>
          <p className="mb-4 text-xs text-[var(--text-muted)]">
            Measures how consistently your voice supports what your words claim.
          </p>
          <div className="space-y-3.5">
            {[
              { label: 'Energy–Sentiment Match', value: metrics.congruenceBreakdown.energySentimentMatch, desc: 'Vocal energy & variety during positive/proud claims' },
              { label: 'Certainty–Prosody Match', value: metrics.congruenceBreakdown.certaintyProsodyMatch, desc: 'Absence of hedging or filler spikes near strong verbs' },
              { label: 'Assertive Intonation (Low Uptalk)', value: metrics.congruenceBreakdown.assertiveIntonation, desc: 'Downward pitch cadence on declarative statements' },
              { label: 'Pace–Complexity Match', value: metrics.congruenceBreakdown.paceComplexityMatch, desc: 'Controlled pacing around metrics and technical impact' },
            ].map((item) => (
              <div key={item.label}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-semibold text-[var(--text-primary)]">{item.label}</span>
                    <span className="ml-2 hidden text-[11px] text-[var(--text-muted)] sm:inline">{item.desc}</span>
                  </div>
                  <span className={`font-mono-num font-bold ${scoreColor(item.value)}`}>{item.value}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-surface-elevated)]">
                  <div
                    className={`h-full rounded-full transition-all ${
                      item.value >= 82 ? 'bg-emerald-500' : item.value >= 65 ? 'bg-amber-500' : 'bg-rose-500'
                    }`}
                    style={{ width: `${item.value}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="studio-card print-break-inside-avoid rounded-2xl p-5 lg:col-span-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">STAR Structure & Ownership</h2>
            <span className="font-mono-num rounded-lg bg-indigo-500/15 px-2 py-0.5 text-xs font-bold text-indigo-500">
              {metrics.starCoverage.score}%
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {[
              { label: 'Situation', ok: metrics.starCoverage.situation },
              { label: 'Task / Goal', ok: metrics.starCoverage.task },
              { label: 'Action', ok: metrics.starCoverage.action },
              { label: 'Result', ok: metrics.starCoverage.result },
            ].map((s) => (
              <div
                key={s.label}
                className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold ${
                  s.ok
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] text-[var(--text-muted)]'
                }`}
              >
                {s.ok ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                <span>{s.label}</span>
              </div>
            ))}
          </div>

          <div className="mt-4 space-y-2 border-t border-[var(--border-subtle)] pt-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[var(--text-secondary)]">Quantified Metrics Detected</span>
              <span className={`font-semibold ${metrics.starCoverage.hasQuantifiedMetrics ? 'text-emerald-500' : 'text-amber-500'}`}>
                {metrics.starCoverage.hasQuantifiedMetrics ? 'Yes' : 'Missing'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[var(--text-secondary)]">Personal Ownership (&ldquo;I&rdquo; vs &ldquo;we&rdquo;)</span>
              <span className="font-mono-num font-bold text-[var(--text-primary)]">
                {Math.round(metrics.starCoverage.ownershipRatio * 100)}% &ldquo;I&rdquo;
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Incongruence Alerts Deep Dive */}
      <div className="studio-card print-break-inside-avoid mb-6 rounded-2xl p-6">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-rose-500" />
            <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
              Detected Incongruence Moments ({alerts.length})
            </h2>
          </div>
        </div>

        {alerts.length === 0 ? (
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/8 p-5 text-sm text-emerald-600 dark:text-emerald-400">
            Excellent alignment! No major verbal–vocal incongruence moments were flagged in this session.
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {alerts.map((a) => (
              <div
                key={a.id}
                className={`rounded-2xl border p-4 ${
                  a.severity === 'high'
                    ? 'border-rose-500/35 bg-rose-500/8'
                    : a.severity === 'medium'
                      ? 'border-amber-500/35 bg-amber-500/8'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]'
                }`}
              >
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[var(--text-primary)]">{a.title}</span>
                  <div className="flex items-center gap-1.5">
                    <span className="rounded bg-black/15 px-1.5 py-0.5 font-mono-num text-[10px] font-semibold text-[var(--text-secondary)]">
                      {fmtSec(a.timestampSec)}
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                        a.severity === 'high'
                          ? 'bg-rose-500/20 text-rose-600 dark:text-rose-300'
                          : 'bg-amber-500/20 text-amber-600 dark:text-amber-300'
                      }`}
                    >
                      {a.severity}
                    </span>
                  </div>
                </div>
                <blockquote className="mb-2 border-l-2 border-current/30 pl-2.5 text-xs italic text-[var(--text-secondary)]">
                  &ldquo;{a.quote}&rdquo;
                </blockquote>
                <div className="mb-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[11px]">
                  <span className="font-semibold text-[var(--text-primary)]">Signal: {a.verbalSignal}</span>
                  <span className="font-mono-num text-indigo-500 dark:text-indigo-300">{a.vocalEvidence}</span>
                </div>
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  <strong className="text-[var(--text-primary)]">Fix:</strong> {a.coachingTip}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* AI Coaching Feedback */}
      {aiCritique && (
        <div className="studio-card print-break-inside-avoid mb-6 rounded-2xl p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-indigo-500" />
              <div>
                <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                  {aiCritique.headline}
                </h2>
                <span className="text-[11px] font-medium text-[var(--text-muted)]">
                  Source: {aiCritique.source === 'gemini' ? 'Gemini AI Deep Review' : 'Local VocalSense Coaching Engine'}
                </span>
              </div>
            </div>

            {settings.geminiApiKey && (
              <button
                onClick={handleUpgradeCritique}
                disabled={loadingAi}
                className="no-print flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 px-3.5 py-2 text-xs font-bold text-white hover:opacity-95 disabled:opacity-60"
              >
                {loadingAi ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                <span>{aiCritique.source === 'gemini' ? 'Regenerate with Gemini' : 'Upgrade with Gemini AI'}</span>
              </button>
            )}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/6 p-4">
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-emerald-600 dark:text-emerald-400">
                What Worked Well
              </h3>
              <ul className="space-y-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                {aiCritique.strengths.map((s, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-amber-500/25 bg-amber-500/6 p-4">
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-amber-600 dark:text-amber-400">
                Highest-Impact Fixes
              </h3>
              <ul className="space-y-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                {aiCritique.priorityFixes.map((f, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-indigo-500/25 bg-indigo-500/6 p-4">
            <h3 className="mb-1 text-xs font-bold uppercase tracking-wide text-indigo-600 dark:text-indigo-300">
              Cleaner, Stronger Rewrite
            </h3>
            <p className="text-sm leading-relaxed text-[var(--text-primary)]">{aiCritique.rewrittenAnswer}</p>
          </div>

          <div className="mt-3 rounded-xl border border-cyan-500/25 bg-cyan-500/6 p-3.5 text-xs">
            <strong className="text-cyan-600 dark:text-cyan-300">Expected Follow-Up Question: </strong>
            <span className="text-[var(--text-primary)]">{aiCritique.followUpQuestion}</span>
          </div>
        </div>
      )}

      {/* Annotated Transcript & Recommended Drills */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="studio-card print-break-inside-avoid rounded-2xl p-5 lg:col-span-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">Annotated Transcript</h2>
            <div className="no-print flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'all', label: `All (${segments.length})` },
                  { id: 'flagged', label: 'Flagged' },
                  { id: 'fillers', label: 'Fillers/Hedges' },
                  { id: 'strong', label: 'Strong/Metrics' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setTranscriptFilter(tab.id)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                    transcriptFilter === tab.id
                      ? 'bg-indigo-600 text-white'
                      : 'bg-[var(--bg-surface-elevated)] text-[var(--text-secondary)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            {filteredSegments.length === 0 ? (
              <p className="py-6 text-center text-xs text-[var(--text-muted)]">No segments match this filter.</p>
            ) : (
              filteredSegments.map((seg) => (
                <div
                  key={seg.id}
                  className={`rounded-xl border p-3.5 text-sm ${
                    seg.incongruenceIds.length > 0
                      ? 'border-rose-500/35 bg-rose-500/6'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]/45'
                  }`}
                >
                  <div className="mb-1 flex flex-wrap items-center gap-2 text-[10px] font-mono-num text-[var(--text-muted)]">
                    <span>[{fmtSec(seg.startSec)}–{fmtSec(seg.endSec)}]</span>
                    <span>{seg.snapshot.speakingRateWpm} WPM</span>
                    {seg.snapshot.pitchHz > 0 && <span>{seg.snapshot.pitchHz} Hz (σ {seg.snapshot.pitchStdHz})</span>}
                    <span>{seg.snapshot.energyDb} dB</span>
                    {seg.starTags.map((t) => (
                      <span key={t} className="rounded bg-indigo-500/20 px-1.5 font-sans font-bold text-indigo-500">
                        {t}
                      </span>
                    ))}
                  </div>
                  <p className="leading-relaxed text-[var(--text-primary)]">{seg.text}</p>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="studio-card print-break-inside-avoid rounded-2xl p-5 lg:col-span-4">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Dumbbell className="h-4 w-4 text-indigo-500" />
              <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">Recommended Drills</h2>
            </div>
            <button onClick={onOpenDrills} className="no-print text-[11px] font-semibold text-indigo-500 hover:underline">
              View All
            </button>
          </div>
          <div className="space-y-2.5">
            {recommendedDrills.map((d) => (
              <div
                key={d.id}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[var(--text-primary)]">{d.title}</span>
                  <span className="font-mono-num text-[10px] text-[var(--text-muted)]">{d.durationSec}s</span>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-[var(--text-secondary)]">{d.summary}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

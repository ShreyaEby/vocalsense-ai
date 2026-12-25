import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Lightbulb,
  Mic,
  Pause,
  Play,
  Send,
  Square,
  Volume2,
  Waves,
} from 'lucide-react';
import type { AppSettings, Question, SessionRecord } from '../types/session';
import { useLiveSession } from '../hooks/useLiveSession';
import { LiveOscilloscope } from './LiveOscilloscope';

interface SessionStudioProps {
  question: Question;
  settings: AppSettings;
  onExit: () => void;
  onComplete: (record: SessionRecord, audioUrl: string | null) => void;
}

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function ScoreRing({ label, value, color }: { label: string; value: number; color: string }) {
  const r = 34;
  const circ = 2 * Math.PI * r;
  const offset = circ - (Math.max(0, Math.min(100, value)) / 100) * circ;
  return (
    <div className="flex flex-col items-center">
      <div className="relative h-20 w-20">
        <svg className="h-20 w-20 -rotate-90" viewBox="0 0 80 80">
          <circle
            cx="40"
            cy="40"
            r={r}
            fill="none"
            stroke="currentColor"
            strokeWidth="6"
            className="text-slate-200 dark:text-slate-800"
          />
          <circle
            cx="40"
            cy="40"
            r={r}
            fill="none"
            stroke={color}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={offset}
            className="transition-all duration-500"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center font-mono-num text-xl font-bold text-[var(--text-primary)]">
          {value}
        </div>
      </div>
      <span className="mt-1.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
        {label}
      </span>
    </div>
  );
}

export const SessionStudio: React.FC<SessionStudioProps> = ({
  question,
  settings,
  onExit,
  onComplete,
}) => {
  const live = useLiveSession(question, settings);
  const [manualInput, setManualInput] = useState('');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);
  const hasAutoStartedRef = useRef(false);

  // Auto-start session & speak prompt when entering Studio
  useEffect(() => {
    if (hasAutoStartedRef.current) return;
    hasAutoStartedRef.current = true;
    if (settings.enableTtsInterviewer && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(question.prompt);
      u.rate = settings.ttsRate;
      window.speechSynthesis.speak(u);
    }
    live.startSession(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (videoRef.current && live.videoStream) {
      videoRef.current.srcObject = live.videoStream;
    }
  }, [live.videoStream]);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [live.segments.length, live.interimText]);

  const speakPrompt = () => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(question.prompt);
    u.rate = settings.ttsRate;
    window.speechSynthesis.speak(u);
  };

  const handleFinish = async () => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    const { record, audioUrl } = await live.stopAndFinalize();
    onComplete(record, audioUrl);
  };

  const handleCancel = () => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    live.cancelSession();
    onExit();
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualInput.trim()) return;
    live.addManualPhrase(manualInput);
    setManualInput('');
  };

  const progressPct = Math.min(100, Math.round((live.elapsedSec / Math.max(30, question.targetSeconds)) * 100));
  const confColor =
    live.telemetry.confidence >= 80 ? '#10b981' : live.telemetry.confidence >= 60 ? '#f59e0b' : '#f43f5e';
  const congColor =
    live.telemetry.congruence >= 80 ? '#22d3ee' : live.telemetry.congruence >= 60 ? '#f59e0b' : '#f43f5e';

  const paceInBand =
    live.telemetry.currentWpm === 0 ||
    (live.telemetry.currentWpm >= settings.targetWpmMin && live.telemetry.currentWpm <= settings.targetWpmMax);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Top Studio Bar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={handleCancel}
          className="flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Exit Studio</span>
        </button>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                live.phase === 'recording'
                  ? 'animate-pulse bg-rose-500'
                  : live.phase === 'paused'
                    ? 'bg-amber-400'
                    : 'bg-indigo-500'
              }`}
            />
            <span className="font-mono-num text-sm font-bold text-[var(--text-primary)]">
              {formatClock(live.elapsedSec)}
            </span>
            <span className="text-[11px] font-mono-num text-[var(--text-muted)]">
              / {formatClock(question.targetSeconds)}
            </span>
          </div>

          {live.phase === 'recording' || live.phase === 'paused' ? (
            <>
              <button
                onClick={live.togglePause}
                className="flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] transition hover:bg-[var(--bg-surface-elevated)]"
              >
                {live.phase === 'recording' ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                <span>{live.phase === 'recording' ? 'Pause' : 'Resume'}</span>
              </button>

              <button
                onClick={handleFinish}
                className="flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-rose-500/25 transition hover:bg-rose-500"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
                <span>Finish & Analyze</span>
              </button>
            </>
          ) : live.phase === 'idle' ? (
            <button
              onClick={() => live.startSession(true)}
              className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-500"
            >
              <Mic className="h-4 w-4" />
              <span>Retry Mic Access</span>
            </button>
          ) : null}
        </div>
      </div>

      {/* Prep Countdown Overlay Banner */}
      {live.phase === 'prep' && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-indigo-500/40 bg-indigo-500/10 p-5">
          <div className="flex items-center gap-4">
            <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-600 font-mono-num text-2xl font-extrabold text-white shadow-lg shadow-indigo-500/30">
              <span className="animate-pulse-ring absolute inset-0 rounded-2xl border-2 border-indigo-400" />
              {live.prepRemaining}
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                Take a breath — organize your opening
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Recording starts automatically when the countdown ends. Frame Situation → Action → Metric.
              </p>
            </div>
          </div>
          <button
            onClick={live.skipPrepNow}
            className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-500"
          >
            Start Now
          </button>
        </div>
      )}

      {live.error && (
        <div className="mb-5 flex items-center gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-500 dark:text-rose-300">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{live.error}</span>
        </div>
      )}

      {/* Main Studio Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Interviewer Prompt, Oscilloscope & Transcript */}
        <div className="space-y-5 lg:col-span-8">
          {/* Prompt Card */}
          <div className="studio-card relative overflow-hidden rounded-2xl p-5">
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-indigo-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-indigo-500 dark:text-indigo-300">
                  AI Interviewer
                </span>
                <span className="text-xs text-[var(--text-muted)]">{question.focusTag}</span>
              </div>
              <button
                onClick={speakPrompt}
                className="flex items-center gap-1 rounded-lg bg-[var(--bg-surface-elevated)] px-2.5 py-1 text-[11px] font-semibold text-cyan-600 hover:bg-[var(--bg-surface-hover)] dark:text-cyan-400"
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>Replay</span>
              </button>
            </div>
            <p className="font-display text-lg font-bold leading-snug text-[var(--text-primary)] sm:text-xl">
              &ldquo;{question.prompt}&rdquo;
            </p>
            {/* Target time progress strip */}
            <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface-elevated)]">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  progressPct > 95 ? 'bg-amber-500' : 'bg-gradient-to-r from-indigo-500 to-cyan-400'
                }`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* Dynamic AI Follow-Up Probe */}
          {live.followUpProbe && (
            <div className="flex items-start gap-3 rounded-2xl border border-cyan-500/35 bg-cyan-500/10 p-4">
              <Lightbulb className="mt-0.5 h-4.5 w-4.5 shrink-0 text-cyan-500 dark:text-cyan-400" />
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wide text-cyan-600 dark:text-cyan-300">
                  Live Interviewer Probe
                </div>
                <p className="mt-0.5 text-sm font-medium text-[var(--text-primary)]">{live.followUpProbe}</p>
              </div>
            </div>
          )}

          {/* Oscilloscope + Optional Webcam */}
          <div className={`grid gap-4 ${live.videoStream ? 'sm:grid-cols-12' : ''}`}>
            <div className={live.videoStream ? 'sm:col-span-8' : ''}>
              <LiveOscilloscope
                getWaveformBuffer={live.getWaveformBuffer}
                isActive={live.phase === 'recording'}
                isVoiced={live.telemetry.isVoiced}
                energyDb={live.telemetry.energyDb}
                pitchHz={live.telemetry.pitchHz}
                congruenceScore={live.telemetry.congruence}
              />
            </div>
            {live.videoStream && (
              <div className="relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-black sm:col-span-4">
                <video
                  ref={videoRef}
                  autoPlay
                  muted
                  playsInline
                  className="h-full w-full -scale-x-100 object-cover"
                />
                <span className="absolute bottom-2 left-2 rounded-md bg-black/60 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur">
                  Eye-Level Check
                </span>
              </div>
            )}
          </div>

          {/* Live Transcript Panel */}
          <div className="studio-card rounded-2xl p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Waves className="h-4 w-4 text-indigo-500" />
                <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                  Live Annotated Transcript
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[10px] font-semibold">
                <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-amber-600 dark:text-amber-400">
                  Filler/Hedge
                </span>
                <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-emerald-600 dark:text-emerald-400">
                  Strong/Metric
                </span>
                <span className="rounded bg-rose-500/15 px-1.5 py-0.5 text-rose-600 dark:text-rose-400">
                  Incongruence
                </span>
              </div>
            </div>

            <div className="min-h-[160px] max-h-[260px] space-y-2.5 overflow-y-auto pr-1 text-sm leading-relaxed">
              {live.segments.length === 0 && !live.interimText && (
                <p className="py-8 text-center text-xs text-[var(--text-muted)]">
                  {live.phase === 'recording'
                    ? 'Start speaking aloud—your words and vocal congruence flags will appear live here...'
                    : 'Waiting for microphone session to begin...'}
                </p>
              )}

              {live.segments.map((seg) => {
                const flagged = seg.incongruenceIds.length > 0;
                return (
                  <div
                    key={seg.id}
                    className={`rounded-xl border px-3 py-2 ${
                      flagged
                        ? 'border-rose-500/40 bg-rose-500/8'
                        : seg.hasMetric || seg.strongWords.length > 0
                          ? 'border-emerald-500/30 bg-emerald-500/5'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]/50'
                    }`}
                  >
                    <div className="mb-1 flex flex-wrap items-center gap-2 text-[10px] font-mono-num text-[var(--text-muted)]">
                      <span>[{formatClock(seg.startSec)}]</span>
                      <span>{seg.snapshot.speakingRateWpm} WPM</span>
                      {seg.snapshot.pitchHz > 0 && <span>{seg.snapshot.pitchHz} Hz</span>}
                      {seg.fillers.length > 0 && (
                        <span className="rounded bg-amber-500/20 px-1.5 text-amber-600 dark:text-amber-300">
                          {seg.fillers.length} filler{seg.fillers.length > 1 ? 's' : ''}
                        </span>
                      )}
                      {flagged && (
                        <span className="rounded bg-rose-500/20 px-1.5 font-sans font-bold text-rose-600 dark:text-rose-300">
                          Incongruence Flag
                        </span>
                      )}
                    </div>
                    <p className="text-[var(--text-primary)]">{seg.text}</p>
                  </div>
                );
              })}

              {live.interimText && (
                <p className="rounded-xl border border-dashed border-indigo-500/35 px-3 py-2 text-[var(--text-secondary)] italic">
                  {live.interimText}
                </p>
              )}
              <div ref={transcriptEndRef} />
            </div>

            {/* Manual Phrase Fallback / Tester */}
            <form onSubmit={handleManualSubmit} className="mt-4 flex gap-2 border-t border-[var(--border-subtle)] pt-3">
              <input
                type="text"
                value={manualInput}
                onChange={(e) => setManualInput(e.target.value)}
                placeholder={
                  live.speechSupported
                    ? 'Optional: type a phrase to test congruence if mic transcription misses it...'
                    : 'Web Speech API unavailable in this browser—type phrases here to analyze with live mic audio...'
                }
                className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="submit"
                className="flex items-center gap-1 rounded-xl bg-[var(--bg-surface-elevated)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Log</span>
              </button>
            </form>
          </div>
        </div>

        {/* Right: Live Telemetry Gauges & Incongruence Alert Stream */}
        <div className="space-y-5 lg:col-span-4">
          {/* Dual Score Rings */}
          <div className="studio-card rounded-2xl p-5">
            <h3 className="mb-4 text-center font-display text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Live Vocal Telemetry
            </h3>
            <div className="flex items-center justify-around">
              <ScoreRing label="Confidence" value={live.telemetry.confidence} color={confColor} />
              <ScoreRing label="Congruence" value={live.telemetry.congruence} color={congColor} />
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2.5">
              <div className="rounded-xl bg-[var(--bg-surface-elevated)] p-2.5 text-center">
                <div className="text-[10px] font-semibold uppercase text-[var(--text-muted)]">Pace</div>
                <div
                  className={`font-mono-num text-lg font-bold ${
                    paceInBand ? 'text-emerald-500' : 'text-amber-500'
                  }`}
                >
                  {live.telemetry.currentWpm || '—'}
                </div>
                <div className="text-[10px] text-[var(--text-muted)]">WPM</div>
              </div>

              <div className="rounded-xl bg-[var(--bg-surface-elevated)] p-2.5 text-center">
                <div className="text-[10px] font-semibold uppercase text-[var(--text-muted)]">Fillers</div>
                <div
                  className={`font-mono-num text-lg font-bold ${
                    live.telemetry.fillers === 0
                      ? 'text-emerald-500'
                      : live.telemetry.fillers <= 3
                        ? 'text-amber-500'
                        : 'text-rose-500'
                  }`}
                >
                  {live.telemetry.fillers}
                </div>
                <div className="text-[10px] text-[var(--text-muted)]">{live.telemetry.hedges} hedges</div>
              </div>

              <div className="rounded-xl bg-[var(--bg-surface-elevated)] p-2.5 text-center">
                <div className="text-[10px] font-semibold uppercase text-[var(--text-muted)]">Good Pauses</div>
                <div className="font-mono-num text-lg font-bold text-cyan-500">
                  {live.telemetry.thoughtfulPauses}
                </div>
                <div className="text-[10px] text-[var(--text-muted)]">0.6–1.9s</div>
              </div>

              <div className="rounded-xl bg-[var(--bg-surface-elevated)] p-2.5 text-center">
                <div className="text-[10px] font-semibold uppercase text-[var(--text-muted)]">Long Silences</div>
                <div
                  className={`font-mono-num text-lg font-bold ${
                    live.telemetry.longPauses === 0 ? 'text-emerald-500' : 'text-rose-500'
                  }`}
                >
                  {live.telemetry.longPauses}
                </div>
                <div className="text-[10px] text-[var(--text-muted)]">&gt;2.2s</div>
              </div>
            </div>
          </div>

          {/* Real-Time Incongruence Alert Stream */}
          <div className="studio-card rounded-2xl p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <AlertTriangle className="h-4 w-4 text-rose-500" />
                <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                  Incongruence Alerts
                </h3>
              </div>
              <span className="rounded-full bg-rose-500/15 px-2 py-0.5 font-mono-num text-[11px] font-bold text-rose-500">
                {live.alerts.length}
              </span>
            </div>

            <div className="max-h-[300px] space-y-2.5 overflow-y-auto pr-1">
              {live.alerts.length === 0 ? (
                <div className="rounded-xl border border-dashed border-emerald-500/30 bg-emerald-500/5 px-4 py-6 text-center">
                  <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    All Clear — Words & Tone Aligned
                  </p>
                  <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                    Mismatches (uptalk, flat energy on positive claims, hedging, rushing metrics) will appear here live.
                  </p>
                </div>
              ) : (
                [...live.alerts].reverse().map((alert) => (
                  <div
                    key={alert.id}
                    className={`rounded-xl border p-3 ${
                      alert.severity === 'high'
                        ? 'border-rose-500/40 bg-rose-500/10'
                        : alert.severity === 'medium'
                          ? 'border-amber-500/40 bg-amber-500/10'
                          : 'border-slate-500/30 bg-[var(--bg-surface-elevated)]'
                    }`}
                  >
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[var(--text-primary)]">{alert.title}</span>
                      <span className="font-mono-num text-[10px] text-[var(--text-muted)]">
                        {formatClock(alert.timestampSec)}
                      </span>
                    </div>
                    <p className="text-[11px] font-medium text-[var(--text-secondary)]">{alert.vocalEvidence}</p>
                    <p className="mt-1 text-[11px] leading-snug text-[var(--text-muted)]">
                      Tip: {alert.coachingTip}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

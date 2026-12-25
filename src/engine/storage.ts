import type { AppSettings, Question, SessionRecord } from '../types/session';

const SESSIONS_KEY = 'vocalsense_sessions_v1';
const CUSTOM_QUESTIONS_KEY = 'vocalsense_custom_questions_v1';
const SETTINGS_KEY = 'vocalsense_settings_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  targetWpmMin: 125,
  targetWpmMax: 155,
  prepSeconds: 10,
  enableTtsInterviewer: true,
  ttsRate: 1.0,
  enableCamera: false,
  geminiApiKey: '',
  studentName: 'Student',
  targetRole: 'Software Engineer Intern',
};

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage quota errors
  }
}

export function loadSessions(): SessionRecord[] {
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSessions(sessions: SessionRecord[]): void {
  try {
    // Keep most recent 40 sessions to stay well inside localStorage quota
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions.slice(0, 40)));
  } catch {
    // ignore quota
  }
}

export function loadCustomQuestions(): Question[] {
  try {
    const raw = localStorage.getItem(CUSTOM_QUESTIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomQuestions(questions: Question[]): void {
  try {
    localStorage.setItem(CUSTOM_QUESTIONS_KEY, JSON.stringify(questions));
  } catch {
    // ignore
  }
}

export function calculateStreakDays(sessions: SessionRecord[]): number {
  const realSessions = sessions.filter((s) => !s.isDemo);
  if (realSessions.length === 0) return 0;

  const daySet = new Set(
    realSessions.map((s) => {
      const d = new Date(s.createdAt);
      return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    })
  );

  let streak = 0;
  const cursor = new Date();
  for (let i = 0; i < 60; i++) {
    const key = `${cursor.getFullYear()}-${cursor.getMonth()}-${cursor.getDate()}`;
    if (daySet.has(key)) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    } else if (i === 0) {
      // Allow yesterday to count if user hasn't practiced today yet
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

export function buildMarkdownReport(session: SessionRecord): string {
  const { question, metrics, alerts, aiCritique } = session;
  const lines: string[] = [
    `# VocalSense AI — Coaching Report`,
    ``,
    `**Date:** ${new Date(session.createdAt).toLocaleString()}`,
    `**Track:** ${question.track} | **Difficulty:** ${question.difficulty}`,
    `**Question:** ${question.prompt}`,
    ``,
    `## Composite Scores`,
    `- **Readiness Score:** ${metrics.readinessScore}/100`,
    `- **Vocal Confidence:** ${metrics.vocalConfidenceScore}/100`,
    `- **Verbal–Vocal Congruence:** ${metrics.congruenceScore}/100`,
    `- **Clarity & Structure:** ${metrics.clarityScore}/100`,
    ``,
    `## Key Delivery Telemetry`,
    `- Average Pace: ${metrics.avgWpm} WPM`,
    `- Average Pitch: ${metrics.avgPitchHz || '—'} Hz (Range: ${metrics.pitchRangeHz} Hz)`,
    `- Fillers: ${metrics.totalFillers} (${metrics.fillerRatePerMin}/min) | Hedges: ${metrics.totalHedges}`,
    `- Uptalk Flags: ${metrics.uptalkCount} | Trailing Off: ${metrics.trailingOffCount}`,
    `- Pauses: ${metrics.thoughtfulPausesCount} thoughtful, ${metrics.longPausesCount} long (>2.2s)`,
    ``,
    `## Incongruence Alerts (${alerts.length})`,
  ];

  if (alerts.length === 0) {
    lines.push(`- No significant verbal–vocal incongruence detected!`);
  } else {
    for (const a of alerts) {
      lines.push(
        `- **[${a.timestampSec}s | ${a.severity.toUpperCase()}] ${a.title}**: "${a.quote}" — *${a.vocalEvidence}*. Tip: ${a.coachingTip}`
      );
    }
  }

  lines.push(``, `## Transcript`, session.fullTranscript || '_(No transcript recorded)_');

  if (aiCritique) {
    lines.push(
      ``,
      `## Coaching Feedback (${aiCritique.source === 'gemini' ? 'Gemini AI' : 'Local Engine'})`,
      `**${aiCritique.headline}**`,
      ``,
      `### Strengths`,
      ...aiCritique.strengths.map((s) => `- ${s}`),
      ``,
      `### Priority Fixes`,
      ...aiCritique.priorityFixes.map((f) => `- ${f}`),
      ``,
      `### Stronger Rewrite`,
      `> ${aiCritique.rewrittenAnswer}`,
      ``,
      `### Follow-Up Question`,
      aiCritique.followUpQuestion
    );
  }

  return lines.join('\n');
}

export function downloadTextFile(filename: string, content: string, mime = 'text/markdown'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

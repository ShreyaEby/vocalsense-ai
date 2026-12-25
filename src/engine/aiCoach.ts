import type { AiCritiqueResult, IncongruenceAlert, Question, SessionSummaryMetrics } from '../types/session';
import { buildLocalCritique } from './congruenceEngine';

/**
 * Generates an AI coaching critique. Uses the student's optional Gemini API key
 * (client-side BYOK stored only in localStorage) when configured, otherwise falls
 * back seamlessly to the local deterministic coaching engine.
 */
export async function generateAiCritique(
  apiKey: string,
  question: Question,
  metrics: SessionSummaryMetrics,
  alerts: IncongruenceAlert[],
  fullTranscript: string
): Promise<AiCritiqueResult> {
  const trimmedKey = apiKey.trim();
  if (!trimmedKey || fullTranscript.trim().length < 20) {
    return buildLocalCritique(question, metrics, alerts, fullTranscript);
  }

  const prompt = `You are VocalSense AI, an elite interview coach specializing in vocal confidence and verbal-vocal incongruence.
Analyze this student's mock interview response.

Question (${question.track}): "${question.prompt}"
Transcript: "${fullTranscript}"
Acoustic & Delivery Metrics:
- Readiness Score: ${metrics.readinessScore}/100
- Vocal Confidence Score: ${metrics.vocalConfidenceScore}/100
- Congruence Score: ${metrics.congruenceScore}/100
- Average Pace: ${metrics.avgWpm} WPM
- Fillers: ${metrics.totalFillers} (${metrics.fillerRatePerMin}/min), Hedges: ${metrics.totalHedges}
- Uptalk events: ${metrics.uptalkCount}, Trailing-off events: ${metrics.trailingOffCount}
- Detected Incongruence Alerts: ${alerts.map((a) => `${a.title}: "${a.quote}" (${a.vocalEvidence})`).join('; ') || 'None'}

Respond ONLY with valid JSON matching this exact shape (no markdown fences):
{
  "headline": "short punchy 6-10 word coaching headline",
  "strengths": ["specific strength 1", "specific strength 2", "specific strength 3"],
  "priorityFixes": ["concrete fix 1", "concrete fix 2", "concrete fix 3"],
  "rewrittenAnswer": "A tighter, confident, filler-free rewrite preserving the student's facts (2-4 sentences)",
  "followUpQuestion": "One sharp realistic interviewer follow-up question"
}`;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
        trimmedKey
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.45, responseMimeType: 'application/json' },
        }),
      }
    );

    if (!res.ok) {
      throw new Error(`Gemini API HTTP ${res.status}`);
    }

    const data = await res.json();
    const rawText: string = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const parsed = JSON.parse(rawText);
    return {
      source: 'gemini',
      headline: String(parsed.headline || 'AI Coaching Review'),
      strengths: Array.isArray(parsed.strengths) ? parsed.strengths.slice(0, 3).map(String) : [],
      priorityFixes: Array.isArray(parsed.priorityFixes) ? parsed.priorityFixes.slice(0, 3).map(String) : [],
      rewrittenAnswer: String(parsed.rewrittenAnswer || ''),
      followUpQuestion: String(parsed.followUpQuestion || ''),
      generatedAt: new Date().toISOString(),
    };
  } catch (err) {
    console.warn('Falling back to local critique engine:', err);
    return buildLocalCritique(question, metrics, alerts, fullTranscript);
  }
}

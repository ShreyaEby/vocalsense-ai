import type {
  AcousticSnapshot,
  AiCritiqueResult,
  AppSettings,
  ConfidenceBreakdown,
  CongruenceBreakdown,
  FillerCount,
  IncongruenceAlert,
  Question,
  SessionSummaryMetrics,
  TranscriptSegment,
} from '../types/session';
import { analyzePhraseText, computeStarCoverage } from './nlpAnalyzer';

function clamp(v: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(v)));
}

export interface EvaluatedPhrase {
  segment: TranscriptSegment;
  alerts: IncongruenceAlert[];
}

/**
 * Evaluate a single finalized phrase against its acoustic snapshot
 * to detect verbal-vocal incongruence events in real time.
 */
export function evaluatePhraseCongruence(
  text: string,
  startSec: number,
  endSec: number,
  snapshot: AcousticSnapshot,
  baselineEnergyDb: number,
  settings: Pick<AppSettings, 'targetWpmMin' | 'targetWpmMax'>
): EvaluatedPhrase {
  const nlp = analyzePhraseText(text);
  const segId = `seg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const alerts: IncongruenceAlert[] = [];

  const hasAudioSignal = snapshot.voicedRatio > 0.12 && snapshot.energyDb > -52;
  const quote = text.trim();

  // Rule 1: Energy–Sentiment Mismatch (positive/excited/proud wording + flat pitch or subdued volume)
  if (hasAudioSignal && nlp.positiveEmotionWords.length > 0) {
    const lowEnergy = snapshot.energyDb < baselineEnergyDb - 3.8 || snapshot.energyDb < -31;
    const flatPitch = snapshot.pitchHz > 0 && snapshot.pitchStdHz < 12.5;
    if (lowEnergy || flatPitch) {
      const targetWord = nlp.positiveEmotionWords[0];
      alerts.push({
        id: `inc-${segId}-en`,
        timestampSec: Math.round(startSec),
        type: 'energy-sentiment-mismatch',
        severity: lowEnergy && flatPitch ? 'high' : 'medium',
        title: 'Energy–Sentiment Mismatch',
        quote,
        verbalSignal: `Expressed enthusiasm/pride ("${targetWord}")`,
        vocalEvidence: [
          `Energy ${snapshot.energyDb.toFixed(1)} dB`,
          snapshot.pitchHz > 0 ? `Pitch variation σ ${snapshot.pitchStdHz.toFixed(1)} Hz` : null,
        ]
          .filter(Boolean)
          .join(' · '),
        coachingTip: `Lift your projection by ~2–3 dB and vary your intonation when saying "${targetWord}" so conviction matches your words.`,
        penalty: lowEnergy && flatPitch ? 14 : 9,
      });
    }
  }

  // Rule 2: Uptalk on Assertion (statement ends with rising pitch like a question)
  if (hasAudioSignal && !nlp.isQuestion && nlp.wordCount >= 5 && snapshot.uptalkSlopeHz >= 15) {
    const isHigh = snapshot.uptalkSlopeHz >= 24 || nlp.hasMetric || nlp.leadershipWords.length > 0;
    alerts.push({
      id: `inc-${segId}-up`,
      timestampSec: Math.round(startSec),
      type: 'uptalk-assertion',
      severity: isHigh ? 'high' : 'medium',
      title: 'Uptalk on Assertive Statement',
      quote,
      verbalSignal: nlp.hasMetric ? 'Fact / metric claim' : 'Declarative statement',
      vocalEvidence: `Terminal pitch rose +${snapshot.uptalkSlopeHz.toFixed(1)} Hz`,
      coachingTip:
        'Drop your pitch cleanly on the final two syllables so your statement lands like a fact rather than a question.',
      penalty: isHigh ? 13 : 8,
    });
  }

  // Rule 3: Hedge / Filler Clash with Certainty or Leadership Claim
  if ((nlp.leadershipWords.length > 0 || nlp.hasMetric) && (nlp.hedges.length > 0 || nlp.fillers.length >= 2)) {
    const clashTokens = [...nlp.hedges, ...nlp.fillers].slice(0, 3).join(', ');
    const leadWord = nlp.leadershipWords[0] || 'your result';
    alerts.push({
      id: `inc-${segId}-hg`,
      timestampSec: Math.round(startSec),
      type: 'hedge-certainty-clash',
      severity: nlp.hedges.length > 0 ? 'high' : 'medium',
      title: 'Certainty–Hedging Clash',
      quote,
      verbalSignal: `Strong claim ("${leadWord}") undermined by ${clashTokens}`,
      vocalEvidence: `${nlp.hedges.length} hedge(s) · ${nlp.fillers.length} filler(s)`,
      coachingTip: `Remove "${nlp.hedges[0] || nlp.fillers[0]}" and pause silently for 0.6s instead—own the verb directly.`,
      penalty: nlp.hedges.length > 0 ? 12 : 8,
    });
  }

  // Rule 4: Rushed Impact / Metric Delivery
  if ((nlp.hasMetric || nlp.leadershipWords.length > 0) && snapshot.speakingRateWpm > settings.targetWpmMax + 22 && nlp.wordCount >= 6) {
    alerts.push({
      id: `inc-${segId}-rp`,
      timestampSec: Math.round(startSec),
      type: 'rushed-impact',
      severity: snapshot.speakingRateWpm > settings.targetWpmMax + 40 ? 'high' : 'medium',
      title: 'Rushed High-Impact Phrase',
      quote,
      verbalSignal: nlp.hasMetric ? 'Key metric / outcome mentioned' : 'Leadership action phrase',
      vocalEvidence: `Pace hit ${snapshot.speakingRateWpm} WPM (target ≤ ${settings.targetWpmMax})`,
      coachingTip: 'Slow down by ~15% and add a brief beat before key numbers so the interviewer absorbs your impact.',
      penalty: 9,
    });
  }

  // Rule 5: Hesitation–Confidence Gap (long dead-air pause before an opening/strong claim)
  if (snapshot.pauseBeforeSec >= 2.2 && (nlp.leadershipWords.length > 0 || nlp.positiveEmotionWords.length > 0 || startSec < 12)) {
    alerts.push({
      id: `inc-${segId}-hs`,
      timestampSec: Math.round(startSec),
      type: 'hesitation-confidence-gap',
      severity: snapshot.pauseBeforeSec >= 3.2 ? 'high' : 'medium',
      title: 'Long Hesitation Before Claim',
      quote,
      verbalSignal: 'Opening or assertive statement',
      vocalEvidence: `${snapshot.pauseBeforeSec.toFixed(1)}s silence immediately prior`,
      coachingTip:
        'Keep thinking pauses between 0.8–1.5s. If you need extra time, bridge naturally ("Let me structure that in two parts...").',
      penalty: snapshot.pauseBeforeSec >= 3.2 ? 11 : 7,
    });
  }

  // Rule 6: Trailing Off (energy fades drastically at end of sentence)
  if (hasAudioSignal && nlp.wordCount >= 6 && snapshot.energySlopeDb <= -6.2) {
    alerts.push({
      id: `inc-${segId}-tr`,
      timestampSec: Math.round(startSec),
      type: 'trailing-off',
      severity: snapshot.energySlopeDb <= -9 ? 'medium' : 'low',
      title: 'Volume Trailing Off',
      quote,
      verbalSignal: 'Sentence conclusion loses vocal support',
      vocalEvidence: `Energy dropped ${snapshot.energySlopeDb.toFixed(1)} dB by phrase end`,
      coachingTip: 'Sustain breath support all the way through the last word—weak endings signal self-doubt.',
      penalty: 6,
    });
  }

  const segment: TranscriptSegment = {
    id: segId,
    text: quote,
    startSec: Number(startSec.toFixed(1)),
    endSec: Number(endSec.toFixed(1)),
    wordCount: nlp.wordCount,
    fillers: nlp.fillers,
    hedges: nlp.hedges,
    strongWords: nlp.strongWords,
    hasMetric: nlp.hasMetric,
    starTags: nlp.starTags,
    snapshot,
    incongruenceIds: alerts.map((a) => a.id),
  };

  return { segment, alerts };
}

export function computeSessionSummary(
  durationSec: number,
  segments: TranscriptSegment[],
  alerts: IncongruenceAlert[],
  longPausesCount: number,
  thoughtfulPausesCount: number,
  talkRatio: number,
  settings: Pick<AppSettings, 'targetWpmMin' | 'targetWpmMax'>
): SessionSummaryMetrics {
  const fullTranscript = segments.map((s) => s.text).join(' ');
  const totalWords = segments.reduce((acc, s) => acc + s.wordCount, 0);
  const mins = Math.max(0.2, durationSec / 60);
  const avgWpm = totalWords > 0 ? Math.round(totalWords / mins) : 0;

  // Fillers map
  const fillerMap = new Map<string, number>();
  let totalFillers = 0;
  let totalHedges = 0;
  for (const seg of segments) {
    for (const f of seg.fillers) {
      totalFillers++;
      fillerMap.set(f, (fillerMap.get(f) || 0) + 1);
    }
    totalHedges += seg.hedges.length;
  }
  const fillerBreakdown: FillerCount[] = Array.from(fillerMap.entries())
    .map(([word, count]) => ({ word, count }))
    .sort((a, b) => b.count - a.count);

  const fillerRatePerMin = Number((totalFillers / mins).toFixed(1));

  // Acoustic aggregates
  const pitchedSegs = segments.filter((s) => s.snapshot.pitchHz > 0);
  const avgPitchHz =
    pitchedSegs.length > 0
      ? Math.round(pitchedSegs.reduce((a, s) => a + s.snapshot.pitchHz, 0) / pitchedSegs.length)
      : 0;
  const avgPitchStd =
    pitchedSegs.length > 0
      ? pitchedSegs.reduce((a, s) => a + s.snapshot.pitchStdHz, 0) / pitchedSegs.length
      : 16;
  const pitchMin = pitchedSegs.length > 0 ? Math.min(...pitchedSegs.map((s) => s.snapshot.pitchHz)) : 0;
  const pitchMax = pitchedSegs.length > 0 ? Math.max(...pitchedSegs.map((s) => s.snapshot.pitchHz)) : 0;
  const pitchRangeHz = Math.round(Math.max(avgPitchStd * 2.5, pitchMax - pitchMin));

  const voicedSegs = segments.filter((s) => s.snapshot.energyDb > -50);
  const avgEnergyDb =
    voicedSegs.length > 0
      ? Number((voicedSegs.reduce((a, s) => a + s.snapshot.energyDb, 0) / voicedSegs.length).toFixed(1))
      : -28;

  const uptalkCount = alerts.filter((a) => a.type === 'uptalk-assertion').length;
  const trailingOffCount = alerts.filter((a) => a.type === 'trailing-off').length;

  // Confidence sub-scores
  let paceScore = 96;
  if (avgWpm === 0) paceScore = 40;
  else if (avgWpm < settings.targetWpmMin) paceScore = clamp(96 - (settings.targetWpmMin - avgWpm) * 0.9, 38, 96);
  else if (avgWpm > settings.targetWpmMax) paceScore = clamp(96 - (avgWpm - settings.targetWpmMax) * 1.1, 35, 96);

  const fillerScore = clamp(100 - fillerRatePerMin * 9.5 - totalHedges * 3.5, 25, 100);
  const pitchExpressiveness =
    pitchedSegs.length === 0
      ? 72
      : avgPitchStd < 12
        ? clamp(50 + avgPitchStd * 2.5, 42, 82)
        : avgPitchStd > 45
          ? clamp(95 - (avgPitchStd - 45) * 1.2, 55, 95)
          : clamp(78 + (avgPitchStd - 12) * 0.65, 76, 98);

  const energyStability = clamp(
    94 - trailingOffCount * 7 - (avgEnergyDb < -33 ? (Math.abs(avgEnergyDb) - 33) * 2.2 : 0),
    38,
    98
  );

  const pauseControl = clamp(86 + Math.min(12, thoughtfulPausesCount * 3.5) - longPausesCount * 11, 35, 98);

  const confidenceBreakdown: ConfidenceBreakdown = {
    paceScore,
    fillerScore,
    pitchExpressiveness,
    energyStability,
    pauseControl,
  };

  const vocalConfidenceScore = clamp(
    paceScore * 0.22 +
      fillerScore * 0.25 +
      pitchExpressiveness * 0.18 +
      energyStability * 0.18 +
      pauseControl * 0.17
  );

  // Congruence sub-scores
  const enPenalty = alerts
    .filter((a) => a.type === 'energy-sentiment-mismatch')
    .reduce((acc, a) => acc + a.penalty, 0);
  const certPenalty = alerts
    .filter((a) => a.type === 'hedge-certainty-clash')
    .reduce((acc, a) => acc + a.penalty, 0);
  const upPenalty = alerts
    .filter((a) => a.type === 'uptalk-assertion')
    .reduce((acc, a) => acc + a.penalty, 0);
  const pacePenalty = alerts
    .filter((a) => a.type === 'rushed-impact' || a.type === 'hesitation-confidence-gap')
    .reduce((acc, a) => acc + a.penalty, 0);

  const congruenceBreakdown: CongruenceBreakdown = {
    energySentimentMatch: clamp(98 - enPenalty * 1.15 - trailingOffCount * 4, 28, 99),
    certaintyProsodyMatch: clamp(98 - certPenalty * 1.15 - totalHedges * 4, 28, 99),
    assertiveIntonation: clamp(98 - upPenalty * 1.25, 25, 99),
    paceComplexityMatch: clamp(98 - pacePenalty * 1.1, 30, 99),
  };

  const congruenceScore = clamp(
    congruenceBreakdown.energySentimentMatch * 0.28 +
      congruenceBreakdown.certaintyProsodyMatch * 0.26 +
      congruenceBreakdown.assertiveIntonation * 0.26 +
      congruenceBreakdown.paceComplexityMatch * 0.2
  );

  const starCoverage = computeStarCoverage(fullTranscript);
  const clarityScore = clamp(fillerScore * 0.48 + paceScore * 0.26 + (starCoverage.score * 0.26));
  const readinessScore = clamp(vocalConfidenceScore * 0.36 + congruenceScore * 0.36 + clarityScore * 0.28);

  return {
    readinessScore,
    vocalConfidenceScore,
    congruenceScore,
    clarityScore,
    avgWpm,
    avgPitchHz,
    pitchRangeHz,
    avgEnergyDb,
    totalWords,
    totalFillers,
    fillerRatePerMin,
    totalHedges,
    longPausesCount,
    thoughtfulPausesCount,
    uptalkCount,
    trailingOffCount,
    talkRatio: Number(Math.max(0.15, Math.min(0.98, talkRatio)).toFixed(2)),
    confidenceBreakdown,
    congruenceBreakdown,
    fillerBreakdown,
    starCoverage,
  };
}

/**
 * Deterministic local AI Coach critique generator (zero API key required).
 */
export function buildLocalCritique(
  question: Question,
  metrics: SessionSummaryMetrics,
  alerts: IncongruenceAlert[],
  fullTranscript: string
): AiCritiqueResult {
  const strengths: string[] = [];
  const priorityFixes: string[] = [];

  if (metrics.congruenceScore >= 82) {
    strengths.push('Strong verbal–vocal alignment: your tone and energy backed up your key claims convincingly.');
  }
  if (metrics.confidenceBreakdown.paceScore >= 84) {
    strengths.push(`Well-controlled speaking pace (${metrics.avgWpm} WPM), right inside the executive comprehension zone.`);
  }
  if (metrics.fillerRatePerMin <= 2.5) {
    strengths.push(`Clean verbal discipline with only ${metrics.fillerRatePerMin} fillers/min.`);
  }
  if (metrics.thoughtfulPausesCount >= 2) {
    strengths.push(`Used ${metrics.thoughtfulPausesCount} intentional thinking pauses that project composure.`);
  }
  if (metrics.starCoverage.hasQuantifiedMetrics) {
    strengths.push('Anchored claims with concrete, quantifiable metrics instead of vague generalizations.');
  }
  if (strengths.length === 0) {
    strengths.push('You completed a structured practice response and built real vocal baseline data for improvement.');
  }

  // Top fixes ordered by impact
  const hasEnergyGap = alerts.some((a) => a.type === 'energy-sentiment-mismatch');
  const hasUptalk = alerts.some((a) => a.type === 'uptalk-assertion');
  const hasHedge = alerts.some((a) => a.type === 'hedge-certainty-clash') || metrics.totalHedges >= 2;
  const hasRushed = alerts.some((a) => a.type === 'rushed-impact');

  if (hasUptalk) {
    priorityFixes.push(
      `Eliminate uptalk (${metrics.uptalkCount}× detected): drop pitch firmly on declarative statements and metrics.`
    );
  }
  if (hasEnergyGap) {
    priorityFixes.push(
      'Match energy to sentiment: when mentioning achievements or passion, lift volume +2–3 dB and broaden pitch variety.'
    );
  }
  if (hasHedge) {
    priorityFixes.push(
      `Trim hedging/fillers (${metrics.totalHedges} hedges, ${metrics.totalFillers} fillers) so your ownership verbs land cleanly.`
    );
  }
  if (hasRushed || metrics.avgWpm > 162) {
    priorityFixes.push(
      `Slow down near key outcomes (avg ${metrics.avgWpm} WPM). Insert a 0.6s beat right before numbers and results.`
    );
  }
  if (question.starExpected && !metrics.starCoverage.result) {
    priorityFixes.push('Close the STAR loop with a measurable Result (percentage, latency, time saved, or users impacted).');
  }
  if (metrics.longPausesCount >= 2) {
    priorityFixes.push(`Convert ${metrics.longPausesCount} long silences (>2.2s) into shorter structured signposting phrases.`);
  }
  if (priorityFixes.length === 0) {
    priorityFixes.push('Push to the next level by pausing 1s before your final metric and finishing with crisp downward cadence.');
  }

  // Build cleaner rewritten opening suggestion
  const cleaned = fullTranscript
    .replace(/\b(um+|uh+|like|basically|actually|literally|you know|i mean|so yeah)\b,?\s*/gi, '')
    .replace(/\b(kind of|sort of|maybe|i guess|probably|just tried to?)\s+/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  const rewrittenAnswer =
    cleaned.length > 40
      ? `${cleaned}${
          !metrics.starCoverage.hasQuantifiedMetrics && question.starExpected
            ? ' As a direct result, we improved our target metric by 30% and documented the playbook so the whole team could replicate it.'
            : ''
        }`
      : question.sampleStrongOpening ||
        'During my last project, I identified the core bottleneck early, owned the redesign end-to-end, and delivered a measurable improvement ahead of schedule.';

  const headline =
    metrics.readinessScore >= 85
      ? 'Interview-Ready Presence — Crisp Congruence & Confidence'
      : metrics.readinessScore >= 70
        ? 'Solid Foundation — Tighten Verbal–Vocal Alignment for High Impact'
        : 'Growth Opportunity — Replace Hesitation Cues with Grounded Delivery';

  const followUpQuestion = !metrics.starCoverage.hasQuantifiedMetrics
    ? 'What single metric best proves the impact of your work here, and how did you measure the baseline?'
    : metrics.starCoverage.ownershipRatio < 0.4
      ? 'You described the team effort clearly—what was the hardest decision YOU personally owned?'
      : 'If you had 2 extra weeks on that project, what would you optimize next and why?';

  return {
    source: 'local',
    headline,
    strengths: strengths.slice(0, 3),
    priorityFixes: priorityFixes.slice(0, 3),
    rewrittenAnswer,
    followUpQuestion,
    generatedAt: new Date().toISOString(),
  };
}

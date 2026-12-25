import type { AcousticSnapshot, IncongruenceAlert, SessionRecord, TimelinePoint, TranscriptSegment } from '../types/session';
import { DEFAULT_QUESTIONS } from './questions';
import { buildLocalCritique, computeSessionSummary, evaluatePhraseCongruence } from '../engine/congruenceEngine';
import { DEFAULT_SETTINGS } from '../engine/storage';

interface ScriptedPhrase {
  text: string;
  startSec: number;
  endSec: number;
  snapshot: AcousticSnapshot;
}

function buildDemoSession(
  id: string,
  demoLabel: string,
  daysAgo: number,
  phrases: ScriptedPhrase[],
  baselineEnergyDb: number,
  longPauses: number,
  thoughtfulPauses: number,
  talkRatio: number
): SessionRecord {
  const question = DEFAULT_QUESTIONS[0];
  const segments: TranscriptSegment[] = [];
  const alerts: IncongruenceAlert[] = [];

  for (const p of phrases) {
    const res = evaluatePhraseCongruence(
      p.text,
      p.startSec,
      p.endSec,
      p.snapshot,
      baselineEnergyDb,
      DEFAULT_SETTINGS
    );
    segments.push(res.segment);
    alerts.push(...res.alerts);
  }

  const durationSec = Math.round(phrases[phrases.length - 1].endSec + 2);
  const metrics = computeSessionSummary(
    durationSec,
    segments,
    alerts,
    longPauses,
    thoughtfulPauses,
    talkRatio,
    DEFAULT_SETTINGS
  );

  // Build smooth timeline sampled every 3 seconds from actual phrase snapshots & alerts
  const timeline: TimelinePoint[] = [];
  let runningConf = 78;
  let runningCong = 90;
  for (let t = 0; t <= durationSec; t += 3) {
    const seg = segments.find((s) => t >= s.startSec && t <= s.endSec + 1.5);
    const windowAlerts = alerts.filter((a) => a.timestampSec >= t - 1 && a.timestampSec <= t + 2);
    if (windowAlerts.length > 0) {
      runningCong = Math.max(38, runningCong - windowAlerts.reduce((acc, a) => acc + a.penalty * 0.9, 0));
      runningConf = Math.max(42, runningConf - windowAlerts.length * 6.5);
    } else {
      runningCong = Math.min(98, runningCong + 3.2);
      runningConf = Math.min(96, runningConf + 2.8);
    }

    timeline.push({
      timeSec: t,
      confidence: Math.round(runningConf),
      congruence: Math.round(runningCong),
      pitchHz: seg ? seg.snapshot.pitchHz : 0,
      energyDb: seg ? seg.snapshot.energyDb : -42,
      wpm: seg ? seg.snapshot.speakingRateWpm : 0,
      isSpeaking: Boolean(seg),
      alertCount: windowAlerts.length,
    });
  }

  const fullTranscript = segments.map((s) => s.text).join(' ');
  const createdAt = new Date(Date.now() - daysAgo * 86400_000).toISOString();

  return {
    id,
    createdAt,
    question,
    durationSec,
    isDemo: true,
    demoLabel,
    metrics,
    timeline,
    segments,
    alerts,
    fullTranscript,
    followUpPrompts: [
      'You noted the API latency spike—how did you isolate the root cause before choosing indexing?',
      'If demo day were moved up by another week, what scope would you have cut first?',
    ],
    aiCritique: buildLocalCritique(question, metrics, alerts, fullTranscript),
    hasRecording: false,
  };
}

export function createDemoSessions(): SessionRecord[] {
  const beforeDraft = buildDemoSession(
    'demo-before-incongruent',
    'Sample A · Nervous Draft (Before Drills)',
    3,
    [
      {
        text: 'Um so during my junior year capstone, our project backend was like really slow two weeks before the demo.',
        startSec: 1,
        endSec: 9,
        snapshot: {
          pitchHz: 148,
          pitchStdHz: 11.4,
          energyDb: -26.5,
          energySlopeDb: -2.1,
          uptalkSlopeHz: 11,
          speakingRateWpm: 162,
          pauseBeforeSec: 2.6,
          voicedRatio: 0.78,
        },
      },
      {
        text: 'I was honestly really excited to lead the team and fix the database bottleneck.',
        startSec: 10,
        endSec: 16,
        snapshot: {
          pitchHz: 142,
          pitchStdHz: 8.6,
          energyDb: -32.4,
          energySlopeDb: -3.0,
          uptalkSlopeHz: 8,
          speakingRateWpm: 140,
          pauseBeforeSec: 0.9,
          voicedRatio: 0.74,
        },
      },
      {
        text: 'I guess I kind of architected a Redis caching layer and basically rebuilt the query indexing.',
        startSec: 17,
        endSec: 25,
        snapshot: {
          pitchHz: 160,
          pitchStdHz: 19.5,
          energyDb: -27.2,
          energySlopeDb: -4.2,
          uptalkSlopeHz: 23.4,
          speakingRateWpm: 158,
          pauseBeforeSec: 1.4,
          voicedRatio: 0.8,
        },
      },
      {
        text: 'And um that reduced latency by 62 percent in four days and the demo passed with zero timeouts.',
        startSec: 26,
        endSec: 32,
        snapshot: {
          pitchHz: 152,
          pitchStdHz: 15.2,
          energyDb: -25.1,
          energySlopeDb: -7.8,
          uptalkSlopeHz: 19.2,
          speakingRateWpm: 194,
          pauseBeforeSec: 0.5,
          voicedRatio: 0.86,
        },
      },
      {
        text: 'So yeah, I think we learned a lot about profiling early and working together under pressure.',
        startSec: 33,
        endSec: 40,
        snapshot: {
          pitchHz: 139,
          pitchStdHz: 10.1,
          energyDb: -31.8,
          energySlopeDb: -8.6,
          uptalkSlopeHz: 6.5,
          speakingRateWpm: 138,
          pauseBeforeSec: 2.8,
          voicedRatio: 0.71,
        },
      },
    ],
    -25.5,
    2,
    1,
    0.76
  );

  const afterDraft = buildDemoSession(
    'demo-after-congruent',
    'Sample B · Interview-Ready (After Drills)',
    1,
    [
      {
        text: 'During my junior capstone, our API latency spiked to four seconds two weeks before demo day, putting our launch at risk.',
        startSec: 1,
        endSec: 10,
        snapshot: {
          pitchHz: 154,
          pitchStdHz: 24.1,
          energyDb: -21.2,
          energySlopeDb: -0.9,
          uptalkSlopeHz: -6.2,
          speakingRateWpm: 141,
          pauseBeforeSec: 0.5,
          voicedRatio: 0.84,
        },
      },
      {
        text: 'My goal was to restore sub-second response times without rewriting our schema mid-sprint.',
        startSec: 11,
        endSec: 18,
        snapshot: {
          pitchHz: 158,
          pitchStdHz: 21.8,
          energyDb: -20.8,
          energySlopeDb: -1.1,
          uptalkSlopeHz: -4.5,
          speakingRateWpm: 136,
          pauseBeforeSec: 0.9,
          voicedRatio: 0.82,
        },
      },
      {
        text: 'I am genuinely proud of how I led the recovery—I profiled our hottest endpoints, added composite indexes, and introduced Redis caching.',
        startSec: 19,
        endSec: 29,
        snapshot: {
          pitchHz: 168,
          pitchStdHz: 28.4,
          energyDb: -19.1,
          energySlopeDb: -0.6,
          uptalkSlopeHz: -3.2,
          speakingRateWpm: 144,
          pauseBeforeSec: 1.0,
          voicedRatio: 0.85,
        },
      },
      {
        text: 'As a direct result, we cut P95 latency by 62 percent in four days and handled 1,200 live demo requests with zero timeouts.',
        startSec: 30,
        endSec: 40,
        snapshot: {
          pitchHz: 162,
          pitchStdHz: 25.0,
          energyDb: -19.5,
          energySlopeDb: -1.4,
          uptalkSlopeHz: -9.8,
          speakingRateWpm: 134,
          pauseBeforeSec: 1.1,
          voicedRatio: 0.83,
        },
      },
      {
        text: 'Afterward, I documented a load-testing checklist that prevented regressions for the rest of the semester.',
        startSec: 41,
        endSec: 48,
        snapshot: {
          pitchHz: 151,
          pitchStdHz: 20.6,
          energyDb: -20.9,
          energySlopeDb: -1.8,
          uptalkSlopeHz: -8.4,
          speakingRateWpm: 139,
          pauseBeforeSec: 0.8,
          voicedRatio: 0.81,
        },
      },
    ],
    -21.0,
    0,
    4,
    0.84
  );

  return [afterDraft, beforeDraft];
}

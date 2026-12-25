export type InterviewTrack =
  | 'behavioral'
  | 'software'
  | 'data-ai'
  | 'product'
  | 'campus';

export interface Question {
  id: string;
  track: InterviewTrack;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  prompt: string;
  focusTag: string;
  targetSeconds: number;
  tips: string[];
  starExpected?: boolean;
  sampleStrongOpening?: string;
  isCustom?: boolean;
}

export type IncongruenceType =
  | 'energy-sentiment-mismatch'
  | 'uptalk-assertion'
  | 'hedge-certainty-clash'
  | 'rushed-impact'
  | 'hesitation-confidence-gap'
  | 'trailing-off';

export type Severity = 'low' | 'medium' | 'high';

export interface AcousticSnapshot {
  pitchHz: number; // Mean fundamental frequency in Hz (0 if unvoiced)
  pitchStdHz: number; // Pitch standard deviation (expressiveness)
  energyDb: number; // RMS energy in dBFS (approx -60 to 0)
  energySlopeDb: number; // Ending energy minus starting energy (negative = trailing off)
  uptalkSlopeHz: number; // Terminal pitch slope (positive spike = uptalk)
  speakingRateWpm: number;
  pauseBeforeSec: number;
  voicedRatio: number; // 0..1
}

export interface IncongruenceAlert {
  id: string;
  timestampSec: number;
  type: IncongruenceType;
  severity: Severity;
  title: string;
  quote: string;
  verbalSignal: string;
  vocalEvidence: string;
  coachingTip: string;
  penalty: number;
}

export interface TranscriptSegment {
  id: string;
  text: string;
  startSec: number;
  endSec: number;
  wordCount: number;
  fillers: string[];
  hedges: string[];
  strongWords: string[];
  hasMetric: boolean;
  starTags: Array<'S' | 'T' | 'A' | 'R'>;
  snapshot: AcousticSnapshot;
  incongruenceIds: string[];
}

export interface TimelinePoint {
  timeSec: number;
  confidence: number;
  congruence: number;
  pitchHz: number;
  energyDb: number;
  wpm: number;
  isSpeaking: boolean;
  alertCount: number;
}

export interface StarCoverage {
  situation: boolean;
  task: boolean;
  action: boolean;
  result: boolean;
  score: number; // 0..100
  hasQuantifiedMetrics: boolean;
  ownershipRatio: number; // "I" vs "we" clarity ratio (0..1)
}

export interface CongruenceBreakdown {
  energySentimentMatch: number; // 0..100
  certaintyProsodyMatch: number; // 0..100
  assertiveIntonation: number; // 0..100 (low uptalk)
  paceComplexityMatch: number; // 0..100
}

export interface ConfidenceBreakdown {
  paceScore: number; // 0..100
  fillerScore: number; // 0..100
  pitchExpressiveness: number; // 0..100
  energyStability: number; // 0..100
  pauseControl: number; // 0..100
}

export interface FillerCount {
  word: string;
  count: number;
}

export interface SessionSummaryMetrics {
  readinessScore: number; // Composite overall 0..100
  vocalConfidenceScore: number; // 0..100
  congruenceScore: number; // 0..100
  clarityScore: number; // 0..100
  avgWpm: number;
  avgPitchHz: number;
  pitchRangeHz: number;
  avgEnergyDb: number;
  totalWords: number;
  totalFillers: number;
  fillerRatePerMin: number;
  totalHedges: number;
  longPausesCount: number; // > 2.2s
  thoughtfulPausesCount: number; // 0.6s - 1.8s
  uptalkCount: number;
  trailingOffCount: number;
  talkRatio: number; // 0..1
  confidenceBreakdown: ConfidenceBreakdown;
  congruenceBreakdown: CongruenceBreakdown;
  fillerBreakdown: FillerCount[];
  starCoverage: StarCoverage;
}

export interface CoachingDrill {
  id: string;
  title: string;
  category: 'Confidence' | 'Congruence' | 'Pace' | 'Clarity' | 'Structure';
  durationSec: number;
  difficulty: 'Easy' | 'Medium' | 'Focused';
  summary: string;
  steps: string[];
  targetMetrics: string[];
  mappedAlertTypes?: IncongruenceType[];
}

export interface AiCritiqueResult {
  source: 'local' | 'gemini';
  headline: string;
  strengths: string[];
  priorityFixes: string[];
  rewrittenAnswer: string;
  followUpQuestion: string;
  generatedAt: string;
}

export interface SessionRecord {
  id: string;
  createdAt: string;
  question: Question;
  durationSec: number;
  isDemo?: boolean;
  demoLabel?: string;
  metrics: SessionSummaryMetrics;
  timeline: TimelinePoint[];
  segments: TranscriptSegment[];
  alerts: IncongruenceAlert[];
  fullTranscript: string;
  followUpPrompts: string[];
  aiCritique?: AiCritiqueResult;
  hasRecording?: boolean;
}

export interface AppSettings {
  theme: 'dark' | 'light';
  targetWpmMin: number;
  targetWpmMax: number;
  prepSeconds: number;
  enableTtsInterviewer: boolean;
  ttsRate: number;
  enableCamera: boolean;
  geminiApiKey: string;
  studentName: string;
  targetRole: string;
}

export type AppView = 'setup' | 'studio' | 'report' | 'questions' | 'history' | 'drills';

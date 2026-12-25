import type { StarCoverage } from '../types/session';

export const FILLER_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  { label: 'um', regex: /\b(um+|umm+)\b/gi },
  { label: 'uh', regex: /\b(uh+|uhh+)\b/gi },
  { label: 'like', regex: /\blike\b/gi },
  { label: 'you know', regex: /\byou know\b/gi },
  { label: 'basically', regex: /\bbasically\b/gi },
  { label: 'actually', regex: /\bactually\b/gi },
  { label: 'literally', regex: /\bliterally\b/gi },
  { label: 'i mean', regex: /\bi mean\b/gi },
  { label: 'so yeah', regex: /\bso yeah\b/gi },
  { label: 'er/ah', regex: /\b(er+|ah+)\b/gi },
];

export const HEDGE_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  { label: 'kind of', regex: /\bkind of\b/gi },
  { label: 'sort of', regex: /\bsort of\b/gi },
  { label: 'maybe', regex: /\bmaybe\b/gi },
  { label: 'i guess', regex: /\bi guess\b/gi },
  { label: 'probably', regex: /\bprobably\b/gi },
  { label: 'possibly', regex: /\bpossibly\b/gi },
  { label: 'somewhat', regex: /\bsomewhat\b/gi },
  { label: 'a little bit', regex: /\ba little bit\b/gi },
  { label: 'i think maybe', regex: /\bi think maybe\b/gi },
  { label: 'just tried', regex: /\bjust tried\b/gi },
  { label: 'hopefully', regex: /\bhopefully\b/gi },
  { label: 'kinda', regex: /\bkinda\b/gi },
];

export const STRONG_POSITIVE_WORDS = [
  'excited',
  'passionate',
  'thrilled',
  'proud',
  'energized',
  'love',
  'loved',
  'amazing',
  'fantastic',
  'breakthrough',
  'enthusiastic',
  'eager',
  'motivated',
  'inspired',
  'delighted',
  'awesome',
];

export const LEADERSHIP_CERTAINTY_WORDS = [
  'led',
  'spearheaded',
  'architected',
  'drove',
  'owned',
  'delivered',
  'launched',
  'built',
  'resolved',
  'transformed',
  'achieved',
  'definitely',
  'certainly',
  'clearly',
  'strongly',
  'confident',
  'successfully',
  'decided',
  'championed',
  'designed',
  'increased',
  'reduced',
  'improved',
  'accelerated',
  'shipped',
];

const SITUATION_CUES = /\b(when|during|while|at my|last year|last semester|capstone|internship|project|deadline|team of|faced|noticed|situation|context|two weeks before)\b/i;
const TASK_CUES = /\b(goal|objective|my role|my responsibility|responsible for|needed to|had to|task|challenge|asked to|mission|target)\b/i;
const ACTION_CUES = /\b(i built|i designed|i led|i implemented|i analyzed|i refactored|i coordinated|i proposed|i tested|i created|i automated|i interviewed|i wrote|i prioritized|we broke down|i introduced|i fixed|i reached out|i set up)\b/i;
const RESULT_CUES = /\b(result|outcome|reduced|increased|improved|saved|grew|boosted|cut|launched|adopted|earned|won|passed|latency|conversion|retention|accuracy|faster|percent|%|users|students|hours|days|x)\b/i;

export const METRIC_REGEX = /(\d+(\.\d+)?\s?(%|percent|ms|s|sec|seconds|minutes|hours|days|weeks|x|k|m|\+|users|students|requests|rps|tickets|points|dollars))/i;

export interface PhraseNlpAnalysis {
  wordCount: number;
  fillers: string[];
  hedges: string[];
  strongWords: string[];
  positiveEmotionWords: string[];
  leadershipWords: string[];
  hasMetric: boolean;
  starTags: Array<'S' | 'T' | 'A' | 'R'>;
  isQuestion: boolean;
  iCount: number;
  weCount: number;
}

export function analyzePhraseText(text: string): PhraseNlpAnalysis {
  const clean = text.trim();
  const words = clean.split(/\s+/).filter(Boolean);
  const lower = clean.toLowerCase();

  const fillers: string[] = [];
  for (const p of FILLER_PATTERNS) {
    const matches = clean.match(p.regex);
    if (matches) {
      matches.forEach(() => fillers.push(p.label));
    }
  }

  const hedges: string[] = [];
  for (const p of HEDGE_PATTERNS) {
    const matches = clean.match(p.regex);
    if (matches) {
      matches.forEach(() => hedges.push(p.label));
    }
  }

  const positiveEmotionWords = STRONG_POSITIVE_WORDS.filter((w) => new RegExp(`\\b${w}\\b`, 'i').test(lower));
  const leadershipWords = LEADERSHIP_CERTAINTY_WORDS.filter((w) => new RegExp(`\\b${w}\\b`, 'i').test(lower));
  const strongWords = Array.from(new Set([...positiveEmotionWords, ...leadershipWords]));

  const hasMetric = METRIC_REGEX.test(clean);

  const starTags: Array<'S' | 'T' | 'A' | 'R'> = [];
  if (SITUATION_CUES.test(clean)) starTags.push('S');
  if (TASK_CUES.test(clean)) starTags.push('T');
  if (ACTION_CUES.test(clean)) starTags.push('A');
  if (RESULT_CUES.test(clean) && (hasMetric || /\b(result|outcome|impact|successfully|reduced|increased|improved|saved)\b/i.test(clean))) {
    starTags.push('R');
  }

  const iCount = (clean.match(/\b(i|my|me|myself)\b/gi) || []).length;
  const weCount = (clean.match(/\b(we|our|us|ourselves)\b/gi) || []).length;

  return {
    wordCount: words.length,
    fillers,
    hedges,
    strongWords,
    positiveEmotionWords,
    leadershipWords,
    hasMetric,
    starTags,
    isQuestion: clean.trim().endsWith('?'),
    iCount,
    weCount,
  };
}

export function computeStarCoverage(fullTranscript: string): StarCoverage {
  const situation = SITUATION_CUES.test(fullTranscript);
  const task = TASK_CUES.test(fullTranscript);
  const action = ACTION_CUES.test(fullTranscript);
  const hasQuantifiedMetrics = METRIC_REGEX.test(fullTranscript);
  const result = RESULT_CUES.test(fullTranscript) && (hasQuantifiedMetrics || /\b(outcome|result|impact|achieved|resolved)\b/i.test(fullTranscript));

  const hits = [situation, task, action, result].filter(Boolean).length;
  const score = Math.min(100, hits * 22 + (hasQuantifiedMetrics ? 12 : 0));

  const iCount = (fullTranscript.match(/\b(i|my|me|myself)\b/gi) || []).length;
  const weCount = (fullTranscript.match(/\b(we|our|us|ourselves)\b/gi) || []).length;
  const ownershipRatio = iCount + weCount === 0 ? 0.65 : Number((iCount / (iCount + weCount)).toFixed(2));

  return {
    situation,
    task,
    action,
    result,
    score,
    hasQuantifiedMetrics,
    ownershipRatio,
  };
}

export function generateDynamicFollowUp(fullTranscript: string): string | null {
  const trimmed = fullTranscript.trim();
  const wordCount = trimmed.split(/\s+/).filter(Boolean).length;
  if (wordCount < 18) return null;

  const star = computeStarCoverage(trimmed);
  if (star.ownershipRatio < 0.35 && wordCount > 35) {
    return "You mentioned 'we' several times—which specific decision or technical piece did you personally own?";
  }
  if (!star.hasQuantifiedMetrics && wordCount > 40) {
    return 'What measurable outcome or metric proved your approach actually worked?';
  }
  if (!star.task && wordCount > 35) {
    return 'What was the exact constraint or stake that made this problem urgent for your team?';
  }
  if (/\b(kind of|sort of|maybe|i guess)\b/i.test(trimmed)) {
    return 'If you had to make that exact call again today, what trade-off would you commit to with certainty?';
  }
  if (wordCount > 65) {
    return 'Looking back, what is one thing you would do differently—or what lesson carried into your next project?';
  }
  return null;
}

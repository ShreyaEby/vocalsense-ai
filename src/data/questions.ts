import type { InterviewTrack, Question } from '../types/session';

export const TRACK_META: Record<
  InterviewTrack,
  { label: string; shortLabel: string; description: string; accent: string }
> = {
  behavioral: {
    label: 'Behavioral & STAR',
    shortLabel: 'Behavioral',
    description: 'Leadership, conflict, ownership, and impact stories evaluated with STAR coverage.',
    accent: 'text-indigo-400',
  },
  software: {
    label: 'Software & System Design',
    shortLabel: 'SWE / Systems',
    description: 'Architecture trade-offs, debugging under pressure, and clear technical storytelling.',
    accent: 'text-cyan-400',
  },
  'data-ai': {
    label: 'Data Science & AI',
    shortLabel: 'Data & AI',
    description: 'Model evaluation, experimentation rigor, and translating metrics to business impact.',
    accent: 'text-emerald-400',
  },
  product: {
    label: 'Product & Strategy',
    shortLabel: 'Product',
    description: 'Prioritization, metrics diagnosis, stakeholder alignment, and structured thinking.',
    accent: 'text-amber-400',
  },
  campus: {
    label: 'Campus Placements',
    shortLabel: 'Campus',
    description: 'Core HR & fresher readiness questions for university career interviews.',
    accent: 'text-rose-400',
  },
};

export const DEFAULT_QUESTIONS: Question[] = [
  {
    id: 'beh-1',
    track: 'behavioral',
    difficulty: 'Intermediate',
    prompt: 'Tell me about a time you led a project or initiative where things did not go as planned. How did you handle it?',
    focusTag: 'Resilience & Ownership',
    targetSeconds: 120,
    starExpected: true,
    tips: [
      'State the stakes clearly in the first 15 seconds (Situation + Task).',
      'Use "I" for your specific decisions—keep vocal energy steady when owning the setback.',
      'End with a crisp, measurable result with downward intonation (avoid uptalk).',
    ],
    sampleStrongOpening:
      'During my junior-year capstone, our API latency spiked to 4 seconds two weeks before demo day, risking our deployment milestone.',
  },
  {
    id: 'beh-2',
    track: 'behavioral',
    difficulty: 'Intermediate',
    prompt: 'Describe a disagreement you had with a teammate or stakeholder and how you reached a resolution.',
    focusTag: 'Conflict Resolution',
    targetSeconds: 105,
    starExpected: true,
    tips: [
      'Stay calm and objective—erratic pitch makes conflict stories sound defensive.',
      'Show active listening before explaining how you persuaded with data.',
      'Quantify the outcome or time saved by the alignment.',
    ],
    sampleStrongOpening:
      'My teammate wanted to rewrite our database layer mid-sprint, while I believed targeted indexing would hit our deadline safely.',
  },
  {
    id: 'beh-3',
    track: 'behavioral',
    difficulty: 'Beginner',
    prompt: 'What is your proudest technical or academic accomplishment, and what made it impactful?',
    focusTag: 'Pride & Energy Alignment',
    targetSeconds: 90,
    starExpected: true,
    tips: [
      'Watch out for Energy–Sentiment Incongruence: if you say you are "proud" or "excited", lift your vocal energy!',
      'Pause briefly right before announcing the key metric so it lands clearly.',
    ],
    sampleStrongOpening:
      'I am genuinely proud of building an accessibility captioning tool that cut lecture review time by 35% for 120 students.',
  },
  {
    id: 'swe-1',
    track: 'software',
    difficulty: 'Intermediate',
    prompt: 'Walk me through a challenging bug you diagnosed. What hypotheses did you test and what did you learn?',
    focusTag: 'Root-Cause Clarity',
    targetSeconds: 120,
    starExpected: true,
    tips: [
      'Avoid hedging phrases like "I kind of tried" when describing engineering steps.',
      'Keep pace around 130–145 WPM when walking through technical causality.',
      'Highlight monitoring or tests you added afterward.',
    ],
  },
  {
    id: 'swe-2',
    track: 'software',
    difficulty: 'Advanced',
    prompt: 'How would you design a real-time notification system for a university campus serving 50,000 students?',
    focusTag: 'Architecture Trade-offs',
    targetSeconds: 150,
    starExpected: false,
    tips: [
      'Open with clarifying requirements before diving into components.',
      'Use intentional 0.8–1.2s pauses between layers (ingestion, queue, delivery, retries).',
      'Commit confidently to trade-offs instead of ending statements with rising pitch.',
    ],
  },
  {
    id: 'swe-3',
    track: 'software',
    difficulty: 'Beginner',
    prompt: 'Tell me about a technical decision where you chose a simpler solution over a more complex one.',
    focusTag: 'Engineering Judgment',
    targetSeconds: 90,
    starExpected: true,
    tips: [
      'Anchor your rationale in constraints: latency, deadline, maintainability, team size.',
      'Finish strong without trailing off in volume on the final sentence.',
    ],
  },
  {
    id: 'ai-1',
    track: 'data-ai',
    difficulty: 'Intermediate',
    prompt: 'Explain a machine learning model you built and how you knew it was actually solving the right problem.',
    focusTag: 'Model Rigor & Metrics',
    targetSeconds: 120,
    starExpected: true,
    tips: [
      'Avoid rushing when citing precision, recall, F1, or RMSE numbers.',
      'Explain baseline comparisons clearly—show vocal certainty when justifying your metric choice.',
    ],
  },
  {
    id: 'ai-2',
    track: 'data-ai',
    difficulty: 'Advanced',
    prompt: 'How do you handle class imbalance and data leakage when deploying a classification model?',
    focusTag: 'Conceptual Precision',
    targetSeconds: 120,
    starExpected: false,
    tips: [
      'Structure your answer in 3 crisp pillars so you do not rely on "um" or "like" to bridge ideas.',
      'Slow down slightly for technical definitions and use crisp pauses.',
    ],
  },
  {
    id: 'prod-1',
    track: 'product',
    difficulty: 'Intermediate',
    prompt: 'A student study app sees daily active users drop by 18% after a redesign. How would you investigate?',
    focusTag: 'Structured Diagnosis',
    targetSeconds: 120,
    starExpected: false,
    tips: [
      'Signpost your structure upfront: "I will check three areas: data integrity, user segments, and funnel steps."',
      'Keep steady energy when articulating hypotheses—sound analytical and composed.',
    ],
  },
  {
    id: 'prod-2',
    track: 'product',
    difficulty: 'Beginner',
    prompt: 'Tell me about a product you love using as a student and one high-impact improvement you would make.',
    focusTag: 'User Empathy & Conviction',
    targetSeconds: 90,
    starExpected: false,
    tips: [
      'Let enthusiasm come through vocally when describing the user problem.',
      'State your prioritization trade-off crisply and quantify expected benefit.',
    ],
  },
  {
    id: 'cam-1',
    track: 'campus',
    difficulty: 'Beginner',
    prompt: 'Tell me about yourself and why you are excited about this role.',
    focusTag: 'First Impression & Congruence',
    targetSeconds: 75,
    starExpected: false,
    tips: [
      'Use Present → Past → Future framing to avoid rambling.',
      'Your excitement words MUST match vocal brightness and energy—never sound rehearsed or flat.',
      'Land your closing line cleanly with strong volume.',
    ],
    sampleStrongOpening:
      'I am a final-year Computer Science student passionate about building fast, human-centered web tools—most recently shipping an AI study assistant used by 300 classmates.',
  },
  {
    id: 'cam-2',
    track: 'campus',
    difficulty: 'Beginner',
    prompt: 'What is one weakness you are actively working on, and how do you measure progress?',
    focusTag: 'Self-Awareness & Composure',
    targetSeconds: 75,
    starExpected: false,
    tips: [
      'Own the weakness without apologetic uptalk or nervous filler spikes.',
      'Spend 70% of your time on the concrete system you built to improve.',
    ],
  },
  {
    id: 'cam-3',
    track: 'campus',
    difficulty: 'Intermediate',
    prompt: 'Why should we hire you over other qualified students graduating this year?',
    focusTag: 'Confident Positioning',
    targetSeconds: 75,
    starExpected: false,
    tips: [
      'Eliminate hedges like "I guess", "maybe", or "sort of".',
      'Give 2 concrete differentiators backed by evidence, spoken with grounded downward cadence.',
    ],
  },
];

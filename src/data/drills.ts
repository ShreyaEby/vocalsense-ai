import type { CoachingDrill } from '../types/session';

export const COACHING_DRILLS: CoachingDrill[] = [
  {
    id: 'drill-uptalk',
    title: 'Land the Plane (Kill Uptalk)',
    category: 'Congruence',
    durationSec: 60,
    difficulty: 'Focused',
    summary:
      'Eliminate rising pitch at the end of declarative statements so your achievements sound certain instead of tentative.',
    steps: [
      'Pick 3 achievement statements (e.g., "I reduced load time by 40%.").',
      'Say each sentence normally, then drop your pitch cleanly on the final two syllables.',
      'Hold 1 full second of silent eye contact after the final word—do not rush into "so yeah".',
      'Notice the difference between asking for validation and stating a fact.',
    ],
    targetMetrics: ['Assertive Intonation', 'Vocal Confidence'],
    mappedAlertTypes: ['uptalk-assertion'],
  },
  {
    id: 'drill-energy-match',
    title: 'Headline Energy Match',
    category: 'Congruence',
    durationSec: 60,
    difficulty: 'Medium',
    summary:
      'Fix flat, monotone delivery when using high-impact or enthusiastic words like "excited", "proud", or "spearheaded".',
    steps: [
      'Write down the 3 strongest words in your answer (e.g., "thrilled", "doubled", "launched").',
      'Speak your opening sentence twice: once flat, then with +20% energy and subtle smile resonance.',
      'Stretch the stressed vowel of the key word slightly and keep chest breath support steady.',
      'Verify that your vocal energy curve peaks right on your positive/impact phrases.',
    ],
    targetMetrics: ['Energy–Sentiment Match', 'Pitch Expressiveness'],
    mappedAlertTypes: ['energy-sentiment-mismatch'],
  },
  {
    id: 'drill-pause-land',
    title: 'The Power Pause Reset',
    category: 'Clarity',
    durationSec: 90,
    difficulty: 'Easy',
    summary:
      'Replace nervous fillers ("um", "uh", "like") with composed 0.8–1.2 second silent pauses that make you sound executive.',
    steps: [
      'Answer any prompt for 60 seconds using strict 1-breath, 1-sentence rules.',
      'Whenever you feel an "um" or "uh" rising, close your lips gently and inhale silently for 1 beat.',
      'Start the next sentence with a clean consonant and crisp energy.',
      'A silent pause sounds 10× more confident than a filler sound to every interviewer.',
    ],
    targetMetrics: ['Filler Rate', 'Pause Control'],
    mappedAlertTypes: ['hesitation-confidence-gap', 'hedge-certainty-clash'],
  },
  {
    id: 'drill-metric-punch',
    title: 'Slow-Down Metric Punch',
    category: 'Pace',
    durationSec: 60,
    difficulty: 'Medium',
    summary:
      'Stop rushing past your best results. Frame numbers and outcomes at 120 WPM so interviewers actually remember them.',
    steps: [
      'Say a result sentence containing a number (e.g., "That cut onboarding errors by 42% in six weeks.").',
      'Take a 0.6s micro-pause immediately BEFORE the number.',
      'Deliver the number 15% slower and 2–3 dB louder than the surrounding words.',
      'Pause again right after the outcome to let it sink in.',
    ],
    targetMetrics: ['Pace–Complexity Match', 'Energy Stability'],
    mappedAlertTypes: ['rushed-impact', 'trailing-off'],
  },
  {
    id: 'drill-anti-hedge',
    title: 'Delete the Hedge Challenge',
    category: 'Confidence',
    durationSec: 75,
    difficulty: 'Focused',
    summary:
      'Strip apologetic qualifiers ("kind of", "maybe", "just", "I guess") from your technical and leadership claims.',
    steps: [
      'State what you built in a project using only active, owned verbs: built, designed, led, resolved, shipped.',
      'If you catch yourself saying "kind of" or "I think maybe", stop, restart the sentence cleanly.',
      'Keep your shoulders relaxed and vocal projection consistent through the last syllable.',
    ],
    targetMetrics: ['Certainty–Prosody Match', 'Ownership Ratio'],
    mappedAlertTypes: ['hedge-certainty-clash', 'trailing-off'],
  },
  {
    id: 'drill-box-breath',
    title: 'Pre-Interview Box Breath',
    category: 'Confidence',
    durationSec: 60,
    difficulty: 'Easy',
    summary:
      'Stabilize heart rate, lower shaky pitch tremor, and unlock steady diaphragmatic breath before your mock session.',
    steps: [
      'Inhale gently through your nose for 4 seconds—let your ribs expand outward.',
      'Hold comfortably for 4 seconds without locking your throat.',
      'Exhale steadily through relaxed lips for 4 seconds.',
      'Pause empty for 4 seconds. Repeat 3–4 cycles before clicking Record.',
    ],
    targetMetrics: ['Pitch Stability', 'Energy Stability'],
  },
];

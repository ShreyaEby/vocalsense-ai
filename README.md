# VocalSense AI — Vocal Confidence & Incongruence Interview Coach

VocalSense AI is a browser-native mock interview coach that measures **vocal confidence** and **verbal–vocal incongruence** in real time. Built for students to practice interviews safely with zero cloud audio uploads.

## Key Features

- **Real-Time Audio DSP (`Web Audio API`)**: Pitch (`F0` in Hz), pitch expressiveness (`σ`), RMS energy (dBFS), trailing-off energy slope, rising terminal pitch (`uptalk`) detection, and thoughtful vs. long pause classification.
- **6-Rule Verbal–Vocal Incongruence Engine**:
  1. Energy–Sentiment Mismatch
  2. Uptalk on Assertive Statements
  3. Certainty–Hedging Clash
  4. Rushed High-Impact Phrases
  5. Long Hesitation Before Key Claims
  6. Volume Trailing Off
- **Live Mock Interview Studio**: AI voice interviewer (TTS), live waveform oscilloscope, optional webcam self-view, dynamic follow-up probes, live annotated transcript, and real-time incongruence alert feed.
- **Post-Session Analytics Report**: Readiness, Confidence, Congruence, and Clarity scores; Recharts visualizations (Timeline, Radar, Pitch Contour, WPM Zone, Fillers); STAR coverage & `"I"` vs `"we"` ownership ratio; recorded audio playback; Markdown export; and Print/PDF view.
- **Student Productivity Tools**: 5 curated question tracks + custom JD question builder, guided 60-second vocal drills with countdown timer, daily practice streak, and JSON history backup.

## Privacy & Safety

- All microphone audio processing runs **100% locally** inside your browser.
- Recordings and transcripts are never uploaded to any external server.
- An optional Gemini API key can be entered in **Settings** and is stored only in your browser's `localStorage`.

## Run Locally

### Prerequisites
- [Node.js](https://nodejs.org/) v18+ (tested on v22)
- Google Chrome or Microsoft Edge recommended (best `Web Speech API` live transcription support; manual phrase logging works in any browser)

### Setup
```bash
npm install
npm run dev
```
Open `http://localhost:5173` in your browser and allow microphone permission when starting a session.

### Production Build
```bash
npm run build
npm run preview
```

## Tech Stack

- **UI**: React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Visualization**: Recharts, HTML5 Canvas (60fps oscilloscope)
- **Audio & Speech**: Web Audio API, Web Speech API, SpeechSynthesis API, MediaRecorder API
- **Build Tool**: Vite

## Architecture

```
src/
├── components/     # Studio UI, oscilloscope, analytics charts, drills, question bank, history
├── data/           # Curated interview prompts, coaching drills, Before/After sample sessions
├── engine/         # Audio DSP, NLP/STAR analyzer, incongruence scoring, optional Gemini adapter, storage
├── hooks/          # Live session orchestrator (mic + STT + recorder + 1Hz timeline)
└── types/          # Shared TypeScript interfaces
```

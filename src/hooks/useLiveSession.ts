import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  AppSettings,
  IncongruenceAlert,
  Question,
  SessionRecord,
  TimelinePoint,
  TranscriptSegment,
} from '../types/session';
import { AudioAnalyzer } from '../engine/audioAnalyzer';
import {
  buildLocalCritique,
  computeSessionSummary,
  evaluatePhraseCongruence,
} from '../engine/congruenceEngine';
import { generateDynamicFollowUp } from '../engine/nlpAnalyzer';

export type SessionPhase = 'idle' | 'prep' | 'recording' | 'paused' | 'finishing';

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
}

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionInstance) | null {
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export interface LiveTelemetry {
  pitchHz: number;
  energyDb: number;
  isVoiced: boolean;
  currentWpm: number;
  confidence: number;
  congruence: number;
  fillers: number;
  hedges: number;
  thoughtfulPauses: number;
  longPauses: number;
}

export function useLiveSession(question: Question, settings: AppSettings) {
  const [phase, setPhase] = useState<SessionPhase>('idle');
  const [prepRemaining, setPrepRemaining] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [speechSupported, setSpeechSupported] = useState<boolean>(() => Boolean(getSpeechRecognitionCtor()));
  const [interimText, setInterimText] = useState('');
  const [segments, setSegments] = useState<TranscriptSegment[]>([]);
  const [alerts, setAlerts] = useState<IncongruenceAlert[]>([]);
  const [timeline, setTimeline] = useState<TimelinePoint[]>([]);
  const [followUpProbe, setFollowUpProbe] = useState<string | null>(null);
  const [videoStream, setVideoStream] = useState<MediaStream | null>(null);
  const [telemetry, setTelemetry] = useState<LiveTelemetry>({
    pitchHz: 0,
    energyDb: -60,
    isVoiced: false,
    currentWpm: 0,
    confidence: 80,
    congruence: 90,
    fillers: 0,
    hedges: 0,
    thoughtfulPauses: 0,
    longPauses: 0,
  });

  const analyzerRef = useRef<AudioAnalyzer>(new AudioAnalyzer());
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const phaseRef = useRef<SessionPhase>('idle');
  const elapsedRef = useRef<number>(0);
  const phraseStartRef = useRef<number>(0);
  const segmentsRef = useRef<TranscriptSegment[]>([]);
  const alertsRef = useRef<IncongruenceAlert[]>([]);
  const timelineRef = useRef<TimelinePoint[]>([]);
  const sampleTimerRef = useRef<number | null>(null);
  const tickTimerRef = useRef<number | null>(null);
  const prepTimerRef = useRef<number | null>(null);
  const runningConfRef = useRef(82);
  const runningCongRef = useRef(92);
  const totalWordsRef = useRef(0);
  const voicedSecondsRef = useRef(0);
  const sampleCounterRef = useRef(0);
  const lastProbeRef = useRef<string | null>(null);
  const isManualStoppingRef = useRef(false);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  const cleanupMedia = useCallback(() => {
    if (sampleTimerRef.current) {
      window.clearInterval(sampleTimerRef.current);
      sampleTimerRef.current = null;
    }
    if (tickTimerRef.current) {
      window.clearInterval(tickTimerRef.current);
      tickTimerRef.current = null;
    }
    if (prepTimerRef.current) {
      window.clearInterval(prepTimerRef.current);
      prepTimerRef.current = null;
    }
    isManualStoppingRef.current = true;
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    recognitionRef.current = null;
    try {
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop();
      }
    } catch {
      // ignore
    }
    analyzerRef.current.detach();
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    setVideoStream(null);
  }, []);

  useEffect(() => {
    return () => {
      cleanupMedia();
    };
  }, [cleanupMedia]);

  const commitFinalPhrase = useCallback(
    (rawText: string) => {
      const text = rawText.trim();
      if (!text) return;
      const endSec = Math.max(phraseStartRef.current + 0.8, elapsedRef.current);
      const startSec = phraseStartRef.current;
      const wordCount = text.split(/\s+/).filter(Boolean).length;
      phraseStartRef.current = endSec;
      totalWordsRef.current += wordCount;

      const snapshot = analyzerRef.current.getWindowSnapshot(startSec, endSec, wordCount);
      const evaluated = evaluatePhraseCongruence(
        text,
        startSec,
        endSec,
        snapshot,
        analyzerRef.current.getBaselineEnergyDb(),
        settings
      );

      segmentsRef.current = [...segmentsRef.current, evaluated.segment];
      setSegments(segmentsRef.current);

      if (evaluated.alerts.length > 0) {
        alertsRef.current = [...alertsRef.current, ...evaluated.alerts];
        setAlerts(alertsRef.current);
        const penaltySum = evaluated.alerts.reduce((acc, a) => acc + a.penalty, 0);
        runningCongRef.current = Math.max(32, runningCongRef.current - penaltySum * 0.75);
        runningConfRef.current = Math.max(38, runningConfRef.current - evaluated.alerts.length * 4.5);
      } else {
        runningCongRef.current = Math.min(99, runningCongRef.current + 2.8);
        runningConfRef.current = Math.min(98, runningConfRef.current + 2.0);
      }

      if (evaluated.segment.fillers.length > 0) {
        runningConfRef.current = Math.max(35, runningConfRef.current - evaluated.segment.fillers.length * 2.5);
      }

      const fullText = segmentsRef.current.map((s) => s.text).join(' ');
      const probe = generateDynamicFollowUp(fullText);
      if (probe && probe !== lastProbeRef.current) {
        lastProbeRef.current = probe;
        setFollowUpProbe(probe);
      }
    },
    [settings]
  );

  const startSpeechRecognition = useCallback(() => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setSpeechSupported(false);
      return;
    }
    setSpeechSupported(true);
    try {
      const rec = new Ctor();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = 'en-US';
      isManualStoppingRef.current = false;

      rec.onresult = (event) => {
        if (phaseRef.current !== 'recording') return;
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          const transcript = result[0]?.transcript || '';
          if (result.isFinal) {
            commitFinalPhrase(transcript);
          } else {
            interim += transcript;
          }
        }
        setInterimText(interim);
      };

      rec.onerror = (ev) => {
        if (ev.error === 'not-allowed') {
          setError('Microphone transcription permission was denied. You can still use the live manual transcript input below.');
        }
      };

      rec.onend = () => {
        if (!isManualStoppingRef.current && phaseRef.current === 'recording') {
          try {
            rec.start();
          } catch {
            // ignore restart race
          }
        }
      };

      rec.start();
      recognitionRef.current = rec;
    } catch {
      setSpeechSupported(false);
    }
  }, [commitFinalPhrase]);

  const beginRecordingInternal = useCallback(async () => {
    setError(null);
    chunksRef.current = [];
    segmentsRef.current = [];
    alertsRef.current = [];
    timelineRef.current = [];
    elapsedRef.current = 0;
    phraseStartRef.current = 0;
    runningConfRef.current = 82;
    runningCongRef.current = 92;
    totalWordsRef.current = 0;
    voicedSecondsRef.current = 0;
    sampleCounterRef.current = 0;
    lastProbeRef.current = null;
    setSegments([]);
    setAlerts([]);
    setTimeline([]);
    setInterimText('');
    setElapsedSec(0);
    setFollowUpProbe(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: false,
        },
        video: settings.enableCamera ? { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 360 } } : false,
      });

      mediaStreamRef.current = stream;
      if (settings.enableCamera && stream.getVideoTracks().length > 0) {
        setVideoStream(stream);
      }

      analyzerRef.current.attachStream(stream);

      // Start MediaRecorder for audio playback in the post-session report
      const audioOnlyStream = new MediaStream(stream.getAudioTracks());
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : '';
      const recorder = mimeType
        ? new MediaRecorder(audioOnlyStream, { mimeType })
        : new MediaRecorder(audioOnlyStream);
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.start(500);
      recorderRef.current = recorder;

      setPhase('recording');
      phaseRef.current = 'recording';

      startSpeechRecognition();

      // 20Hz DSP audio sampling
      sampleTimerRef.current = window.setInterval(() => {
        if (phaseRef.current !== 'recording') return;
        elapsedRef.current += 0.05;
        sampleCounterRef.current++;
        const frame = analyzerRef.current.sample(elapsedRef.current);
        if (frame.isVoiced) {
          voicedSecondsRef.current += 0.05;
        }
        // Throttle React UI state updates to ~10Hz
        if (sampleCounterRef.current % 2 === 0) {
          const mins = Math.max(0.1, elapsedRef.current / 60);
          const currentWpm = totalWordsRef.current > 0 ? Math.round(totalWordsRef.current / mins) : 0;
          const pauses = analyzerRef.current.getPauses();
          const fillerCount = segmentsRef.current.reduce((a, s) => a + s.fillers.length, 0);
          const hedgeCount = segmentsRef.current.reduce((a, s) => a + s.hedges.length, 0);

          setTelemetry({
            pitchHz: Math.round(frame.pitchHz),
            energyDb: Number(frame.energyDb.toFixed(1)),
            isVoiced: frame.isVoiced,
            currentWpm,
            confidence: Math.round(runningConfRef.current),
            congruence: Math.round(runningCongRef.current),
            fillers: fillerCount,
            hedges: hedgeCount,
            thoughtfulPauses: pauses.filter((p) => p.kind === 'thoughtful').length,
            longPauses: pauses.filter((p) => p.kind === 'long').length,
          });
        }
      }, 50);

      // 1Hz timeline aggregation
      tickTimerRef.current = window.setInterval(() => {
        if (phaseRef.current !== 'recording') return;
        const sec = Math.round(elapsedRef.current);
        setElapsedSec(sec);
        const recentFrames = analyzerRef.current.getFrames().slice(-20);
        const pitched = recentFrames.filter((f) => f.pitchHz > 0);
        const avgPitch =
          pitched.length > 0 ? Math.round(pitched.reduce((a, f) => a + f.pitchHz, 0) / pitched.length) : 0;
        const avgEnergy =
          recentFrames.length > 0
            ? Number((recentFrames.reduce((a, f) => a + f.energyDb, 0) / recentFrames.length).toFixed(1))
            : -60;
        const mins = Math.max(0.1, elapsedRef.current / 60);
        const wpm = totalWordsRef.current > 0 ? Math.round(totalWordsRef.current / mins) : 0;
        const recentAlerts = alertsRef.current.filter((a) => sec - a.timestampSec <= 2 && sec >= a.timestampSec).length;

        const point: TimelinePoint = {
          timeSec: sec,
          confidence: Math.round(runningConfRef.current),
          congruence: Math.round(runningCongRef.current),
          pitchHz: avgPitch,
          energyDb: avgEnergy,
          wpm,
          isSpeaking: recentFrames.some((f) => f.isVoiced),
          alertCount: recentAlerts,
        };
        timelineRef.current = [...timelineRef.current, point];
        setTimeline(timelineRef.current);
      }, 1000);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to access microphone.';
      setError(`Microphone access required: ${msg}. You can grant mic permission or explore the Sample Reports anytime.`);
      setPhase('idle');
    }
  }, [settings.enableCamera, startSpeechRecognition]);

  const startSession = useCallback(
    (skipPrep = false) => {
      setError(null);
      if (!skipPrep && settings.prepSeconds > 0) {
        setPhase('prep');
        setPrepRemaining(settings.prepSeconds);
        let left = settings.prepSeconds;
        prepTimerRef.current = window.setInterval(() => {
          left--;
          if (left <= 0) {
            if (prepTimerRef.current) {
              window.clearInterval(prepTimerRef.current);
              prepTimerRef.current = null;
            }
            beginRecordingInternal();
          } else {
            setPrepRemaining(left);
          }
        }, 1000);
      } else {
        beginRecordingInternal();
      }
    },
    [beginRecordingInternal, settings.prepSeconds]
  );

  const skipPrepNow = useCallback(() => {
    if (prepTimerRef.current) {
      window.clearInterval(prepTimerRef.current);
      prepTimerRef.current = null;
    }
    beginRecordingInternal();
  }, [beginRecordingInternal]);

  const togglePause = useCallback(() => {
    if (phaseRef.current === 'recording') {
      setPhase('paused');
      phaseRef.current = 'paused';
      try {
        recorderRef.current?.pause();
      } catch {
        // ignore
      }
      isManualStoppingRef.current = true;
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
    } else if (phaseRef.current === 'paused') {
      setPhase('recording');
      phaseRef.current = 'recording';
      try {
        recorderRef.current?.resume();
      } catch {
        // ignore
      }
      startSpeechRecognition();
    }
  }, [startSpeechRecognition]);

  const addManualPhrase = useCallback(
    (text: string) => {
      if (text.trim()) {
        commitFinalPhrase(text);
      }
    },
    [commitFinalPhrase]
  );

  const stopAndFinalize = useCallback((): Promise<{ record: SessionRecord; audioUrl: string | null }> => {
    setPhase('finishing');
    phaseRef.current = 'finishing';

    if (interimText.trim()) {
      commitFinalPhrase(interimText);
      setInterimText('');
    }

    return new Promise((resolve) => {
      const finalizeRecord = (audioUrl: string | null) => {
        const durationSec = Math.max(2, Math.round(elapsedRef.current));
        const pauses = analyzerRef.current.getPauses();
        const thoughtful = pauses.filter((p) => p.kind === 'thoughtful').length;
        const longPauses = pauses.filter((p) => p.kind === 'long').length;
        const talkRatio = voicedSecondsRef.current / Math.max(1, elapsedRef.current);
        const finalSegs = segmentsRef.current;
        const finalAlerts = alertsRef.current;
        const fullTranscript = finalSegs.map((s) => s.text).join(' ');

        const metrics = computeSessionSummary(
          durationSec,
          finalSegs,
          finalAlerts,
          longPauses,
          thoughtful,
          talkRatio,
          settings
        );

        const aiCritique = buildLocalCritique(question, metrics, finalAlerts, fullTranscript);
        const followUpPrompts = [aiCritique.followUpQuestion];
        if (lastProbeRef.current && lastProbeRef.current !== aiCritique.followUpQuestion) {
          followUpPrompts.push(lastProbeRef.current);
        }

        const record: SessionRecord = {
          id: `sess-${Date.now()}`,
          createdAt: new Date().toISOString(),
          question,
          durationSec,
          metrics,
          timeline: timelineRef.current,
          segments: finalSegs,
          alerts: finalAlerts,
          fullTranscript,
          followUpPrompts,
          aiCritique,
          hasRecording: Boolean(audioUrl),
        };

        cleanupMedia();
        setPhase('idle');
        resolve({ record, audioUrl });
      };

      const rec = recorderRef.current;
      if (rec && rec.state !== 'inactive') {
        rec.onstop = () => {
          const blob = new Blob(chunksRef.current, { type: rec.mimeType || 'audio/webm' });
          const url = blob.size > 200 ? URL.createObjectURL(blob) : null;
          finalizeRecord(url);
        };
        try {
          rec.stop();
        } catch {
          finalizeRecord(null);
        }
      } else {
        finalizeRecord(null);
      }
    });
  }, [cleanupMedia, commitFinalPhrase, interimText, question, settings]);

  const cancelSession = useCallback(() => {
    cleanupMedia();
    setPhase('idle');
    setInterimText('');
    setElapsedSec(0);
    setPrepRemaining(0);
  }, [cleanupMedia]);

  const getWaveformBuffer = useCallback(() => analyzerRef.current.getWaveformBuffer(), []);

  return {
    phase,
    prepRemaining,
    elapsedSec,
    error,
    speechSupported,
    interimText,
    segments,
    alerts,
    timeline,
    followUpProbe,
    videoStream,
    telemetry,
    startSession,
    skipPrepNow,
    togglePause,
    stopAndFinalize,
    cancelSession,
    addManualPhrase,
    getWaveformBuffer,
  };
}

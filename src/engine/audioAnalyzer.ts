import type { AcousticSnapshot } from '../types/session';

export interface AudioFrame {
  timeSec: number;
  pitchHz: number; // 0 if unvoiced
  energyDb: number; // -60 to 0 dBFS
  rms: number;
  isVoiced: boolean;
}

export interface PauseEvent {
  startSec: number;
  endSec: number;
  durationSec: number;
  kind: 'thoughtful' | 'long';
}

/**
 * Real-time browser-native Web Audio API DSP engine.
 * Extracts fundamental frequency (F0 via normalized autocorrelation),
 * RMS energy in dBFS, pause durations, uptalk pitch slope, and trailing-off energy slope.
 */
export class AudioAnalyzer {
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private timeDomainBuffer = new Float32Array(2048);
  private frames: AudioFrame[] = [];
  private pauses: PauseEvent[] = [];
  private lastVoicedTimeSec = 0;
  private inPause = false;
  private pauseStartSec = 0;
  private baselineEnergyDb = -26;
  private baselineSamples: number[] = [];

  public attachStream(stream: MediaStream): void {
    this.detach();
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.audioCtx = new AudioCtx();
    this.analyser = this.audioCtx.createAnalyser();
    this.analyser.fftSize = 2048;
    this.analyser.smoothingTimeConstant = 0.25;
    this.timeDomainBuffer = new Float32Array(this.analyser.fftSize);
    this.source = this.audioCtx.createMediaStreamSource(stream);
    this.source.connect(this.analyser);
    this.reset();
  }

  public reset(): void {
    this.frames = [];
    this.pauses = [];
    this.lastVoicedTimeSec = 0;
    this.inPause = false;
    this.pauseStartSec = 0;
    this.baselineEnergyDb = -26;
    this.baselineSamples = [];
  }

  public detach(): void {
    try {
      this.source?.disconnect();
    } catch {
      // ignore disconnect race
    }
    if (this.audioCtx && this.audioCtx.state !== 'closed') {
      this.audioCtx.close().catch(() => {});
    }
    this.source = null;
    this.analyser = null;
    this.audioCtx = null;
  }

  public getWaveformBuffer(): Float32Array | null {
    if (!this.analyser) return null;
    this.analyser.getFloatTimeDomainData(this.timeDomainBuffer);
    return this.timeDomainBuffer;
  }

  /**
   * Sample the current audio frame at session elapsed time (call ~15-20 Hz or rAF).
   */
  public sample(elapsedSec: number): AudioFrame {
    if (!this.analyser || !this.audioCtx) {
      return { timeSec: elapsedSec, pitchHz: 0, energyDb: -60, rms: 0, isVoiced: false };
    }

    this.analyser.getFloatTimeDomainData(this.timeDomainBuffer);

    let sumSq = 0;
    for (let i = 0; i < this.timeDomainBuffer.length; i++) {
      const v = this.timeDomainBuffer[i];
      sumSq += v * v;
    }
    const rms = Math.sqrt(sumSq / this.timeDomainBuffer.length);
    const energyDb = rms > 0.0005 ? Math.max(-60, Math.min(0, 20 * Math.log10(rms))) : -60;
    const isVoiced = rms > 0.014 && energyDb > -38;

    let pitchHz = 0;
    if (isVoiced) {
      const detected = autoCorrelatePitch(this.timeDomainBuffer, this.audioCtx.sampleRate);
      if (detected >= 75 && detected <= 420) {
        pitchHz = detected;
      }
      // Track rolling adaptive speaking energy baseline
      if (this.baselineSamples.length < 180) {
        this.baselineSamples.push(energyDb);
      } else {
        this.baselineSamples[this.frames.length % 180] = energyDb;
      }
      const sum = this.baselineSamples.reduce((a, b) => a + b, 0);
      this.baselineEnergyDb = sum / this.baselineSamples.length;
    }

    // Pause / silence state machine
    if (isVoiced) {
      if (this.inPause) {
        const dur = elapsedSec - this.pauseStartSec;
        if (dur >= 0.65 && dur <= 1.9 && this.lastVoicedTimeSec > 0.2) {
          this.pauses.push({ startSec: this.pauseStartSec, endSec: elapsedSec, durationSec: dur, kind: 'thoughtful' });
        } else if (dur > 2.2 && this.lastVoicedTimeSec > 0.2) {
          this.pauses.push({ startSec: this.pauseStartSec, endSec: elapsedSec, durationSec: dur, kind: 'long' });
        }
        this.inPause = false;
      }
      this.lastVoicedTimeSec = elapsedSec;
    } else if (this.lastVoicedTimeSec > 0.2 && !this.inPause && elapsedSec - this.lastVoicedTimeSec > 0.35) {
      this.inPause = true;
      this.pauseStartSec = this.lastVoicedTimeSec;
    }

    const frame: AudioFrame = {
      timeSec: elapsedSec,
      pitchHz,
      energyDb,
      rms,
      isVoiced,
    };

    this.frames.push(frame);
    // Cap memory at ~15 minutes of 20Hz samples (18k frames)
    if (this.frames.length > 18000) {
      this.frames.shift();
    }
    return frame;
  }

  public getBaselineEnergyDb(): number {
    return this.baselineEnergyDb;
  }

  public getPauses(): PauseEvent[] {
    return this.pauses;
  }

  public getFrames(): AudioFrame[] {
    return this.frames;
  }

  public getLastPauseBefore(timeSec: number): number {
    const recent = [...this.pauses].reverse().find((p) => p.endSec <= timeSec + 0.5 && timeSec - p.endSec <= 4.5);
    return recent ? recent.durationSec : 0;
  }

  /**
   * Compute acoustic snapshot for a specific phrase window.
   */
  public getWindowSnapshot(startSec: number, endSec: number, wordCount: number): AcousticSnapshot {
    const slice = this.frames.filter((f) => f.timeSec >= startSec - 0.15 && f.timeSec <= endSec + 0.15);
    const durationSec = Math.max(0.8, endSec - startSec);
    const speakingRateWpm = Math.round((wordCount / durationSec) * 60);
    const pauseBeforeSec = this.getLastPauseBefore(startSec);

    if (slice.length === 0) {
      return {
        pitchHz: 0,
        pitchStdHz: 0,
        energyDb: -40,
        energySlopeDb: 0,
        uptalkSlopeHz: 0,
        speakingRateWpm,
        pauseBeforeSec,
        voicedRatio: 0,
      };
    }

    const voiced = slice.filter((f) => f.isVoiced);
    const pitched = voiced.filter((f) => f.pitchHz > 0);
    const voicedRatio = voiced.length / slice.length;

    const meanEnergy =
      voiced.length > 0
        ? voiced.reduce((acc, f) => acc + f.energyDb, 0) / voiced.length
        : slice.reduce((acc, f) => acc + f.energyDb, 0) / slice.length;

    const meanPitch = pitched.length > 0 ? pitched.reduce((acc, f) => acc + f.pitchHz, 0) / pitched.length : 0;
    const pitchStdHz =
      pitched.length > 2
        ? Math.sqrt(pitched.reduce((acc, f) => acc + Math.pow(f.pitchHz - meanPitch, 2), 0) / pitched.length)
        : 0;

    // Energy slope (tail 30% vs start 30%)
    let energySlopeDb = 0;
    if (voiced.length >= 6) {
      const k = Math.max(2, Math.floor(voiced.length * 0.3));
      const headAvg = voiced.slice(0, k).reduce((a, b) => a + b.energyDb, 0) / k;
      const tailAvg = voiced.slice(-k).reduce((a, b) => a + b.energyDb, 0) / k;
      energySlopeDb = Number((tailAvg - headAvg).toFixed(1));
    }

    // Terminal pitch slope for uptalk detection (last 30% vs mid 35%)
    let uptalkSlopeHz = 0;
    if (pitched.length >= 6) {
      const tailCount = Math.max(2, Math.floor(pitched.length * 0.3));
      const midStart = Math.max(0, Math.floor(pitched.length * 0.35));
      const midEnd = Math.max(midStart + 1, pitched.length - tailCount);
      const midSlice = pitched.slice(midStart, midEnd);
      const tailSlice = pitched.slice(-tailCount);
      if (midSlice.length > 0 && tailSlice.length > 0) {
        const midPitch = midSlice.reduce((a, b) => a + b.pitchHz, 0) / midSlice.length;
        const tailPitch = tailSlice.reduce((a, b) => a + b.pitchHz, 0) / tailSlice.length;
        uptalkSlopeHz = Number((tailPitch - midPitch).toFixed(1));
      }
    }

    return {
      pitchHz: Math.round(meanPitch),
      pitchStdHz: Number(pitchStdHz.toFixed(1)),
      energyDb: Number(meanEnergy.toFixed(1)),
      energySlopeDb,
      uptalkSlopeHz,
      speakingRateWpm: Math.max(40, Math.min(260, speakingRateWpm)),
      pauseBeforeSec: Number(pauseBeforeSec.toFixed(1)),
      voicedRatio: Number(voicedRatio.toFixed(2)),
    };
  }
}

/**
 * Normalized autocorrelation pitch detector (McLeod-inspired simplified parabolic interpolation).
 */
function autoCorrelatePitch(buffer: Float32Array, sampleRate: number): number {
  const size = buffer.length;
  let rms = 0;
  for (let i = 0; i < size; i++) {
    rms += buffer[i] * buffer[i];
  }
  rms = Math.sqrt(rms / size);
  if (rms < 0.015) return -1;

  // Trim quiet edges
  let r1 = 0;
  let r2 = size - 1;
  const threshold = 0.2;
  for (let i = 0; i < size / 2; i++) {
    if (Math.abs(buffer[i]) < threshold) {
      r1 = i;
      break;
    }
  }
  for (let i = 1; i < size / 2; i++) {
    if (Math.abs(buffer[size - i]) < threshold) {
      r2 = size - i;
      break;
    }
  }

  const trimmed = buffer.slice(r1, r2);
  const len = trimmed.length;
  if (len < 64) return -1;

  const minLag = Math.floor(sampleRate / 420); // ~420 Hz max
  const maxLag = Math.min(len - 1, Math.floor(sampleRate / 75)); // ~75 Hz min

  const c = new Float32Array(maxLag + 1);
  for (let lag = minLag; lag <= maxLag; lag++) {
    let sum = 0;
    for (let i = 0; i < len - lag; i++) {
      sum += trimmed[i] * trimmed[i + lag];
    }
    c[lag] = sum;
  }

  // Find peak lag after first positive slope
  let bestLag = -1;
  let bestVal = -Infinity;
  for (let lag = minLag; lag <= maxLag; lag++) {
    if (c[lag] > bestVal) {
      bestVal = c[lag];
      bestLag = lag;
    }
  }

  if (bestLag <= minLag || bestLag >= maxLag) return -1;

  // Reject weak periodicity (noise/fricatives)
  let zeroLagEnergy = 0;
  for (let i = 0; i < len; i++) zeroLagEnergy += trimmed[i] * trimmed[i];
  if (bestVal < zeroLagEnergy * 0.42) return -1;

  // Parabolic interpolation for sub-sample precision
  const x1 = c[bestLag - 1];
  const x2 = c[bestLag];
  const x3 = c[bestLag + 1];
  const denom = 2 * x2 - x1 - x3;
  const shift = denom !== 0 ? (x3 - x1) / (2 * denom) : 0;
  const refinedLag = bestLag + shift;
  if (refinedLag <= 0) return -1;

  return sampleRate / refinedLag;
}

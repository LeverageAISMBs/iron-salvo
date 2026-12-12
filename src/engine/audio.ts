import type { WeaponId } from '../types/game';

type MusicTheme = 'TITLE' | 'JUNGLE' | 'REFINERY' | 'MONASTERY' | 'MEGACITY' | 'ORBITAL' | 'BOSS';

interface PatternTheme {
  bpm: number;
  bass: readonly number[];
  lead: readonly number[];
}

const NOTE_FREQ = {
  C2: 65.41, D2: 73.42, E2: 82.41, F2: 87.31, G2: 98.0, A2: 110.0, Bb2: 116.54, B2: 123.47,
  C3: 130.81, D3: 146.83, Eb3: 155.56, E3: 164.81, F3: 174.61, G3: 196.0, Ab3: 207.65, A3: 220.0, Bb3: 233.08, B3: 246.94,
  C4: 261.63, D4: 293.66, Eb4: 311.13, E4: 329.63, F4: 349.23, G4: 392.0, Ab4: 415.3, A4: 440.0, Bb4: 466.16, B4: 493.88,
  C5: 523.25, D5: 587.33, Eb5: 622.25, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0,
} as const;

const MUSIC_PATTERNS: Record<MusicTheme, PatternTheme> = {
  TITLE: {
    bpm: 132,
    bass: [NOTE_FREQ.E2, 0, NOTE_FREQ.E2, NOTE_FREQ.G2, NOTE_FREQ.A2, 0, NOTE_FREQ.B2, 0, NOTE_FREQ.C3, 0, NOTE_FREQ.B2, 0, NOTE_FREQ.A2, 0, NOTE_FREQ.G2, NOTE_FREQ.B2],
    lead: [NOTE_FREQ.E4, 0, NOTE_FREQ.G4, NOTE_FREQ.B4, NOTE_FREQ.E5, 0, NOTE_FREQ.D5, NOTE_FREQ.B4, NOTE_FREQ.C5, 0, NOTE_FREQ.B4, NOTE_FREQ.A4, NOTE_FREQ.G4, NOTE_FREQ.A4, NOTE_FREQ.B4, 0],
  },
  JUNGLE: {
    bpm: 146,
    bass: [NOTE_FREQ.A2, NOTE_FREQ.A2, 0, NOTE_FREQ.A2, NOTE_FREQ.C3, 0, NOTE_FREQ.D3, 0, NOTE_FREQ.E2, NOTE_FREQ.E2, 0, NOTE_FREQ.G2, NOTE_FREQ.A2, 0, NOTE_FREQ.G2, NOTE_FREQ.E2],
    lead: [NOTE_FREQ.A4, NOTE_FREQ.C5, NOTE_FREQ.E5, 0, NOTE_FREQ.D5, NOTE_FREQ.C5, NOTE_FREQ.A4, 0, NOTE_FREQ.G4, NOTE_FREQ.A4, NOTE_FREQ.C5, NOTE_FREQ.D5, NOTE_FREQ.E5, 0, NOTE_FREQ.G5, NOTE_FREQ.E5],
  },
  REFINERY: {
    bpm: 154,
    bass: [NOTE_FREQ.D2, NOTE_FREQ.D2, NOTE_FREQ.F2, NOTE_FREQ.D2, NOTE_FREQ.G2, NOTE_FREQ.D2, NOTE_FREQ.A2, 0, NOTE_FREQ.D2, NOTE_FREQ.D2, NOTE_FREQ.F2, NOTE_FREQ.G2, NOTE_FREQ.Bb2, 0, NOTE_FREQ.A2, NOTE_FREQ.G2],
    lead: [NOTE_FREQ.D4, 0, NOTE_FREQ.F4, NOTE_FREQ.A4, NOTE_FREQ.D5, 0, NOTE_FREQ.C5, NOTE_FREQ.A4, NOTE_FREQ.Bb4, 0, NOTE_FREQ.A4, NOTE_FREQ.G4, NOTE_FREQ.F4, NOTE_FREQ.G4, NOTE_FREQ.A4, 0],
  },
  MONASTERY: {
    bpm: 136,
    bass: [NOTE_FREQ.C2, 0, NOTE_FREQ.G2, 0, NOTE_FREQ.Eb3, 0, NOTE_FREQ.D3, 0, NOTE_FREQ.C2, 0, NOTE_FREQ.Bb2, 0, NOTE_FREQ.Ab3, 0, NOTE_FREQ.G2, 0],
    lead: [NOTE_FREQ.C5, NOTE_FREQ.Bb4, NOTE_FREQ.G4, 0, NOTE_FREQ.Eb4, NOTE_FREQ.F4, NOTE_FREQ.G4, 0, NOTE_FREQ.Ab4, NOTE_FREQ.G4, NOTE_FREQ.F4, NOTE_FREQ.Eb4, NOTE_FREQ.D4, 0, NOTE_FREQ.G4, 0],
  },
  MEGACITY: {
    bpm: 162,
    bass: [NOTE_FREQ.F2, NOTE_FREQ.F2, NOTE_FREQ.Ab3, NOTE_FREQ.F2, NOTE_FREQ.Bb2, NOTE_FREQ.F2, NOTE_FREQ.C3, NOTE_FREQ.Bb2, NOTE_FREQ.F2, NOTE_FREQ.F2, NOTE_FREQ.Eb3, NOTE_FREQ.C3, NOTE_FREQ.Bb2, NOTE_FREQ.Ab3, NOTE_FREQ.G2, NOTE_FREQ.C3],
    lead: [NOTE_FREQ.F4, NOTE_FREQ.Ab4, NOTE_FREQ.C5, NOTE_FREQ.Eb5, NOTE_FREQ.F5, 0, NOTE_FREQ.Eb5, NOTE_FREQ.C5, NOTE_FREQ.Bb4, NOTE_FREQ.C5, NOTE_FREQ.Eb5, 0, NOTE_FREQ.C5, NOTE_FREQ.Bb4, NOTE_FREQ.Ab4, NOTE_FREQ.G4],
  },
  ORBITAL: {
    bpm: 168,
    bass: [NOTE_FREQ.E2, NOTE_FREQ.E2, NOTE_FREQ.G2, NOTE_FREQ.E2, NOTE_FREQ.B2, NOTE_FREQ.E2, NOTE_FREQ.C3, NOTE_FREQ.B2, NOTE_FREQ.E2, NOTE_FREQ.E2, NOTE_FREQ.A2, NOTE_FREQ.G2, NOTE_FREQ.F2, NOTE_FREQ.G2, NOTE_FREQ.B2, NOTE_FREQ.E2],
    lead: [NOTE_FREQ.E5, 0, NOTE_FREQ.B4, NOTE_FREQ.E5, NOTE_FREQ.G5, 0, NOTE_FREQ.E5, NOTE_FREQ.D5, NOTE_FREQ.C5, NOTE_FREQ.B4, NOTE_FREQ.A4, NOTE_FREQ.B4, NOTE_FREQ.G4, NOTE_FREQ.A4, NOTE_FREQ.B4, NOTE_FREQ.E5],
  },
  BOSS: {
    bpm: 174,
    bass: [NOTE_FREQ.E2, NOTE_FREQ.E2, NOTE_FREQ.F2, NOTE_FREQ.E2, NOTE_FREQ.G2, NOTE_FREQ.E2, NOTE_FREQ.Bb2, NOTE_FREQ.A2, NOTE_FREQ.E2, NOTE_FREQ.E2, NOTE_FREQ.F2, NOTE_FREQ.G2, NOTE_FREQ.Bb2, NOTE_FREQ.A2, NOTE_FREQ.G2, NOTE_FREQ.F2],
    lead: [NOTE_FREQ.E5, NOTE_FREQ.F5, NOTE_FREQ.E5, NOTE_FREQ.D5, NOTE_FREQ.E5, 0, NOTE_FREQ.G5, NOTE_FREQ.E5, NOTE_FREQ.Bb4, NOTE_FREQ.E5, NOTE_FREQ.F5, NOTE_FREQ.E5, NOTE_FREQ.D5, NOTE_FREQ.C5, NOTE_FREQ.B4, 0],
  },
};

class ChiptuneAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private volume = 0.6;
  private muted = false;
  private currentTheme: MusicTheme | null = null;
  private stepIdx = 0;
  private stepTimer: number | null = null;
  private nextNoteTime = 0;
  private musicPaused = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume * 0.4;
      this.masterGain.connect(this.ctx.destination);
      this.noiseBuffer = this.createNoiseBuffer(this.ctx);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = sampleRate;
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  setVolume(vol: number, muted: boolean): void {
    this.volume = Math.max(0, Math.min(1, vol));
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(
        this.muted ? 0 : this.volume * 0.4,
        this.ctx.currentTime
      );
    }
  }

  unlock(): void {
    this.ensureContext();
  }

  private playTone(
    type: OscillatorType,
    freqStart: number,
    freqEnd: number,
    durationSec: number,
    gainLevel = 0.2,
    startDelaySec = 0
  ): void {
    if (this.muted || this.volume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const startTime = ctx.currentTime + Math.max(0, startDelaySec);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(30, freqStart), startTime);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), startTime + durationSec);
    }

    gain.gain.setValueAtTime(gainLevel, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + durationSec);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
    };
    osc.start(startTime);
    osc.stop(startTime + durationSec + 0.01);
  }

  private playNoise(
    durationSec: number,
    filterFreq: number,
    gainLevel = 0.25,
    startDelaySec = 0
  ): void {
    if (this.muted || this.volume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;

    const startTime = ctx.currentTime + Math.max(0, startDelaySec);
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, startTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainLevel, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + durationSec);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.onended = () => {
      src.disconnect();
      filter.disconnect();
      gain.disconnect();
    };
    src.start(startTime);
    src.stop(startTime + durationSec + 0.01);
  }

  playWeaponFire(weapon: WeaponId, level: 1 | 2 | 3): void {
    const pitchMod = 1 + (Math.random() - 0.5) * 0.08 + (level - 1) * 0.05;
    switch (weapon) {
      case 'WARDOG':
        this.playTone('square', 640 * pitchMod, 180, 0.065, 0.16);
        this.playNoise(0.035, 2200, 0.1);
        break;
      case 'HELLFAN':
        this.playNoise(0.11, 1600, 0.24);
        this.playTone('square', 320 * pitchMod, 90, 0.1, 0.18);
        break;
      case 'ARC_LANCE':
        this.playTone('sawtooth', 980 * pitchMod, 420, 0.11, 0.15);
        this.playTone('square', 1320 * pitchMod, 660, 0.09, 0.12);
        break;
      case 'BUZZSAW':
        this.playTone('sawtooth', 420 * pitchMod, 780, 0.09, 0.16);
        break;
      case 'HORNET':
        this.playTone('square', 520 * pitchMod, 880, 0.09, 0.14);
        this.playNoise(0.08, 2800, 0.12);
        break;
      case 'MAGMA':
        this.playNoise(0.08, 900, 0.16);
        break;
      case 'WIDOWMAKER':
        this.playTone('sawtooth', 1240, 110, 0.22, 0.24);
        this.playNoise(0.18, 2600, 0.22);
        break;
    }
  }

  playJump(): void {
    this.playTone('square', 240, 560, 0.09, 0.14);
  }

  playGrenadeThrow(): void {
    this.playTone('triangle', 360, 190, 0.09, 0.15);
  }

  playExplosion(big = false): void {
    this.playNoise(big ? 0.36 : 0.22, big ? 750 : 1100, big ? 0.36 : 0.25);
    this.playTone('triangle', big ? 130 : 170, 38, big ? 0.28 : 0.18, big ? 0.28 : 0.2);
  }

  playHit(): void {
    this.playTone('square', 440, 210, 0.04, 0.11);
  }

  playPickup(isOneUp = false): void {
    if (isOneUp) {
      this.playTone('square', NOTE_FREQ.C5, NOTE_FREQ.C5, 0.08, 0.18, 0);
      this.playTone('square', NOTE_FREQ.E5, NOTE_FREQ.E5, 0.08, 0.18, 0.075);
      this.playTone('square', NOTE_FREQ.G5, NOTE_FREQ.G5, 0.12, 0.18, 0.15);
      this.playTone('square', 1046.5, 1046.5, 0.2, 0.2, 0.23);
      return;
    }
    this.playTone('square', 440, 880, 0.09, 0.15, 0);
    this.playTone('square', 660, 1100, 0.1, 0.15, 0.06);
  }

  playPlayerDeath(): void {
    this.playNoise(0.28, 1200, 0.25);
    this.playTone('sawtooth', 420, 75, 0.36, 0.22);
  }

  playBossSiren(): void {
    for (let i = 0; i < 3; i++) {
      this.playTone('sawtooth', 360, 720, 0.22, 0.18, i * 0.32);
    }
  }

  playStageClear(): void {
    const notes = [NOTE_FREQ.C5, NOTE_FREQ.E5, NOTE_FREQ.G5, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone('square', n, n, 0.14, 0.18, idx * 0.11);
    });
  }

  playMenuBlip(confirm = false): void {
    if (confirm) {
      this.playTone('square', 580, 880, 0.08, 0.14);
    } else {
      this.playTone('square', 440, 440, 0.04, 0.1);
    }
  }

  startMusic(theme: MusicTheme): void {
    if (typeof window === 'undefined') return;
    if (this.currentTheme === theme && this.stepTimer !== null) return;
    this.stopMusic();
    this.currentTheme = theme;
    this.stepIdx = 0;
    this.musicPaused = false;
    this.nextNoteTime = this.ctx ? this.ctx.currentTime + 0.04 : 0;

    const pattern = MUSIC_PATTERNS[theme];
    const stepSec = 60 / pattern.bpm / 2;
    const scheduleAheadSec = 0.12;

    this.stepTimer = window.setInterval(() => {
      if (this.musicPaused || this.muted || this.volume <= 0.01) return;
      if (!this.ctx || this.ctx.state !== 'running') return;

      if (this.nextNoteTime < this.ctx.currentTime - stepSec * 2) {
        this.nextNoteTime = this.ctx.currentTime + 0.02;
      }

      while (this.nextNoteTime < this.ctx.currentTime + scheduleAheadSec) {
        const delay = Math.max(0, this.nextNoteTime - this.ctx.currentTime);
        const idx = this.stepIdx % pattern.bass.length;
        const bassNote = pattern.bass[idx] ?? 0;
        const leadNote = pattern.lead[idx] ?? 0;

        if (bassNote > 0) {
          this.playTone('triangle', bassNote, bassNote, stepSec * 0.85, 0.13, delay);
        }
        if (leadNote > 0) {
          this.playTone('square', leadNote, leadNote, stepSec * 0.7, 0.075, delay);
        }
        if (idx % 4 === 0) {
          this.playNoise(0.03, 900, 0.06, delay);
        } else if (idx % 2 === 1) {
          this.playNoise(0.02, 4200, 0.035, delay);
        }

        this.nextNoteTime += stepSec;
        this.stepIdx++;
      }
    }, 25);
  }

  setMusicPaused(paused: boolean): void {
    this.musicPaused = paused;
    if (!paused && this.ctx) {
      this.nextNoteTime = this.ctx.currentTime + 0.03;
    }
  }

  stopMusic(): void {
    if (typeof window !== 'undefined' && this.stepTimer !== null) {
      window.clearInterval(this.stepTimer);
      this.stepTimer = null;
    }
    this.currentTheme = null;
  }
}

export const audioEngine = new ChiptuneAudioEngine();

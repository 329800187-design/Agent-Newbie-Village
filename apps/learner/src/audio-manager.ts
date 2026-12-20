import {
  PHASE320_DEFAULT_AUDIO_SETTINGS,
  normalizePhase320AudioSettings,
  type Phase320AudioSettings,
} from "../../../packages/course-schema/src/phase320-product";

export type Phase320SoundId = "ui" | "run" | "success" | "failure" | "voice" | "bgm";

export interface Phase320PlaybackReceipt {
  sound: Phase320SoundId;
  status: "PLAYED" | "MUTED" | "UNAVAILABLE" | "BLOCKED";
  at: string;
}

/**
 * Offline sound feedback.  Short oscillator tones avoid shipping copyrighted
 * music while still giving a learner an immediate, testable response.  The
 * AudioContext is created lazily after a user gesture, so startup stays quiet.
 */
export class Phase320AudioManager {
  private settings: Phase320AudioSettings;
  private context?: AudioContext;
  private ambientTimer?: ReturnType<typeof setInterval>;
  private ambientRunning = false;
  private lastReceipt: Phase320PlaybackReceipt = { sound: "ui", status: "UNAVAILABLE", at: new Date(0).toISOString() };

  constructor(settings: unknown = PHASE320_DEFAULT_AUDIO_SETTINGS) {
    this.settings = normalizePhase320AudioSettings(settings);
  }

  getSettings(): Phase320AudioSettings {
    return { ...this.settings };
  }

  update(settings: unknown): Phase320AudioSettings {
    this.settings = normalizePhase320AudioSettings(settings);
    return this.getSettings();
  }

  getLastReceipt(): Phase320PlaybackReceipt {
    return { ...this.lastReceipt };
  }

  play(sound: Phase320SoundId): Phase320PlaybackReceipt {
    const at = new Date().toISOString();
    if (this.settings.muted) return this.receipt(sound, "MUTED", at);
    const context = this.getContext();
    if (!context) return this.receipt(sound, "UNAVAILABLE", at);
    const volume = this.volumeFor(sound);
    if (volume <= 0) return this.receipt(sound, "MUTED", at);
    try {
      if (context.state === "suspended") void context.resume();
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const now = context.currentTime;
      const duration = sound === "bgm" ? 0.48 : sound === "success" ? 0.24 : sound === "failure" ? 0.18 : 0.1;
      oscillator.type = sound === "voice" ? "triangle" : sound === "failure" ? "sawtooth" : "sine";
      oscillator.frequency.setValueAtTime(this.frequencyFor(sound), now);
      if (sound === "success") oscillator.frequency.linearRampToValueAtTime(this.frequencyFor(sound) * 1.25, now + duration);
      if (sound === "failure") oscillator.frequency.linearRampToValueAtTime(this.frequencyFor(sound) * 0.72, now + duration);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, volume * this.settings.masterVolume), now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start(now);
      oscillator.stop(now + duration + 0.02);
      return this.receipt(sound, "PLAYED", at);
    } catch {
      return this.receipt(sound, "BLOCKED", at);
    }
  }

  preview(sound: Phase320SoundId): Phase320PlaybackReceipt {
    if (sound === "bgm") this.startAmbient();
    return this.play(sound);
  }

  /** Start a low-volume, local ambient pulse after a user gesture. */
  startAmbient(): Phase320PlaybackReceipt {
    if (this.settings.muted || this.settings.bgmVolume <= 0) return this.receipt("bgm", "MUTED", new Date().toISOString());
    const first = this.play("bgm");
    if (first.status !== "PLAYED") return first;
    if (!this.ambientRunning) {
      this.ambientRunning = true;
      this.ambientTimer = setInterval(() => {
        if (this.settings.muted || this.settings.bgmVolume <= 0) return;
        this.play("bgm");
      }, 1400);
    }
    return first;
  }

  stopAmbient(): void {
    if (this.ambientTimer) clearInterval(this.ambientTimer);
    this.ambientTimer = undefined;
    this.ambientRunning = false;
  }

  dispose(): void {
    this.stopAmbient();
    void this.context?.close();
    this.context = undefined;
  }

  private receipt(sound: Phase320SoundId, status: Phase320PlaybackReceipt["status"], at: string): Phase320PlaybackReceipt {
    this.lastReceipt = { sound, status, at };
    return { ...this.lastReceipt };
  }

  private getContext(): AudioContext | undefined {
    if (this.context) return this.context;
    if (typeof window === "undefined") return undefined;
    const AudioContextCtor = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextCtor) return undefined;
    this.context = new AudioContextCtor();
    return this.context;
  }

  private volumeFor(sound: Phase320SoundId): number {
    if (sound === "bgm") return this.settings.bgmVolume;
    if (sound === "ui") return this.settings.uiVolume;
    if (sound === "run") return this.settings.runVolume;
    if (sound === "success") return this.settings.successVolume;
    if (sound === "failure") return this.settings.failureVolume;
    return this.settings.voiceVolume;
  }

  private frequencyFor(sound: Phase320SoundId): number {
    return ({ ui: 440, run: 330, success: 660, failure: 190, voice: 520, bgm: 262 } as Record<Phase320SoundId, number>)[sound];
  }
}

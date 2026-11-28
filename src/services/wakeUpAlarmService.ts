export interface WakeUpAlarmStatus {
  active: boolean;
  tier: 1 | 2 | 3 | 4;
  elapsedSeconds: number;
  mediaChannelActive: boolean;
}

// Minimal 100ms silent PCM WAV (8kHz mono 8-bit) to anchor HTML5 media playback channel
const SILENT_KEEPALIVE_WAV =
  'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQIAAAAAAA==';

class WakeUpAlarmEngine {
  private audioCtx: AudioContext | null = null;
  private keepAliveAudio: HTMLAudioElement | null = null;
  private pulseTimer: number | null = null;
  private startedAt: number | null = null;
  private active = false;
  private currentTier: 1 | 2 | 3 | 4 = 1;
  private listeners = new Set<(status: WakeUpAlarmStatus) => void>();
  private vibrationEnabled = true;

  private ensureAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctx) return null;

    if (!this.audioCtx || this.audioCtx.state === 'closed') {
      this.audioCtx = new Ctx();
    }
    return this.audioCtx;
  }

  private configureMediaAudioSession(): boolean {
    if (typeof navigator === 'undefined') return false;
    try {
      const navWithSession = navigator as Navigator & {
        audioSession?: { type: string };
      };
      if (navWithSession.audioSession) {
        navWithSession.audioSession.type = 'playback';
        return true;
      }
    } catch {
      // ignore unsupported browsers
    }
    return false;
  }

  private startKeepAliveMedia(): boolean {
    if (typeof Audio === 'undefined') return false;
    try {
      if (!this.keepAliveAudio) {
        const el = new Audio(SILENT_KEEPALIVE_WAV);
        el.loop = true;
        el.volume = 0.01;
        this.keepAliveAudio = el;
      }
      const playPromise = this.keepAliveAudio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // autoplay may require prior gesture
        });
      }
      return true;
    } catch {
      return false;
    }
  }

  private stopKeepAliveMedia(): void {
    if (this.keepAliveAudio) {
      try {
        this.keepAliveAudio.pause();
        this.keepAliveAudio.currentTime = 0;
      } catch {
        // ignore
      }
    }
  }

  /**
   * Call on user gestures (e.g., enabling Wake Me Up or starting tracking)
   * so Web Audio + media playback channel are unlocked before entering the 200m zone.
   */
  public unlock(): void {
    this.configureMediaAudioSession();
    const ctx = this.ensureAudioContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {
        // ignore if called outside gesture
      });
    }
    if (typeof Audio !== 'undefined') {
      try {
        if (!this.keepAliveAudio) {
          const el = new Audio(SILENT_KEEPALIVE_WAV);
          el.loop = true;
          el.volume = 0.01;
          this.keepAliveAudio = el;
        }
        const p = this.keepAliveAudio.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            if (!this.active) {
              this.keepAliveAudio?.pause();
            }
          }).catch(() => {
            // ignore
          });
        }
      } catch {
        // ignore
      }
    }
  }

  public subscribe(listener: (status: WakeUpAlarmStatus) => void): () => void {
    this.listeners.add(listener);
    listener(this.getStatus());
    return () => {
      this.listeners.delete(listener);
    };
  }

  public getStatus(): WakeUpAlarmStatus {
    const elapsedSeconds =
      this.active && this.startedAt !== null
        ? Math.max(0, Math.floor((Date.now() - this.startedAt) / 1000))
        : 0;
    return {
      active: this.active,
      tier: this.currentTier,
      elapsedSeconds,
      mediaChannelActive: this.active,
    };
  }

  private emit(): void {
    const snapshot = this.getStatus();
    for (const listener of this.listeners) {
      listener(snapshot);
    }
  }

  private computeTier(elapsedMs: number): 1 | 2 | 3 | 4 {
    if (elapsedMs >= 16000) return 4;
    if (elapsedMs >= 9000) return 3;
    if (elapsedMs >= 4000) return 2;
    return 1;
  }

  private playEscalatingPulse(tier: 1 | 2 | 3 | 4): void {
    const ctx = this.ensureAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {
        // ignore
      });
    }

    const tierConfigs: Record<
      1 | 2 | 3 | 4,
      {
        freqs: number[];
        gainPeak: number;
        stepSec: number;
        durationSec: number;
        wave: OscillatorType;
        vibrate: number[];
      }
    > = {
      1: {
        freqs: [784, 1046.5],
        gainPeak: 0.28,
        stepSec: 0.2,
        durationSec: 0.17,
        wave: 'triangle',
        vibrate: [250, 120, 250],
      },
      2: {
        freqs: [880, 1174.6, 1318.5],
        gainPeak: 0.5,
        stepSec: 0.16,
        durationSec: 0.14,
        wave: 'sawtooth',
        vibrate: [350, 100, 350],
      },
      3: {
        freqs: [987.8, 1480, 987.8, 1480],
        gainPeak: 0.74,
        stepSec: 0.14,
        durationSec: 0.12,
        wave: 'square',
        vibrate: [450, 100, 450, 100, 450],
      },
      4: {
        freqs: [1046.5, 1760, 1046.5, 1760, 1975.5],
        gainPeak: 0.96,
        stepSec: 0.11,
        durationSec: 0.1,
        wave: 'square',
        vibrate: [600, 90, 600, 90, 600],
      },
    };

    const cfg = tierConfigs[tier];
    const baseTime = ctx.currentTime + 0.01;

    cfg.freqs.forEach((freq, index) => {
      try {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = cfg.wave;
        osc.frequency.setValueAtTime(freq, baseTime + index * cfg.stepSec);

        const t0 = baseTime + index * cfg.stepSec;
        const t1 = t0 + cfg.durationSec;

        gain.gain.setValueAtTime(0.001, t0);
        gain.gain.exponentialRampToValueAtTime(cfg.gainPeak, t0 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t1);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t0);
        osc.stop(t1 + 0.01);
      } catch {
        // ignore audio scheduling edge errors
      }
    });

    if (
      this.vibrationEnabled &&
      typeof navigator !== 'undefined' &&
      typeof navigator.vibrate === 'function'
    ) {
      try {
        navigator.vibrate(cfg.vibrate);
      } catch {
        // ignore
      }
    }
  }

  public start(options?: {
    stopName?: string;
    vibrationEnabled?: boolean;
  }): void {
    this.vibrationEnabled = options?.vibrationEnabled ?? true;

    if (this.active) {
      this.emit();
      return;
    }

    this.configureMediaAudioSession();
    this.startKeepAliveMedia();

    this.active = true;
    this.startedAt = Date.now();
    this.currentTier = 1;

    if (
      typeof navigator !== 'undefined' &&
      'mediaSession' in navigator &&
      navigator.mediaSession
    ) {
      try {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: 'Wake Me Up — Final Stop Alarm',
          artist: options?.stopName ?? 'Smart Stop Guardian',
          album: 'Approaching Destination (200m)',
        });
        navigator.mediaSession.playbackState = 'playing';
        navigator.mediaSession.setActionHandler('pause', () => this.stop());
        navigator.mediaSession.setActionHandler('stop', () => this.stop());
      } catch {
        // ignore MediaSession errors
      }
    }

    this.playEscalatingPulse(1);
    this.emit();

    this.pulseTimer = window.setInterval(() => {
      if (!this.active || this.startedAt === null) return;
      const elapsedMs = Date.now() - this.startedAt;
      const nextTier = this.computeTier(elapsedMs);
      this.currentTier = nextTier;
      this.playEscalatingPulse(nextTier);
      this.emit();
    }, 1150);
  }

  public stop(): void {
    const wasActive = this.active;
    this.active = false;
    this.startedAt = null;
    this.currentTier = 1;

    if (this.pulseTimer !== null) {
      window.clearInterval(this.pulseTimer);
      this.pulseTimer = null;
    }

    this.stopKeepAliveMedia();

    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(0);
      } catch {
        // ignore
      }
    }

    if (
      typeof navigator !== 'undefined' &&
      'mediaSession' in navigator &&
      navigator.mediaSession
    ) {
      try {
        navigator.mediaSession.playbackState = 'none';
      } catch {
        // ignore
      }
    }

    if (wasActive) {
      this.emit();
    }
  }
}

export const wakeUpAlarmEngine = new WakeUpAlarmEngine();

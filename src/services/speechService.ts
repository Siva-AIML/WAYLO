import type { SupportedLanguage } from '../types/transit.ts';

interface SpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResult {
  readonly length: number;
  item(index: number): SpeechRecognitionAlternative;
  [index: number]: SpeechRecognitionAlternative;
  isFinal: boolean;
}

interface SpeechRecognitionResultList {
  readonly length: number;
  item(index: number): SpeechRecognitionResult;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionEvent extends Event {
  readonly results: SpeechRecognitionResultList;
}

interface SpeechRecognitionErrorEvent extends Event {
  readonly error: string;
}

interface BrowserSpeechRecognition extends EventTarget {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((ev: SpeechRecognitionEvent) => void) | null;
  onerror: ((ev: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

type SpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

function getRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function isSpeechRecognitionSupported(): boolean {
  return getRecognitionCtor() !== null;
}

export function startVoiceRecognition(options: {
  language: SupportedLanguage;
  onInterim: (text: string) => void;
  onFinal: (text: string) => void;
  onError: (reason: string) => void;
  onEnd: () => void;
}): () => void {
  const Ctor = getRecognitionCtor();
  if (!Ctor) {
    options.onError(
      options.language === 'ta'
        ? 'இந்த உலாவியில் குரல் உள்ளீடு ஆதரிக்கப்படவில்லை. கீழே தட்டச்சு செய்யவும்.'
        : 'Voice input is not supported in this browser. Please type your destination below.'
    );
    options.onEnd();
    return () => {};
  }

  const recognition = new Ctor();
  recognition.lang = options.language === 'ta' ? 'ta-IN' : 'en-IN';
  recognition.interimResults = true;
  recognition.maxAlternatives = 3;
  recognition.continuous = false;

  let finalized = false;

  recognition.onresult = (event) => {
    let interimText = '';
    let finalText = '';
    for (let i = 0; i < event.results.length; i++) {
      const result = event.results[i];
      const transcript = result[0]?.transcript ?? '';
      if (result.isFinal) {
        finalText += transcript;
      } else {
        interimText += transcript;
      }
    }
    if (interimText) {
      options.onInterim(interimText.trim());
    }
    if (finalText.trim()) {
      finalized = true;
      options.onFinal(finalText.trim());
    }
  };

  recognition.onerror = (event) => {
    if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
      options.onError(
        options.language === 'ta'
          ? 'மைக்ரோஃபோன் அனுமதி மறுக்கப்பட்டது. உலாவி அமைப்பில் அனுமதிக்கவும்.'
          : 'Microphone permission denied. Allow microphone access or type your stop.'
      );
    } else if (event.error === 'no-speech') {
      options.onError(
        options.language === 'ta'
          ? 'பேச்சு கேட்கவில்லை. மீண்டும் தட்டி தெளிவாகப் பேசவும்.'
          : 'No speech detected. Tap again and speak clearly.'
      );
    } else if (event.error !== 'aborted') {
      options.onError(
        options.language === 'ta'
          ? 'குரல் அங்கீகாரத்தில் சிக்கல். தட்டச்சு செய்து தேடவும்.'
          : `Voice recognition unavailable (${event.error}). Use text input below.`
      );
    }
  };

  recognition.onend = () => {
    if (!finalized) {
      options.onEnd();
    } else {
      options.onEnd();
    }
  };

  try {
    recognition.start();
  } catch {
    options.onError('Could not start microphone.');
    options.onEnd();
  }

  return () => {
    try {
      recognition.stop();
    } catch {
      // ignore
    }
  };
}

export function playAlertChime(urgent: boolean): void {
  if (typeof window === 'undefined') return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const tones = urgent ? [880, 1174, 880, 1174] : [660, 880];
    tones.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = urgent ? 'triangle' : 'sine';
      osc.frequency.value = freq;
      const startAt = ctx.currentTime + idx * 0.16;
      gain.gain.setValueAtTime(0.001, startAt);
      gain.gain.exponentialRampToValueAtTime(urgent ? 0.22 : 0.14, startAt + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, startAt + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startAt);
      osc.stop(startAt + 0.15);
    });
  } catch {
    // ignore autoplay restriction before user gesture
  }
}

export function triggerHapticAlert(pattern: number[]): boolean {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      return navigator.vibrate(pattern);
    } catch {
      return false;
    }
  }
  return false;
}

export function speakGuidance(
  text: string,
  language: SupportedLanguage,
  options: { enabled: boolean; volume: number; urgent?: boolean }
): void {
  if (!options.enabled || typeof window === 'undefined') return;
  if (!('speechSynthesis' in window)) return;

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const targetLocale = language === 'ta' ? 'ta-IN' : 'en-IN';
    utterance.lang = targetLocale;
    utterance.volume = Math.max(0.1, Math.min(1, options.volume));
    utterance.rate = options.urgent ? 0.98 : 0.94;
    utterance.pitch = 1.0;

    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find((v) => v.lang.toLowerCase() === targetLocale.toLowerCase()) ??
      voices.find((v) => v.lang.toLowerCase().startsWith(language)) ??
      voices.find((v) => v.lang.toLowerCase().startsWith('en'));

    if (preferred) {
      utterance.voice = preferred;
    }

    window.speechSynthesis.speak(utterance);
  } catch {
    // ignore speech synthesis restrictions
  }
}

export function cancelSpokenGuidance(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}


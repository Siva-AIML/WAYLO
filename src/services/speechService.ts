import type { NaturalVoiceName, SupportedLanguage } from '../types/transit.ts';
import { fetchTtsAudio } from './aiApi.ts';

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

const SPEECH_LOCALE_BY_LANG: Record<SupportedLanguage, string> = {
  en: 'en-IN',
  ta: 'ta-IN',
  hi: 'hi-IN',
  te: 'te-IN',
  kn: 'kn-IN',
  ml: 'ml-IN',
};

const MIC_UNSUPPORTED_MSG: Record<SupportedLanguage, string> = {
  en: 'Voice input is not supported in this browser. Please type your destination below.',
  ta: 'இந்த உலாவியில் குரல் உள்ளீடு ஆதரிக்கப்படவில்லை. கீழே தட்டச்சு செய்யவும்.',
  hi: 'इस ब्राउज़र में वॉइस इनपुट समर्थित नहीं है। कृपया नीचे टाइप करें।',
  te: 'ఈ బ్రౌజర్‌లో వాయిస్ ఇన్‌పుట్ సపోర్ట్ లేదు. దయచేసి క్రింద టైప్ చేయండి.',
  kn: 'ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಧ್ವನಿ ಇನ್‌ಪುಟ್ ಬೆಂಬಲಿತವಾಗಿಲ್ಲ. ದಯವಿಟ್ಟು ಕೆಳಗೆ ಟೈಪ್ ಮಾಡಿ.',
  ml: 'ഈ ബ്രൗസറിൽ വോയ്‌സ് ഇൻപുട്ട് പിന്തുണയ്ക്കുന്നില്ല. ദയവായി താഴെ ടൈപ്പ് ചെയ്യുക.',
};

const MIC_DENIED_MSG: Record<SupportedLanguage, string> = {
  en: 'Microphone permission denied. Allow microphone access or type your stop.',
  ta: 'மைக்ரோஃபோன் அனுமதி மறுக்கப்பட்டது. உலாவி அமைப்பில் அனுமதிக்கவும்.',
  hi: 'माइक्रोफ़ोन अनुमति अस्वीकार की गई। कृपया सेटिंग्स में अनुमति दें।',
  te: 'మైక్రోఫോన్ అనుమతి నిరాకరించబడింది. దయచేసి సెట్టింగ్స్‌లో అనుమతించండి.',
  kn: 'ಮೈಕ್ರೊಫೋನ್ ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ. ದಯವಿಟ್ಟು ಅನುಮತಿ ನೀಡಿ.',
  ml: 'മൈക്രോഫോൺ അനുമതി നിഷേധിച്ചു. ദയവായി അനുമതി നൽകുക.',
};

const MIC_NO_SPEECH_MSG: Record<SupportedLanguage, string> = {
  en: 'No speech detected. Tap again and speak clearly.',
  ta: 'பேச்சு கேட்கவில்லை. மீண்டும் தட்டி தெளிவாகப் பேசவும்.',
  hi: 'कोई आवाज़ सुनाई नहीं दी। फिर से टैप करें और साफ़ बोलें।',
  te: 'మాట వినిపించలేదు. మళ్లీ నొక్కి స్పష్టంగా మాట్లాడండి.',
  kn: 'ಧ್ವನಿ ಕೇಳಿಸಲಿಲ್ಲ. ಮತ್ತೆ ಒತ್ತಿ ಸ್ಪಷ್ಟವಾಗಿ ಮಾತನಾಡಿ.',
  ml: 'ശബ്ദം കേട്ടില്ല. വീണ്ടും ടാപ്പ് ചെയ്ത് വ്യക്തമായി സംസാരിക്കുക.',
};

export function getSpeechLocale(language: SupportedLanguage): string {
  return SPEECH_LOCALE_BY_LANG[language] ?? 'en-IN';
}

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
    options.onError(MIC_UNSUPPORTED_MSG[options.language] ?? MIC_UNSUPPORTED_MSG.en);
    options.onEnd();
    return () => {};
  }

  const recognition = new Ctor();
  recognition.lang = getSpeechLocale(options.language);
  recognition.interimResults = true;
  recognition.maxAlternatives = 3;
  recognition.continuous = false;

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
      options.onFinal(finalText.trim());
    }
  };

  recognition.onerror = (event) => {
    if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
      options.onError(MIC_DENIED_MSG[options.language] ?? MIC_DENIED_MSG.en);
    } else if (event.error === 'no-speech') {
      options.onError(MIC_NO_SPEECH_MSG[options.language] ?? MIC_NO_SPEECH_MSG.en);
    } else if (event.error !== 'aborted') {
      options.onError(
        `Voice recognition unavailable (${event.error}). Use text input below.`
      );
    }
  };

  recognition.onend = () => {
    options.onEnd();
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

// Shared neural TTS state & cache
let preferredVoiceName: NaturalVoiceName = 'Zephyr';
let activeAudioEl: HTMLAudioElement | null = null;
let activeSpeechToken = 0;
let sharedPlaybackCtx: AudioContext | null = null;
let activeBufferSource: AudioBufferSourceNode | null = null;
const ttsAudioCache = new Map<string, string>();
const MAX_TTS_CACHE = 60;

export function setPreferredVoiceName(voice?: NaturalVoiceName): void {
  if (voice) {
    preferredVoiceName = voice;
  }
}

export function unlockSpeechAudio(): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      if (!sharedPlaybackCtx || sharedPlaybackCtx.state === 'closed') {
        sharedPlaybackCtx = new AudioCtx();
      }
      if (sharedPlaybackCtx.state === 'suspended') {
        void sharedPlaybackCtx.resume();
      }
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
    }
  } catch {
    // ignore unlock failures
  }
}

function stopActiveAudioPlayback(): void {
  if (activeAudioEl) {
    try {
      activeAudioEl.pause();
      activeAudioEl.src = '';
    } catch {
      // ignore
    }
    activeAudioEl = null;
  }
  if (activeBufferSource) {
    try {
      activeBufferSource.stop();
      activeBufferSource.disconnect();
    } catch {
      // ignore
    }
    activeBufferSource = null;
  }
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

async function playWavBase64(base64Audio: string, volume: number, token: number): Promise<boolean> {
  if (token !== activeSpeechToken || typeof window === 'undefined') return false;
  const clampedVol = Math.max(0.1, Math.min(1, volume));

  // Primary: HTMLAudioElement with data URI (works seamlessly for 24kHz RIFF WAV)
  try {
    const audio = new Audio(`data:audio/wav;base64,${base64Audio}`);
    audio.volume = clampedVol;
    activeAudioEl = audio;
    await audio.play();
    return true;
  } catch {
    // Fallback to unlocked Web AudioContext decodeAudioData if HTMLAudio play failed
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return false;
      if (!sharedPlaybackCtx || sharedPlaybackCtx.state === 'closed') {
        sharedPlaybackCtx = new AudioCtx();
      }
      if (sharedPlaybackCtx.state === 'suspended') {
        await sharedPlaybackCtx.resume();
      }
      if (token !== activeSpeechToken) return false;

      const decoded = await sharedPlaybackCtx.decodeAudioData(base64ToArrayBuffer(base64Audio));
      if (token !== activeSpeechToken) return false;

      const src = sharedPlaybackCtx.createBufferSource();
      const gain = sharedPlaybackCtx.createGain();
      gain.gain.value = clampedVol;
      src.buffer = decoded;
      src.connect(gain);
      gain.connect(sharedPlaybackCtx.destination);
      activeBufferSource = src;
      src.onended = () => {
        if (activeBufferSource === src) {
          activeBufferSource = null;
        }
      };
      src.start();
      return true;
    } catch {
      return false;
    }
  }
}

function speakWithBrowserFallback(
  text: string,
  language: SupportedLanguage,
  options: { volume: number; urgent?: boolean }
): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

  try {
    window.speechSynthesis.cancel();
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }

    const utterance = new SpeechSynthesisUtterance(text);
    const targetLocale = getSpeechLocale(language);
    utterance.lang = targetLocale;
    utterance.volume = Math.max(0.1, Math.min(1, options.volume));
    utterance.rate = options.urgent ? 0.98 : 0.94;
    utterance.pitch = 1.0;

    const voices = window.speechSynthesis.getVoices();
    // Only bind a specific voice if it genuinely matches the requested language!
    // Never force an English SpeechSynthesisVoice onto Tamil/Hindi/Telugu/Kannada/Malayalam text.
    const preferred =
      voices.find((v) => v.lang.toLowerCase() === targetLocale.toLowerCase()) ??
      voices.find((v) => v.lang.toLowerCase().startsWith(language.toLowerCase()));

    if (preferred) {
      utterance.voice = preferred;
    }

    window.speechSynthesis.speak(utterance);
  } catch {
    // ignore speech synthesis restrictions
  }
}

export function speakGuidance(
  text: string,
  language: SupportedLanguage,
  options: {
    enabled: boolean;
    volume: number;
    urgent?: boolean;
    voiceName?: NaturalVoiceName;
  }
): void {
  if (!options.enabled || typeof window === 'undefined') return;
  const cleanText = text.trim();
  if (!cleanText) return;

  const token = ++activeSpeechToken;
  stopActiveAudioPlayback();
  if ('speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }

  const resolvedVoice = options.voiceName ?? preferredVoiceName;
  const cacheKey = `${resolvedVoice}:${language}:${Boolean(options.urgent)}:${cleanText}`;
  const cachedAudio = ttsAudioCache.get(cacheKey);

  if (cachedAudio) {
    void playWavBase64(cachedAudio, options.volume, token).then((ok) => {
      if (!ok && token === activeSpeechToken) {
        speakWithBrowserFallback(cleanText, language, options);
      }
    });
    return;
  }

  const isOnline = typeof navigator === 'undefined' || navigator.onLine !== false;
  if (!isOnline) {
    speakWithBrowserFallback(cleanText, language, options);
    return;
  }

  void fetchTtsAudio({
    text: cleanText,
    language,
    urgent: Boolean(options.urgent),
    voiceName: resolvedVoice,
  })
    .then(async ({ audioBase64 }) => {
      if (ttsAudioCache.size >= MAX_TTS_CACHE) {
        const oldestKey = ttsAudioCache.keys().next().value;
        if (oldestKey) ttsAudioCache.delete(oldestKey);
      }
      ttsAudioCache.set(cacheKey, audioBase64);

      if (token !== activeSpeechToken) return;
      const played = await playWavBase64(audioBase64, options.volume, token);
      if (!played && token === activeSpeechToken) {
        speakWithBrowserFallback(cleanText, language, options);
      }
    })
    .catch(() => {
      if (token === activeSpeechToken) {
        speakWithBrowserFallback(cleanText, language, options);
      }
    });
}

export function cancelSpokenGuidance(): void {
  activeSpeechToken++;
  stopActiveAudioPlayback();
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}



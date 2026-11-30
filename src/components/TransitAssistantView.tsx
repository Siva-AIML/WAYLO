import React, { useEffect, useRef, useState } from 'react';
import {
  ExternalLink,
  Globe,
  Languages,
  MapPin,
  MessageSquare,
  Mic,
  MicOff,
  Radio,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { EXTENSIBLE_INDIAN_LANGUAGES } from '../i18n/translations.ts';
import { sendTransitChatMessage } from '../services/aiApi.ts';
import {
  cancelSpokenGuidance,
  isSpeechRecognitionSupported,
  speakGuidance,
  startVoiceRecognition,
  unlockSpeechAudio,
} from '../services/speechService.ts';
import type { SavedOfflineRoute } from '../services/storageService.ts';
import type {
  AppSettings,
  ChatMessage,
  LatLng,
  NaturalVoiceName,
  SupportedLanguage,
} from '../types/transit.ts';

interface TransitAssistantViewProps {
  settings: AppSettings;
  savedRoutes: SavedOfflineRoute[];
  userLatLng: LatLng | null;
  isOnline: boolean;
}

type AssistantLanguageOption = 'auto' | SupportedLanguage;

interface LiveTranscriptItem {
  id: string;
  speaker: 'you' | 'waylo';
  text: string;
}

const VOICE_PERSONAS: { id: NaturalVoiceName; label: string; hint: string }[] = [
  { id: 'Zephyr', label: 'Zephyr', hint: 'Warm' },
  { id: 'Kore', label: 'Kore', hint: 'Clear' },
  { id: 'Puck', label: 'Puck', hint: 'Upbeat' },
  { id: 'Charon', label: 'Charon', hint: 'Calm' },
];

const ASSISTANT_COPY: Record<
  SupportedLanguage,
  {
    title: string;
    welcome: string;
    placeholder: string;
    thinking: string;
    liveTitle: string;
    liveSubtitle: string;
    startLive: string;
    connectingLive: string;
    endLive: string;
    listeningHint: string;
    idleHint: string;
    speakingLabel: string;
    listeningLabel: string;
  }
> = {
  en: {
    title: 'WAYLO AI Assistant',
    welcome:
      'Hey there! Ask me about Chennai bus corridors, how your saved routes reach your stop, or speak live with me in Tamil, Hindi, Telugu, Kannada, Malayalam, or English.',
    placeholder: 'Ask about bus routes, stops, or speak with the mic…',
    thinking: 'Thinking…',
    liveTitle: 'Real-Time Voice Companion',
    liveSubtitle:
      'Hands-free conversation with natural interruptions in Tamil, Hindi, Telugu, Kannada, Malayalam & English.',
    startLive: 'Start Voice Conversation',
    connectingLive: 'Connecting Voice Stream…',
    endLive: 'End Voice Session',
    listeningHint: 'Listening… Speak naturally in your preferred language or Tanglish/Hinglish.',
    idleHint: 'Tap above to start a natural, hands-free voice chat about your bus commute.',
    speakingLabel: 'WAYLO Speaking…',
    listeningLabel: 'Listening…',
  },
  ta: {
    title: 'WAYLO குரல் உதவியாளர்',
    welcome:
      'வணக்கம்! உங்கள் சேமித்த வழிகள், பேருந்து வழித்தடங்கள், அல்லது நிறுத்தங்கள் பற்றி தமிழிலோ ஆங்கிலத்திலோ சகஜமாகக் கேட்கலாம்.',
    placeholder: 'பேருந்து வழி அல்லது நிறுத்தம் பற்றி கேளுங்கள்…',
    thinking: 'சிந்திக்கிறேன்…',
    liveTitle: 'நேரலை குரல் உரையாடல்',
    liveSubtitle:
      'தமிழ், ஆங்கிலம், இந்தி உள்ளிட்ட மொழிகளில் கைத்தொடாமல் சகஜமாகப் பேசலாம்.',
    startLive: 'குரல் உரையாடலைத் தொடங்கு',
    connectingLive: 'இணைக்கப்படுகிறது…',
    endLive: 'உரையாடலை நிறுத்து',
    listeningHint: 'கேட்கிறேன்… தமிழ் அல்லது Tanglish-இல் சகஜமாகப் பேசுங்கள்.',
    idleHint: 'உங்கள் பேருந்து பயணம் குறித்து இயல்பாகப் பேச மேலே தட்டவும்.',
    speakingLabel: 'WAYLO பேசுகிறது…',
    listeningLabel: 'கேட்கிறேன்…',
  },
  hi: {
    title: 'WAYLO वॉइस असिस्टेंट',
    welcome:
      'नमस्ते! आप मुझसे बस रूट, स्टॉप अलर्ट या अपने सेव किए गए रास्तों के बारे में हिन्दी, इंग्लिश या हिंग्लिश में पूछ सकते हैं।',
    placeholder: 'बस रूट या स्टॉप के बारे में पूछें…',
    thinking: 'सोच रहा हूँ…',
    liveTitle: 'रीयल-टाइम वॉइस बातचीत',
    liveSubtitle:
      'हिन्दी, तमिल, तेलुगु, कन्नड़, मलयालम और इंग्लिश में हैंड्स-फ़्री बातचीत करें।',
    startLive: 'वॉइस बातचीत शुरू करें',
    connectingLive: 'कनेक्ट हो रहा है…',
    endLive: 'बातचीत समाप्त करें',
    listeningHint: 'सुन रहा हूँ… हिन्दी या हिंग्लिश में सहजता से बोलें।',
    idleHint: 'अपनी बस यात्रा के बारे में बात करने के लिए ऊपर टैप करें।',
    speakingLabel: 'WAYLO बोल रहा है…',
    listeningLabel: 'सुन रहा हूँ…',
  },
  te: {
    title: 'WAYLO వాయిస్ అసిస్టెంట్',
    welcome:
      'నమస్కారం! బస్సు రూట్లు, స్టాప్ అలర్ట్‌లు లేదా సేవ్ చేసిన మార్గాల గురించి తెలుగు లేదా ఇంగ్లీష్‌లో అడగండి.',
    placeholder: 'బస్సు రూట్ లేదా స్టాప్ గురించి అడగండి…',
    thinking: 'ఆలోచిస్తున్నాను…',
    liveTitle: 'లైవ్ వాయిస్ సంభాషణ',
    liveSubtitle:
      'తెలుగు, తమిళం, హిందీ, కన్నడ, మలయాళం మరియు ఇంగ్లీష్‌లో సహజంగా మాట్లాడండి.',
    startLive: 'వాయిస్ సంభాషణ ప్రారంభించండి',
    connectingLive: 'కనెక్ట్ అవుతోంది…',
    endLive: 'సెషన్ ముగించండి',
    listeningHint: 'వింటున్నాను… తెలుగులో లేదా ఇంగ్లీష్‌లో సహజంగా మాట్లాడండి.',
    idleHint: 'మీ బస్సు ప్రయాణం గురించి మాట్లాడటానికి పైన నొక్కండి.',
    speakingLabel: 'WAYLO మాట్లాడుతోంది…',
    listeningLabel: 'వింటున్నాను…',
  },
  kn: {
    title: 'WAYLO ಧ್ವನಿ ಸಹಾಯಕ',
    welcome:
      'ನಮಸ್ಕಾರ! ಬಸ್ ಮಾರ್ಗಗಳು, ನಿಲ್ದಾಣದ ಎಚ್ಚರಿಕೆಗಳು ಅಥವಾ ಉಳಿಸಿದ ದಾರಿಗಳ ಬಗ್ಗೆ ಕನ್ನಡ ಅಥವಾ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಕೇಳಿ.',
    placeholder: 'ಬಸ್ ಮಾರ್ಗ ಅಥವಾ ನಿಲ್ದಾಣದ ಬಗ್ಗೆ ಕೇಳಿ…',
    thinking: 'ಯೋಚಿಸುತ್ತಿದ್ದೇನೆ…',
    liveTitle: 'ನೇರ ಧ್ವನಿ ಸಂಭಾಷಣೆ',
    liveSubtitle:
      'ಕನ್ನಡ, ತಮಿಳು, ಹಿಂದಿ, ತೆಲುಗು, ಮಲಯಾಳಂ ಮತ್ತು ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಸಹಜವಾಗಿ ಮಾತನಾಡಿ.',
    startLive: 'ಧ್ವನಿ ಸಂಭಾಷಣೆ ಪ್ರಾರಂಭಿಸಿ',
    connectingLive: 'ಸಂಪರ್ಕಿಸಲಾಗುತ್ತಿದೆ…',
    endLive: 'ಸಂಭಾಷಣೆ ನಿಲ್ಲಿಸಿ',
    listeningHint: 'ಕೇಳಿಸಿಕೊಳ್ಳುತ್ತಿದ್ದೇನೆ… ಕನ್ನಡ ಅಥವಾ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಸಹಜವಾಗಿ ಮಾತನಾಡಿ.',
    idleHint: 'ನಿಮ್ಮ ಬಸ್ ಪ್ರಯಾಣದ ಬಗ್ಗೆ ಮಾತನಾಡಲು ಮೇಲೆ ಟ್ಯಾಪ್ ಮಾಡಿ.',
    speakingLabel: 'WAYLO ಮಾತನಾಡುತ್ತಿದೆ…',
    listeningLabel: 'ಕೇಳಿಸಿಕೊಳ್ಳುತ್ತಿದ್ದೇನೆ…',
  },
  ml: {
    title: 'WAYLO വോയ്‌സ് അസിസ്റ്റന്റ്',
    welcome:
      'നമസ്കാരം! ബസ് റൂട്ടുകൾ, സ്റ്റോപ്പ് അലർട്ടുകൾ, സേവ് ചെയ്ത വഴികൾ എന്നിവയെക്കുറിച്ച് മലയാളത്തിലോ ഇംഗ്ലീഷിലോ ചോദിക്കാം.',
    placeholder: 'ബസ് റൂട്ട് അല്ലെങ്കിൽ സ്റ്റോപ്പ് ചോദിക്കൂ…',
    thinking: 'ചിന്തിക്കുന്നു…',
    liveTitle: 'തത്സമയ ശബ്ദ സംഭാഷണം',
    liveSubtitle:
      'മലയാളം, തമിഴ്, ഹിന്ദി, തെലുങ്ക്, കന്നഡ, ഇംഗ്ലീഷ് ഭാഷകളിൽ സ്വാഭാവികമായി സംസാരിക്കാം.',
    startLive: 'ശബ്ദ സംഭാഷണം തുടങ്ങുക',
    connectingLive: 'ബന്ധിപ്പിക്കുന്നു…',
    endLive: 'സംഭാഷണം അവസാനിപ്പിക്കുക',
    listeningHint: 'കേൾക്കുന്നു… മലയാളത്തിലോ ഇംഗ്ലീഷിലോ സ്വാഭാവികമായി സംസാരിക്കൂ.',
    idleHint: 'നിങ്ങളുടെ ബസ് യാത്രയെക്കുറിച്ച് സംസാരിക്കാൻ മുകളിൽ ടാപ്പ് ചെയ്യുക.',
    speakingLabel: 'WAYLO സംസാരിക്കുന്നു…',
    listeningLabel: 'കേൾക്കുന്നു…',
  },
};

function detectReplyLanguage(text: string, fallback: SupportedLanguage): SupportedLanguage {
  if (/[\u0B80-\u0BFF]/.test(text)) return 'ta';
  if (/[\u0900-\u097F]/.test(text)) return 'hi';
  if (/[\u0C00-\u0C7F]/.test(text)) return 'te';
  if (/[\u0C80-\u0CFF]/.test(text)) return 'kn';
  if (/[\u0D00-\u0D7F]/.test(text)) return 'ml';
  return fallback;
}

function appendTranscriptDelta(prevText: string, delta: string): string {
  if (!prevText) return delta.trimStart();
  return `${prevText}${delta}`;
}

function pcm16ToBase64(float32: Float32Array): string {
  const buffer = new ArrayBuffer(float32.length * 2);
  const view = new DataView(buffer);
  for (let i = 0; i < float32.length; i++) {
    const s = Math.max(-1, Math.min(1, float32[i]));
    view.setInt16(i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64PcmToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const view = new DataView(bytes.buffer);
  const out = new Float32Array(bytes.byteLength / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = view.getInt16(i * 2, true) / 0x8000;
  }
  return out;
}

export const TransitAssistantView: React.FC<TransitAssistantViewProps> = ({
  settings,
  savedRoutes,
  userLatLng,
  isOnline,
}) => {
  const uiCopy = ASSISTANT_COPY[settings.language] ?? ASSISTANT_COPY.en;

  const [modeTab, setModeTab] = useState<'chat' | 'live'>('chat');
  const [assistantLang, setAssistantLang] = useState<AssistantLanguageOption>(settings.language);
  const [voiceName, setVoiceName] = useState<NaturalVoiceName>(settings.voiceName ?? 'Zephyr');
  const [autoSpeakReplies, setAutoSpeakReplies] = useState<boolean>(false);

  // Sync local defaults when app settings change
  useEffect(() => {
    setAssistantLang((prev) => (prev === 'auto' ? 'auto' : settings.language));
  }, [settings.language]);

  useEffect(() => {
    if (settings.voiceName) {
      setVoiceName(settings.voiceName);
    }
  }, [settings.voiceName]);

  // Multi-turn Chat State
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome-1',
      role: 'assistant',
      text: (ASSISTANT_COPY[settings.language] ?? ASSISTANT_COPY.en).welcome,
      timestamp: new Date().toISOString(),
    },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [modelTier, setModelTier] = useState<'general' | 'fast'>('general');
  const [groundingMode, setGroundingMode] = useState<'none' | 'maps' | 'search'>('maps');
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [isDictating, setIsDictating] = useState(false);
  const stopDictationRef = useRef<(() => void) | null>(null);
  const threadEndRef = useRef<HTMLDivElement | null>(null);

  // Gemini Live Voice API (gemini-3.8-live) State
  const [liveStatus, setLiveStatus] = useState<'idle' | 'connecting' | 'connected' | 'error'>('idle');
  const [isAiSpeaking, setIsAiSpeaking] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [liveTranscripts, setLiveTranscripts] = useState<LiveTranscriptItem[]>([]);
  const [liveQuickText, setLiveQuickText] = useState('');
  const liveTranscriptEndRef = useRef<HTMLDivElement | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const zeroGainRef = useRef<GainNode | null>(null);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const nextStartTimeRef = useRef<number>(0);
  const currentUserTurnIdRef = useRef<string | null>(null);
  const currentAiTurnIdRef = useRef<string | null>(null);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  useEffect(() => {
    liveTranscriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [liveTranscripts]);

  const clearScheduledOutputAudio = () => {
    activeSourcesRef.current.forEach((src) => {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // ignore already-stopped sources
      }
    });
    activeSourcesRef.current.clear();
    if (outputCtxRef.current) {
      nextStartTimeRef.current = outputCtxRef.current.currentTime;
    } else {
      nextStartTimeRef.current = 0;
    }
    setIsAiSpeaking(false);
  };

  const stopLiveVoice = () => {
    clearScheduledOutputAudio();

    try {
      sourceRef.current?.disconnect();
    } catch {
      // ignore
    }
    sourceRef.current = null;

    try {
      processorRef.current?.disconnect();
    } catch {
      // ignore
    }
    processorRef.current = null;

    try {
      zeroGainRef.current?.disconnect();
    } catch {
      // ignore
    }
    zeroGainRef.current = null;

    mediaStreamRef.current?.getTracks().forEach((tr) => tr.stop());
    mediaStreamRef.current = null;

    inputCtxRef.current?.close().catch(() => {});
    inputCtxRef.current = null;

    outputCtxRef.current?.close().catch(() => {});
    outputCtxRef.current = null;

    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // ignore
      }
      wsRef.current = null;
    }

    currentUserTurnIdRef.current = null;
    currentAiTurnIdRef.current = null;
    nextStartTimeRef.current = 0;
    setIsAiSpeaking(false);
    setLiveStatus('idle');
  };

  useEffect(() => {
    return () => {
      stopDictationRef.current?.();
      stopLiveVoice();
    };
  }, []);

  const buildSavedSummary = () =>
    savedRoutes.length > 0
      ? savedRoutes.map((s) => `Bus ${s.route.routeNumber} (${s.route.corridorEn})`).join('; ')
      : 'No saved routes yet';

  const startLiveVoice = async (
    overrideLang?: AssistantLanguageOption,
    overrideVoice?: NaturalVoiceName
  ) => {
    if (!isOnline) {
      setLiveError('Live voice conversation requires an active internet connection.');
      return;
    }

    unlockSpeechAudio();
    cancelSpokenGuidance();
    stopDictationRef.current?.();
    setIsDictating(false);

    if (wsRef.current) {
      stopLiveVoice();
    }

    const activeLang = overrideLang ?? assistantLang;
    const activeVoice = overrideVoice ?? voiceName;

    setLiveError(null);
    setLiveStatus('connecting');
    setLiveTranscripts([]);
    currentUserTurnIdRef.current = null;
    currentAiTurnIdRef.current = null;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      mediaStreamRef.current = stream;

      const inputCtx = new AudioContext({ sampleRate: 16000 });
      const outputCtx = new AudioContext({ sampleRate: 24000 });
      await inputCtx.resume();
      await outputCtx.resume();

      inputCtxRef.current = inputCtx;
      outputCtxRef.current = outputCtx;
      nextStartTimeRef.current = outputCtx.currentTime;

      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${proto}//${window.location.host}/live?lang=${encodeURIComponent(
        activeLang
      )}&voice=${encodeURIComponent(activeVoice)}`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onmessage = (event) => {
        const msg = JSON.parse(event.data) as {
          type: string;
          data?: string;
          text?: string;
          message?: string;
        };

        if (msg.type === 'ready') {
          setLiveStatus('connected');

          const source = inputCtx.createMediaStreamSource(stream);
          const processor = inputCtx.createScriptProcessor(4096, 1, 1);
          const zeroGain = inputCtx.createGain();
          zeroGain.gain.value = 0;

          sourceRef.current = source;
          processorRef.current = processor;
          zeroGainRef.current = zeroGain;

          processor.onaudioprocess = (e) => {
            if (ws.readyState !== WebSocket.OPEN) return;
            const channel = e.inputBuffer.getChannelData(0);
            const b64 = pcm16ToBase64(channel);
            ws.send(JSON.stringify({ type: 'audio', audio: b64 }));
          };

          source.connect(processor);
          processor.connect(zeroGain);
          zeroGain.connect(inputCtx.destination);

          // Warm initial greeting prompt so the commuter hears WAYLO right away
          const targetLangObj = EXTENSIBLE_INDIAN_LANGUAGES.find((l) => l.code === activeLang);
          const langInstruction =
            activeLang === 'auto'
              ? `the user's app language (${EXTENSIBLE_INDIAN_LANGUAGES.find((l) => l.code === settings.language)?.englishLabel ?? 'English'}) or whichever Indian language they speak`
              : `${targetLangObj?.englishLabel ?? 'English'} (${targetLangObj?.nativeLabel ?? ''})`;
          const greetingPrompt = `The commuter just connected to WAYLO Live Voice. Preferred language: ${langInstruction}. Saved routes: ${buildSavedSummary()}. Greet them warmly in 1-2 short natural spoken sentences in their preferred language and ask which stop or bus they are looking for today.`;
          ws.send(JSON.stringify({ type: 'text', text: greetingPrompt }));
        } else if (msg.type === 'audio' && msg.data && outputCtxRef.current) {
          const ctx = outputCtxRef.current;
          if (ctx.state === 'suspended') {
            void ctx.resume();
          }
          const samples = base64PcmToFloat32(msg.data);
          const audioBuffer = ctx.createBuffer(1, samples.length, 24000);
          audioBuffer.getChannelData(0).set(samples);

          const srcNode = ctx.createBufferSource();
          srcNode.buffer = audioBuffer;
          srcNode.connect(ctx.destination);

          activeSourcesRef.current.add(srcNode);
          setIsAiSpeaking(true);

          srcNode.onended = () => {
            activeSourcesRef.current.delete(srcNode);
            if (activeSourcesRef.current.size === 0) {
              setIsAiSpeaking(false);
            }
          };

          const startAt = Math.max(ctx.currentTime + 0.015, nextStartTimeRef.current);
          srcNode.start(startAt);
          nextStartTimeRef.current = startAt + audioBuffer.duration;
        } else if (msg.type === 'interrupted') {
          clearScheduledOutputAudio();
          currentAiTurnIdRef.current = null;
          currentUserTurnIdRef.current = null;
        } else if (msg.type === 'turnComplete') {
          currentAiTurnIdRef.current = null;
          currentUserTurnIdRef.current = null;
        } else if (msg.type === 'inputTranscript' && msg.text) {
          currentAiTurnIdRef.current = null;
          const chunk = msg.text;
          setLiveTranscripts((prev) => {
            const activeId = currentUserTurnIdRef.current;
            if (activeId) {
              const idx = prev.findIndex((item) => item.id === activeId);
              if (idx !== -1) {
                const updated = [...prev];
                updated[idx] = {
                  ...updated[idx],
                  text: appendTranscriptDelta(updated[idx].text, chunk),
                };
                return updated;
              }
            }
            const newId = `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
            currentUserTurnIdRef.current = newId;
            return [...prev.slice(-18), { id: newId, speaker: 'you', text: chunk.trimStart() }];
          });
        } else if (msg.type === 'outputTranscript' && msg.text) {
          currentUserTurnIdRef.current = null;
          const chunk = msg.text;
          setLiveTranscripts((prev) => {
            const activeId = currentAiTurnIdRef.current;
            if (activeId) {
              const idx = prev.findIndex((item) => item.id === activeId);
              if (idx !== -1) {
                const updated = [...prev];
                updated[idx] = {
                  ...updated[idx],
                  text: appendTranscriptDelta(updated[idx].text, chunk),
                };
                return updated;
              }
            }
            const newId = `w-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
            currentAiTurnIdRef.current = newId;
            return [...prev.slice(-18), { id: newId, speaker: 'waylo', text: chunk.trimStart() }];
          });
        } else if (msg.type === 'error') {
          setLiveError(msg.message ?? 'Live voice session error');
          setLiveStatus('error');
          setIsAiSpeaking(false);
        } else if (msg.type === 'closed') {
          setLiveStatus('idle');
          setIsAiSpeaking(false);
        }
      };

      ws.onerror = () => {
        setLiveError('Unable to open Live API WebSocket connection.');
        setLiveStatus('error');
        setIsAiSpeaking(false);
      };

      ws.onclose = () => {
        if (wsRef.current === ws) {
          stopLiveVoice();
        }
      };
    } catch (err) {
      setLiveError(
        err instanceof Error ? err.message : 'Microphone permission is required for voice chat.'
      );
      stopLiveVoice();
    }
  };

  const sendLivePromptText = (text: string) => {
    const clean = text.trim();
    if (!clean || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;

    clearScheduledOutputAudio();
    currentAiTurnIdRef.current = null;
    currentUserTurnIdRef.current = null;

    setLiveTranscripts((prev) => [
      ...prev.slice(-18),
      { id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, speaker: 'you', text: clean },
    ]);
    wsRef.current.send(JSON.stringify({ type: 'text', text: clean }));
  };

  const handleLiveQuickForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!liveQuickText.trim()) return;
    sendLivePromptText(liveQuickText);
    setLiveQuickText('');
  };

  const handleAssistantLangChange = (nextLang: AssistantLanguageOption) => {
    setAssistantLang(nextLang);
    if (liveStatus === 'connected') {
      void startLiveVoice(nextLang, voiceName);
    }
  };

  const handleVoiceNameChange = (nextVoice: NaturalVoiceName) => {
    setVoiceName(nextVoice);
    if (liveStatus === 'connected') {
      void startLiveVoice(assistantLang, nextVoice);
    }
  };

  const speakAssistantReply = (text: string) => {
    unlockSpeechAudio();
    const fallbackLang = assistantLang === 'auto' ? settings.language : assistantLang;
    const replyLang = detectReplyLanguage(text, fallbackLang);
    speakGuidance(text, replyLang, {
      enabled: true,
      volume: settings.voiceVolume,
      voiceName,
    });
  };

  const submitChatMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || sending) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setChatInput('');
    setChatError(null);
    setSending(true);

    try {
      const res = await sendTransitChatMessage({
        history: messages.map((m) => ({ role: m.role, text: m.text })),
        message: trimmed,
        modelTier,
        groundingMode,
        savedRoutesSummary: buildSavedSummary(),
        userLatLng,
        language: assistantLang,
      });

      const assistantMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        text: res.reply,
        modelUsed: res.modelUsed,
        groundingMode,
        groundingLinks: res.groundingLinks,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantMsg]);

      if (autoSpeakReplies && res.reply) {
        speakAssistantReply(res.reply);
      }
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Chat request failed.');
    } finally {
      setSending(false);
    }
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (autoSpeakReplies) {
      unlockSpeechAudio();
    }
    await submitChatMessage(chatInput);
  };

  const toggleChatDictation = () => {
    unlockSpeechAudio();
    if (isDictating) {
      stopDictationRef.current?.();
      setIsDictating(false);
      return;
    }

    setChatError(null);
    setIsDictating(true);
    const recLang: SupportedLanguage =
      assistantLang === 'auto' ? settings.language : assistantLang;

    stopDictationRef.current = startVoiceRecognition({
      language: recLang,
      onInterim: (text) => {
        setChatInput(text);
      },
      onFinal: (text) => {
        setIsDictating(false);
        setChatInput(text);
      },
      onError: (reason) => {
        setChatError(reason);
        setIsDictating(false);
      },
      onEnd: () => {
        setIsDictating(false);
      },
    });
  };

  const chatStarterPrompts = [
    'Which bus goes to T. Nagar?',
    'தமிழில் வழி சொல்லுங்கள்',
    'हिंदी में बस रूट बताएं',
  ];

  const liveStarterPrompts = [
    'Which bus goes to T. Nagar?',
    'Am I on the right corridor?',
    'தமிழில் பேசுங்கள்',
    'हिंदी में बात करें',
  ];

  return (
    <div className="space-y-4">
      {/* Header & Mode Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 className="font-display text-xl font-bold">{uiCopy.title}</h2>
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200 dark:bg-[#040509] border border-transparent dark:border-[#1B2336] w-fit">
          <button
            type="button"
            onClick={() => setModeTab('chat')}
            className={`min-h-[44px] px-3.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
              modeTab === 'chat'
                ? 'bg-white dark:bg-[#007BA7] text-slate-950 dark:text-white'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Multi-Turn Chat</span>
          </button>
          <button
            type="button"
            onClick={() => setModeTab('live')}
            className={`min-h-[44px] px-3.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
              modeTab === 'live'
                ? 'bg-[#FF2E7E] text-black'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Radio className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              Live Voice{liveStatus === 'connected' ? ' · Active' : ''}
            </span>
          </button>
        </div>
      </div>

      {/* Shared Assistant Language & Natural Voice Controls */}
      <section className="rounded-2xl bg-white dark:bg-[#080A10] border border-slate-200 dark:border-[#1B2336] p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <Languages
            className="w-4 h-4 text-[#007BA7] dark:text-[#38BDF8] shrink-0"
            aria-hidden="true"
          />
          <label htmlFor="assistant-lang-select" className="text-xs font-semibold shrink-0">
            Voice Language:
          </label>
          <select
            id="assistant-lang-select"
            value={assistantLang}
            onChange={(e) => handleAssistantLangChange(e.target.value as AssistantLanguageOption)}
            className="min-h-[40px] px-2.5 rounded-lg bg-slate-100 dark:bg-[#040509] border border-slate-200 dark:border-[#1B2336] text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#007BA7] flex-1 sm:flex-initial"
          >
            <option value="auto">Auto (Match My Language)</option>
            {EXTENSIBLE_INDIAN_LANGUAGES.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.nativeLabel} ({lang.englishLabel})
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 mr-1 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-[#FF2E7E] dark:text-[#FF4D94]" aria-hidden="true" />
            Voice:
          </span>
          {VOICE_PERSONAS.map((vp) => {
            const active = voiceName === vp.id;
            return (
              <button
                key={vp.id}
                type="button"
                onClick={() => handleVoiceNameChange(vp.id)}
                className={`min-h-[36px] px-2.5 rounded-lg text-xs font-semibold border transition-colors ${
                  active
                    ? 'bg-[#007BA7] border-[#007BA7] text-white'
                    : 'bg-slate-100 dark:bg-[#040509] border-slate-200 dark:border-[#1B2336] text-slate-700 dark:text-slate-300 hover:border-[#007BA7]'
                }`}
              >
                {vp.label} · {vp.hint}
              </button>
            );
          })}
        </div>
      </section>

      {modeTab === 'chat' ? (
        <section className="rounded-3xl bg-white dark:bg-[#080A10] border border-slate-200 dark:border-[#1B2336] p-4 sm:p-5 space-y-4">
          {/* Model, Grounding & Auto-Speak Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-[#1B2336]">
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => setGroundingMode('maps')}
                className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors ${
                  groundingMode === 'maps'
                    ? 'bg-[#007BA7] text-white'
                    : 'bg-slate-100 dark:bg-[#111726] text-slate-600 dark:text-slate-300'
                }`}
              >
                <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Maps</span>
              </button>
              <button
                type="button"
                onClick={() => setGroundingMode('search')}
                className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors ${
                  groundingMode === 'search'
                    ? 'bg-[#007BA7] text-white'
                    : 'bg-slate-100 dark:bg-[#111726] text-slate-600 dark:text-slate-300'
                }`}
              >
                <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Search</span>
              </button>
              <button
                type="button"
                onClick={() => setGroundingMode('none')}
                className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold transition-colors ${
                  groundingMode === 'none'
                    ? 'bg-[#007BA7] text-white'
                    : 'bg-slate-100 dark:bg-[#111726] text-slate-600 dark:text-slate-300'
                }`}
              >
                Standard
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  unlockSpeechAudio();
                  setAutoSpeakReplies((v) => {
                    if (v) cancelSpokenGuidance();
                    return !v;
                  });
                }}
                aria-pressed={autoSpeakReplies}
                className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                  autoSpeakReplies
                    ? 'bg-[#FF2E7E] text-black'
                    : 'bg-slate-100 dark:bg-[#111726] text-slate-700 dark:text-slate-300'
                }`}
              >
                {autoSpeakReplies ? (
                  <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>Auto-Speak</span>
              </button>

              <button
                type="button"
                onClick={() => setModelTier((m) => (m === 'general' ? 'fast' : 'general'))}
                className="min-h-[38px] px-3 rounded-lg bg-slate-100 dark:bg-[#111726] text-xs font-mono-tabular flex items-center gap-1.5"
              >
                <Zap className="w-3.5 h-3.5 text-[#FF2E7E] dark:text-[#FF4D94]" aria-hidden="true" />
                <span>
                  {modelTier === 'fast' && groundingMode === 'none'
                    ? 'gemini-3.1-flash-lite'
                    : 'gemini-4-hydrogen'}
                </span>
              </button>
            </div>
          </div>

          {/* Quick Starter Chips */}
          {messages.length <= 1 && (
            <div className="flex flex-wrap gap-2">
              {chatStarterPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={!isOnline || sending}
                  onClick={() => {
                    if (autoSpeakReplies) unlockSpeechAudio();
                    void submitChatMessage(prompt);
                  }}
                  className="min-h-[36px] px-3 rounded-xl bg-slate-100 dark:bg-[#111726] border border-slate-200 dark:border-[#1B2336] hover:border-[#007BA7] text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}

          {/* Scrollable Message Thread */}
          <div className="h-[300px] sm:h-[340px] overflow-y-auto space-y-3 pr-1">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                    msg.role === 'user'
                      ? 'bg-[#007BA7] text-white'
                      : 'bg-slate-100 dark:bg-[#040509] border border-slate-200 dark:border-[#1B2336] text-slate-900 dark:text-slate-100'
                  }`}
                >
                  {msg.text}
                </div>

                {msg.role === 'assistant' && (
                  <div className="mt-1.5 flex items-center gap-2.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() => speakAssistantReply(msg.text)}
                      aria-label="Listen to reply"
                      className="min-h-[36px] px-2.5 rounded-lg bg-slate-100 dark:bg-[#111726] border border-slate-200 dark:border-[#1B2336] hover:border-[#007BA7] text-xs font-semibold text-[#007BA7] dark:text-[#38BDF8] inline-flex items-center gap-1.5 transition-colors"
                    >
                      <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Listen</span>
                    </button>

                    {msg.modelUsed && (
                      <span className="text-[10px] text-slate-400 font-mono-tabular">
                        {msg.modelUsed}
                      </span>
                    )}
                  </div>
                )}

                {msg.groundingLinks && msg.groundingLinks.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-2.5 max-w-[88%]">
                    {msg.groundingLinks.map((link) => (
                      <a
                        key={link.uri}
                        href={link.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-[#007BA7] dark:text-[#38BDF8] hover:underline inline-flex items-center gap-1"
                      >
                        <span>{link.title}</span>
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {sending && (
              <p className="text-xs text-slate-500 dark:text-slate-400">{uiCopy.thinking}</p>
            )}
            <div ref={threadEndRef} />
          </div>

          {chatError && (
            <p className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 rounded-xl px-3 py-2">
              {chatError}
            </p>
          )}

          <form onSubmit={handleSendChat} className="flex gap-2">
            {isSpeechRecognitionSupported() && (
              <button
                type="button"
                onClick={toggleChatDictation}
                disabled={sending}
                aria-label={isDictating ? 'Stop voice dictation' : 'Speak message'}
                aria-pressed={isDictating}
                className={`min-h-[48px] min-w-[48px] rounded-xl flex items-center justify-center transition-colors shrink-0 ${
                  isDictating
                    ? 'bg-[#FF2E7E] text-black'
                    : 'bg-slate-100 dark:bg-[#111726] border border-slate-200 dark:border-[#1B2336] text-slate-700 dark:text-slate-200 hover:border-[#007BA7]'
                }`}
              >
                {isDictating ? (
                  <MicOff className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Mic className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            )}
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder={uiCopy.placeholder}
              className="flex-1 min-h-[48px] rounded-xl bg-slate-100 dark:bg-[#040509] border border-slate-200 dark:border-[#1B2336] px-4 text-sm focus:outline-none focus:border-[#007BA7]"
            />
            <button
              type="submit"
              disabled={!isOnline || sending || !chatInput.trim()}
              aria-label="Send message"
              className="min-h-[48px] min-w-[48px] px-4 rounded-xl bg-[#007BA7] hover:bg-[#0090C1] text-white flex items-center justify-center transition-colors disabled:opacity-50 shrink-0"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        </section>
      ) : (
        <section className="rounded-3xl bg-white dark:bg-[#080A10] border border-slate-200 dark:border-[#1B2336] p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-bold">{uiCopy.liveTitle}</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                {uiCopy.liveSubtitle}
              </p>
            </div>
            <span
              className={`text-xs font-semibold px-2.5 py-1 rounded-lg border shrink-0 ${
                liveStatus === 'connected'
                  ? isAiSpeaking
                    ? 'bg-[#FF2E7E]/15 border-[#FF2E7E]/60 text-[#C81259] dark:text-[#FF4D94]'
                    : 'bg-[#007BA7]/15 border-[#007BA7]/60 text-[#007BA7] dark:text-[#38BDF8]'
                  : 'bg-slate-100 dark:bg-[#111726] border-slate-200 dark:border-[#1B2336] text-slate-500 dark:text-slate-400'
              }`}
            >
              {liveStatus === 'connected'
                ? isAiSpeaking
                  ? uiCopy.speakingLabel
                  : uiCopy.listeningLabel
                : liveStatus}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              if (liveStatus === 'connected' || liveStatus === 'connecting') {
                stopLiveVoice();
              } else {
                void startLiveVoice();
              }
            }}
            disabled={!isOnline}
            className={`w-full min-h-[64px] rounded-2xl font-display font-bold text-base flex items-center justify-center gap-3 transition-colors disabled:opacity-50 ${
              liveStatus === 'connected'
                ? 'bg-[#FF2E7E] hover:bg-[#FF4D94] text-black'
                : 'bg-[#007BA7] hover:bg-[#0090C1] text-white'
            }`}
          >
            {liveStatus === 'connected' ? (
              <>
                <MicOff className="w-5 h-5" aria-hidden="true" />
                <span>{uiCopy.endLive}</span>
              </>
            ) : (
              <>
                <Mic className="w-5 h-5" aria-hidden="true" />
                <span>
                  {liveStatus === 'connecting' ? uiCopy.connectingLive : uiCopy.startLive}
                </span>
              </>
            )}
          </button>

          {liveError && (
            <p className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 rounded-xl px-3 py-2">
              {liveError}
            </p>
          )}

          {/* Quick-tap starter prompts when connected */}
          {liveStatus === 'connected' && (
            <div className="flex flex-wrap gap-2">
              {liveStarterPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => sendLivePromptText(prompt)}
                  className="min-h-[36px] px-3 rounded-xl bg-slate-100 dark:bg-[#111726] border border-slate-200 dark:border-[#1B2336] hover:border-[#007BA7] text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors"
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}

          <div className="min-h-[190px] max-h-[260px] overflow-y-auto rounded-2xl bg-slate-50 dark:bg-[#040509] border border-slate-200 dark:border-[#1B2336] p-4 space-y-2.5">
            {liveTranscripts.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {liveStatus === 'connected' ? uiCopy.listeningHint : uiCopy.idleHint}
              </p>
            ) : (
              liveTranscripts.map((item) => (
                <div key={item.id} className="text-sm leading-relaxed">
                  <span
                    className={`font-semibold mr-2 ${
                      item.speaker === 'you'
                        ? 'text-[#007BA7] dark:text-[#38BDF8]'
                        : 'text-[#C81259] dark:text-[#FF4D94]'
                    }`}
                  >
                    {item.speaker === 'you' ? 'You:' : 'WAYLO:'}
                  </span>
                  <span className="text-slate-800 dark:text-slate-200">{item.text}</span>
                </div>
              ))
            )}
            <div ref={liveTranscriptEndRef} />
          </div>

          {/* Optional quick text prompt for noisy buses */}
          {liveStatus === 'connected' && (
            <form onSubmit={handleLiveQuickForm} className="flex gap-2">
              <input
                type="text"
                value={liveQuickText}
                onChange={(e) => setLiveQuickText(e.target.value)}
                placeholder="Noisy bus? Type a quick note for WAYLO to speak aloud…"
                className="flex-1 min-h-[44px] rounded-xl bg-slate-100 dark:bg-[#040509] border border-slate-200 dark:border-[#1B2336] px-3.5 text-xs sm:text-sm focus:outline-none focus:border-[#007BA7]"
              />
              <button
                type="submit"
                disabled={!liveQuickText.trim()}
                aria-label="Send quick note to voice session"
                className="min-h-[44px] min-w-[44px] px-3.5 rounded-xl bg-[#007BA7] hover:bg-[#0090C1] text-white flex items-center justify-center transition-colors disabled:opacity-50"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
              </button>
            </form>
          )}
        </section>
      )}
    </div>
  );
};

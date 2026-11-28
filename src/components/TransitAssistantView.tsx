import React, { useEffect, useRef, useState } from 'react';
import {
  ExternalLink,
  Globe,
  MapPin,
  MessageSquare,
  Mic,
  MicOff,
  Radio,
  Send,
  Zap,
} from 'lucide-react';
import { sendTransitChatMessage } from '../services/aiApi.ts';
import type { SavedOfflineRoute } from '../services/storageService.ts';
import type { AppSettings, ChatMessage, LatLng } from '../types/transit.ts';

interface TransitAssistantViewProps {
  settings: AppSettings;
  savedRoutes: SavedOfflineRoute[];
  userLatLng: LatLng | null;
  isOnline: boolean;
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
  const [modeTab, setModeTab] = useState<'chat' | 'live'>('chat');

  // Multi-turn Chat State
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-1',
      role: 'assistant',
      text:
        settings.language === 'ta'
          ? 'வணக்கம்! உங்கள் சேமித்த வழிகள், பேருந்து வழித்தடங்கள், அல்லது அருகிலுள்ள இடங்களைப் பற்றி என்னிடம் கேட்கலாம்.'
          : 'Ask me about bus corridors, how your saved routes connect to your destination, or live landmarks via Google Maps & Search grounding.',
      timestamp: new Date().toISOString(),
    },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [modelTier, setModelTier] = useState<'general' | 'fast'>('general');
  const [groundingMode, setGroundingMode] = useState<'none' | 'maps' | 'search'>('maps');
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const threadEndRef = useRef<HTMLDivElement | null>(null);

  // Gemini Live Voice API (gemini-3.8-live) State
  const [liveStatus, setLiveStatus] = useState<'idle' | 'connecting' | 'connected' | 'error'>('idle');
  const [liveError, setLiveError] = useState<string | null>(null);
  const [liveTranscripts, setLiveTranscripts] = useState<
    { id: string; speaker: 'you' | 'guardian'; text: string }[]
  >([]);

  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const stopLiveVoice = () => {
    try {
      processorRef.current?.disconnect();
    } catch {
      // ignore
    }
    processorRef.current = null;

    mediaStreamRef.current?.getTracks().forEach((tr) => tr.stop());
    mediaStreamRef.current = null;

    inputCtxRef.current?.close().catch(() => {});
    inputCtxRef.current = null;

    outputCtxRef.current?.close().catch(() => {});
    outputCtxRef.current = null;

    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    nextStartTimeRef.current = 0;
    setLiveStatus('idle');
  };

  useEffect(() => {
    return () => {
      stopLiveVoice();
    };
  }, []);

  const startLiveVoice = async () => {
    if (!isOnline) {
      setLiveError('Live voice conversation requires an active internet connection.');
      return;
    }

    setLiveError(null);
    setLiveStatus('connecting');
    setLiveTranscripts([]);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const inputCtx = new AudioContext({ sampleRate: 16000 });
      const outputCtx = new AudioContext({ sampleRate: 24000 });
      inputCtxRef.current = inputCtx;
      outputCtxRef.current = outputCtx;
      nextStartTimeRef.current = outputCtx.currentTime;

      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${window.location.host}/live?lang=${settings.language}`);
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
          processorRef.current = processor;

          processor.onaudioprocess = (e) => {
            if (ws.readyState !== WebSocket.OPEN) return;
            const channel = e.inputBuffer.getChannelData(0);
            const b64 = pcm16ToBase64(channel);
            ws.send(JSON.stringify({ type: 'audio', audio: b64 }));
          };

          source.connect(processor);
          processor.connect(inputCtx.destination);
        } else if (msg.type === 'audio' && msg.data && outputCtxRef.current) {
          const ctx = outputCtxRef.current;
          const samples = base64PcmToFloat32(msg.data);
          const audioBuffer = ctx.createBuffer(1, samples.length, 24000);
          audioBuffer.getChannelData(0).set(samples);

          const srcNode = ctx.createBufferSource();
          srcNode.buffer = audioBuffer;
          srcNode.connect(ctx.destination);

          const startAt = Math.max(ctx.currentTime, nextStartTimeRef.current);
          srcNode.start(startAt);
          nextStartTimeRef.current = startAt + audioBuffer.duration;
        } else if (msg.type === 'interrupted' && outputCtxRef.current) {
          nextStartTimeRef.current = outputCtxRef.current.currentTime;
        } else if (msg.type === 'inputTranscript' && msg.text) {
          setLiveTranscripts((prev) => [
            ...prev.slice(-12),
            { id: `u-${Date.now()}-${Math.random()}`, speaker: 'you', text: msg.text! },
          ]);
        } else if (msg.type === 'outputTranscript' && msg.text) {
          setLiveTranscripts((prev) => [
            ...prev.slice(-12),
            { id: `g-${Date.now()}-${Math.random()}`, speaker: 'guardian', text: msg.text! },
          ]);
        } else if (msg.type === 'error') {
          setLiveError(msg.message ?? 'Live voice session error');
          setLiveStatus('error');
        } else if (msg.type === 'closed') {
          setLiveStatus('idle');
        }
      };

      ws.onerror = () => {
        setLiveError('Unable to open Live API WebSocket connection.');
        setLiveStatus('error');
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

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed || sending) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toISOString(),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setChatInput('');
    setChatError(null);
    setSending(true);

    try {
      const savedSummary =
        savedRoutes.length > 0
          ? savedRoutes
              .map((s) => `Bus ${s.route.routeNumber} (${s.route.corridorEn})`)
              .join('; ')
          : 'No saved routes yet';

      const res = await sendTransitChatMessage({
        history: messages.map((m) => ({ role: m.role, text: m.text })),
        message: trimmed,
        modelTier,
        groundingMode,
        savedRoutesSummary: savedSummary,
        userLatLng,
        language: settings.language,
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
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Chat request failed.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 className="font-display text-xl font-bold">
          {settings.language === 'ta' ? 'பயண உதவியாளர்' : 'Guardian AI Assistant'}
        </h2>
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200 dark:bg-slate-900 w-fit">
          <button
            type="button"
            onClick={() => setModeTab('chat')}
            className={`min-h-[40px] px-3.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
              modeTab === 'chat'
                ? 'bg-white dark:bg-blue-600 text-slate-950 dark:text-white'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Multi-Turn Chat</span>
          </button>
          <button
            type="button"
            onClick={() => setModeTab('live')}
            className={`min-h-[40px] px-3.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
              modeTab === 'live'
                ? 'bg-white dark:bg-lime-400 text-slate-950'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Radio className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Live Voice</span>
          </button>
        </div>
      </div>

      {modeTab === 'chat' ? (
        <section className="rounded-3xl bg-white dark:bg-[#0E131F] border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
          {/* Model & Grounding Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setGroundingMode('maps')}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors ${
                  groundingMode === 'maps'
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Maps</span>
              </button>
              <button
                type="button"
                onClick={() => setGroundingMode('search')}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors ${
                  groundingMode === 'search'
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Search</span>
              </button>
              <button
                type="button"
                onClick={() => setGroundingMode('none')}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors ${
                  groundingMode === 'none'
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                Standard
              </button>
            </div>

            <button
              type="button"
              onClick={() => setModelTier((m) => (m === 'general' ? 'fast' : 'general'))}
              className="min-h-[36px] px-3 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-mono-tabular flex items-center gap-1.5"
            >
              <Zap className="w-3.5 h-3.5 text-lime-500" aria-hidden="true" />
              <span>
                {modelTier === 'fast' && groundingMode === 'none'
                  ? 'gemini-3.1-flash-lite'
                  : 'gemini-4-hydrogen'}
              </span>
            </button>
          </div>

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
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 dark:bg-[#07090F] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100'
                  }`}
                >
                  {msg.text}
                </div>

                {msg.groundingLinks && msg.groundingLinks.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-2.5 max-w-[88%]">
                    {msg.groundingLinks.map((link) => (
                      <a
                        key={link.uri}
                        href={link.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                      >
                        <span>{link.title}</span>
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    ))}
                  </div>
                )}

                {msg.modelUsed && (
                  <span className="text-[10px] text-slate-400 font-mono-tabular mt-1">
                    {msg.modelUsed}
                  </span>
                )}
              </div>
            ))}

            {sending && (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Thinking…
              </p>
            )}
            <div ref={threadEndRef} />
          </div>

          {chatError && (
            <p className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 rounded-xl px-3 py-2">
              {chatError}
            </p>
          )}

          <form onSubmit={handleSendChat} className="flex gap-2">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder={
                settings.language === 'ta'
                  ? 'பேருந்து வழி அல்லது நிறுத்தம் பற்றி கேளுங்கள்…'
                  : 'Ask about bus corridors, landmarks, or saved routes…'
              }
              className="flex-1 min-h-[48px] rounded-xl bg-slate-100 dark:bg-[#07090F] border border-slate-200 dark:border-slate-800 px-4 text-sm focus:outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              disabled={!isOnline || sending || !chatInput.trim()}
              aria-label="Send message"
              className="min-h-[48px] min-w-[48px] px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white flex items-center justify-center transition-colors disabled:opacity-50"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        </section>
      ) : (
        <section className="rounded-3xl bg-white dark:bg-[#0E131F] border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-bold">
                Real-Time Voice Conversation
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                Powered by Gemini Live API (gemini-3.8-live) · Speak hands-free while commuting.
              </p>
            </div>
            <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
              {liveStatus}
            </span>
          </div>

          <button
            type="button"
            onClick={liveStatus === 'connected' || liveStatus === 'connecting' ? stopLiveVoice : startLiveVoice}
            disabled={!isOnline}
            className={`w-full min-h-[64px] rounded-2xl font-display font-bold text-base flex items-center justify-center gap-3 transition-colors disabled:opacity-50 ${
              liveStatus === 'connected'
                ? 'bg-lime-400 text-slate-950'
                : 'bg-blue-600 hover:bg-blue-500 text-white'
            }`}
          >
            {liveStatus === 'connected' ? (
              <>
                <MicOff className="w-5 h-5" aria-hidden="true" />
                <span>End Live Voice Session</span>
              </>
            ) : (
              <>
                <Mic className="w-5 h-5" aria-hidden="true" />
                <span>
                  {liveStatus === 'connecting'
                    ? 'Connecting Voice Stream…'
                    : 'Start Real-Time Voice Conversation'}
                </span>
              </>
            )}
          </button>

          {liveError && (
            <p className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 rounded-xl px-3 py-2">
              {liveError}
            </p>
          )}

          <div className="min-h-[180px] max-h-[260px] overflow-y-auto rounded-2xl bg-slate-50 dark:bg-[#07090F] border border-slate-200 dark:border-slate-800 p-4 space-y-2.5">
            {liveTranscripts.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {liveStatus === 'connected'
                  ? 'Listening… Speak naturally in Tamil or English.'
                  : 'Tap above to start a real-time spoken conversation about your bus route.'}
              </p>
            ) : (
              liveTranscripts.map((item) => (
                <div key={item.id} className="text-sm">
                  <span
                    className={`font-semibold mr-2 ${
                      item.speaker === 'you'
                        ? 'text-blue-600 dark:text-blue-400'
                        : 'text-lime-700 dark:text-lime-400'
                    }`}
                  >
                    {item.speaker === 'you' ? 'You:' : 'Guardian:'}
                  </span>
                  <span className="text-slate-800 dark:text-slate-200">{item.text}</span>
                </div>
              ))
            )}
          </div>
        </section>
      )}
    </div>
  );
};

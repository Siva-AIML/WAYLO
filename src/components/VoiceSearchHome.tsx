import React, { useRef, useState } from 'react';
import { Mic, MicOff, Search, Volume2, ArrowRight, History, HardDrive, X } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations.ts';
import {
  isSpeechRecognitionSupported,
  speakGuidance,
  startVoiceRecognition,
  unlockSpeechAudio,
} from '../services/speechService.ts';
import type { AppSettings, BusStop, CachedDestinationSearch } from '../types/transit.ts';

interface VoiceSearchHomeProps {
  settings: AppSettings;
  stops: BusStop[];
  query: string;
  onQueryChange: (q: string) => void;
  onSearchSubmit: (q: string, source?: 'voice' | 'text') => void;
  onSelectQuickStop: (stop: BusStop) => void;
  matchedStops: BusStop[];
  selectedStop: BusStop | null;
  spokenFeedback: string;
  recentSearches: CachedDestinationSearch[];
  isOnline: boolean;
  onSelectRecentSearch: (entry: CachedDestinationSearch) => void;
  onRemoveRecentSearch: (id: string) => void;
  onClearRecentSearches: () => void;
}

const QUICK_STOP_IDS = ['t_nagar', 'adyar', 'koyambedu', 'tambaram', 'central', 'guindy'];

export const VoiceSearchHome: React.FC<VoiceSearchHomeProps> = ({
  settings,
  stops,
  query,
  onQueryChange,
  onSearchSubmit,
  onSelectQuickStop,
  matchedStops,
  selectedStop,
  spokenFeedback,
  recentSearches,
  isOnline,
  onSelectRecentSearch,
  onRemoveRecentSearch,
  onClearRecentSearches,
}) => {
  const t = TRANSLATIONS[settings.language];
  const [isListening, setIsListening] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const stopRecRef = useRef<(() => void) | null>(null);

  const speechSupported = isSpeechRecognitionSupported();

  const toggleVoice = () => {
    unlockSpeechAudio();
    if (isListening) {
      stopRecRef.current?.();
      setIsListening(false);
      return;
    }

    setVoiceError(null);
    setInterimText('');
    setIsListening(true);

    stopRecRef.current = startVoiceRecognition({
      language: settings.language,
      onInterim: (text) => {
        setInterimText(text);
        onQueryChange(text);
      },
      onFinal: (text) => {
        setInterimText('');
        setIsListening(false);
        onQueryChange(text);
        onSearchSubmit(text, 'voice');
      },
      onError: (reason) => {
        setVoiceError(reason);
        setIsListening(false);
      },
      onEnd: () => {
        setIsListening(false);
      },
    });
  };

  const quickStops = QUICK_STOP_IDS.map((id) => stops.find((s) => s.id === id)).filter(
    (s): s is BusStop => Boolean(s)
  );

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchSubmit(query, 'text');
  };

  return (
    <div className="space-y-6">
      {/* Voice-First Hero Action */}
      <section className="rounded-3xl bg-white dark:bg-[#080A10] border border-slate-200 dark:border-[#1B2336] p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight [text-wrap:balance]">
              {settings.language === 'ta'
                ? 'எங்கே செல்ல வேண்டும்?'
                : 'Where are you going today?'}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              {t.demoDisclaimer}
            </p>
          </div>
          {spokenFeedback && (
            <button
              type="button"
              onClick={() => {
                unlockSpeechAudio();
                speakGuidance(spokenFeedback, settings.language, {
                  enabled: true,
                  volume: settings.voiceVolume,
                  voiceName: settings.voiceName,
                });
              }}
              aria-label={t.replayVoice}
              className="min-h-[44px] min-w-[44px] rounded-xl bg-slate-100 dark:bg-[#040509] border border-transparent dark:border-[#1B2336] text-slate-800 dark:text-slate-200 flex items-center justify-center shrink-0 hover:bg-slate-200 dark:hover:border-[#007BA7] transition-colors"
            >
              <Volume2 className="w-5 h-5" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Large One-Handed Thumb Voice Button */}
        <button
          type="button"
          onClick={toggleVoice}
          aria-pressed={isListening}
          className={`w-full min-h-[72px] rounded-2xl px-5 py-4 flex items-center justify-center gap-3 font-display font-bold text-lg transition-all active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8] ${
            isListening
              ? 'bg-[#FF2E7E] text-black'
              : 'bg-[#007BA7] hover:bg-[#0090C1] text-white'
          }`}
        >
          {isListening ? (
            <MicOff className="w-6 h-6 shrink-0" aria-hidden="true" />
          ) : (
            <Mic className="w-6 h-6 shrink-0" aria-hidden="true" />
          )}
          <span className="truncate">
            {isListening ? t.stopListening : t.speakDestination}
          </span>
        </button>

        {isListening && (
          <p
            aria-live="polite"
            className="mt-3 text-sm font-medium text-[#C81259] dark:text-[#FF4D94] text-center"
          >
            {interimText ? `"${interimText}"` : t.listeningPrompt}
          </p>
        )}

        {voiceError && (
          <p
            role="alert"
            className="mt-3 text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/60 rounded-xl px-3 py-2"
          >
            {voiceError}
          </p>
        )}

        {!speechSupported && !voiceError && (
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            {settings.language === 'ta'
              ? 'குரல் தேடல் Chrome / Android-இல் சிறப்பாக இயங்கும். கீழே தட்டச்சு செய்யலாம்.'
              : 'Live speech recognition works best in Android Chrome. You can also type below.'}
          </p>
        )}

        {/* Text Input Alternative */}
        <form onSubmit={handleFormSubmit} className="mt-4 flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search
              className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder={t.typeDestinationPlaceholder}
              aria-label={t.typeDestinationPlaceholder}
              className="w-full min-h-[48px] pl-11 pr-4 rounded-xl bg-slate-100 dark:bg-[#040509] border border-slate-200 dark:border-[#1B2336] text-sm text-slate-950 dark:text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#007BA7]"
            />
          </div>
          <button
            type="submit"
            className="min-h-[48px] px-5 rounded-xl bg-slate-900 dark:bg-[#111726] hover:bg-[#007BA7] dark:hover:bg-[#007BA7] text-white font-semibold text-sm whitespace-nowrap shrink-0 transition-colors"
          >
            {t.searchButton}
          </button>
        </form>

        {/* Quick Destination Buttons */}
        <div className="mt-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2.5">
            {t.popularStops}
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {quickStops.map((stop) => {
              const active = selectedStop?.id === stop.id;
              return (
                <button
                  key={stop.id}
                  type="button"
                  onClick={() => onSelectQuickStop(stop)}
                  className={`min-h-[46px] px-3 py-2 rounded-xl border text-left transition-colors ${
                    active
                      ? 'bg-[#007BA7]/15 border-[#007BA7] dark:border-[#38BDF8] text-[#007BA7] dark:text-[#38BDF8]'
                      : 'bg-slate-50 dark:bg-[#040509] border-slate-200 dark:border-[#1B2336] hover:border-[#007BA7]'
                  }`}
                >
                  <span className="block text-sm font-semibold truncate">
                    {settings.language === 'ta' ? stop.nameTa : stop.nameEn}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Recent Destination Searches Cached in IndexedDB (Selectable Offline) */}
      {recentSearches.length > 0 && (
        <section
          aria-label={t.recentSearchesTitle}
          className="rounded-3xl bg-white dark:bg-[#080A10] border border-slate-200 dark:border-[#1B2336] p-4 sm:p-5 space-y-3"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <History
                className="w-5 h-5 text-[#007BA7] dark:text-[#FF4D94] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div>
                <h2 className="font-display text-base font-bold leading-snug">
                  {t.recentSearchesTitle}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-0.5">
                  <HardDrive className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {!isOnline
                      ? settings.language === 'ta'
                        ? 'ஆஃப்லைன் நிலை: சேமித்த இடத்தை உடனே தேர்ந்தெடுக்கலாம்'
                        : 'You are offline — tap any cached destination below to view routes'
                      : t.recentSearchesOfflineHint}
                  </span>
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClearRecentSearches}
              className="min-h-[36px] px-2.5 rounded-lg text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-red-500 dark:hover:text-red-400 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors shrink-0"
            >
              {t.clearRecentSearches}
            </button>
          </div>

          <div className="space-y-2">
            {recentSearches.map((entry) => {
              const primaryStop = entry.destinationStop;
              const isSelected = Boolean(primaryStop && selectedStop?.id === primaryStop.id);
              const title = primaryStop
                ? settings.language === 'ta'
                  ? primaryStop.nameTa
                  : primaryStop.nameEn
                : entry.query;
              const routeNumbers = entry.matchingRoutes.map((r) => r.routeNumber).slice(0, 4);
              const routeLabel =
                settings.language === 'ta'
                  ? `${entry.matchingRoutes.length} வழிகள்`
                  : `${entry.matchingRoutes.length} route${entry.matchingRoutes.length === 1 ? '' : 's'}`;
              const offlineTag =
                settings.language === 'ta' ? 'ஆஃப்லைன் தயார்' : 'Offline ready';
              const timeStr = new Date(entry.searchedAt).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              });

              return (
                <div
                  key={entry.id}
                  className={`flex items-center gap-2 rounded-2xl border transition-colors ${
                    isSelected
                      ? 'bg-[#007BA7]/12 border-[#007BA7] dark:border-[#38BDF8]'
                      : 'bg-slate-50 dark:bg-[#040509] border-slate-200 dark:border-[#1B2336] hover:border-[#007BA7]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectRecentSearch(entry)}
                    className="flex-1 min-h-[54px] px-3.5 py-2.5 text-left flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-sm sm:text-base truncate">
                        {title}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 truncate">
                        {routeLabel}
                        {routeNumbers.length > 0 ? ` · ${routeNumbers.join(', ')}` : ''}
                        {` · ${offlineTag} · ${timeStr}`}
                      </p>
                    </div>
                    <ArrowRight
                      className={`w-4 h-4 shrink-0 ${
                        isSelected
                          ? 'text-[#007BA7] dark:text-[#FF4D94]'
                          : 'text-slate-400'
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveRecentSearch(entry.id)}
                    aria-label={
                      settings.language === 'ta'
                        ? `${title} தேடலை நீக்கு`
                        : `Remove ${title} from recent searches`
                    }
                    className="min-h-[44px] min-w-[44px] mr-1 rounded-xl text-slate-400 hover:text-[#FF2E7E] flex items-center justify-center shrink-0 transition-colors"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Disambiguated Destination Matches if multiple stops match text */}
      {matchedStops.length > 1 && !selectedStop && (
        <section className="rounded-2xl bg-white dark:bg-[#080A10] border border-slate-200 dark:border-[#1B2336] p-4">
          <p className="text-sm font-semibold mb-3">
            {settings.language === 'ta'
              ? 'பொருந்தும் நிறுத்தத்தைத் தேர்ந்தெடுக்கவும்'
              : 'Select the exact destination stop'}
          </p>
          <div className="divide-y divide-slate-200 dark:divide-[#1B2336]">
            {matchedStops.map((stop) => (
              <button
                key={stop.id}
                type="button"
                onClick={() => onSelectQuickStop(stop)}
                className="w-full min-h-[56px] py-3 flex items-center justify-between gap-3 text-left hover:text-[#007BA7] dark:hover:text-[#38BDF8] transition-colors"
              >
                <div>
                  <p className="font-semibold text-base">
                    {settings.language === 'ta' ? stop.nameTa : stop.nameEn}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {settings.language === 'ta' ? stop.landmarkTa : stop.landmarkEn}
                  </p>
                </div>
                <ArrowRight className="w-5 h-5 shrink-0" aria-hidden="true" />
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

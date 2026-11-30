import React from 'react';
import { Volume2, MapPin, Mic } from 'lucide-react';
import { EXTENSIBLE_INDIAN_LANGUAGES, TRANSLATIONS } from '../i18n/translations.ts';
import { unlockSpeechAudio } from '../services/speechService.ts';
import type { SupportedLanguage } from '../types/transit.ts';
import { WayloLogo } from './WayloLogo.tsx';

interface OnboardingSplashProps {
  language: SupportedLanguage;
  onSelectLanguage: (lang: SupportedLanguage) => void;
  onComplete: () => void;
}

export const OnboardingSplash: React.FC<OnboardingSplashProps> = ({
  language,
  onSelectLanguage,
  onComplete,
}) => {
  const t = TRANSLATIONS[language];

  return (
    <div className="min-h-screen flex flex-col justify-between bg-slate-50 dark:bg-[#000000] text-slate-950 dark:text-slate-100 px-5 py-8 sm:px-8">
      <div className="max-w-2xl w-full mx-auto flex-1 flex flex-col justify-center">
        <div className="mb-8">
          <WayloLogo size="lg" showWordmark subtitle={t.tagline} />
        </div>

        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight leading-tight mb-4 max-w-xl [text-wrap:balance]">
          {t.onboardingTitle}
        </h1>
        <p className="text-base text-slate-700 dark:text-slate-300 leading-relaxed mb-8 max-w-xl">
          {t.onboardingSubtitle}
        </p>

        <div className="mb-8">
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 mb-3">
            {t.chooseLanguage}
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {EXTENSIBLE_INDIAN_LANGUAGES.map((langItem) => {
              const active = language === langItem.code;
              return (
                <button
                  key={langItem.code}
                  type="button"
                  onClick={() => onSelectLanguage(langItem.code)}
                  aria-pressed={active}
                  className={`min-h-[56px] px-4 py-3 rounded-2xl border text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8] ${
                    active
                      ? 'bg-[#007BA7] border-[#38BDF8] text-white'
                      : 'bg-white dark:bg-[#080A10] border-slate-200 dark:border-[#1B2336] text-slate-900 dark:text-slate-100 hover:border-[#007BA7]'
                  }`}
                >
                  <span className="block font-display text-base font-bold">
                    {langItem.nativeLabel}
                  </span>
                  <span
                    className={`block text-xs mt-0.5 ${
                      active ? 'text-sky-100' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {langItem.englishLabel}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            Natural neural voice alerts & conversational support in English, தமிழ், हिन्दी, తెలుగు, ಕನ್ನಡ & മലയാളം.
          </p>
        </div>

        <div className="grid sm:grid-cols-3 gap-3 mb-8">
          <div className="p-4 rounded-2xl bg-white dark:bg-[#080A10] border border-slate-200 dark:border-[#1B2336]">
            <Mic className="w-5 h-5 text-[#007BA7] dark:text-[#38BDF8] mb-2" aria-hidden="true" />
            <p className="text-sm font-semibold">
              {language === 'ta' ? 'குரல் தேடல்' : 'Voice Search'}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              {language === 'ta'
                ? 'தமிழ் மற்றும் பிற இந்திய மொழிகளில் நிறுத்தத்தைச் சொல்லுங்கள்.'
                : 'Speak your stop in Tamil, Hindi, Telugu, Kannada, Malayalam or English.'}
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-white dark:bg-[#080A10] border border-slate-200 dark:border-[#1B2336]">
            <Volume2 className="w-5 h-5 text-[#C81259] dark:text-[#FF4D94] mb-2" aria-hidden="true" />
            <p className="text-sm font-semibold">
              {language === 'ta' ? 'நிறுத்த எச்சரிக்கை' : 'Stop Alerts'}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              {language === 'ta'
                ? '1 கி.மீ, 500 மீ, 200 மீ முன்பே குரல் & அதிர்வு.'
                : 'Natural spoken + vibration alerts at 1km, 500m & 200m.'}
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-white dark:bg-[#080A10] border border-slate-200 dark:border-[#1B2336]">
            <MapPin className="w-5 h-5 text-[#007BA7] dark:text-[#38BDF8] mb-2" aria-hidden="true" />
            <p className="text-sm font-semibold">
              {language === 'ta' ? 'ஆஃப்லைன் GPS' : 'Offline GPS'}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              {language === 'ta'
                ? 'இணையம் இல்லாதபோதும் சேமித்த வழிகளைத் தொடரும்.'
                : 'Track saved corridors even when data drops.'}
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-2xl w-full mx-auto pt-4 border-t border-slate-200 dark:border-[#1B2336]">
        <p className="text-xs text-slate-600 dark:text-slate-400 mb-4">{t.permissionsNote}</p>
        <button
          type="button"
          onClick={() => {
            unlockSpeechAudio();
            onComplete();
          }}
          className="w-full min-h-[52px] rounded-2xl bg-[#FF2E7E] hover:bg-[#FF4D94] text-black font-display font-bold text-base px-6 transition-colors active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF2E7E]"
        >
          {t.continueToApp}
        </button>
      </div>
    </div>
  );
};

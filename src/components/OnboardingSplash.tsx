import React from 'react';
import { ShieldCheck, Volume2, MapPin, Mic } from 'lucide-react';
import { EXTENSIBLE_INDIAN_LANGUAGES, TRANSLATIONS } from '../i18n/translations.ts';
import type { SupportedLanguage } from '../types/transit.ts';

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
    <div className="min-h-screen flex flex-col justify-between bg-slate-50 dark:bg-[#07090F] text-slate-950 dark:text-slate-100 px-5 py-8 sm:px-8">
      <div className="max-w-2xl w-full mx-auto flex-1 flex flex-col justify-center">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-12 h-12 rounded-2xl bg-blue-600 flex items-center justify-center text-white shrink-0">
            <ShieldCheck className="w-7 h-7" aria-hidden="true" />
          </div>
          <div>
            <p className="font-display text-xl font-bold tracking-tight">{t.appName}</p>
            <p className="text-xs text-slate-600 dark:text-slate-400">{t.tagline}</p>
          </div>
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
          <div className="grid grid-cols-2 gap-3">
            {EXTENSIBLE_INDIAN_LANGUAGES.filter((l) => l.status === 'active').map((langItem) => {
              const active = language === langItem.code;
              return (
                <button
                  key={langItem.code}
                  type="button"
                  onClick={() => onSelectLanguage(langItem.code as SupportedLanguage)}
                  aria-pressed={active}
                  className={`min-h-[56px] px-4 py-3 rounded-2xl border text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 ${
                    active
                      ? 'bg-blue-600 border-blue-500 text-white'
                      : 'bg-white dark:bg-[#0E131F] border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 hover:border-blue-500/60'
                  }`}
                >
                  <span className="block font-display text-base font-bold">
                    {langItem.nativeLabel}
                  </span>
                  <span
                    className={`block text-xs mt-0.5 ${
                      active ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {langItem.englishLabel}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            {language === 'ta'
              ? 'கூடுதல் இந்திய மொழிகள் (हिन्दी, తెలుగు, ಕನ್ನಡ, മലയാളം) விரைவில் இணைக்கப்படும்.'
              : 'Architecture ready for Hindi, Telugu, Kannada & Malayalam.'}
          </p>
        </div>

        <div className="grid sm:grid-cols-3 gap-3 mb-8">
          <div className="p-4 rounded-2xl bg-white dark:bg-[#0E131F] border border-slate-200 dark:border-slate-800">
            <Mic className="w-5 h-5 text-blue-500 mb-2" aria-hidden="true" />
            <p className="text-sm font-semibold">
              {language === 'ta' ? 'குரல் தேடல்' : 'Voice Search'}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              {language === 'ta'
                ? 'தமிழ் & ஆங்கிலத்தில் நிறுத்தத்தைச் சொல்லுங்கள்.'
                : 'Speak your stop in Tamil or English.'}
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-white dark:bg-[#0E131F] border border-slate-200 dark:border-slate-800">
            <Volume2 className="w-5 h-5 text-lime-600 dark:text-lime-400 mb-2" aria-hidden="true" />
            <p className="text-sm font-semibold">
              {language === 'ta' ? 'நிறுத்த எச்சரிக்கை' : 'Stop Alerts'}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              {language === 'ta'
                ? '1 கி.மீ, 500 மீ, 200 மீ முன்பே குரல் & அதிர்வு.'
                : 'Spoken + vibration alerts at 1km, 500m & 200m.'}
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-white dark:bg-[#0E131F] border border-slate-200 dark:border-slate-800">
            <MapPin className="w-5 h-5 text-blue-500 mb-2" aria-hidden="true" />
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

      <div className="max-w-2xl w-full mx-auto pt-4 border-t border-slate-200 dark:border-slate-800">
        <p className="text-xs text-slate-600 dark:text-slate-400 mb-4">{t.permissionsNote}</p>
        <button
          type="button"
          onClick={onComplete}
          className="w-full min-h-[52px] rounded-2xl bg-lime-400 hover:bg-lime-300 text-slate-950 font-display font-bold text-base px-6 transition-colors active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-400"
        >
          {t.continueToApp}
        </button>
      </div>
    </div>
  );
};

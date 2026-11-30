import React, { useEffect, useState } from 'react';
import {
  AlarmClock,
  BatteryCharging,
  Download,
  LocateFixed,
  Moon,
  Sun,
  Sunrise,
  Sunset,
  Ticket,
  Volume2,
  Vibrate,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall.ts';
import { EXTENSIBLE_INDIAN_LANGUAGES, TRANSLATIONS } from '../i18n/translations.ts';
import { speakGuidance, unlockSpeechAudio } from '../services/speechService.ts';
import {
  wakeUpAlarmEngine,
  type WakeUpAlarmStatus,
} from '../services/wakeUpAlarmService.ts';
import type { AppSettings, NaturalVoiceName, SupportedLanguage } from '../types/transit.ts';
import { formatSolarTime, getSolarTimes } from '../utils/solar.ts';

const VOICE_OPTIONS: { id: NaturalVoiceName; label: string; desc: string }[] = [
  { id: 'Zephyr', label: 'Zephyr', desc: 'Warm & Calm' },
  { id: 'Kore', label: 'Kore', desc: 'Crisp & Clear' },
  { id: 'Puck', label: 'Puck', desc: 'Friendly & Bright' },
  { id: 'Charon', label: 'Charon', desc: 'Deep & Steady' },
];

interface SettingsViewProps {
  settings: AppSettings;
  onUpdateSettings: (next: AppSettings) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ settings, onUpdateSettings }) => {
  const t = TRANSLATIONS[settings.language];
  const { isInstallable, isInstalled, install } = usePWAInstall();
  const [locatingSolar, setLocatingSolar] = useState(false);
  const [solarError, setSolarError] = useState<string | null>(null);
  const [alarmStatus, setAlarmStatus] = useState<WakeUpAlarmStatus>(() =>
    wakeUpAlarmEngine.getStatus()
  );
  const [testingAlarm, setTestingAlarm] = useState(false);

  useEffect(() => {
    const unsub = wakeUpAlarmEngine.subscribe((status) => {
      setAlarmStatus(status);
      if (!status.active) {
        setTestingAlarm(false);
      }
    });
    return () => {
      unsub();
    };
  }, []);

  useEffect(() => {
    return () => {
      if (testingAlarm) {
        wakeUpAlarmEngine.stop();
      }
    };
  }, [testingAlarm]);

  const requestSolarScheduleSync = () => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setSolarError(
        settings.language === 'ta'
          ? 'இந்த உலாவியில் Geolocation வசதி இல்லை.'
          : 'Geolocation is not supported in this browser.'
      );
      return;
    }

    setSolarError(null);
    setLocatingSolar(true);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocatingSolar(false);
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const solar = getSolarTimes(new Date(), lat, lng);
        onUpdateSettings({
          ...settings,
          theme: solar.isNight ? 'dark' : 'light',
          nightModeSchedule: {
            enabled: true,
            lat,
            lng,
            lastSyncedAt: new Date().toISOString(),
          },
        });
      },
      (err) => {
        setLocatingSolar(false);
        setSolarError(
          err.code === err.PERMISSION_DENIED
            ? settings.language === 'ta'
              ? 'உள்ளூர் சூரிய மறைவு நேரத்தைக் கணக்கிட இருப்பிட அனுமதி தேவை.'
              : 'Location permission is needed to calculate your local sunset and sunrise times.'
            : settings.language === 'ta'
            ? 'தற்போதைய இருப்பிடத்தைப் பெற முடியவில்லை. மீண்டும் முயற்சிக்கவும்.'
            : 'Unable to determine your current location. Please try again.'
        );
      },
      {
        enableHighAccuracy: false,
        maximumAge: 300000,
        timeout: 10000,
      }
    );
  };

  const handleToggleNightSchedule = () => {
    if (settings.nightModeSchedule.enabled) {
      setSolarError(null);
      onUpdateSettings({
        ...settings,
        nightModeSchedule: {
          ...settings.nightModeSchedule,
          enabled: false,
        },
      });
      return;
    }
    requestSolarScheduleSync();
  };

  const activeSolar =
    settings.nightModeSchedule.enabled &&
    settings.nightModeSchedule.lat !== null &&
    settings.nightModeSchedule.lng !== null
      ? getSolarTimes(
          new Date(),
          settings.nightModeSchedule.lat,
          settings.nightModeSchedule.lng
        )
      : null;

  const updateAlertDistance = (
    key: keyof AppSettings['alertDistances'],
    value: number
  ) => {
    onUpdateSettings({
      ...settings,
      alertDistances: {
        ...settings.alertDistances,
        [key]: value,
      },
    });
  };

  return (
    <div className="space-y-5">
      <h2 className="font-display text-xl font-bold">{t.settingsTitle}</h2>

      {/* Language & Extensible Indian Languages */}
      <section className="rounded-3xl bg-white dark:bg-[#080A10] border border-slate-200 dark:border-[#1B2336] p-5 space-y-4">
        <p className="text-sm font-bold">{t.languageRoadmap}</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {EXTENSIBLE_INDIAN_LANGUAGES.map((langItem) => {
            const active = settings.language === langItem.code;
            const ready = langItem.status === 'active';
            return (
              <button
                key={langItem.code}
                type="button"
                disabled={!ready}
                onClick={() =>
                  ready &&
                  onUpdateSettings({
                    ...settings,
                    language: langItem.code as SupportedLanguage,
                  })
                }
                className={`min-h-[54px] px-3 py-2.5 rounded-xl border text-left transition-colors ${
                  active
                    ? 'bg-[#007BA7] border-[#0EA5E9] text-white'
                    : ready
                    ? 'bg-slate-50 dark:bg-[#040509] border-slate-200 dark:border-[#1B2336] hover:border-[#007BA7]/70'
                    : 'bg-slate-50/50 dark:bg-[#040509]/50 border-slate-200/50 dark:border-[#1B2336]/50 opacity-55 cursor-not-allowed'
                }`}
              >
                <span className="block text-sm font-bold">{langItem.nativeLabel}</span>
                <span className="block text-[11px] opacity-80">
                  {ready ? langItem.englishLabel : `${langItem.englishLabel} · Planned`}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Voice & Vibration */}
      <section className="rounded-3xl bg-white dark:bg-[#080A10] border border-slate-200 dark:border-[#1B2336] p-5 space-y-4">
        <div className="flex items-center justify-between gap-4 min-h-[44px]">
          <div className="flex items-center gap-3">
            <Volume2 className="w-5 h-5 text-[#007BA7] dark:text-[#38BDF8]" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold">{t.voiceGuidance}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Natural neural voice in English, தமிழ், हिन्दी, తెలుగు, ಕನ್ನಡ & മലയാളം
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.voiceEnabled}
            onClick={() => {
              unlockSpeechAudio();
              onUpdateSettings({ ...settings, voiceEnabled: !settings.voiceEnabled });
            }}
            className={`min-h-[40px] px-4 rounded-xl text-xs font-bold transition-colors ${
              settings.voiceEnabled
                ? 'bg-[#FF2E7E] text-black'
                : 'bg-slate-200 dark:bg-[#111726] text-slate-600 dark:text-slate-300'
            }`}
          >
            {settings.voiceEnabled ? 'ON' : 'OFF'}
          </button>
        </div>

        <div>
          <p className="text-xs font-semibold mb-2">Natural Voice Style</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {VOICE_OPTIONS.map((v) => {
              const active = (settings.voiceName ?? 'Zephyr') === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => {
                    unlockSpeechAudio();
                    onUpdateSettings({ ...settings, voiceName: v.id });
                  }}
                  className={`min-h-[44px] px-2.5 py-2 rounded-xl border text-left transition-colors ${
                    active
                      ? 'bg-[#007BA7] border-[#0EA5E9] text-white'
                      : 'bg-slate-50 dark:bg-[#040509] border-slate-200 dark:border-[#1B2336] hover:border-[#007BA7]/70'
                  }`}
                >
                  <span className="block text-xs font-bold">{v.label}</span>
                  <span className={`block text-[10px] ${active ? 'text-sky-100' : 'text-slate-500 dark:text-slate-400'}`}>
                    {v.desc}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="font-semibold">{t.voiceVolume}</span>
            <span className="font-mono-tabular">
              {Math.round(settings.voiceVolume * 100)}%
            </span>
          </div>
          <div className="flex items-center gap-3">
            <input
              type="range"
              min="0.2"
              max="1"
              step="0.1"
              value={settings.voiceVolume}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  voiceVolume: Number(e.target.value),
                })
              }
              aria-label={t.voiceVolume}
              className="flex-1 accent-[#007BA7]"
            />
            <button
              type="button"
              onClick={() => {
                unlockSpeechAudio();
                speakGuidance(
                  t.voiceTestSample,
                  settings.language,
                  {
                    enabled: true,
                    volume: settings.voiceVolume,
                    voiceName: settings.voiceName ?? 'Zephyr',
                  }
                );
              }}
              className="min-h-[40px] px-3 rounded-xl bg-slate-100 dark:bg-[#111726] text-xs font-semibold hover:bg-[#007BA7] hover:text-white transition-colors"
            >
              Test Voice
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 min-h-[44px] pt-3 border-t border-slate-200 dark:border-[#1B2336]">
          <div className="flex items-center gap-3">
            <Vibrate className="w-5 h-5 text-[#007BA7] dark:text-[#38BDF8]" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold">{t.vibrationAlerts}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Useful in crowded or noisy buses
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.vibrationEnabled}
            onClick={() =>
              onUpdateSettings({
                ...settings,
                vibrationEnabled: !settings.vibrationEnabled,
              })
            }
            className={`min-h-[40px] px-4 rounded-xl text-xs font-bold transition-colors ${
              settings.vibrationEnabled
                ? 'bg-[#FF2E7E] text-black'
                : 'bg-slate-200 dark:bg-[#111726] text-slate-600 dark:text-slate-300'
            }`}
          >
            {settings.vibrationEnabled ? 'ON' : 'OFF'}
          </button>
        </div>

        {/* Wake Me Up Persistent Silent-Bypass Alarm */}
        <div className="pt-3 border-t border-slate-200 dark:border-[#1B2336] space-y-3">
          <div className="flex items-start justify-between gap-4 min-h-[44px]">
            <div className="flex items-start gap-3">
              <AlarmClock
                className={`w-5 h-5 shrink-0 mt-0.5 ${
                  settings.wakeMeUpEnabled
                    ? 'text-[#C81259] dark:text-[#FF4D94]'
                    : 'text-[#007BA7] dark:text-[#38BDF8]'
                }`}
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-semibold">{t.wakeMeUpTitle}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                  {t.wakeMeUpDesc}
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.wakeMeUpEnabled}
              aria-label={t.wakeMeUpTitle}
              onClick={() => {
                const nextEnabled = !settings.wakeMeUpEnabled;
                if (nextEnabled) {
                  wakeUpAlarmEngine.unlock();
                } else {
                  wakeUpAlarmEngine.stop();
                  setTestingAlarm(false);
                }
                onUpdateSettings({
                  ...settings,
                  wakeMeUpEnabled: nextEnabled,
                });
              }}
              className={`min-h-[40px] px-4 rounded-xl text-xs font-bold shrink-0 transition-colors ${
                settings.wakeMeUpEnabled
                  ? 'bg-[#FF2E7E] text-black'
                  : 'bg-slate-200 dark:bg-[#111726] text-slate-600 dark:text-slate-300'
              }`}
            >
              {settings.wakeMeUpEnabled ? 'ON' : 'OFF'}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-slate-50 dark:bg-[#040509] border border-slate-200 dark:border-[#1B2336] px-3.5 py-2.5 text-xs">
            <span className="text-slate-600 dark:text-slate-400">
              {testingAlarm && alarmStatus.active
                ? `${t.wakeMeUpActiveTitle} · Tier ${alarmStatus.tier}/4 (${alarmStatus.elapsedSeconds}s)`
                : t.wakeMeUpSilentBypassNote}
            </span>
            <button
              type="button"
              onClick={() => {
                if (testingAlarm && alarmStatus.active) {
                  wakeUpAlarmEngine.stop();
                  setTestingAlarm(false);
                } else {
                  wakeUpAlarmEngine.unlock();
                  setTestingAlarm(true);
                  wakeUpAlarmEngine.start({
                    stopName: 'Alarm Preview',
                    vibrationEnabled: settings.vibrationEnabled,
                  });
                }
              }}
              className={`min-h-[36px] px-3 rounded-xl font-semibold transition-colors ${
                testingAlarm && alarmStatus.active
                  ? 'bg-red-600 hover:bg-red-500 text-white'
                  : 'bg-slate-200 dark:bg-[#111726] hover:bg-[#007BA7] hover:text-white text-slate-800 dark:text-slate-200'
              }`}
            >
              {testingAlarm && alarmStatus.active
                ? t.wakeMeUpTestStop
                : t.wakeMeUpTestStart}
            </button>
          </div>
        </div>
      </section>

      {/* Battery Saver Mode for Multi-Hour Journeys */}
      <section className="rounded-3xl bg-white dark:bg-[#080A10] border border-slate-200 dark:border-[#1B2336] p-5 space-y-3">
        <div className="flex items-start justify-between gap-4 min-h-[44px]">
          <div className="flex items-start gap-3">
            <BatteryCharging
              className={`w-5 h-5 shrink-0 mt-0.5 ${
                settings.batterySaver
                  ? 'text-[#C81259] dark:text-[#FF4D94]'
                  : 'text-[#007BA7] dark:text-[#38BDF8]'
              }`}
              aria-hidden="true"
            />
            <div>
              <p className="text-sm font-semibold">{t.batterySaverTitle}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                {t.batterySaverDesc}
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.batterySaver}
            aria-label={t.batterySaverTitle}
            onClick={() =>
              onUpdateSettings({
                ...settings,
                batterySaver: !settings.batterySaver,
              })
            }
            className={`min-h-[40px] px-4 rounded-xl text-xs font-bold shrink-0 transition-colors ${
              settings.batterySaver
                ? 'bg-[#FF2E7E] text-black'
                : 'bg-slate-200 dark:bg-[#111726] text-slate-600 dark:text-slate-300'
            }`}
          >
            {settings.batterySaver ? 'ON' : 'OFF'}
          </button>
        </div>

        <div className="rounded-2xl bg-slate-50 dark:bg-[#040509] border border-slate-200 dark:border-[#1B2336] px-3.5 py-2.5 text-xs text-slate-600 dark:text-slate-400 font-mono-tabular flex flex-wrap items-center justify-between gap-2">
          <span>
            {settings.language === 'ta' ? 'GPS இடைவெளி' : 'GPS Polling'}:{' '}
            <strong className="text-slate-900 dark:text-slate-100">
              {settings.batterySaver
                ? settings.language === 'ta'
                  ? '15 வினாடி / 5 வினாடி (அருகில்)'
                  : '15s cruise / 5s near stop'
                : settings.language === 'ta'
                ? 'தொடர் உயர் துல்லியம் (1-3 வினாடி)'
                : 'Continuous high-accuracy (1-3s)'}
            </strong>
          </span>
          <span>
            {settings.language === 'ta' ? 'அசைவுகள்' : 'Animations'}:{' '}
            <strong className="text-slate-900 dark:text-slate-100">
              {settings.batterySaver ? 'OFF' : 'ON'}
            </strong>
          </span>
        </div>
      </section>

      {/* Configurable Ticket Fare Rate (per km) */}
      <section className="rounded-3xl bg-white dark:bg-[#080A10] border border-slate-200 dark:border-[#1B2336] p-5 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <Ticket className="w-5 h-5 text-[#007BA7] dark:text-[#38BDF8] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold">{t.farePerKmTitle}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                {t.farePerKmDesc}
              </p>
            </div>
          </div>
          <span className="font-mono-tabular text-sm font-bold text-[#C81259] dark:text-[#FF4D94] bg-[#FF2E7E]/10 dark:bg-[#FF2E7E]/15 border border-[#FF2E7E]/40 rounded-xl px-3 py-1.5 shrink-0 whitespace-nowrap">
            ₹{settings.farePerKmInr.toFixed(2)} / {settings.language === 'ta' ? 'கி.மீ' : 'km'}
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            aria-label={settings.language === 'ta' ? 'கட்டணம் குறை' : 'Decrease fare per km'}
            onClick={() =>
              onUpdateSettings({
                ...settings,
                farePerKmInr: Math.max(0.5, Number((settings.farePerKmInr - 0.5).toFixed(2))),
              })
            }
            className="min-h-[44px] min-w-[44px] rounded-xl bg-slate-100 dark:bg-[#040509] border border-slate-200 dark:border-[#1B2336] font-mono-tabular font-bold text-base hover:border-[#007BA7] transition-colors"
          >
            −
          </button>
          <input
            type="range"
            min="0.5"
            max="10"
            step="0.5"
            value={settings.farePerKmInr}
            onChange={(e) =>
              onUpdateSettings({
                ...settings,
                farePerKmInr: Number(e.target.value),
              })
            }
            aria-label={t.farePerKmTitle}
            className="flex-1 accent-[#007BA7]"
          />
          <button
            type="button"
            aria-label={settings.language === 'ta' ? 'கட்டணம் கூட்டு' : 'Increase fare per km'}
            onClick={() =>
              onUpdateSettings({
                ...settings,
                farePerKmInr: Math.min(20, Number((settings.farePerKmInr + 0.5).toFixed(2))),
              })
            }
            className="min-h-[44px] min-w-[44px] rounded-xl bg-slate-100 dark:bg-[#040509] border border-slate-200 dark:border-[#1B2336] font-mono-tabular font-bold text-base hover:border-[#007BA7] transition-colors"
          >
            +
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {[1.5, 2.5, 4, 6].map((preset) => {
              const active = Math.abs(settings.farePerKmInr - preset) < 0.01;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() =>
                    onUpdateSettings({
                      ...settings,
                      farePerKmInr: preset,
                    })
                  }
                  className={`min-h-[36px] px-3 rounded-xl border text-xs font-mono-tabular font-semibold transition-colors ${
                    active
                      ? 'bg-[#007BA7] border-[#0EA5E9] text-white'
                      : 'bg-slate-50 dark:bg-[#040509] border-slate-200 dark:border-[#1B2336] hover:border-[#007BA7]/70'
                  }`}
                >
                  ₹{preset.toFixed(1)}
                </button>
              );
            })}
          </div>

          <span className="text-xs font-mono-tabular text-slate-600 dark:text-slate-400">
            {t.fareSamplePreview(8, Math.max(1, Math.round(8 * settings.farePerKmInr)), settings.farePerKmInr)}
          </span>
        </div>
      </section>

      {/* Alert Threshold Distances */}
      <section className="rounded-3xl bg-white dark:bg-[#080A10] border border-slate-200 dark:border-[#1B2336] p-5 space-y-4">
        <p className="text-sm font-bold">{t.alertThresholds}</p>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              Early (m)
            </label>
            <select
              value={settings.alertDistances.earlyMeters}
              onChange={(e) => updateAlertDistance('earlyMeters', Number(e.target.value))}
              className="w-full min-h-[44px] rounded-xl bg-slate-100 dark:bg-[#040509] border border-slate-200 dark:border-[#1B2336] px-2.5 text-sm font-mono-tabular"
            >
              <option value={1500}>1500 m</option>
              <option value={1000}>1000 m</option>
              <option value={800}>800 m</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              Prepare (m)
            </label>
            <select
              value={settings.alertDistances.approachingMeters}
              onChange={(e) =>
                updateAlertDistance('approachingMeters', Number(e.target.value))
              }
              className="w-full min-h-[44px] rounded-xl bg-slate-100 dark:bg-[#040509] border border-slate-200 dark:border-[#1B2336] px-2.5 text-sm font-mono-tabular"
            >
              <option value={600}>600 m</option>
              <option value={500}>500 m</option>
              <option value={400}>400 m</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              Final (m)
            </label>
            <select
              value={settings.alertDistances.finalMeters}
              onChange={(e) => updateAlertDistance('finalMeters', Number(e.target.value))}
              className="w-full min-h-[44px] rounded-xl bg-slate-100 dark:bg-[#040509] border border-slate-200 dark:border-[#1B2336] px-2.5 text-sm font-mono-tabular"
            >
              <option value={250}>250 m</option>
              <option value={200}>200 m</option>
              <option value={150}>150 m</option>
            </select>
          </div>
        </div>
      </section>

      {/* Theme & PWA Install */}
      <section className="rounded-3xl bg-white dark:bg-[#080A10] border border-slate-200 dark:border-[#1B2336] p-5 space-y-4">
        <p className="text-sm font-bold">{t.appearance}</p>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() =>
              onUpdateSettings({
                ...settings,
                theme: 'dark',
                nightModeSchedule: { ...settings.nightModeSchedule, enabled: false },
              })
            }
            className={`min-h-[48px] px-4 rounded-xl border flex items-center justify-center gap-2 text-sm font-semibold transition-colors ${
              settings.theme === 'dark'
                ? 'bg-[#007BA7] border-[#0EA5E9] text-white'
                : 'bg-slate-50 dark:bg-[#040509] border-slate-200 dark:border-[#1B2336]'
            }`}
          >
            <Moon className="w-4 h-4" aria-hidden="true" />
            <span>{t.darkMode}</span>
          </button>
          <button
            type="button"
            onClick={() =>
              onUpdateSettings({
                ...settings,
                theme: 'light',
                nightModeSchedule: { ...settings.nightModeSchedule, enabled: false },
              })
            }
            className={`min-h-[48px] px-4 rounded-xl border flex items-center justify-center gap-2 text-sm font-semibold transition-colors ${
              settings.theme === 'light'
                ? 'bg-[#007BA7] border-[#0EA5E9] text-white'
                : 'bg-slate-50 dark:bg-[#040509] border-slate-200 dark:border-[#1B2336]'
            }`}
          >
            <Sun className="w-4 h-4" aria-hidden="true" />
            <span>{t.lightMode}</span>
          </button>
        </div>

        {/* Night Mode Sunset/Sunrise Geolocation Scheduling */}
        <div className="pt-3 border-t border-slate-200 dark:border-[#1B2336] space-y-3">
          <div className="flex items-start justify-between gap-4 min-h-[44px]">
            <div className="flex items-start gap-3">
              <Sunset
                className={`w-5 h-5 shrink-0 mt-0.5 ${
                  settings.nightModeSchedule.enabled
                    ? 'text-[#C81259] dark:text-[#FF4D94]'
                    : 'text-[#007BA7] dark:text-[#38BDF8]'
                }`}
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-semibold">{t.nightModeScheduleTitle}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                  {t.nightModeScheduleDesc}
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.nightModeSchedule.enabled}
              aria-label={t.nightModeScheduleTitle}
              disabled={locatingSolar}
              onClick={handleToggleNightSchedule}
              className={`min-h-[40px] px-4 rounded-xl text-xs font-bold shrink-0 transition-colors disabled:opacity-60 ${
                settings.nightModeSchedule.enabled
                  ? 'bg-[#FF2E7E] text-black'
                  : 'bg-slate-200 dark:bg-[#111726] text-slate-600 dark:text-slate-300'
              }`}
            >
              {locatingSolar
                ? settings.language === 'ta'
                  ? 'தேடுகிறது…'
                  : 'Locating…'
                : settings.nightModeSchedule.enabled
                ? 'ON'
                : 'OFF'}
            </button>
          </div>

          {solarError && (
            <p
              role="alert"
              className="text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/60 rounded-xl px-3 py-2"
            >
              {solarError}
            </p>
          )}

          {activeSolar && (
            <div className="rounded-2xl bg-slate-50 dark:bg-[#040509] border border-slate-200 dark:border-[#1B2336] px-3.5 py-2.5 text-xs text-slate-600 dark:text-slate-400 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono-tabular">
                <span className="inline-flex items-center gap-1.5">
                  <Sunrise className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
                  <span>
                    {settings.language === 'ta' ? 'உதயம்' : 'Sunrise'}:{' '}
                    <strong className="text-slate-900 dark:text-slate-100">
                      {formatSolarTime(activeSolar.sunrise)}
                    </strong>
                  </span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Sunset className="w-3.5 h-3.5 text-[#007BA7] dark:text-[#38BDF8]" aria-hidden="true" />
                  <span>
                    {settings.language === 'ta' ? 'மறைவு' : 'Sunset'}:{' '}
                    <strong className="text-slate-900 dark:text-slate-100">
                      {formatSolarTime(activeSolar.sunset)}
                    </strong>
                  </span>
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-200/80 dark:border-[#1B2336]">
                <span>
                  {activeSolar.isNight
                    ? settings.language === 'ta'
                      ? 'தற்போது இரவு நேரம் · இரவு கருப்பு இயங்கும்'
                      : 'Nighttime active · Jet Black theme applied'
                    : settings.language === 'ta'
                    ? 'தற்போது பகல் நேரம் · பகல் வெளிச்சம் இயங்கும்'
                    : 'Daytime active · Light theme applied'}
                </span>
                <button
                  type="button"
                  disabled={locatingSolar}
                  onClick={requestSolarScheduleSync}
                  className="min-h-[32px] px-2.5 rounded-lg bg-slate-200/80 dark:bg-[#111726] hover:bg-[#007BA7] hover:text-white text-[11px] font-semibold inline-flex items-center gap-1 transition-colors shrink-0 disabled:opacity-60"
                >
                  <LocateFixed className="w-3 h-3" aria-hidden="true" />
                  <span>{settings.language === 'ta' ? 'புதுப்பி' : 'Refresh GPS'}</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {isInstallable && !isInstalled && (
          <button
            type="button"
            onClick={install}
            className="w-full min-h-[48px] rounded-xl bg-[#FF2E7E] hover:bg-[#FF4D94] text-black font-display font-bold text-sm flex items-center justify-center gap-2 transition-colors"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Install Android Web App</span>
          </button>
        )}
      </section>
    </div>
  );
};

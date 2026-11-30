import React from 'react';
import { AlarmClock, BellRing, CheckCircle2, Navigation, Volume2 } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations.ts';
import type { WakeUpAlarmStatus } from '../services/wakeUpAlarmService.ts';
import type {
  ActiveAlertStage,
  AppSettings,
  BusStop,
  TemporaryStopOverride,
} from '../types/transit.ts';
import { formatDistance } from '../utils/geo.ts';

interface StopAlertOverlayProps {
  settings: AppSettings;
  stage: ActiveAlertStage;
  destinationStop: BusStop;
  distanceMeters: number;
  tempOverride: TemporaryStopOverride | null;
  repeatSecondsLeft: number | null;
  alarmStatus: WakeUpAlarmStatus;
  onAcknowledge: () => void;
  onGotDown: () => void;
  onReplayVoice: () => void;
}

export const StopAlertOverlay: React.FC<StopAlertOverlayProps> = ({
  settings,
  stage,
  destinationStop,
  distanceMeters,
  tempOverride,
  repeatSecondsLeft,
  alarmStatus,
  onAcknowledge,
  onGotDown,
  onReplayVoice,
}) => {
  if (stage === 'none') return null;

  const t = TRANSLATIONS[settings.language];
  const isFinal = stage === 'final';
  const stopName =
    settings.language === 'ta' ? destinationStop.nameTa : destinationStop.nameEn;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="stop-alert-heading"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-6"
    >
      <div
        className={`w-full max-w-lg rounded-3xl border p-6 space-y-5 ${
          isFinal
            ? 'bg-[#000000] border-[#FF2E7E] text-slate-100'
            : 'bg-white dark:bg-[#080A10] border-[#007BA7] text-slate-950 dark:text-slate-100'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                isFinal ? 'bg-[#FF2E7E] text-black' : 'bg-[#007BA7] text-white'
              }`}
            >
              <BellRing className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <p
                id="stop-alert-heading"
                className={`font-display text-xl font-bold ${
                  isFinal ? 'text-[#FF4D94]' : 'text-[#007BA7] dark:text-[#38BDF8]'
                }`}
              >
                {isFinal ? t.finalStopAlertTitle : t.approachingStopTitle}
              </p>
              <p className="text-xs text-slate-400 font-mono-tabular mt-0.5">
                {formatDistance(distanceMeters, settings.language)} remaining
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onReplayVoice}
            aria-label={t.replayVoice}
            className="min-h-[44px] min-w-[44px] rounded-xl bg-[#111726] text-slate-100 flex items-center justify-center hover:bg-[#1B2336] transition-colors"
          >
            <Volume2 className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="py-4 border-y border-slate-200 dark:border-[#1B2336]">
          <p className="text-xs uppercase tracking-wider text-slate-400 mb-1">
            {t.destinationStop}
          </p>
          <p className="font-display text-2xl sm:text-3xl font-bold">{stopName}</p>
          {destinationStop.landmarkEn && (
            <p className="text-sm text-slate-400 mt-1">
              {settings.language === 'ta'
                ? destinationStop.landmarkTa
                : destinationStop.landmarkEn}
            </p>
          )}
        </div>

        {tempOverride && (
          <div className="rounded-2xl bg-amber-950/50 border border-amber-600/60 p-3.5 text-xs text-amber-100 space-y-1">
            <p className="font-semibold flex items-center gap-1.5 text-amber-300">
              <Navigation className="w-4 h-4 shrink-0" aria-hidden="true" />
              {t.tempStopShiftTitle} ({tempOverride.walkingDistanceM}m)
            </p>
            <p>
              {settings.language === 'ta'
                ? tempOverride.walkingDirectionsTa
                : tempOverride.walkingDirectionsEn}
            </p>
          </div>
        )}

        {isFinal && alarmStatus.active && (
          <div className="rounded-2xl bg-red-950/60 border border-red-500/70 p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-bold text-red-200 flex items-center gap-1.5">
                <AlarmClock className="w-4 h-4 text-red-400 shrink-0" aria-hidden="true" />
                <span>{t.wakeMeUpActiveTitle}</span>
              </span>
              <span className="font-mono-tabular font-bold text-[#FF4D94]">
                Tier {alarmStatus.tier}/4 · {alarmStatus.elapsedSeconds}s
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
              {[1, 2, 3, 4].map((lvl) => (
                <div
                  key={lvl}
                  className={`h-1.5 rounded-sm ${
                    lvl <= alarmStatus.tier ? 'bg-red-400' : 'bg-red-950'
                  }`}
                />
              ))}
            </div>
            <p className="text-[11px] text-red-200/90">{t.wakeMeUpSilentBypassNote}</p>
          </div>
        )}

        {isFinal && repeatSecondsLeft !== null && !alarmStatus.active && (
          <p className="text-xs font-mono-tabular text-[#FF4D94]">
            {t.repeatAlertWarning} ({repeatSecondsLeft}s)
          </p>
        )}

        <div className="space-y-3 pt-1">
          <button
            type="button"
            onClick={onGotDown}
            className="w-full min-h-[56px] rounded-2xl bg-[#FF2E7E] hover:bg-[#FF4D94] text-black font-display font-bold text-lg flex items-center justify-center gap-2 transition-colors active:scale-[0.99]"
          >
            <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
            <span>{t.iGotDown}</span>
          </button>

          <button
            type="button"
            onClick={onAcknowledge}
            className={`w-full min-h-[48px] rounded-2xl font-semibold text-sm transition-colors ${
              isFinal && alarmStatus.active
                ? 'bg-red-600 hover:bg-red-500 text-white'
                : 'bg-[#111726] hover:bg-[#1B2336] text-white'
            }`}
          >
            {isFinal && alarmStatus.active ? t.wakeMeUpStopAlarm : t.acknowledgeAlert}
          </button>
        </div>
      </div>
    </div>
  );
};

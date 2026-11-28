import React from 'react';
import { AlertOctagon, ArrowRightLeft, Volume2 } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations.ts';
import type { AppSettings, BusRoute } from '../types/transit.ts';
import { formatDistance } from '../utils/geo.ts';

interface DeviationWarningOverlayProps {
  settings: AppSettings;
  visible: boolean;
  route: BusRoute;
  offRouteMeters: number;
  consecutiveReadings: number;
  onDismiss: () => void;
  onSwitchRoute: () => void;
  onReplayVoice: () => void;
}

export const DeviationWarningOverlay: React.FC<DeviationWarningOverlayProps> = ({
  settings,
  visible,
  route,
  offRouteMeters,
  consecutiveReadings,
  onDismiss,
  onSwitchRoute,
  onReplayVoice,
}) => {
  if (!visible) return null;

  const t = TRANSLATIONS[settings.language];

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="wrong-bus-heading"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-6"
    >
      <div className="w-full max-w-lg rounded-3xl bg-[#07090F] border border-orange-500 text-slate-100 p-6 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-orange-500 text-slate-950 flex items-center justify-center shrink-0">
              <AlertOctagon className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <h2 id="wrong-bus-heading" className="font-display text-xl font-bold text-orange-400">
                {t.wrongBusTitle}
              </h2>
              <p className="text-xs text-slate-400 font-mono-tabular mt-0.5">
                Bus {route.routeNumber} · {formatDistance(offRouteMeters, settings.language)} off corridor ·{' '}
                {consecutiveReadings} GPS samples
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onReplayVoice}
            aria-label={t.replayVoice}
            className="min-h-[44px] min-w-[44px] rounded-xl bg-slate-800 text-slate-100 flex items-center justify-center hover:bg-slate-700"
          >
            <Volume2 className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-2 text-sm text-slate-200 leading-relaxed">
          <p>{t.wrongBusBody}</p>
          <p className="text-xs text-amber-300 bg-amber-950/50 border border-amber-700/60 rounded-xl p-3">
            {t.notConfirmedDiversion}
          </p>
        </div>

        {route.suggestedAlternativeBus && (
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4">
            <p className="text-xs text-slate-400">
              {settings.language === 'ta'
                ? 'இந்த வழித்தடத்துடன் பொருந்தக்கூடிய மாற்றுப் பேருந்து (மாதிரி):'
                : 'Nearby corridor bus in demo dataset:'}
            </p>
            <p className="font-semibold text-base text-blue-400 mt-1">
              {route.suggestedAlternativeBus}
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            onClick={onSwitchRoute}
            className="min-h-[52px] rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-display font-bold text-sm px-4 flex items-center justify-center gap-2 transition-colors"
          >
            <ArrowRightLeft className="w-4 h-4" aria-hidden="true" />
            <span>{t.switchRoute}</span>
          </button>
          <button
            type="button"
            onClick={onDismiss}
            className="min-h-[52px] rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold text-sm px-4 transition-colors"
          >
            {t.dismissWarning}
          </button>
        </div>
      </div>
    </div>
  );
};

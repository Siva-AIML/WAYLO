import React from 'react';
import { BookmarkX, Clock, HardDriveDownload, Play, Users } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations.ts';
import type { SavedOfflineRoute } from '../services/storageService.ts';
import type {
  AppSettings,
  BusRoute,
  BusStop,
  CrowdednessLevel,
  CrowdednessReport,
} from '../types/transit.ts';
import { suggestOptimalBoardingTime } from '../utils/crowdedness.ts';

interface SavedRoutesViewProps {
  settings: AppSettings;
  savedRoutes: SavedOfflineRoute[];
  crowdednessReports: CrowdednessReport[];
  onStartTrackingSaved: (route: BusRoute, boardingStop: BusStop, destinationStop: BusStop) => void;
  onRemoveSaved: (routeId: string) => void;
}

export const SavedRoutesView: React.FC<SavedRoutesViewProps> = ({
  settings,
  savedRoutes,
  crowdednessReports,
  onStartTrackingSaved,
  onRemoveSaved,
}) => {
  const t = TRANSLATIONS[settings.language];
  const lang = settings.language;

  const getLevelLabel = (level: CrowdednessLevel): string => {
    if (level === 'low') return t.crowdednessLow;
    if (level === 'medium') return t.crowdednessMedium;
    return t.crowdednessHigh;
  };

  const getLevelTextClass = (level: CrowdednessLevel): string => {
    if (level === 'low') return 'text-[#007BA7] dark:text-[#38BDF8]';
    if (level === 'medium') return 'text-amber-700 dark:text-amber-400';
    return 'text-[#C81259] dark:text-[#FF4D94]';
  };

  const getBarColorClass = (level: CrowdednessLevel): string => {
    if (level === 'low') return 'bg-[#0EA5E9]';
    if (level === 'medium') return 'bg-amber-500';
    return 'bg-[#FF2E7E]';
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-xl font-bold">{t.savedRoutesTitle}</h2>
        <span className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
          {savedRoutes.length} stored locally
        </span>
      </div>

      {savedRoutes.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-[#080A10] border border-slate-200 dark:border-[#1B2336] p-8 text-center space-y-3">
          <HardDriveDownload className="w-8 h-8 text-slate-400 mx-auto" aria-hidden="true" />
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-sm mx-auto">
            {t.savedRoutesEmpty}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {savedRoutes.map(({ route, stops, savedAt }) => {
            const boarding = stops[0];
            const dest = stops[stops.length - 1];
            if (!boarding || !dest) return null;

            const boardingSuggestion = suggestOptimalBoardingTime(
              route.id,
              crowdednessReports
            );
            const recWin = boardingSuggestion.recommendedWindow;
            const avoidWin = boardingSuggestion.peakWindowToAvoid;

            return (
              <article
                key={route.id}
                className="rounded-2xl bg-white dark:bg-[#080A10] border border-slate-200 dark:border-[#1B2336] p-4 sm:p-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-baseline gap-2.5">
                      <span className="font-mono-tabular text-2xl font-bold text-[#007BA7] dark:text-[#38BDF8]">
                        {route.routeNumber}
                      </span>
                      <span className="font-semibold text-base">
                        {lang === 'ta' ? dest.nameTa : dest.nameEn}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                      {lang === 'ta' ? route.corridorTa : route.corridorEn}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 font-mono-tabular">
                      {stops.length} stops cached locally · Saved{' '}
                      {new Date(savedAt).toLocaleDateString()}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onRemoveSaved(route.id)}
                    aria-label="Remove saved route"
                    className="min-h-[44px] min-w-[44px] rounded-xl text-slate-400 hover:text-[#FF2E7E] flex items-center justify-center transition-colors"
                  >
                    <BookmarkX className="w-5 h-5" aria-hidden="true" />
                  </button>
                </div>

                {/* Optimal Boarding Time Guidance */}
                <div className="pt-3 border-t border-slate-200 dark:border-[#1B2336] space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#007BA7] dark:text-[#38BDF8] shrink-0" aria-hidden="true" />
                      <span>{t.optimalBoardingTitle}</span>
                    </span>
                    {boardingSuggestion.hasEnoughData && (
                      <span className="font-mono-tabular text-[11px] text-slate-500 dark:text-slate-400">
                        {boardingSuggestion.totalReports}{' '}
                        {lang === 'ta'
                          ? 'அறிக்கைகள்'
                          : boardingSuggestion.totalReports === 1
                          ? 'report'
                          : 'reports'}
                      </span>
                    )}
                  </div>

                  {boardingSuggestion.hasEnoughData && recWin ? (
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                        <div>
                          <p className="font-mono-tabular text-sm font-bold text-slate-950 dark:text-white">
                            {recWin.windowText}
                          </p>
                          <p className="text-xs text-slate-600 dark:text-slate-400">
                            {lang === 'ta' ? recWin.labelTa : recWin.labelEn}
                            {' · '}
                            <span className={`font-semibold ${getLevelTextClass(recWin.expectedLevel)}`}>
                              {getLevelLabel(recWin.expectedLevel)}{' '}
                              {lang === 'ta' ? 'கூட்டம்' : 'crowd'}
                            </span>
                          </p>
                        </div>

                        {avoidWin && (
                          <p className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-1">
                            <Users className="w-3.5 h-3.5 text-[#C81259] dark:text-[#FF4D94] shrink-0" aria-hidden="true" />
                            <span>
                              {t.optimalBoardingAvoidPeak}:{' '}
                              <span className="font-mono-tabular font-semibold text-[#C81259] dark:text-[#FF4D94]">
                                {avoidWin.windowText}
                              </span>
                            </span>
                          </p>
                        )}
                      </div>

                      {/* Time-of-day departure congestion strip */}
                      <div className="space-y-1.5 pt-1">
                        {boardingSuggestion.windowStats.map((win) => {
                          const congestionPct = Math.round((win.avgCongestionScore / 3) * 100);
                          const isBest = win.id === recWin.id;
                          return (
                            <div
                              key={win.id}
                              className="grid grid-cols-[minmax(118px,auto)_1fr_auto] items-center gap-2.5 text-[11px]"
                            >
                              <span
                                className={`font-mono-tabular truncate ${
                                  isBest
                                    ? 'font-bold text-[#007BA7] dark:text-[#38BDF8]'
                                    : 'text-slate-600 dark:text-slate-400'
                                }`}
                              >
                                {win.windowText}
                              </span>
                              <div
                                className="h-2 rounded-sm bg-slate-100 dark:bg-[#111726] overflow-hidden"
                                aria-hidden="true"
                              >
                                <div
                                  className={`h-full ${getBarColorClass(win.expectedLevel)}`}
                                  style={{ width: `${congestionPct}%` }}
                                />
                              </div>
                              <span
                                className={`font-semibold tabular-nums ${getLevelTextClass(
                                  win.expectedLevel
                                )}`}
                              >
                                {getLevelLabel(win.expectedLevel)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                      {t.optimalBoardingNoData}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onStartTrackingSaved(route, boarding, dest)}
                  className="w-full min-h-[48px] rounded-xl bg-[#007BA7] hover:bg-[#0090C1] text-white font-display font-bold text-sm flex items-center justify-center gap-2 transition-colors"
                >
                  <Play className="w-4 h-4" aria-hidden="true" />
                  <span>{t.startOfflineTracking}</span>
                </button>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

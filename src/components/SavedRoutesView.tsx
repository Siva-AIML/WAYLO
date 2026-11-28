import React from 'react';
import { BookmarkX, Play, HardDriveDownload } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations.ts';
import type { SavedOfflineRoute } from '../services/storageService.ts';
import type { AppSettings, BusRoute, BusStop } from '../types/transit.ts';

interface SavedRoutesViewProps {
  settings: AppSettings;
  savedRoutes: SavedOfflineRoute[];
  onStartTrackingSaved: (route: BusRoute, boardingStop: BusStop, destinationStop: BusStop) => void;
  onRemoveSaved: (routeId: string) => void;
}

export const SavedRoutesView: React.FC<SavedRoutesViewProps> = ({
  settings,
  savedRoutes,
  onStartTrackingSaved,
  onRemoveSaved,
}) => {
  const t = TRANSLATIONS[settings.language];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-xl font-bold">{t.savedRoutesTitle}</h2>
        <span className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
          {savedRoutes.length} stored locally
        </span>
      </div>

      {savedRoutes.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-[#0E131F] border border-slate-200 dark:border-slate-800 p-8 text-center space-y-3">
          <HardDriveDownload className="w-8 h-8 text-slate-400 mx-auto" aria-hidden="true" />
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-sm mx-auto">
            {t.savedRoutesEmpty}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {savedRoutes.map(({ route, stops, savedAt }) => {
            const boarding = stops[0];
            const dest = stops[stops.length - 1];
            if (!boarding || !dest) return null;

            return (
              <article
                key={route.id}
                className="rounded-2xl bg-white dark:bg-[#0E131F] border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-baseline gap-2.5">
                      <span className="font-mono-tabular text-2xl font-bold text-blue-600 dark:text-blue-400">
                        {route.routeNumber}
                      </span>
                      <span className="font-semibold text-base">
                        {settings.language === 'ta' ? dest.nameTa : dest.nameEn}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                      {settings.language === 'ta' ? route.corridorTa : route.corridorEn}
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
                    className="min-h-[44px] min-w-[44px] rounded-xl text-slate-400 hover:text-red-500 flex items-center justify-center transition-colors"
                  >
                    <BookmarkX className="w-5 h-5" aria-hidden="true" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onStartTrackingSaved(route, boarding, dest)}
                  className="w-full min-h-[48px] rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-display font-bold text-sm flex items-center justify-center gap-2 transition-colors"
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

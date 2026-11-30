import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRightLeft,
  ArrowUpDown,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Clock,
  MapPin,
  Navigation,
  Ticket,
  Users,
} from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations.ts';
import { calculateEstimatedTicketFare } from '../utils/fare.ts';
import type {
  AppSettings,
  BusRoute,
  BusStop,
  CrowdednessLevel,
  RouteCrowdednessSummary,
  RouteRecommendation,
  RouteSortOption,
  TemporaryStopOverride,
} from '../types/transit.ts';

interface RouteSelectionSheetProps {
  settings: AppSettings;
  destinationStop: BusStop;
  recommendations: RouteRecommendation[];
  allStops: BusStop[];
  tempOverrides: TemporaryStopOverride[];
  savedRouteIds: string[];
  crowdednessByRoute: Record<string, RouteCrowdednessSummary>;
  onToggleSaveRoute: (route: BusRoute) => void;
  onConfirmRoute: (route: BusRoute, boardingStop: BusStop) => void;
}

export const RouteSelectionSheet: React.FC<RouteSelectionSheetProps> = ({
  settings,
  destinationStop,
  recommendations,
  allStops,
  tempOverrides,
  savedRouteIds,
  crowdednessByRoute,
  onToggleSaveRoute,
  onConfirmRoute,
}) => {
  const t = TRANSLATIONS[settings.language];
  const [sortBy, setSortBy] = useState<RouteSortOption>('recommended');
  const [pendingRouteId, setPendingRouteId] = useState<string | null>(
    recommendations[0]?.route.id ?? null
  );
  const [boardingStopByRoute, setBoardingStopByRoute] = useState<Record<string, string>>({});

  const sortedRecommendations = useMemo(() => {
    const items = [...recommendations];
    if (sortBy === 'fastest') {
      items.sort((a, b) => {
        if (a.historicalTravelMins !== b.historicalTravelMins) {
          return a.historicalTravelMins - b.historicalTravelMins;
        }
        if (a.transfersCount !== b.transfersCount) {
          return a.transfersCount - b.transfersCount;
        }
        return b.score - a.score;
      });
    } else if (sortBy === 'fewest_transfers') {
      const stopCountFor = (rec: RouteRecommendation) => {
        const idx = rec.route.stopIds.indexOf(destinationStop.id);
        return idx >= 0 ? idx + 1 : rec.route.stopIds.length;
      };
      items.sort((a, b) => {
        if (a.transfersCount !== b.transfersCount) {
          return a.transfersCount - b.transfersCount;
        }
        const stopsDiff = stopCountFor(a) - stopCountFor(b);
        if (stopsDiff !== 0) return stopsDiff;
        if (a.historicalTravelMins !== b.historicalTravelMins) {
          return a.historicalTravelMins - b.historicalTravelMins;
        }
        return b.score - a.score;
      });
    }
    return items;
  }, [recommendations, sortBy, destinationStop.id]);

  useEffect(() => {
    const stillExists = sortedRecommendations.some((r) => r.route.id === pendingRouteId);
    if (!stillExists) {
      setPendingRouteId(sortedRecommendations[0]?.route.id ?? null);
    }
  }, [sortedRecommendations, pendingRouteId]);

  const getCrowdednessLabel = (level: CrowdednessLevel): string => {
    if (level === 'low') return t.crowdednessLow;
    if (level === 'medium') return t.crowdednessMedium;
    return t.crowdednessHigh;
  };

  const getCrowdednessColorClass = (level: CrowdednessLevel): string => {
    if (level === 'low') return 'text-[#007BA7] dark:text-[#38BDF8]';
    if (level === 'medium') return 'text-amber-700 dark:text-amber-400';
    return 'text-[#C81259] dark:text-[#FF4D94]';
  };

  const getStop = (id: string) => allStops.find((s) => s.id === id);

  const destOverride = tempOverrides.find(
    (ov) => ov.active && ov.stopId === destinationStop.id
  );

  if (recommendations.length === 0) {
    return (
      <div className="rounded-3xl bg-white dark:bg-[#080A10] border border-slate-200 dark:border-[#1B2336] p-6 text-center">
        <p className="text-base font-medium text-slate-700 dark:text-slate-300">
          {t.noRoutesFound}
        </p>
      </div>
    );
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-baseline gap-2.5 min-w-0">
          <h2 className="font-display text-lg sm:text-xl font-bold">
            {t.matchingRoutesHeading}
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular shrink-0">
            {sortedRecommendations.length}{' '}
            {sortedRecommendations.length === 1 ? 'route' : 'routes'}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <label
            htmlFor="route-sort-select"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400 whitespace-nowrap"
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-[#007BA7] dark:text-[#38BDF8] shrink-0" aria-hidden="true" />
            <span>{t.sortByLabel}</span>
          </label>
          <select
            id="route-sort-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as RouteSortOption)}
            className="min-h-[44px] rounded-xl bg-white dark:bg-[#080A10] border border-slate-200 dark:border-[#1B2336] px-3 text-xs sm:text-sm font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#007BA7]"
          >
            <option value="recommended">{t.sortRecommended}</option>
            <option value="fastest">{t.sortFastest}</option>
            <option value="fewest_transfers">{t.sortFewestTransfers}</option>
          </select>
        </div>
      </div>

      {recommendations.length > 1 && (
        <div className="rounded-2xl bg-[#007BA7]/10 dark:bg-[#007BA7]/15 border border-[#007BA7]/40 p-4 flex items-start gap-3">
          <AlertTriangle
            className="w-5 h-5 text-[#007BA7] dark:text-[#38BDF8] shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div>
            <p className="text-sm font-semibold text-sky-950 dark:text-sky-100">
              {t.multiRouteWarningTitle}
            </p>
            <p className="text-xs text-sky-900 dark:text-sky-200 mt-1 leading-relaxed">
              {t.multiRouteWarningBody}
            </p>
          </div>
        </div>
      )}

      {destOverride && (
        <div className="rounded-2xl bg-[#FF2E7E]/10 dark:bg-[#FF2E7E]/15 border border-[#FF2E7E]/50 p-4 space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[#C81259] dark:text-[#FF4D94]">
              {t.tempStopShiftTitle}
            </span>
            <span className="text-slate-600 dark:text-slate-300">
              {destOverride.verificationStatus === 'verified_authority'
                ? t.verifiedAuthorityLabel
                : t.unverifiedReportLabel}
            </span>
          </div>
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
            {settings.language === 'ta' ? destOverride.reasonTa : destOverride.reasonEn}
          </p>
          <p className="text-xs text-slate-700 dark:text-slate-300 flex items-start gap-1.5">
            <Navigation
              className="w-4 h-4 text-[#C81259] dark:text-[#FF4D94] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span>
              <strong>{t.walkingDirections}:</strong>{' '}
              {settings.language === 'ta'
                ? destOverride.walkingDirectionsTa
                : destOverride.walkingDirectionsEn}
            </span>
          </p>
        </div>
      )}

      <div className="space-y-3" aria-live="polite">
        {sortedRecommendations.map((rec) => {
          const { route } = rec;
          const destIndex = route.stopIds.indexOf(destinationStop.id);
          const validBoardingStops = route.stopIds
            .slice(0, Math.max(1, destIndex))
            .map(getStop)
            .filter((s): s is BusStop => Boolean(s));

          const selectedBoardingId =
            boardingStopByRoute[route.id] ??
            rec.suggestedBoardingStop?.id ??
            validBoardingStops[0]?.id ??
            route.originStopId;
          const boardingStop = getStop(selectedBoardingId) ?? validBoardingStops[0];
          const isSelected = pendingRouteId === route.id;
          const isSaved = savedRouteIds.includes(route.id);

          const routeStops = route.stopIds
            .slice(0, destIndex + 1)
            .map(getStop)
            .filter((s): s is BusStop => Boolean(s));

          const transferHubLabel =
            settings.language === 'ta' ? route.transferStopNameTa : route.transferStopNameEn;

          const fareInfo = boardingStop
            ? calculateEstimatedTicketFare({
                boardingStop,
                destinationStop,
                route,
                allStops,
                farePerKmInr: settings.farePerKmInr,
              })
            : null;

          return (
            <article
              key={route.id}
              className={`rounded-2xl border p-4 sm:p-5 transition-colors ${
                isSelected
                  ? 'bg-[#007BA7]/10 dark:bg-[#007BA7]/15 border-[#007BA7] dark:border-[#38BDF8]'
                  : 'bg-white dark:bg-[#080A10] border-slate-200 dark:border-[#1B2336]'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setPendingRouteId(route.id)}
                  className="text-left flex-1 min-h-[44px]"
                >
                  <div className="flex items-baseline gap-3 flex-wrap">
                    <span className="font-mono-tabular text-2xl font-bold text-[#007BA7] dark:text-[#38BDF8]">
                      {route.routeNumber}
                    </span>
                    <span className="text-base font-semibold text-slate-950 dark:text-slate-100">
                      {settings.language === 'ta'
                        ? destinationStop.nameTa
                        : destinationStop.nameEn}
                    </span>
                    {rec.isTopPick && (
                      <span className="text-xs font-semibold text-[#C81259] dark:text-[#FF4D94]">
                        · Top Recommended ({rec.score}/100)
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-300 mt-1">
                    {settings.language === 'ta' ? route.corridorTa : route.corridorEn}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono-tabular text-slate-600 dark:text-slate-300">
                    <span className="inline-flex items-center gap-1 font-semibold text-slate-800 dark:text-slate-200">
                      <Clock className="w-3.5 h-3.5 text-[#007BA7] dark:text-[#38BDF8] shrink-0" aria-hidden="true" />
                      <span>
                        ~{rec.historicalTravelMins} min ({t.historicalTravelTimeLabel})
                      </span>
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 font-semibold ${
                        rec.transfersCount === 0
                          ? 'text-[#007BA7] dark:text-[#38BDF8]'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      <ArrowRightLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        {rec.transfersCount === 0
                          ? t.directNoTransferLabel
                          : `${t.transfersCountLabel(rec.transfersCount)}${
                              transferHubLabel ? ` · ${transferHubLabel}` : ''
                            }`}
                      </span>
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">
                      {routeStops.length} stops · {route.dataSourceLabel}
                    </span>
                  </div>
                  {fareInfo && (
                    <div className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-slate-100 dark:bg-[#040509] border border-slate-200 dark:border-[#1B2336] px-2.5 py-1 text-xs font-mono-tabular text-slate-800 dark:text-slate-200">
                      <Ticket className="w-3.5 h-3.5 text-[#007BA7] dark:text-[#38BDF8] shrink-0" aria-hidden="true" />
                      <span>
                        {t.estimatedFareLabel}:{' '}
                        <strong className="text-[#C81259] dark:text-[#FF4D94]">
                          ~₹{fareInfo.estimatedFareInr}
                        </strong>{' '}
                        <span className="text-slate-500 dark:text-slate-400">
                          ({fareInfo.distanceKm.toFixed(1)} km @ ₹{fareInfo.farePerKmInr.toFixed(1)}/km)
                        </span>
                      </span>
                    </div>
                  )}
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5">
                    {rec.reasons.join(' · ')}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => onToggleSaveRoute(route)}
                  aria-label={isSaved ? t.savedOffline : t.saveOffline}
                  className="min-h-[44px] min-w-[44px] px-3 rounded-xl border border-slate-200 dark:border-[#1B2336] flex items-center gap-1.5 text-xs font-medium hover:border-[#007BA7] transition-colors shrink-0"
                >
                  {isSaved ? (
                    <BookmarkCheck
                      className="w-4 h-4 text-[#C81259] dark:text-[#FF4D94]"
                      aria-hidden="true"
                    />
                  ) : (
                    <Bookmark className="w-4 h-4" aria-hidden="true" />
                  )}
                  <span className="hidden sm:inline whitespace-nowrap">
                    {isSaved ? t.savedOffline : t.saveOffline}
                  </span>
                </button>
              </div>

              <div className="mt-4 pt-4 border-t border-slate-200 dark:border-[#1B2336] space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <label
                    htmlFor={`boarding-${route.id}`}
                    className="text-xs font-semibold text-slate-600 dark:text-slate-400"
                  >
                    {t.boardingStop}
                  </label>
                  <select
                    id={`boarding-${route.id}`}
                    value={selectedBoardingId}
                    onChange={(e) => {
                      setPendingRouteId(route.id);
                      setBoardingStopByRoute((prev) => ({
                        ...prev,
                        [route.id]: e.target.value,
                      }));
                    }}
                    className="min-h-[44px] rounded-xl bg-slate-100 dark:bg-[#040509] border border-slate-200 dark:border-[#1B2336] px-3 text-sm text-slate-900 dark:text-slate-100"
                  >
                    {validBoardingStops.map((stop) => (
                      <option key={stop.id} value={stop.id}>
                        {settings.language === 'ta' ? stop.nameTa : stop.nameEn}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                    {t.intermediateStops}
                  </p>
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    {routeStops
                      .map((s) => (settings.language === 'ta' ? s.nameTa : s.nameEn))
                      .join(' → ')}
                  </p>
                </div>

                {/* Aggregated Bus Crowdedness Report */}
                {(() => {
                  const crowd = crowdednessByRoute[route.id];
                  if (!crowd || crowd.totalReports === 0 || !crowd.dominantLevel) {
                    return (
                      <div className="rounded-xl bg-slate-100/80 dark:bg-[#040509] border border-slate-200 dark:border-[#1B2336] px-3 py-2 flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="flex items-center gap-1.5 font-medium">
                          <Users className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>{t.crowdednessRouteLabel}</span>
                        </span>
                        <span>{t.crowdednessNoReports}</span>
                      </div>
                    );
                  }

                  const lowPct = Math.round((crowd.counts.low / crowd.totalReports) * 100);
                  const medPct = Math.round((crowd.counts.medium / crowd.totalReports) * 100);
                  const highPct = Math.max(0, 100 - lowPct - medPct);

                  return (
                    <div className="rounded-xl bg-slate-100/80 dark:bg-[#040509] border border-slate-200 dark:border-[#1B2336] px-3 py-2.5 space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400 font-semibold">
                          <Users className="w-3.5 h-3.5 text-[#007BA7] dark:text-[#38BDF8] shrink-0" aria-hidden="true" />
                          <span>{t.crowdednessRouteLabel}:</span>
                          <span className={`font-bold ${getCrowdednessColorClass(crowd.dominantLevel)}`}>
                            {getCrowdednessLabel(crowd.dominantLevel)}
                          </span>
                        </span>
                        <span className="font-mono-tabular text-[11px] text-slate-500 dark:text-slate-400">
                          {crowd.totalReports}{' '}
                          {settings.language === 'ta'
                            ? 'அறிக்கை'
                            : crowd.totalReports === 1
                            ? 'report'
                            : 'reports'}
                        </span>
                      </div>

                      <div
                        className="h-1.5 w-full rounded-sm overflow-hidden bg-slate-200 dark:bg-[#111726] flex"
                        aria-hidden="true"
                      >
                        {crowd.counts.low > 0 && (
                          <div
                            className="bg-[#0EA5E9] h-full"
                            style={{ width: `${lowPct}%` }}
                          />
                        )}
                        {crowd.counts.medium > 0 && (
                          <div
                            className="bg-amber-500 h-full"
                            style={{ width: `${medPct}%` }}
                          />
                        )}
                        {crowd.counts.high > 0 && (
                          <div
                            className="bg-[#FF2E7E] h-full"
                            style={{ width: `${highPct}%` }}
                          />
                        )}
                      </div>

                      <p className="text-[11px] font-mono-tabular text-slate-600 dark:text-slate-400 flex flex-wrap gap-x-3 gap-y-0.5">
                        <span>
                          {t.crowdednessLow}: {crowd.counts.low}
                        </span>
                        <span>
                          {t.crowdednessMedium}: {crowd.counts.medium}
                        </span>
                        <span>
                          {t.crowdednessHigh}: {crowd.counts.high}
                        </span>
                      </p>
                    </div>
                  );
                })()}

                <button
                  type="button"
                  onClick={() => boardingStop && onConfirmRoute(route, boardingStop)}
                  className={`w-full min-h-[48px] rounded-xl font-display font-bold text-sm px-4 flex items-center justify-center gap-2 transition-colors active:scale-[0.99] ${
                    isSelected
                      ? 'bg-[#FF2E7E] hover:bg-[#FF4D94] text-black'
                      : 'bg-[#007BA7] hover:bg-[#0090C1] text-white'
                  }`}
                >
                  {isSelected ? (
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <MapPin className="w-4 h-4" aria-hidden="true" />
                  )}
                  <span>{t.confirmRouteCta}</span>
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};

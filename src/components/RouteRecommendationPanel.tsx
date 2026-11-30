import React, { useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  History,
  MapPin,
  Search,
  Sparkles,
} from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations.ts';
import { fetchAiRouteRecommendation } from '../services/aiApi.ts';
import type { SavedOfflineRoute } from '../services/storageService.ts';
import { calculateEstimatedTicketFare } from '../utils/fare.ts';
import type {
  AppSettings,
  BusRoute,
  BusStop,
  GroundingLink,
  LatLng,
  RouteCrowdednessSummary,
  RouteRecommendation,
} from '../types/transit.ts';

interface RouteRecommendationPanelProps {
  settings: AppSettings;
  destinationStop: BusStop | null;
  recommendations: RouteRecommendation[];
  personalizedShortcuts: {
    stop: BusStop;
    reasonEn: string;
    reasonTa: string;
    routeNumber: string;
  }[];
  savedRoutes: SavedOfflineRoute[];
  crowdednessByRoute: Record<string, RouteCrowdednessSummary>;
  allStops?: BusStop[];
  userLatLng: LatLng | null;
  isOnline: boolean;
  onSelectRecommendation: (route: BusRoute, boardingStop: BusStop) => void;
  onSelectShortcutStop: (stop: BusStop) => void;
}

export const RouteRecommendationPanel: React.FC<RouteRecommendationPanelProps> = ({
  settings,
  destinationStop,
  recommendations,
  personalizedShortcuts,
  savedRoutes,
  crowdednessByRoute,
  allStops,
  userLatLng,
  isOnline,
  onSelectRecommendation,
  onSelectShortcutStop,
}) => {
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [aiLinks, setAiLinks] = useState<GroundingLink[]>([]);
  const [aiModel, setAiModel] = useState<string | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [groundingMode, setGroundingMode] = useState<'maps' | 'search'>('maps');

  const topPick = recommendations[0] ?? null;

  const runGroundedAnalysis = async (mode: 'maps' | 'search') => {
    if (!destinationStop || recommendations.length === 0) return;
    setGroundingMode(mode);
    setLoadingAi(true);
    setAiError(null);
    try {
      const res = await fetchAiRouteRecommendation({
        destinationStop,
        recommendations,
        savedRoutes: savedRoutes.map((s) => s.route),
        userLatLng,
        groundingMode: mode,
        language: settings.language,
      });
      setAiAnalysis(res.analysis);
      setAiLinks(res.groundingLinks);
      setAiModel(res.modelUsed);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to fetch grounded analysis.');
    } finally {
      setLoadingAi(false);
    }
  };

  // Before a destination is queried, show personalized history-based suggestions if any exist
  if (!destinationStop) {
    if (personalizedShortcuts.length === 0) return null;

    return (
      <section className="rounded-3xl bg-white dark:bg-[#080A10] border border-slate-200 dark:border-[#1B2336] p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-bold flex items-center gap-2">
            <History className="w-4 h-4 text-[#C81259] dark:text-[#FF4D94]" aria-hidden="true" />
            <span>
              {settings.language === 'ta'
                ? 'உங்கள் சேமித்த வழிகளிலிருந்து பரிந்துரைகள்'
                : 'Suggested From Your Saved & Recent Routes'}
            </span>
          </h2>
          <span className="text-xs text-slate-500 font-mono-tabular">
            {savedRoutes.length} saved
          </span>
        </div>

        <div className="grid sm:grid-cols-2 gap-2.5">
          {personalizedShortcuts.map((item) => (
            <button
              key={item.stop.id}
              type="button"
              onClick={() => onSelectShortcutStop(item.stop)}
              className="min-h-[56px] p-3.5 rounded-2xl bg-slate-50 dark:bg-[#040509] border border-slate-200 dark:border-[#1B2336] hover:border-[#007BA7] text-left transition-colors"
            >
              <p className="font-semibold text-sm truncate">
                {settings.language === 'ta' ? item.stop.nameTa : item.stop.nameEn}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono-tabular">
                {settings.language === 'ta' ? item.reasonTa : item.reasonEn}
              </p>
            </button>
          ))}
        </div>
      </section>
    );
  }

  if (!topPick) return null;

  return (
    <section className="rounded-3xl bg-white dark:bg-[#080A10] border border-[#FF2E7E]/50 p-5 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-[#C81259] dark:text-[#FF4D94] flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            <span>
              {settings.language === 'ta'
                ? 'வரலாறு & சேமித்த வழித்தடப் பரிந்துரை'
                : 'Recommended Path From Your Route History'}
            </span>
          </p>
          <div className="flex items-baseline gap-2.5 mt-1">
            <span className="font-mono-tabular text-2xl font-bold text-[#007BA7] dark:text-[#38BDF8]">
              {topPick.route.routeNumber}
            </span>
            <span className="font-display text-lg font-bold">
              {settings.language === 'ta'
                ? topPick.route.corridorTa
                : topPick.route.corridorEn}
            </span>
          </div>
        </div>
        <span className="font-mono-tabular text-sm font-bold text-[#C81259] dark:text-[#FF4D94] shrink-0">
          {topPick.score}/100
        </span>
      </div>

      {/* Unboxed clean metadata reasons */}
      {(() => {
        const t = TRANSLATIONS[settings.language];
        const crowd = crowdednessByRoute[topPick.route.id];
        const crowdLabel =
          crowd?.dominantLevel === 'low'
            ? t.crowdednessLow
            : crowd?.dominantLevel === 'medium'
            ? t.crowdednessMedium
            : crowd?.dominantLevel === 'high'
            ? t.crowdednessHigh
            : null;
        const fareInfo =
          destinationStop && topPick.suggestedBoardingStop
            ? calculateEstimatedTicketFare({
                boardingStop: topPick.suggestedBoardingStop,
                destinationStop,
                route: topPick.route,
                allStops,
                farePerKmInr: settings.farePerKmInr,
              })
            : null;
        return (
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {topPick.reasons.join(' · ')}
            {fareInfo
              ? ` · ${t.estimatedFareLabel}: ~₹${fareInfo.estimatedFareInr} (${fareInfo.distanceKm.toFixed(1)} km)`
              : ''}
            {crowd && crowd.totalReports > 0 && crowdLabel
              ? ` · ${t.crowdednessRouteLabel}: ${crowdLabel} (${crowd.totalReports})`
              : ''}
          </p>
        );
      })()}

      <div className="flex flex-col sm:flex-row gap-2.5">
        {topPick.suggestedBoardingStop && (
          <button
            type="button"
            onClick={() =>
              onSelectRecommendation(topPick.route, topPick.suggestedBoardingStop!)
            }
            className="flex-1 min-h-[48px] px-4 rounded-xl bg-[#FF2E7E] hover:bg-[#FF4D94] text-black font-display font-bold text-sm flex items-center justify-center gap-2 transition-colors"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {settings.language === 'ta'
                ? `பரிந்துரைத்த ${topPick.route.routeNumber} தொடங்கு`
                : `Confirm Recommended Bus ${topPick.route.routeNumber}`}
            </span>
          </button>
        )}

        <div className="flex gap-2">
          <button
            type="button"
            disabled={!isOnline || loadingAi}
            onClick={() => runGroundedAnalysis('maps')}
            className="min-h-[48px] px-3.5 rounded-xl bg-slate-100 dark:bg-[#111726] hover:bg-[#007BA7] hover:text-white text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50"
          >
            <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="whitespace-nowrap">Maps Grounding</span>
          </button>
          <button
            type="button"
            disabled={!isOnline || loadingAi}
            onClick={() => runGroundedAnalysis('search')}
            className="min-h-[48px] px-3.5 rounded-xl bg-slate-100 dark:bg-[#111726] hover:bg-[#007BA7] hover:text-white text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50"
          >
            <Search className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="whitespace-nowrap">Search Grounding</span>
          </button>
        </div>
      </div>

      {loadingAi && (
        <p className="text-xs text-[#007BA7] dark:text-[#38BDF8]">
          Analyzing route corridors with Gemini ({groundingMode === 'maps' ? 'Google Maps' : 'Google Search'} grounding)…
        </p>
      )}

      {aiError && (
        <p className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60 rounded-xl px-3 py-2">
          {aiError}
        </p>
      )}

      {aiAnalysis && (
        <div className="rounded-2xl bg-slate-50 dark:bg-[#040509] border border-slate-200 dark:border-[#1B2336] p-4 space-y-2.5">
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-mono-tabular">
            <span>
              Gemini Grounded Insight · {groundingMode === 'maps' ? 'Google Maps' : 'Google Search'}
            </span>
            {aiModel && <span>{aiModel}</span>}
          </div>
          <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-line">
            {aiAnalysis}
          </p>
          {aiLinks.length > 0 && (
            <div className="pt-2 border-t border-slate-200 dark:border-[#1B2336] flex flex-wrap gap-3">
              {aiLinks.map((link) => (
                <a
                  key={link.uri}
                  href={link.uri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-[#007BA7] dark:text-[#38BDF8] hover:underline inline-flex items-center gap-1"
                >
                  <span>{link.title}</span>
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
};

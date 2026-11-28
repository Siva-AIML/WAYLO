import type { SavedOfflineRoute } from '../services/storageService.ts';
import type {
  BusRoute,
  BusStop,
  DiversionReport,
  JourneyHistoryRecord,
  RouteRecommendation,
  SupportedLanguage,
  TemporaryStopOverride,
} from '../types/transit.ts';

/**
 * Route Recommendation Engine
 * Analyzes user's historical saved routes, past journey history, shared familiar stops,
 * estimated corridor efficiency, and active temporary stop shifts / diversion reports
 * to rank and suggest the best path for the current destination query.
 */
export function analyzeRouteRecommendations(options: {
  destinationStop: BusStop;
  candidateRoutes: BusRoute[];
  allStops: BusStop[];
  savedRoutes: SavedOfflineRoute[];
  journeyHistory: JourneyHistoryRecord[];
  tempOverrides: TemporaryStopOverride[];
  reports: DiversionReport[];
  language: SupportedLanguage;
}): RouteRecommendation[] {
  const {
    destinationStop,
    candidateRoutes,
    allStops,
    savedRoutes,
    journeyHistory,
    tempOverrides,
    reports,
    language,
  } = options;

  if (candidateRoutes.length === 0) return [];

  // Collect all stops the user is familiar with from saved routes and history
  const savedRouteIds = new Set(savedRoutes.map((s) => s.route.id));
  const familiarStopIds = new Set<string>();
  for (const saved of savedRoutes) {
    for (const stopId of saved.route.stopIds) {
      familiarStopIds.add(stopId);
    }
  }
  for (const hist of journeyHistory) {
    familiarStopIds.add(hist.boardingStopId);
    familiarStopIds.add(hist.destinationStopId);
  }

  const getRouteHistoricalMetrics = (route: BusRoute) => {
    const baselineMins = route.historicalAvgDurationMins ?? route.estimatedDurationMins;
    const recordedDurations = journeyHistory
      .filter((h) => h.routeId === route.id && h.completed && typeof h.durationMins === 'number' && h.durationMins > 0)
      .map((h) => h.durationMins as number);

    if (recordedDurations.length === 0) {
      return {
        historicalTravelMins: baselineMins,
        historicalSamplesCount: 0,
      };
    }

    const userDurationSum = recordedDurations.reduce((sum, mins) => sum + mins, 0);
    const blendedMins = Math.max(
      1,
      Math.round((baselineMins * 2 + userDurationSum) / (2 + recordedDurations.length))
    );
    return {
      historicalTravelMins: blendedMins,
      historicalSamplesCount: recordedDurations.length,
    };
  };

  const minDuration = Math.min(
    ...candidateRoutes.map((r) => getRouteHistoricalMetrics(r).historicalTravelMins)
  );
  const minStopsCount = Math.min(
    ...candidateRoutes.map((r) => {
      const idx = r.stopIds.indexOf(destinationStop.id);
      return idx > 0 ? idx + 1 : r.stopIds.length;
    })
  );

  const scored: RouteRecommendation[] = candidateRoutes.map((route) => {
    let score = 40; // baseline viability
    const reasons: string[] = [];

    const isSaved = savedRouteIds.has(route.id);
    if (isSaved) {
      score += 28;
      reasons.push(
        language === 'ta'
          ? 'நீங்கள் ஆஃப்லைனில் சேமித்த வழித்தடம்'
          : 'Matches your saved offline route'
      );
    }

    const pastTrips = journeyHistory.filter((h) => h.routeId === route.id);
    const completedTrips = pastTrips.filter((h) => h.completed).length;
    const totalTrips = pastTrips.length;
    if (totalTrips > 0) {
      const histBoost = Math.min(24, totalTrips * 8 + completedTrips * 4);
      score += histBoost;
      reasons.push(
        language === 'ta'
          ? `முன்பு ${totalTrips} முறை பயணித்த வழி`
          : `Used in ${totalTrips} past ${totalTrips === 1 ? 'trip' : 'trips'}`
      );
    }

    const destIdx = route.stopIds.indexOf(destinationStop.id);
    const activeStopIds = route.stopIds.slice(0, Math.max(1, destIdx + 1));
    const boardingCandidates = activeStopIds.slice(0, Math.max(1, activeStopIds.length - 1));

    const sharedFamiliarStops = activeStopIds.filter((id) => familiarStopIds.has(id));
    if (!isSaved && sharedFamiliarStops.length > 0) {
      score += Math.min(16, sharedFamiliarStops.length * 5);
      reasons.push(
        language === 'ta'
          ? `சேமித்த வழிகளுடன் ${sharedFamiliarStops.length} பொது நிறுத்தங்கள்`
          : `Shares ${sharedFamiliarStops.length} familiar ${
              sharedFamiliarStops.length === 1 ? 'stop' : 'stops'
            } from saved history`
      );
    }

    // Pick best familiar boarding stop along this route
    const familiarBoardingId =
      boardingCandidates.find((id) => familiarStopIds.has(id)) ?? boardingCandidates[0];
    const suggestedBoardingStop =
      allStops.find((s) => s.id === familiarBoardingId) ?? null;

    const { historicalTravelMins, historicalSamplesCount } = getRouteHistoricalMetrics(route);
    const transfersCount = route.transfersCount ?? 0;

    // Efficiency & directness score
    if (historicalTravelMins === minDuration) {
      score += 14;
      reasons.push(
        language === 'ta'
          ? `விரைவான வரலாற்று நேரம் (~${historicalTravelMins} நிமி)`
          : `Fastest historical corridor (~${historicalTravelMins} min avg)`
      );
    } else {
      const penalty = Math.min(10, Math.round((historicalTravelMins - minDuration) / 3));
      score -= penalty;
    }

    if (transfersCount === 0 && candidateRoutes.some((r) => (r.transfersCount ?? 0) > 0)) {
      score += 10;
      reasons.push(
        language === 'ta' ? 'நேரடிப் பேருந்து (மாற்றம் இல்லை)' : 'Direct bus (no transfers)'
      );
    } else if (transfersCount > 0) {
      score -= transfersCount * 6;
    }

    if (activeStopIds.length === minStopsCount && candidateRoutes.length > 1) {
      score += 6;
    }

    // Check active diversion reports & temporary stop shifts
    const activeReports = reports.filter((r) => r.routeId === route.id);
    const hasActiveDiversionReport = activeReports.some(
      (r) => r.reportType === 'route_diversion'
    );
    if (hasActiveDiversionReport) {
      score -= 14;
      reasons.push(
        language === 'ta'
          ? 'பயணி வழிமாற்ற புகார் உள்ளது (சரிபார்க்கப்படாதது)'
          : 'Unverified rider diversion report active'
      );
    }

    const hasTempStopShift = tempOverrides.some(
      (ov) =>
        ov.active &&
        ov.stopId === destinationStop.id &&
        (!ov.routeId || ov.routeId === route.id)
    );
    if (hasTempStopShift) {
      score -= 6;
      reasons.push(
        language === 'ta'
          ? 'நிறுத்தம் தற்காலிகமாக மாற்றப்பட்டுள்ளது'
          : 'Temporary stop relocation active'
      );
    }

    if (reasons.length === 0) {
      reasons.push(
        language === 'ta'
          ? `${activeStopIds.length} நிறுத்தங்கள் · நேரடி வழித்தடம்`
          : `Direct ${activeStopIds.length}-stop corridor`
      );
    }

    return {
      route,
      score: Math.max(10, Math.min(100, score)),
      isTopPick: false,
      savedMatch: isSaved,
      historicalTripsCount: totalTrips,
      historicalTravelMins,
      historicalSamplesCount,
      transfersCount,
      sharedFamiliarStopsCount: sharedFamiliarStops.length,
      hasActiveDiversionReport,
      hasTempStopShift,
      reasons,
      suggestedBoardingStop,
    };
  });

  scored.sort((a, b) => b.score - a.score);
  if (scored.length > 0) {
    scored[0].isTopPick = true;
  }

  return scored;
}

/**
 * Generates suggested destination shortcuts on the Home screen
 * based on the user's saved routes and past journey frequency.
 */
export function getPersonalizedDestinationSuggestions(options: {
  allStops: BusStop[];
  savedRoutes: SavedOfflineRoute[];
  journeyHistory: JourneyHistoryRecord[];
}): { stop: BusStop; reasonEn: string; reasonTa: string; routeNumber: string }[] {
  const { allStops, savedRoutes, journeyHistory } = options;
  const seenStopIds = new Set<string>();
  const suggestions: {
    stop: BusStop;
    reasonEn: string;
    reasonTa: string;
    routeNumber: string;
  }[] = [];

  for (const hist of journeyHistory) {
    if (seenStopIds.has(hist.destinationStopId)) continue;
    const stop = allStops.find((s) => s.id === hist.destinationStopId);
    if (!stop) continue;
    const count = journeyHistory.filter((h) => h.destinationStopId === stop.id).length;
    seenStopIds.add(stop.id);
    suggestions.push({
      stop,
      routeNumber: hist.routeNumber,
      reasonEn: `Bus ${hist.routeNumber} · ${count} recent ${count === 1 ? 'trip' : 'trips'}`,
      reasonTa: `பேருந்து ${hist.routeNumber} · ${count} சமீபத்திய பயணம்`,
    });
  }

  for (const saved of savedRoutes) {
    const destId = saved.route.destinationStopId;
    if (seenStopIds.has(destId)) continue;
    const stop = allStops.find((s) => s.id === destId);
    if (!stop) continue;
    seenStopIds.add(stop.id);
    suggestions.push({
      stop,
      routeNumber: saved.route.routeNumber,
      reasonEn: `Bus ${saved.route.routeNumber} · Saved offline`,
      reasonTa: `பேருந்து ${saved.route.routeNumber} · சேமிக்கப்பட்ட வழி`,
    });
  }

  return suggestions.slice(0, 4);
}

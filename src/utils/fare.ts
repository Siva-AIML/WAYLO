import type { BusRoute, BusStop } from '../types/transit.ts';
import { haversineMeters } from './geo.ts';

export interface TicketFareEstimate {
  distanceKm: number;
  farePerKmInr: number;
  estimatedFareInr: number;
}

/**
 * Calculates distance in kilometers between the boarding and destination stops.
 * Sums consecutive stop-to-stop distances along the active route corridor when both
 * stops belong to route.stopIds; otherwise falls back to direct Haversine distance.
 */
export function calculateStopToStopDistanceKm(options: {
  boardingStop: BusStop;
  destinationStop: BusStop;
  route?: BusRoute;
  allStops?: BusStop[];
}): number {
  const { boardingStop, destinationStop, route, allStops } = options;

  if (boardingStop.id === destinationStop.id) {
    return 0;
  }

  if (route && allStops && allStops.length > 0) {
    const boardIdx = route.stopIds.indexOf(boardingStop.id);
    const destIdx = route.stopIds.indexOf(destinationStop.id);

    if (boardIdx >= 0 && destIdx > boardIdx) {
      const segmentStops = route.stopIds
        .slice(boardIdx, destIdx + 1)
        .map((id) => allStops.find((s) => s.id === id))
        .filter((s): s is BusStop => Boolean(s));

      if (segmentStops.length >= 2) {
        let totalMeters = 0;
        for (let i = 0; i < segmentStops.length - 1; i++) {
          totalMeters += haversineMeters(segmentStops[i], segmentStops[i + 1]);
        }
        return totalMeters / 1000;
      }
    }
  }

  return haversineMeters(boardingStop, destinationStop) / 1000;
}

/**
 * Computes the estimated ticket fare in INR from boarding-to-destination distance
 * and the user's configured fare-per-kilometer setting.
 */
export function calculateEstimatedTicketFare(options: {
  boardingStop: BusStop;
  destinationStop: BusStop;
  route?: BusRoute;
  allStops?: BusStop[];
  farePerKmInr: number;
}): TicketFareEstimate {
  const safeRate =
    Number.isFinite(options.farePerKmInr) && options.farePerKmInr > 0
      ? options.farePerKmInr
      : 2.5;
  const distanceKm = calculateStopToStopDistanceKm(options);
  const rawFare = distanceKm * safeRate;
  const estimatedFareInr = distanceKm > 0 ? Math.max(1, Math.round(rawFare)) : 0;

  return {
    distanceKm,
    farePerKmInr: safeRate,
    estimatedFareInr,
  };
}

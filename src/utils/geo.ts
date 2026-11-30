import type {
  BusRoute,
  BusStop,
  GpsHealthState,
  GpsReading,
  LatLng,
  LiveDelayEstimation,
  SupportedLanguage,
} from '../types/transit.ts';

const EARTH_RADIUS_M = 6371000;

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

/** Haversine great-circle distance in meters */
export function haversineMeters(a: LatLng, b: LatLng): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return 2 * EARTH_RADIUS_M * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

/** Shortest perpendicular distance in meters from point P to segment AB */
function pointToSegmentMeters(p: LatLng, a: LatLng, b: LatLng): number {
  const refLat = toRad(p.lat);
  const mPerDegLat = 111132.92;
  const mPerDegLng = 111319.9 * Math.cos(refLat);

  const px = (p.lng - a.lng) * mPerDegLng;
  const py = (p.lat - a.lat) * mPerDegLat;
  const bx = (b.lng - a.lng) * mPerDegLng;
  const by = (b.lat - a.lat) * mPerDegLat;

  const lenSq = bx * bx + by * by;
  if (lenSq === 0) return Math.hypot(px, py);

  const t = Math.max(0, Math.min(1, (px * bx + py * by) / lenSq));
  const projX = t * bx;
  const projY = t * by;
  return Math.hypot(px - projX, py - projY);
}

/** Minimum distance in meters from a GPS reading to a route polyline */
export function distanceToPolylineMeters(point: LatLng, polyline: LatLng[]): number {
  if (polyline.length === 0) return Infinity;
  if (polyline.length === 1) return haversineMeters(point, polyline[0]);

  let min = Infinity;
  for (let i = 0; i < polyline.length - 1; i++) {
    const d = pointToSegmentMeters(point, polyline[i], polyline[i + 1]);
    if (d < min) min = d;
  }
  return min;
}

const DISTANCE_UNITS: Record<SupportedLanguage, { km: string; m: string }> = {
  en: { km: 'km', m: 'm' },
  ta: { km: 'கி.மீ', m: 'மீ' },
  hi: { km: 'किमी', m: 'मी' },
  te: { km: 'కి.మీ', m: 'మీ' },
  kn: { km: 'ಕಿ.ಮೀ', m: 'ಮೀ' },
  ml: { km: 'കി.മീ', m: 'മീ' },
};

/** Format meters cleanly for Indian commuters */
export function formatDistance(meters: number, lang: SupportedLanguage): string {
  if (!Number.isFinite(meters)) return '--';
  const unit = DISTANCE_UNITS[lang] ?? DISTANCE_UNITS.en;
  if (meters >= 1000) {
    const km = (meters / 1000).toFixed(1);
    return `${km} ${unit.km}`;
  }
  const rounded = Math.max(10, Math.round(meters / 10) * 10);
  return `${rounded} ${unit.m}`;
}

/**
 * Only compute ETA when speed is sufficiently reliable (> 1.8 m/s ~ 6.5 km/h).
 * Never fabricates arrival times when stationary or without reliable speed data.
 */
export function computeReliableEtaMinutes(
  distanceMeters: number,
  speedMps: number | null
): number | null {
  if (speedMps === null || !Number.isFinite(speedMps) || speedMps < 1.8) {
    return null;
  }
  const cappedSpeed = Math.min(speedMps, 18); // cap urban bus speed ~65 km/h
  return Math.max(1, Math.round(distanceMeters / cappedSpeed / 60));
}

/** Match spoken or typed destination text (Tamil script, English, or Tanglish) to stops */
export function findMatchingStops(query: string, stops: BusStop[]): BusStop[] {
  const cleaned = query
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\b(bus|stop|to|go|going|want|chennai|mtc|பேருந்து|நிறுத்தம்|போகணும்|செல்ல)\b/giu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return [];

  const tokens = cleaned.split(' ').filter(Boolean);

  const scored = stops
    .map((stop) => {
      const haystacks = [
        stop.nameEn.toLowerCase(),
        stop.nameTa.toLowerCase(),
        ...stop.aliases.map((a) => a.toLowerCase()),
      ];

      let score = 0;
      for (const h of haystacks) {
        if (h === cleaned) score = Math.max(score, 100);
        else if (h.includes(cleaned)) score = Math.max(score, 85);
        else if (cleaned.includes(h) && h.length >= 3) score = Math.max(score, 80);
        else {
          const matchedTokens = tokens.filter((t) => t.length >= 2 && h.includes(t));
          if (matchedTokens.length > 0) {
            score = Math.max(score, 40 + matchedTokens.length * 15);
          }
        }
      }
      return { stop, score };
    })
    .filter((entry) => entry.score >= 45)
    .sort((a, b) => b.score - a.score);

  return scored.map((s) => s.stop);
}

/** Find all routes that stop at or end at the selected destination stop */
export function findRoutesForDestination(
  destinationStopId: string,
  routes: BusRoute[]
): BusRoute[] {
  return routes.filter((route) => {
    const idx = route.stopIds.indexOf(destinationStopId);
    // Must not just be the origin stop (index 0)
    return idx > 0;
  });
}

/** Determine the next upcoming stop along the route given current coordinates */
export function findNextUpcomingStop(
  current: LatLng,
  routeStops: BusStop[],
  destinationStopId: string
): { nextStop: BusStop; distanceToNextM: number } | null {
  if (routeStops.length === 0) return null;
  const destIdx = routeStops.findIndex((s) => s.id === destinationStopId);
  const activeStops = destIdx > 0 ? routeStops.slice(0, destIdx + 1) : routeStops;

  // Find closest stop on route, then return the stop immediately ahead (or destination)
  let closestIdx = 0;
  let closestDist = Infinity;
  activeStops.forEach((stop, idx) => {
    const d = haversineMeters(current, stop);
    if (d < closestDist) {
      closestDist = d;
      closestIdx = idx;
    }
  });

  const nextIdx = Math.min(activeStops.length - 1, closestIdx === activeStops.length - 1 ? closestIdx : closestIdx + 1);
  const nextStop = activeStops[nextIdx];
  return {
    nextStop,
    distanceToNextM: haversineMeters(current, nextStop),
  };
}

/** Total distance in meters along a route polyline */
export function computePolylineLengthMeters(polyline: LatLng[]): number {
  if (polyline.length < 2) return 0;
  let total = 0;
  for (let i = 0; i < polyline.length - 1; i++) {
    total += haversineMeters(polyline[i], polyline[i + 1]);
  }
  return total;
}

/**
 * Analyzes recent GPS movement patterns and compares observed pace against
 * the route's typical duration. Reports insufficient_data until enough valid
 * GPS samples exist rather than fabricating a delay status.
 */
export function estimateLiveDelay(params: {
  route: BusRoute;
  gpsHistory: GpsReading[];
  remainingMeters: number;
  gpsHealth: GpsHealthState;
}): LiveDelayEstimation {
  const { route, gpsHistory, remainingMeters, gpsHealth } = params;

  const routeLengthM = computePolylineLengthMeters(route.polyline);
  const typicalSpeedMps =
    route.estimatedDurationMins > 0 && routeLengthM > 0
      ? routeLengthM / (route.estimatedDurationMins * 60)
      : 5.5;
  const typicalSpeedKmh = Math.max(8, Math.round(typicalSpeedMps * 3.6));

  const valid = gpsHistory.filter((r) => r.accuracyM <= 120);

  if (
    gpsHealth === 'signal_lost' ||
    gpsHealth === 'permission_denied' ||
    gpsHealth === 'unsupported' ||
    valid.length < 3
  ) {
    return {
      status: 'insufficient_data',
      sampleCount: valid.length,
      observedSpeedKmh: null,
      typicalSpeedKmh,
      estimatedDelayMins: null,
      observedRemainingMins: null,
      typicalRemainingMins: null,
      reasonEn:
        gpsHealth === 'signal_lost'
          ? 'GPS signal lost — delay status paused until readings resume.'
          : `Collecting GPS pace samples (${valid.length}/3) before estimating delay.`,
      reasonTa:
        gpsHealth === 'signal_lost'
          ? 'GPS சிக்னல் இல்லை — சிக்னல் திரும்பியதும் தாமதம் கணிக்கப்படும்.'
          : `தாமதத்தைக் கணிக்க GPS அளவீடுகள் சேகரிக்கப்படுகின்றன (${valid.length}/3).`,
    };
  }

  const windowReadings = valid.slice(-8);
  let totalMovedM = 0;
  let totalTimeSec = 0;

  for (let i = 1; i < windowReadings.length; i++) {
    const prev = windowReadings[i - 1];
    const curr = windowReadings[i];
    const dtSec = (curr.timestamp - prev.timestamp) / 1000;
    if (dtSec >= 0.4) {
      totalMovedM += haversineMeters(prev, curr);
      totalTimeSec += dtSec;
    }
  }

  const reportedSpeeds = windowReadings
    .map((r) => r.speedMps)
    .filter((s): s is number => s !== null && Number.isFinite(s) && s >= 0);

  const avgReportedSpeedMps =
    reportedSpeeds.length > 0
      ? reportedSpeeds.reduce((sum, s) => sum + s, 0) / reportedSpeeds.length
      : null;

  const derivedSpeedMps = totalTimeSec >= 2 ? totalMovedM / totalTimeSec : null;

  let observedSpeedMps: number | null = null;
  if (derivedSpeedMps !== null && derivedSpeedMps <= 28) {
    observedSpeedMps =
      avgReportedSpeedMps !== null
        ? derivedSpeedMps * 0.7 + avgReportedSpeedMps * 0.3
        : derivedSpeedMps;
  } else if (avgReportedSpeedMps !== null) {
    // Fast-forwarded simulator jumps exceed 28 m/s in wall time; rely on simulated speed telemetry
    observedSpeedMps = avgReportedSpeedMps;
  }

  if (observedSpeedMps === null) {
    return {
      status: 'insufficient_data',
      sampleCount: valid.length,
      observedSpeedKmh: null,
      typicalSpeedKmh,
      estimatedDelayMins: null,
      observedRemainingMins: null,
      typicalRemainingMins: null,
      reasonEn: 'Waiting for steady movement timestamps to measure bus pace.',
      reasonTa: 'பேருந்து வேகத்தை அளவிட நிலையான GPS நேரங்கள் காத்திருக்கிறது.',
    };
  }

  const observedSpeedKmh = Math.round(observedSpeedMps * 3.6);
  const safeRemainingM = Number.isFinite(remainingMeters) ? Math.max(0, remainingMeters) : 0;
  const typicalRemainingMins =
    safeRemainingM > 0 ? Math.max(1, Math.round(safeRemainingM / typicalSpeedMps / 60)) : 0;

  if (observedSpeedMps < 0.8) {
    const stalledDelayMins = Math.max(4, Math.round(typicalRemainingMins * 0.4));
    return {
      status: 'delayed',
      sampleCount: valid.length,
      observedSpeedKmh,
      typicalSpeedKmh,
      estimatedDelayMins: stalledDelayMins,
      observedRemainingMins: null,
      typicalRemainingMins,
      reasonEn: `Bus appears stationary or crawling (${observedSpeedKmh} km/h vs typical ${typicalSpeedKmh} km/h).`,
      reasonTa: `பேருந்து மிகவும் மெதுவாக அல்லது நின்று செல்கிறது (${observedSpeedKmh} கி.மீ/மணி · வழக்கம் ${typicalSpeedKmh} கி.மீ/மணி).`,
    };
  }

  const observedRemainingMins =
    safeRemainingM > 0 ? Math.max(1, Math.round(safeRemainingM / observedSpeedMps / 60)) : 0;
  const diffMins = Math.max(0, observedRemainingMins - typicalRemainingMins);
  const isSlower = observedSpeedMps < typicalSpeedMps * 0.8 || diffMins >= 3;

  if (isSlower) {
    const delayMins = Math.max(2, diffMins);
    return {
      status: 'delayed',
      sampleCount: valid.length,
      observedSpeedKmh,
      typicalSpeedKmh,
      estimatedDelayMins: delayMins,
      observedRemainingMins,
      typicalRemainingMins,
      reasonEn: `Running ~${delayMins} min slower than typical pace (${observedSpeedKmh} km/h vs ${typicalSpeedKmh} km/h).`,
      reasonTa: `வழக்கமான நேரத்தை விட ~${delayMins} நிமிடம் மெதுவாகச் செல்கிறது (${observedSpeedKmh} vs ${typicalSpeedKmh} கி.மீ/மணி).`,
    };
  }

  return {
    status: 'on_pace',
    sampleCount: valid.length,
    observedSpeedKmh,
    typicalSpeedKmh,
    estimatedDelayMins: 0,
    observedRemainingMins,
    typicalRemainingMins,
    reasonEn: `On pace with typical route duration (${observedSpeedKmh} km/h vs ${typicalSpeedKmh} km/h typical).`,
    reasonTa: `வழக்கமான பயண வேகத்தில் சரியாகச் செல்கிறது (${observedSpeedKmh} கி.மீ/மணி).`,
  };
}

export interface SpeedIndicatorReading {
  speedKmh: number | null;
  sampleCount: number;
  source: 'gps_delta' | 'gps_sensor' | 'waiting';
}

/**
 * Calculates the current bus speed in km/h from recent GPS readings,
 * blending coordinate displacement over time with hardware/reported speedMps.
 */
export function computeCurrentSpeedKmh(
  gpsHistory: GpsReading[],
  currentGps: GpsReading | null
): SpeedIndicatorReading {
  const combined =
    gpsHistory.length > 0
      ? gpsHistory
      : currentGps
      ? [currentGps]
      : [];

  const valid = combined.filter((r) => r.accuracyM <= 150).slice(-5);

  if (valid.length === 0) {
    return {
      speedKmh: null,
      sampleCount: 0,
      source: 'waiting',
    };
  }

  let totalMovedM = 0;
  let totalTimeSec = 0;
  for (let i = 1; i < valid.length; i++) {
    const prev = valid[i - 1];
    const curr = valid[i];
    const dtSec = (curr.timestamp - prev.timestamp) / 1000;
    if (dtSec >= 0.4) {
      const dist = haversineMeters(prev, curr);
      if (dist / dtSec <= 28) {
        totalMovedM += dist;
        totalTimeSec += dtSec;
      }
    }
  }

  const recentSensorSpeeds = valid
    .slice(-3)
    .map((r) => r.speedMps)
    .filter((s): s is number => s !== null && Number.isFinite(s) && s >= 0);

  const avgSensorMps =
    recentSensorSpeeds.length > 0
      ? recentSensorSpeeds.reduce((sum, s) => sum + s, 0) / recentSensorSpeeds.length
      : null;

  if (totalTimeSec >= 0.8) {
    const derivedMps = totalMovedM / totalTimeSec;
    const blendedMps =
      avgSensorMps !== null ? derivedMps * 0.7 + avgSensorMps * 0.3 : derivedMps;
    return {
      speedKmh: Math.max(0, Math.round(blendedMps * 3.6)),
      sampleCount: valid.length,
      source: 'gps_delta',
    };
  }

  if (avgSensorMps !== null) {
    return {
      speedKmh: Math.max(0, Math.round(avgSensorMps * 3.6)),
      sampleCount: valid.length,
      source: 'gps_sensor',
    };
  }

  return {
    speedKmh: null,
    sampleCount: valid.length,
    source: 'waiting',
  };
}

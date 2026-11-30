import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AdvancedMarker,
  APILoadingStatus,
  APIProvider,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  BusFront,
  Compass,
  Database,
  Flag,
  Gauge,
  Map as MapIcon,
  MapPin,
  Navigation,
  Satellite,
  WifiOff,
} from 'lucide-react';
import {
  cacheVectorTilesForCorridor,
  getCachedVectorTiles,
  getTilesForPoints,
} from '../services/vectorTileCacheDb.ts';
import type {
  BusRoute,
  BusStop,
  CachedVectorTile,
  GpsReading,
  LatLng,
  SupportedLanguage,
  TemporaryStopOverride,
  VectorTilePlace,
  VectorTileRoad,
} from '../types/transit.ts';
import { computeCurrentSpeedKmh, haversineMeters } from '../utils/geo.ts';

function useSmoothGpsPosition(
  targetGps: GpsReading | null,
  disableAnimation: boolean
): GpsReading | null {
  const [displayedGps, setDisplayedGps] = useState<GpsReading | null>(targetGps);
  const displayedRef = useRef<GpsReading | null>(targetGps);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    if (!targetGps) {
      displayedRef.current = null;
      setDisplayedGps(null);
      return;
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const startGps = displayedRef.current;
    if (disableAnimation || prefersReducedMotion || !startGps) {
      displayedRef.current = targetGps;
      setDisplayedGps(targetGps);
      return;
    }

    const jumpMeters = haversineMeters(startGps, targetGps);
    if (jumpMeters > 5000 || jumpMeters < 0.5) {
      displayedRef.current = targetGps;
      setDisplayedGps(targetGps);
      return;
    }

    const durationMs = 850;
    const startTime = performance.now();

    const step = (now: number) => {
      const rawT = Math.min(1, (now - startTime) / durationMs);
      // Ease-out cubic curve for smooth deceleration into the new GPS coordinate
      const easedT = 1 - Math.pow(1 - rawT, 3);

      let interpolatedHeading = targetGps.heading;
      if (
        startGps.heading !== null &&
        targetGps.heading !== null &&
        Number.isFinite(startGps.heading) &&
        Number.isFinite(targetGps.heading)
      ) {
        const delta = ((targetGps.heading - startGps.heading + 540) % 360) - 180;
        interpolatedHeading = (startGps.heading + delta * easedT + 360) % 360;
      }

      const nextReading: GpsReading = {
        ...targetGps,
        lat: startGps.lat + (targetGps.lat - startGps.lat) * easedT,
        lng: startGps.lng + (targetGps.lng - startGps.lng) * easedT,
        heading: interpolatedHeading,
      };

      displayedRef.current = nextReading;
      setDisplayedGps(nextReading);

      if (rawT < 1) {
        rafRef.current = window.requestAnimationFrame(step);
      } else {
        rafRef.current = null;
      }
    };

    rafRef.current = window.requestAnimationFrame(step);

    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [targetGps, disableAnimation]);

  return displayedGps;
}

interface JourneyMapProps {
  mapsApiKey: string;
  route: BusRoute | null;
  stops: BusStop[];
  boardingStop?: BusStop | null;
  destinationStop: BusStop | null;
  tempOverride: TemporaryStopOverride | null;
  currentGps: GpsReading | null;
  gpsHistory?: GpsReading[];
  isOffline: boolean;
  isDeviated: boolean;
  language: SupportedLanguage;
  theme: 'dark' | 'light';
  batterySaver?: boolean;
}

interface InnerMapContentProps {
  route: BusRoute | null;
  stops: BusStop[];
  boardingStop?: BusStop | null;
  destinationStop: BusStop | null;
  tempOverride: TemporaryStopOverride | null;
  currentGps: GpsReading | null;
  animatedGps: GpsReading | null;
  isDeviated: boolean;
  language: SupportedLanguage;
  onWalkDistanceComputed: (label: string | null) => void;
}

const InnerGoogleMapContent: React.FC<InnerMapContentProps> = ({
  route,
  stops,
  boardingStop,
  destinationStop,
  tempOverride,
  currentGps,
  animatedGps,
  isDeviated,
  language,
  onWalkDistanceComputed,
}) => {
  const map = useMap();
  const mapsLib = useMapsLibrary('maps');
  const coreLib = useMapsLibrary('core');
  const routesLib = useMapsLibrary('routes');

  const [selectedStopId, setSelectedStopId] = useState<string | null>(null);
  const [markerAnchorMap, setMarkerAnchorMap] = useState<
    Record<string, google.maps.marker.AdvancedMarkerElement | null>
  >({});

  const setMarkerRef = useCallback(
    (id: string) => (el: google.maps.marker.AdvancedMarkerElement | null) => {
      setMarkerAnchorMap((prev) => (prev[id] === el ? prev : { ...prev, [id]: el }));
    },
    []
  );

  // Draw corridor polyline & temporary stop walking connector using Maps JS SDK
  useEffect(() => {
    if (!map || !mapsLib) return;

    const polylines: google.maps.Polyline[] = [];

    if (route && route.polyline.length >= 2) {
      const routeLine = new mapsLib.Polyline({
        path: route.polyline,
        geodesic: true,
        strokeColor: '#007BA7',
        strokeOpacity: 0.94,
        strokeWeight: 5,
        map,
      });
      polylines.push(routeLine);
    }

    if (tempOverride && destinationStop) {
      const walkLine = new mapsLib.Polyline({
        path: [
          { lat: destinationStop.lat, lng: destinationStop.lng },
          { lat: tempOverride.tempLat, lng: tempOverride.tempLng },
        ],
        geodesic: true,
        strokeColor: '#FF2E7E',
        strokeOpacity: 0.95,
        strokeWeight: 4,
        map,
      });
      polylines.push(walkLine);
    }

    return () => {
      polylines.forEach((p) => p.setMap(null));
    };
  }, [map, mapsLib, route, tempOverride, destinationStop]);

  // Compute live walking route via modern Routes API (Route.computeRoutes) when a stop is shifted
  useEffect(() => {
    if (!map || !routesLib || !tempOverride || !destinationStop) {
      onWalkDistanceComputed(null);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const RouteCtor = (routesLib as unknown as {
          Route?: {
            computeRoutes?: (req: unknown) => Promise<{
              routes?: Array<{ localizedValues?: { distance?: { text?: string }; duration?: { text?: string } } }>;
            }>;
          };
        }).Route;

        if (!RouteCtor?.computeRoutes) return;
        const res = await RouteCtor.computeRoutes({
          origin: { lat: destinationStop.lat, lng: destinationStop.lng },
          destination: { lat: tempOverride.tempLat, lng: tempOverride.tempLng },
          travelMode: 'WALKING',
        });
        const first = res.routes?.[0];
        if (!cancelled && first?.localizedValues?.distance?.text) {
          const distText = first.localizedValues.distance.text;
          const durText = first.localizedValues.duration?.text ?? '';
          onWalkDistanceComputed(durText ? `${distText} (${durText})` : distText);
        }
      } catch {
        // Fallback silently to verified authority walkingDistanceM already displayed
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [map, routesLib, tempOverride, destinationStop, onWalkDistanceComputed]);

  // Fit viewport bounds to active stops + live GPS
  useEffect(() => {
    if (!map || !coreLib) return;
    const bounds = new coreLib.LatLngBounds();
    let count = 0;

    if (route) {
      route.polyline.forEach((pt) => {
        bounds.extend(pt);
        count++;
      });
    } else if (destinationStop) {
      bounds.extend({ lat: destinationStop.lat, lng: destinationStop.lng });
      count++;
    }

    if (tempOverride) {
      bounds.extend({ lat: tempOverride.tempLat, lng: tempOverride.tempLng });
      count++;
    }

    if (currentGps) {
      bounds.extend({ lat: currentGps.lat, lng: currentGps.lng });
      count++;
    }

    if (count >= 2) {
      map.fitBounds(bounds, 48);
    } else if (count === 1 && destinationStop) {
      map.setCenter({ lat: destinationStop.lat, lng: destinationStop.lng });
      map.setZoom(14);
    }
  }, [map, coreLib, route, destinationStop, tempOverride, currentGps]);

  const routeStops = route
    ? route.stopIds
        .map((id) => stops.find((s) => s.id === id))
        .filter((s): s is BusStop => Boolean(s))
    : destinationStop
    ? [destinationStop]
    : [];

  const resolvedBoardingId =
    boardingStop?.id ??
    (route && routeStops.length > 1 && routeStops[0].id !== destinationStop?.id
      ? routeStops[0].id
      : null);

  const activeInfoStop = routeStops.find((s) => s.id === selectedStopId) ?? null;

  const activeInfoRole = activeInfoStop
    ? activeInfoStop.id === destinationStop?.id
      ? language === 'ta'
        ? 'இறங்கும் நிறுத்தம்'
        : 'Destination Stop'
      : activeInfoStop.id === resolvedBoardingId
      ? language === 'ta'
        ? 'ஏறும் நிறுத்தம்'
        : 'Boarding Stop'
      : language === 'ta'
      ? 'வழித்தட நிறுத்தம்'
      : 'Route Stop'
    : '';

  return (
    <>
      {routeStops.map((stop, idx) => {
        const isDest = destinationStop?.id === stop.id;
        const isBoard = !isDest && resolvedBoardingId === stop.id;
        const stopTitle = language === 'ta' ? stop.nameTa : stop.nameEn;

        if (isDest) {
          return (
            <AdvancedMarker
              key={stop.id}
              ref={setMarkerRef(stop.id)}
              position={{ lat: stop.lat, lng: stop.lng }}
              title={`${language === 'ta' ? 'இலக்கு: ' : 'Destination: '}${stopTitle}`}
              zIndex={30}
              onClick={() => setSelectedStopId(stop.id)}
            >
              <div className="flex flex-col items-center cursor-pointer select-none">
                <div className="flex items-center gap-1 rounded-xl bg-[#FF2E7E] text-black border-2 border-[#000000] px-2 py-1 shadow-lg">
                  <Flag className="w-3.5 h-3.5 shrink-0 stroke-[2.5]" aria-hidden="true" />
                  <span className="text-[10px] font-extrabold uppercase tracking-wide leading-none">
                    {language === 'ta' ? 'இலக்கு' : 'DEST'}
                  </span>
                </div>
                <div className="w-2.5 h-2.5 -mt-1.5 rotate-45 bg-[#FF2E7E] border-r-2 border-b-2 border-[#000000]" />
              </div>
            </AdvancedMarker>
          );
        }

        if (isBoard) {
          return (
            <AdvancedMarker
              key={stop.id}
              ref={setMarkerRef(stop.id)}
              position={{ lat: stop.lat, lng: stop.lng }}
              title={`${language === 'ta' ? 'ஏறுமிடம்: ' : 'Boarding: '}${stopTitle}`}
              zIndex={25}
              onClick={() => setSelectedStopId(stop.id)}
            >
              <div className="flex flex-col items-center cursor-pointer select-none">
                <div className="flex items-center gap-1 rounded-xl bg-[#38BDF8] text-black border-2 border-[#000000] px-2 py-1 shadow-lg">
                  <BusFront className="w-3.5 h-3.5 shrink-0 stroke-[2.4]" aria-hidden="true" />
                  <span className="text-[10px] font-extrabold uppercase tracking-wide leading-none">
                    {language === 'ta' ? 'ஏறு' : 'BOARD'}
                  </span>
                </div>
                <div className="w-2.5 h-2.5 -mt-1.5 rotate-45 bg-[#38BDF8] border-r-2 border-b-2 border-[#000000]" />
              </div>
            </AdvancedMarker>
          );
        }

        return (
          <AdvancedMarker
            key={stop.id}
            ref={setMarkerRef(stop.id)}
            position={{ lat: stop.lat, lng: stop.lng }}
            title={stopTitle}
            zIndex={10}
            onClick={() => setSelectedStopId(stop.id)}
          >
            <div className="w-6 h-6 rounded-full bg-[#080A10] border-2 border-[#0EA5E9] text-white text-[10px] font-bold font-mono-tabular flex items-center justify-center shadow-md cursor-pointer">
              {idx + 1}
            </div>
          </AdvancedMarker>
        );
      })}

      {tempOverride && (
        <AdvancedMarker
          position={{ lat: tempOverride.tempLat, lng: tempOverride.tempLng }}
          zIndex={28}
          title={
            language === 'ta'
              ? `தற்காலிக நிறுத்தம் (${tempOverride.walkingDistanceM}மீ)`
              : `Temporary Stop (${tempOverride.walkingDistanceM}m)`
          }
        >
          <Pin
            background="#FACC15"
            borderColor="#000000"
            glyphColor="#000000"
            glyphText="TMP"
          />
        </AdvancedMarker>
      )}

      {animatedGps && (
        <AdvancedMarker
          position={{ lat: animatedGps.lat, lng: animatedGps.lng }}
          zIndex={40}
          title={language === 'ta' ? 'உங்கள் தற்போதைய இடம்' : 'Your Current Position'}
        >
          <div className="relative flex items-center justify-center">
            <span
              className={`absolute w-10 h-10 rounded-full ${
                isDeviated ? 'bg-[#FF2E7E]/30' : 'bg-[#0EA5E9]/25'
              }`}
              aria-hidden="true"
            />
            <div
              className={`relative w-7 h-7 rounded-full border-2 border-white shadow-lg flex items-center justify-center ${
                isDeviated ? 'bg-[#FF2E7E]' : 'bg-[#007BA7]'
              }`}
            >
              <Navigation
                className="w-3.5 h-3.5 text-white fill-white transition-transform duration-300 ease-out"
                style={
                  animatedGps.heading !== null && Number.isFinite(animatedGps.heading)
                    ? { transform: `rotate(${Math.round(animatedGps.heading - 45)}deg)` }
                    : undefined
                }
                aria-hidden="true"
              />
            </div>
          </div>
        </AdvancedMarker>
      )}

      {activeInfoStop && markerAnchorMap[activeInfoStop.id] && (
        <InfoWindow
          anchor={markerAnchorMap[activeInfoStop.id]}
          onCloseClick={() => setSelectedStopId(null)}
        >
          <div className="text-slate-900 text-xs p-1 max-w-[210px]">
            <p className="text-[10px] font-bold uppercase tracking-wide text-[#007BA7]">
              {activeInfoRole}
            </p>
            <p className="font-bold mt-0.5">
              {language === 'ta' ? activeInfoStop.nameTa : activeInfoStop.nameEn}
            </p>
            {activeInfoStop.landmarkEn && (
              <p className="text-slate-600 mt-0.5">
                {language === 'ta' ? activeInfoStop.landmarkTa : activeInfoStop.landmarkEn}
              </p>
            )}
          </div>
        </InfoWindow>
      )}
    </>
  );
};

const GoogleMapStatusGuard: React.FC<{
  onFail: () => void;
}> = ({ onFail }) => {
  const status = useApiLoadingStatus();
  useEffect(() => {
    if (status === APILoadingStatus.FAILED || status === APILoadingStatus.AUTH_FAILURE) {
      onFail();
    }
  }, [status, onFail]);
  return null;
};

export const JourneyMap: React.FC<JourneyMapProps> = ({
  mapsApiKey,
  route,
  stops,
  boardingStop,
  destinationStop,
  tempOverride,
  currentGps,
  gpsHistory,
  isOffline,
  isDeviated,
  language,
  theme,
  batterySaver = false,
}) => {
  const [mapsFailed, setMapsFailed] = useState(false);
  const [walkRouteLabel, setWalkRouteLabel] = useState<string | null>(null);
  const [mapLayer, setMapLayer] = useState<'roadmap' | 'hybrid'>('roadmap');
  const [cachedVectorTiles, setCachedVectorTiles] = useState<CachedVectorTile[]>([]);
  const [cachingTiles, setCachingTiles] = useState(false);
  const [fallbackGpsBuffer, setFallbackGpsBuffer] = useState<GpsReading[]>([]);
  const animatedGps = useSmoothGpsPosition(currentGps, batterySaver);
  const handleFail = useCallback(() => setMapsFailed(true), []);

  useEffect(() => {
    if (!currentGps) {
      setFallbackGpsBuffer([]);
      return;
    }
    setFallbackGpsBuffer((prev) => {
      const last = prev[prev.length - 1];
      if (last && last.timestamp === currentGps.timestamp) {
        return prev;
      }
      return [...prev.slice(-5), currentGps];
    });
  }, [currentGps]);

  const effectiveGpsHistory =
    gpsHistory && gpsHistory.length > 0 ? gpsHistory : fallbackGpsBuffer;

  const speedInfo = useMemo(
    () => computeCurrentSpeedKmh(effectiveGpsHistory, currentGps),
    [effectiveGpsHistory, currentGps]
  );

  useEffect(() => {
    if (!isOffline && mapsApiKey) {
      setMapsFailed(false);
    }
  }, [isOffline, mapsApiKey]);

  const corridorPoints = useMemo(() => {
    const pts: LatLng[] = [];
    if (route) pts.push(...route.polyline);
    if (boardingStop) pts.push({ lat: boardingStop.lat, lng: boardingStop.lng });
    if (destinationStop) pts.push({ lat: destinationStop.lat, lng: destinationStop.lng });
    if (tempOverride) pts.push({ lat: tempOverride.tempLat, lng: tempOverride.tempLng });
    if (currentGps) pts.push({ lat: currentGps.lat, lng: currentGps.lng });
    if (pts.length === 0) {
      pts.push({ lat: 13.0418, lng: 80.2341 }, { lat: 13.0827, lng: 80.2755 });
    }
    return pts;
  }, [route, boardingStop, destinationStop, tempOverride, currentGps]);

  const tileGridKey = useMemo(
    () =>
      getTilesForPoints(corridorPoints, 12)
        .map((c) => c.key)
        .join(','),
    [corridorPoints]
  );

  // Automatically cache corridor vector tiles in IndexedDB when online, or load from IndexedDB offline
  useEffect(() => {
    let active = true;
    const keys = tileGridKey ? tileGridKey.split(',') : [];
    if (keys.length === 0) return;

    if (!isOffline) {
      setCachingTiles(true);
      cacheVectorTilesForCorridor({
        points: corridorPoints,
        route,
        stops,
        isOnline: true,
      })
        .then(({ tiles }) => {
          if (active) setCachedVectorTiles(tiles);
        })
        .finally(() => {
          if (active) setCachingTiles(false);
        });
    } else {
      getCachedVectorTiles(keys).then((tiles) => {
        if (active) setCachedVectorTiles(tiles);
      });
    }

    return () => {
      active = false;
    };
  }, [tileGridKey, isOffline, corridorPoints, route, stops]);

  const handleManualCacheTiles = useCallback(async () => {
    if (isOffline || cachingTiles) return;
    setCachingTiles(true);
    try {
      const { tiles } = await cacheVectorTilesForCorridor({
        points: corridorPoints,
        route,
        stops,
        isOnline: true,
        forceRefresh: true,
      });
      setCachedVectorTiles(tiles);
    } finally {
      setCachingTiles(false);
    }
  }, [isOffline, cachingTiles, corridorPoints, route, stops]);

  const showOfflineSchematic = isOffline || !mapsApiKey || mapsFailed;

  const renderOfflineSchematic = () => {
    const allPts: LatLng[] = [];
    if (route) allPts.push(...route.polyline);
    if (boardingStop) allPts.push(boardingStop);
    if (destinationStop) allPts.push(destinationStop);
    if (tempOverride) allPts.push({ lat: tempOverride.tempLat, lng: tempOverride.tempLng });
    if (currentGps) allPts.push(currentGps);

    if (allPts.length === 0) {
      allPts.push({ lat: 13.0418, lng: 80.2341 }, { lat: 13.0827, lng: 80.2755 });
    }

    const lats = allPts.map((p) => p.lat);
    const lngs = allPts.map((p) => p.lng);
    const minLat = Math.min(...lats) - 0.006;
    const maxLat = Math.max(...lats) + 0.006;
    const minLng = Math.min(...lngs) - 0.006;
    const maxLng = Math.max(...lngs) + 0.006;

    const project = (pt: LatLng) => {
      const x = ((pt.lng - minLng) / Math.max(0.001, maxLng - minLng)) * 320 + 20;
      const y = (1 - (pt.lat - minLat) / Math.max(0.001, maxLat - minLat)) * 200 + 20;
      return { x, y };
    };

    const polyStr = route
      ? route.polyline
          .map((p) => {
            const { x, y } = project(p);
            return `${x.toFixed(1)},${y.toFixed(1)}`;
          })
          .join(' ')
      : '';

    const routeStops = route
      ? route.stopIds
          .map((id) => stops.find((s) => s.id === id))
          .filter((s): s is BusStop => Boolean(s))
      : destinationStop
      ? [destinationStop]
      : [];

    const resolvedBoardingId =
      boardingStop?.id ??
      (route && routeStops.length > 1 && routeStops[0].id !== destinationStop?.id
        ? routeStops[0].id
        : null);

    const roadMap = new Map<string, VectorTileRoad>();
    const placeMap = new Map<string, VectorTilePlace>();
    for (const tile of cachedVectorTiles) {
      for (const r of tile.roads) {
        if (!roadMap.has(r.id)) roadMap.set(r.id, r);
      }
      for (const p of tile.places) {
        if (!placeMap.has(p.id)) placeMap.set(p.id, p);
      }
    }
    const cachedRoads = Array.from(roadMap.values());
    const cachedPlaces = Array.from(placeMap.values());
    const activeRouteStopIds = new Set(routeStops.map((s) => `stop-${s.id}`));

    return (
      <div className="w-full h-full bg-[#000000] flex flex-col justify-between p-4">
        <div className="flex items-center justify-between gap-2 rounded-xl bg-[#080C14] border border-[#007BA7]/60 px-3 py-2 text-xs text-sky-200">
          <div className="flex items-center gap-2 min-w-0">
            <WifiOff className="w-4 h-4 shrink-0 text-[#38BDF8]" aria-hidden="true" />
            <span className="truncate">
              {isOffline
                ? language === 'ta'
                  ? `ஆஃப்லைன் வெக்டர் வரைபடம் — ${cachedVectorTiles.length} டைல்கள் IndexedDB-இல்`
                  : cachedVectorTiles.length > 0
                  ? `Offline Vector Map — ${cachedVectorTiles.length} cached tile${
                      cachedVectorTiles.length === 1 ? '' : 's'
                    } loaded from IndexedDB`
                  : 'Offline Vector Map — 0 cached tiles; showing route geometry & GPS'
                : cachedVectorTiles.length > 0
                ? `Local Vector Tiles — ${cachedVectorTiles.length} tile${
                    cachedVectorTiles.length === 1 ? '' : 's'
                  } cached in IndexedDB`
                : 'Schematic Corridor View — Live map tiles unavailable; using cached GPS geometry.'}
            </span>
          </div>
          <span className="font-mono-tabular text-[11px] text-[#FF4D94] shrink-0">
            {cachedVectorTiles.length} tiles
          </span>
        </div>

        <svg
          viewBox="0 0 360 240"
          className="w-full h-full max-h-[260px]"
          role="img"
          aria-label="Offline cached vector tile map"
        >
          {/* Cached IndexedDB Vector Tile Bounding Grid */}
          {cachedVectorTiles.map((tile) => {
            const topLeft = project({ lat: tile.bounds.north, lng: tile.bounds.west });
            const bottomRight = project({ lat: tile.bounds.south, lng: tile.bounds.east });
            const x = Math.min(topLeft.x, bottomRight.x);
            const y = Math.min(topLeft.y, bottomRight.y);
            const w = Math.abs(bottomRight.x - topLeft.x);
            const h = Math.abs(bottomRight.y - topLeft.y);
            return (
              <g key={tile.key}>
                <rect
                  x={x}
                  y={y}
                  width={w}
                  height={h}
                  fill="rgba(8,14,26,0.38)"
                  stroke="#162033"
                  strokeWidth="0.8"
                  strokeDasharray="3 3"
                />
                <text x={x + 4} y={y + 10} fill="#475569" fontSize="6.5" fontFamily="monospace">
                  {tile.key}
                </text>
              </g>
            );
          })}

          {cachedVectorTiles.length === 0 && (
            <>
              <line x1="20" y1="60" x2="340" y2="60" stroke="#162033" strokeWidth="1" />
              <line x1="20" y1="120" x2="340" y2="120" stroke="#162033" strokeWidth="1" />
              <line x1="20" y1="180" x2="340" y2="180" stroke="#162033" strokeWidth="1" />
            </>
          )}

          {/* Cached Local Vector Tile Road Layers */}
          {cachedRoads.map((road) => {
            if (road.points.length < 2) return null;
            const ptsStr = road.points
              .map((p) => {
                const { x, y } = project(p);
                return `${x.toFixed(1)},${y.toFixed(1)}`;
              })
              .join(' ');
            const stroke =
              road.kind === 'corridor'
                ? '#005A7A'
                : road.kind === 'major'
                ? '#334155'
                : '#1E293B';
            const strokeWidth = road.kind === 'major' ? 2.1 : road.kind === 'corridor' ? 2 : 1.2;
            return (
              <polyline
                key={road.id}
                points={ptsStr}
                fill="none"
                stroke={stroke}
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            );
          })}

          {/* Cached Context Landmarks / Neighboring Stops */}
          {cachedPlaces
            .filter((p) => !activeRouteStopIds.has(p.id))
            .slice(0, 18)
            .map((place) => {
              const { x, y } = project({ lat: place.lat, lng: place.lng });
              if (x < 10 || x > 350 || y < 10 || y > 230) return null;
              return (
                <g key={place.id}>
                  <circle cx={x} cy={y} r={2.4} fill="#64748b" />
                  <text x={x + 5} y={y + 2.5} fill="#64748b" fontSize="6.5">
                    {place.name.slice(0, 14)}
                  </text>
                </g>
              );
            })}

          {polyStr && (
            <polyline
              points={polyStr}
              fill="none"
              stroke="#0EA5E9"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {routeStops.map((stop) => {
            const { x, y } = project(stop);
            const isDest = destinationStop?.id === stop.id;
            const isBoard = !isDest && resolvedBoardingId === stop.id;

            if (isDest) {
              return (
                <g key={stop.id}>
                  <circle cx={x} cy={y} r={10} fill="rgba(255,46,126,0.24)" />
                  <circle
                    cx={x}
                    cy={y}
                    r={7}
                    fill="#FF2E7E"
                    stroke="#000000"
                    strokeWidth="2"
                  />
                  <text
                    x={x + 11}
                    y={y + 3}
                    fill="#FF4D94"
                    fontSize="9"
                    fontWeight="700"
                  >
                    {(language === 'ta' ? stop.nameTa : stop.nameEn).slice(0, 18)}
                  </text>
                </g>
              );
            }

            if (isBoard) {
              return (
                <g key={stop.id}>
                  <rect
                    x={x - 6}
                    y={y - 6}
                    width={12}
                    height={12}
                    rx={3}
                    fill="#38BDF8"
                    stroke="#000000"
                    strokeWidth="2"
                  />
                  <text
                    x={x + 10}
                    y={y + 3}
                    fill="#38BDF8"
                    fontSize="9"
                    fontWeight="700"
                  >
                    {(language === 'ta' ? stop.nameTa : stop.nameEn).slice(0, 18)}
                  </text>
                </g>
              );
            }

            return (
              <g key={stop.id}>
                <circle
                  cx={x}
                  cy={y}
                  r={4}
                  fill="#E2E8F0"
                  stroke="#000000"
                  strokeWidth="1.5"
                />
                <text
                  x={x + 8}
                  y={y + 3}
                  fill="#94A3B8"
                  fontSize="8.5"
                  fontWeight="500"
                >
                  {(language === 'ta' ? stop.nameTa : stop.nameEn).slice(0, 16)}
                </text>
              </g>
            );
          })}

          {tempOverride && destinationStop && (
            (() => {
              const orig = project(destinationStop);
              const tmp = project({ lat: tempOverride.tempLat, lng: tempOverride.tempLng });
              return (
                <g>
                  <line
                    x1={orig.x}
                    y1={orig.y}
                    x2={tmp.x}
                    y2={tmp.y}
                    stroke="#FF2E7E"
                    strokeWidth="2"
                    strokeDasharray="4 3"
                  />
                  <circle
                    cx={tmp.x}
                    cy={tmp.y}
                    r="6"
                    fill="#FACC15"
                    stroke="#000000"
                    strokeWidth="1.5"
                  />
                </g>
              );
            })()
          )}

          {animatedGps && (
            (() => {
              const pos = project(animatedGps);
              return (
                <g>
                  <circle
                    cx={pos.x}
                    cy={pos.y}
                    r="13"
                    fill={isDeviated ? 'rgba(255,46,126,0.28)' : 'rgba(14,165,233,0.28)'}
                  />
                  <circle
                    cx={pos.x}
                    cy={pos.y}
                    r="7"
                    fill={isDeviated ? '#FF2E7E' : '#007BA7'}
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />
                  <polygon
                    points={`${pos.x},${pos.y - 4} ${pos.x + 3},${pos.y + 3} ${pos.x},${pos.y + 1.5} ${pos.x - 3},${pos.y + 3}`}
                    fill="#FFFFFF"
                  />
                </g>
              );
            })()
          )}
        </svg>

        <div className="flex items-center justify-between text-xs text-slate-400 font-mono-tabular">
          <span className="flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
            {currentGps
              ? `${currentGps.lat.toFixed(4)}, ${currentGps.lng.toFixed(4)}`
              : 'Waiting for GPS fix'}
          </span>
          <span className="text-[#FF4D94]">{route ? `Bus ${route.routeNumber}` : 'Ready'}</span>
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col w-full h-[330px] sm:h-[390px] lg:h-[470px] rounded-3xl overflow-hidden border border-slate-200 dark:border-[#1B2336] bg-[#000000]">
      <div className="relative flex-1 min-h-0 w-full">
        {showOfflineSchematic ? (
          renderOfflineSchematic()
        ) : (
          <APIProvider
            apiKey={mapsApiKey}
            language={language === 'ta' ? 'ta' : 'en'}
            region="IN"
          >
            <GoogleMapStatusGuard onFail={handleFail} />
            <GoogleMap
              defaultCenter={{ lat: 13.0418, lng: 80.2341 }}
              defaultZoom={12}
              mapId="DEMO_MAP_ID"
              mapTypeId={mapLayer}
              mapTypeControl={false}
              colorScheme={theme === 'dark' ? 'DARK' : 'LIGHT'}
              gestureHandling="greedy"
              disableDefaultUI={false}
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              style={{ width: '100%', height: '100%' }}
            >
              <InnerGoogleMapContent
                route={route}
                stops={stops}
                boardingStop={boardingStop}
                destinationStop={destinationStop}
                tempOverride={tempOverride}
                currentGps={currentGps}
                animatedGps={animatedGps}
                isDeviated={isDeviated}
                language={language}
                onWalkDistanceComputed={setWalkRouteLabel}
              />
            </GoogleMap>
            <div
              role="group"
              aria-label={language === 'ta' ? 'வரைபட அடுக்கு தேர்வு' : 'Map layer toggle'}
              className="absolute top-3 left-3 z-10 inline-flex items-center rounded-xl bg-[#000000]/90 backdrop-blur-md border border-[#1B2336] p-1 shadow-lg"
            >
              <button
                type="button"
                onClick={() => setMapLayer('roadmap')}
                aria-pressed={mapLayer === 'roadmap'}
                className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF2E7E] ${
                  mapLayer === 'roadmap'
                    ? 'bg-[#007BA7] text-white shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-[#0D1320]'
                }`}
              >
                <MapIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{language === 'ta' ? 'சாலை' : 'Street'}</span>
              </button>
              <button
                type="button"
                onClick={() => setMapLayer('hybrid')}
                aria-pressed={mapLayer === 'hybrid'}
                className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF2E7E] ${
                  mapLayer === 'hybrid'
                    ? 'bg-[#007BA7] text-white shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-[#0D1320]'
                }`}
              >
                <Satellite className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{language === 'ta' ? 'செயற்கைக்கோள்' : 'Satellite'}</span>
              </button>
            </div>
            <div className="absolute top-3 right-3 z-10">
              <button
                type="button"
                onClick={handleManualCacheTiles}
                disabled={cachingTiles}
                aria-label={
                  language === 'ta'
                    ? 'ஆஃப்லைன் வெக்டர் டைல்களை சேமி'
                    : 'Cache offline vector tiles in IndexedDB'
                }
                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#000000]/90 backdrop-blur-md border border-[#1B2336] text-xs font-semibold text-slate-200 hover:border-[#FF2E7E] flex items-center gap-1.5 shadow-lg transition-colors disabled:opacity-65"
              >
                <Database className="w-3.5 h-3.5 text-[#FF4D94] shrink-0" aria-hidden="true" />
                <span className="font-mono-tabular whitespace-nowrap">
                  {cachingTiles
                    ? language === 'ta'
                      ? 'சேமிக்கிறது…'
                      : 'Caching…'
                    : language === 'ta'
                    ? `ஆஃப்லைன் டைல் (${cachedVectorTiles.length})`
                    : `Offline Tiles (${cachedVectorTiles.length})`}
                </span>
              </button>
            </div>
            {walkRouteLabel && tempOverride && (
              <div className="absolute bottom-20 left-3 z-10 rounded-xl bg-[#000000]/90 border border-[#FF2E7E]/60 px-3 py-1.5 text-xs text-[#FF4D94] flex items-center gap-1.5">
                <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Walk to temp stop: {walkRouteLabel}</span>
              </div>
            )}
          </APIProvider>
        )}

        {/* Live Bus Speed Indicator HUD Overlay */}
        <div
          role="status"
          aria-label={
            language === 'ta'
              ? `தற்போதைய பேருந்து வேகம் ${
                  speedInfo.speedKmh !== null ? `${speedInfo.speedKmh} கி.மீ/மணி` : 'கணிக்கப்படுகிறது'
                }`
              : `Current bus speed ${
                  speedInfo.speedKmh !== null ? `${speedInfo.speedKmh} km/h` : 'unavailable'
                }`
          }
          className={`pointer-events-none absolute z-10 ${
            showOfflineSchematic ? 'bottom-11 right-3' : 'bottom-7 left-3'
          } rounded-xl ${
            batterySaver ? 'bg-[#000000]/95' : 'bg-[#000000]/90 backdrop-blur-md'
          } border border-[#1B2336] px-3 py-2 shadow-lg flex items-center gap-2.5`}
        >
          <Gauge
            className={`w-4 h-4 shrink-0 ${
              speedInfo.speedKmh === null
                ? 'text-slate-400'
                : speedInfo.speedKmh >= 12
                ? 'text-[#38BDF8]'
                : speedInfo.speedKmh > 0
                ? 'text-[#FF4D94]'
                : 'text-slate-400'
            }`}
            aria-hidden="true"
          />
          <div className="leading-tight">
            <div className="flex items-baseline gap-1 font-mono-tabular">
              <span className="text-base sm:text-lg font-bold text-white">
                {speedInfo.speedKmh !== null ? speedInfo.speedKmh : '--'}
              </span>
              <span className="text-[11px] font-semibold text-slate-300">km/h</span>
            </div>
            <p className="text-[10px] font-medium text-slate-400 whitespace-nowrap">
              {language === 'ta'
                ? speedInfo.speedKmh !== null
                  ? 'பேருந்து வேகம்'
                  : 'GPS வேகம் காத்திருக்கிறது'
                : speedInfo.speedKmh !== null
                ? 'Bus Speed'
                : 'Waiting GPS'}
            </p>
          </div>
        </div>
      </div>

      {/* Clear Marker Legend for Boarding, Current Position & Destination */}
      <div
        aria-label={language === 'ta' ? 'வரைபட குறியீடு விளக்கம்' : 'Map marker legend'}
        className="shrink-0 bg-[#000000] border-t border-[#1B2336] px-3.5 py-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-slate-300"
      >
        <span className="inline-flex items-center gap-1.5">
          <span className="w-4 h-4 rounded bg-[#38BDF8] text-black flex items-center justify-center">
            <BusFront className="w-2.5 h-2.5" aria-hidden="true" />
          </span>
          <span>{language === 'ta' ? 'ஏறுமிடம்' : 'Boarding Stop'}</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className={`w-4 h-4 rounded-full border border-white flex items-center justify-center ${
              isDeviated ? 'bg-[#FF2E7E]' : 'bg-[#007BA7]'
            }`}
          >
            <Navigation className="w-2.5 h-2.5 text-white fill-white" aria-hidden="true" />
          </span>
          <span>{language === 'ta' ? 'தற்போதைய இடம்' : 'Current Position'}</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-4 h-4 rounded bg-[#FF2E7E] text-black flex items-center justify-center">
            <Flag className="w-2.5 h-2.5" aria-hidden="true" />
          </span>
          <span>{language === 'ta' ? 'இறங்கும் இலக்கு' : 'Destination Stop'}</span>
        </span>
        {tempOverride && (
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-4 rounded bg-yellow-400 text-black flex items-center justify-center">
              <MapPin className="w-2.5 h-2.5" aria-hidden="true" />
            </span>
            <span>{language === 'ta' ? 'தற்காலிக மாற்றம்' : 'Temp Stop'}</span>
          </span>
        )}
      </div>
    </div>
  );
};

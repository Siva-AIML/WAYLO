import 'dotenv/config';
import { GoogleGenAI, Modality, type LiveServerMessage } from '@google/genai';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { WebSocketServer, type WebSocket } from 'ws';
import {
  DEMO_DATASET_NOTICE,
  DEMO_ROUTES,
  DEMO_STOPS,
  INITIAL_AUTHORITY_ALERTS,
  INITIAL_CROWDEDNESS_REPORTS,
  INITIAL_REPORTS,
  INITIAL_TEMP_STOP_OVERRIDES,
} from './src/data/demoRoutes.ts';
import type {
  AuthorityAlert,
  AuthorityAlertCategory,
  AuthorityAlertSeverity,
  BusRoute,
  BusStop,
  CachedVectorTile,
  CrowdednessLevel,
  CrowdednessReport,
  DiversionReport,
  GroundingLink,
  TemporaryStopOverride,
  VectorTilePlace,
  VectorTileRoad,
} from './src/types/transit.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const stopsStore: BusStop[] = [...DEMO_STOPS];
const routesStore: BusRoute[] = [...DEMO_ROUTES];
const tempOverridesStore: TemporaryStopOverride[] = [...INITIAL_TEMP_STOP_OVERRIDES];
const reportsStore: DiversionReport[] = [...INITIAL_REPORTS];
const crowdednessReportsStore: CrowdednessReport[] = [...INITIAL_CROWDEDNESS_REPORTS];
const authorityAlertsStore: AuthorityAlert[] = [...INITIAL_AUTHORITY_ALERTS];
const vectorTileServerCache = new Map<string, CachedVectorTile>();

function tileToLon(x: number, z: number): number {
  return (x / Math.pow(2, z)) * 360 - 180;
}

function tileToLat(y: number, z: number): number {
  const n = Math.PI - (2 * Math.PI * y) / Math.pow(2, z);
  return (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
}

function pointNearBounds(
  lat: number,
  lng: number,
  bounds: CachedVectorTile['bounds'],
  pad = 0.005
): boolean {
  return (
    lat >= bounds.south - pad &&
    lat <= bounds.north + pad &&
    lng >= bounds.west - pad &&
    lng <= bounds.east + pad
  );
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please check your API key in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function extractGroundingLinks(
  chunks: Array<{
    web?: { uri?: string; title?: string };
    maps?: {
      uri?: string;
      title?: string;
      placeAnswerSources?: { reviewSnippets?: Array<{ uri?: string; title?: string }> };
    };
  }> | undefined
): GroundingLink[] {
  if (!Array.isArray(chunks)) return [];
  const links: GroundingLink[] = [];
  const seen = new Set<string>();

  for (const chunk of chunks) {
    if (chunk.maps?.uri && !seen.has(chunk.maps.uri)) {
      seen.add(chunk.maps.uri);
      links.push({
        title: chunk.maps.title ?? 'Google Maps Place',
        uri: chunk.maps.uri,
        source: 'maps',
      });
    }
    const snippets = chunk.maps?.placeAnswerSources?.reviewSnippets;
    if (Array.isArray(snippets)) {
      for (const snip of snippets) {
        if (snip.uri && !seen.has(snip.uri)) {
          seen.add(snip.uri);
          links.push({
            title: snip.title ?? 'Google Maps Review',
            uri: snip.uri,
            source: 'maps',
          });
        }
      }
    }
    if (chunk.web?.uri && !seen.has(chunk.web.uri)) {
      seen.add(chunk.web.uri);
      links.push({
        title: chunk.web.title ?? chunk.web.uri,
        uri: chunk.web.uri,
        source: 'web',
      });
    }
  }
  return links;
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 403,
      message: 'Gemini API access denied. Please verify your key in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'Gemini API quota reached. Please retry shortly or check Settings > Secrets.',
    };
  }
  if (raw.includes('GEMINI_API_KEY is not configured')) {
    return { status: 500, message: raw };
  }
  return { status: 500, message: raw || 'Gemini request failed.' };
}

type AllowedVoiceName = 'Zephyr' | 'Kore' | 'Puck' | 'Charon' | 'Fenrir';

const ALLOWED_VOICES: ReadonlySet<AllowedVoiceName> = new Set([
  'Zephyr',
  'Kore',
  'Puck',
  'Charon',
  'Fenrir',
]);

function resolveVoiceName(raw: unknown): AllowedVoiceName {
  if (typeof raw === 'string' && ALLOWED_VOICES.has(raw as AllowedVoiceName)) {
    return raw as AllowedVoiceName;
  }
  return 'Zephyr';
}

function resolveLanguageName(code: unknown): string {
  switch (code) {
    case 'ta':
      return 'Tamil (தமிழ்)';
    case 'hi':
      return 'Hindi (हिन्दी)';
    case 'te':
      return 'Telugu (తెలుగు)';
    case 'kn':
      return 'Kannada (ಕನ್ನಡ)';
    case 'ml':
      return 'Malayalam (മലയാളം)';
    case 'auto':
      return 'the exact language the commuter speaks (Tamil, Hindi, Telugu, Kannada, Malayalam, Indian English, or natural code-switched Tanglish/Hinglish)';
    default:
      return 'Indian English';
  }
}

function buildHumanRouteCatalogSummary(): string {
  const stopNameById = new Map(stopsStore.map((s) => [s.id, s.nameEn]));
  return routesStore
    .map((r) => {
      const origin = stopNameById.get(r.originStopId) ?? r.originStopId;
      const dest = stopNameById.get(r.destinationStopId) ?? r.destinationStopId;
      return `Bus ${r.routeNumber}: ${origin} to ${dest} (${r.corridorEn}, ~${r.estimatedDurationMins} min sample)`;
    })
    .join('; ');
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'waylo', timestamp: new Date().toISOString() });
  });

  app.get('/api/maps-config', (_req, res) => {
    const apiKey =
      process.env.VITE_GOOGLE_MAPS_API_KEY ||
      process.env.GOOGLE_MAPS_API_KEY ||
      process.env.GMP_API_KEY ||
      '';
    res.json({ apiKey });
  });

  app.get('/api/routes', (_req, res) => {
    res.json({
      notice: DEMO_DATASET_NOTICE,
      stops: stopsStore,
      routes: routesStore,
      tempOverrides: tempOverridesStore.filter((o) => o.active),
      reports: reportsStore,
      crowdednessReports: crowdednessReportsStore,
    });
  });

  app.post('/api/crowdedness', (req, res) => {
    const { routeId, routeNumber, level } = req.body ?? {};
    const validLevels: CrowdednessLevel[] = ['low', 'medium', 'high'];
    if (
      typeof routeId !== 'string' ||
      !routeId.trim() ||
      !validLevels.includes(level as CrowdednessLevel)
    ) {
      res.status(400).json({ error: 'Valid routeId and crowdedness level (low, medium, high) are required.' });
      return;
    }

    const newReport: CrowdednessReport = {
      id: `crowd-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      routeId: routeId.trim().slice(0, 80),
      routeNumber:
        typeof routeNumber === 'string' && routeNumber.trim()
          ? routeNumber.trim().slice(0, 20)
          : 'Unknown',
      level: level as CrowdednessLevel,
      createdAt: new Date().toISOString(),
      synced: true,
    };

    crowdednessReportsStore.unshift(newReport);
    if (crowdednessReportsStore.length > 500) {
      crowdednessReportsStore.length = 500;
    }
    res.status(201).json({ report: newReport });
  });

  app.get('/api/authority-alerts', (_req, res) => {
    res.json({
      alerts: authorityAlertsStore.filter((a) => a.active),
      polledAt: new Date().toISOString(),
    });
  });

  app.post('/api/admin/authority-alerts', (req, res) => {
    const {
      deactivateAlertId,
      category,
      severity,
      titleEn,
      titleTa,
      messageEn,
      messageTa,
      affectedRoutes,
      authorityName,
    } = req.body ?? {};

    if (typeof deactivateAlertId === 'string' && deactivateAlertId.trim()) {
      for (const item of authorityAlertsStore) {
        if (item.id === deactivateAlertId.trim()) {
          item.active = false;
        }
      }
      res.json({ alerts: authorityAlertsStore.filter((a) => a.active) });
      return;
    }

    if (
      typeof titleEn !== 'string' ||
      titleEn.trim().length < 4 ||
      typeof messageEn !== 'string' ||
      messageEn.trim().length < 6
    ) {
      res.status(400).json({ error: 'Valid alert title and message are required.' });
      return;
    }

    const validCategories: AuthorityAlertCategory[] = [
      'strike',
      'road_block',
      'major_delay',
      'service_notice',
    ];
    const validSeverities: AuthorityAlertSeverity[] = ['critical', 'warning', 'info'];

    const resolvedCategory: AuthorityAlertCategory = validCategories.includes(
      category as AuthorityAlertCategory
    )
      ? (category as AuthorityAlertCategory)
      : 'major_delay';

    const resolvedSeverity: AuthorityAlertSeverity = validSeverities.includes(
      severity as AuthorityAlertSeverity
    )
      ? (severity as AuthorityAlertSeverity)
      : resolvedCategory === 'strike'
      ? 'critical'
      : resolvedCategory === 'service_notice'
      ? 'info'
      : 'warning';

    const parsedRoutes = Array.isArray(affectedRoutes)
      ? affectedRoutes
          .filter((r): r is string => typeof r === 'string' && r.trim().length > 0)
          .map((r) => r.trim().toUpperCase().slice(0, 16))
          .slice(0, 10)
      : [];

    const newAlert: AuthorityAlert = {
      id: `auth-alert-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      category: resolvedCategory,
      severity: resolvedSeverity,
      titleEn: titleEn.trim().slice(0, 140),
      titleTa:
        typeof titleTa === 'string' && titleTa.trim()
          ? titleTa.trim().slice(0, 160)
          : titleEn.trim().slice(0, 140),
      messageEn: messageEn.trim().slice(0, 320),
      messageTa:
        typeof messageTa === 'string' && messageTa.trim()
          ? messageTa.trim().slice(0, 340)
          : messageEn.trim().slice(0, 320),
      affectedRoutes: parsedRoutes,
      authorityName:
        typeof authorityName === 'string' && authorityName.trim()
          ? authorityName.trim().slice(0, 80)
          : 'Demo Traffic & Transit Authority',
      issuedAt: new Date().toISOString(),
      active: true,
    };

    authorityAlertsStore.unshift(newAlert);
    res.status(201).json({
      alert: newAlert,
      alerts: authorityAlertsStore.filter((a) => a.active),
    });
  });

  app.get('/api/vector-tile', async (req, res) => {
    const z = Number(req.query.z);
    const x = Number(req.query.x);
    const y = Number(req.query.y);

    if (
      !Number.isInteger(z) ||
      !Number.isInteger(x) ||
      !Number.isInteger(y) ||
      z < 10 ||
      z > 16
    ) {
      res.status(400).json({ error: 'Valid integer z (10..16), x, y tile coordinates required.' });
      return;
    }

    const maxTile = Math.pow(2, z) - 1;
    if (x < 0 || x > maxTile || y < 0 || y > maxTile) {
      res.status(400).json({ error: 'Tile coordinates out of range.' });
      return;
    }

    const key = `${z}/${x}/${y}`;
    const cached = vectorTileServerCache.get(key);
    if (cached) {
      res.json({ tile: cached });
      return;
    }

    const bounds = {
      north: tileToLat(y, z),
      south: tileToLat(y + 1, z),
      west: tileToLon(x, z),
      east: tileToLon(x + 1, z),
    };

    const roads: VectorTileRoad[] = [];
    const places: VectorTilePlace[] = [];
    let source: CachedVectorTile['source'] = 'corridor_vector';

    // Always include transit corridors & stops intersecting this tile
    for (const r of routesStore) {
      const touches = r.polyline.some((pt) => pointNearBounds(pt.lat, pt.lng, bounds, 0.015));
      if (touches) {
        roads.push({
          id: `corridor-${r.id}`,
          name: `Bus ${r.routeNumber}`,
          kind: 'corridor',
          points: r.polyline,
        });
      }
    }

    for (const s of stopsStore) {
      if (pointNearBounds(s.lat, s.lng, bounds, 0.008)) {
        places.push({
          id: `stop-${s.id}`,
          name: s.nameEn,
          lat: s.lat,
          lng: s.lng,
          kind: 'stop',
        });
      }
    }

    // Attempt lightweight OpenStreetMap Overpass query for real street vectors inside tile bbox
    try {
      const overpassQuery = `[out:json][timeout:3];(way["highway"~"primary|secondary|trunk|tertiary"](${bounds.south.toFixed(5)},${bounds.west.toFixed(5)},${bounds.north.toFixed(5)},${bounds.east.toFixed(5)}););out geom 45;`;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 2400);
      const osmRes = await fetch('https://overpass-api.de/api/interpreter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `data=${encodeURIComponent(overpassQuery)}`,
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (osmRes.ok) {
        const osmJson = (await osmRes.json()) as {
          elements?: Array<{
            id: number;
            tags?: { name?: string; highway?: string };
            geometry?: Array<{ lat: number; lon: number }>;
          }>;
        };
        const elements = Array.isArray(osmJson.elements) ? osmJson.elements : [];
        if (elements.length > 0) {
          source = 'osm_overpass';
          for (const el of elements.slice(0, 40)) {
            if (!Array.isArray(el.geometry) || el.geometry.length < 2) continue;
            const hw = el.tags?.highway ?? 'secondary';
            roads.push({
              id: `osm-${el.id}`,
              name: el.tags?.name,
              kind: hw === 'trunk' || hw === 'primary' ? 'major' : 'secondary',
              points: el.geometry.map((g) => ({ lat: g.lat, lng: g.lon })),
            });
          }
        }
      }
    } catch {
      // Fall back gracefully to corridor-derived vector layers
    }

    const tile: CachedVectorTile = {
      key,
      z,
      x,
      y,
      bounds,
      roads,
      places,
      source,
      cachedAt: new Date().toISOString(),
    };

    if (vectorTileServerCache.size > 300) {
      vectorTileServerCache.clear();
    }
    vectorTileServerCache.set(key, tile);
    res.json({ tile });
  });

  app.post('/api/reports', (req, res) => {
    const { routeId, routeNumber, reportType, description, locationNote } = req.body ?? {};
    if (
      typeof routeId !== 'string' ||
      typeof description !== 'string' ||
      description.trim().length < 5
    ) {
      res.status(400).json({ error: 'Please provide a valid route and description (min 5 chars).' });
      return;
    }

    const newReport: DiversionReport = {
      id: `rep-${Date.now()}`,
      routeId: routeId.slice(0, 80),
      routeNumber: typeof routeNumber === 'string' ? routeNumber.slice(0, 20) : 'Unknown',
      reportType:
        reportType === 'temp_stop_shift' ||
        reportType === 'wrong_stop_info' ||
        reportType === 'feedback'
          ? reportType
          : 'route_diversion',
      description: description.trim().slice(0, 400),
      locationNote: typeof locationNote === 'string' ? locationNote.trim().slice(0, 120) : '',
      verificationStatus: 'unverified_rider_report',
      createdAt: new Date().toISOString(),
      synced: true,
    };

    reportsStore.unshift(newReport);
    res.status(201).json({ report: newReport });
  });

  app.post('/api/admin/stop-updates', (req, res) => {
    const {
      stopId,
      routeId,
      tempLat,
      tempLng,
      walkingDistanceM,
      walkingDirectionsEn,
      walkingDirectionsTa,
      reasonEn,
      reasonTa,
      authorityName,
      deactivateStopId,
    } = req.body ?? {};

    if (typeof deactivateStopId === 'string' && deactivateStopId.trim()) {
      for (const item of tempOverridesStore) {
        if (item.stopId === deactivateStopId) {
          item.active = false;
        }
      }
      res.json({ tempOverrides: tempOverridesStore.filter((o) => o.active) });
      return;
    }

    const targetStop = stopsStore.find((s) => s.id === stopId);
    if (!targetStop) {
      res.status(404).json({ error: 'Selected bus stop not found in dataset.' });
      return;
    }

    const parsedLat = Number(tempLat);
    const parsedLng = Number(tempLng);
    const parsedWalk = Number(walkingDistanceM);
    if (
      !Number.isFinite(parsedLat) ||
      !Number.isFinite(parsedLng) ||
      typeof walkingDirectionsEn !== 'string' ||
      walkingDirectionsEn.trim().length < 5
    ) {
      res.status(400).json({ error: 'Valid shifted coordinates and walking directions are required.' });
      return;
    }

    for (const item of tempOverridesStore) {
      if (item.stopId === stopId) {
        item.active = false;
      }
    }

    const override: TemporaryStopOverride = {
      id: `override-${Date.now()}`,
      stopId: targetStop.id,
      routeId: typeof routeId === 'string' && routeId.trim() ? routeId.trim() : undefined,
      originalNameEn: targetStop.nameEn,
      originalNameTa: targetStop.nameTa,
      tempLat: parsedLat,
      tempLng: parsedLng,
      walkingDistanceM: Number.isFinite(parsedWalk) && parsedWalk > 0 ? Math.round(parsedWalk) : 150,
      walkingDirectionsEn: walkingDirectionsEn.trim().slice(0, 280),
      walkingDirectionsTa:
        typeof walkingDirectionsTa === 'string' && walkingDirectionsTa.trim()
          ? walkingDirectionsTa.trim().slice(0, 280)
          : walkingDirectionsEn.trim().slice(0, 280),
      reasonEn:
        typeof reasonEn === 'string' && reasonEn.trim()
          ? reasonEn.trim().slice(0, 200)
          : 'Temporary roadwork diversion.',
      reasonTa:
        typeof reasonTa === 'string' && reasonTa.trim()
          ? reasonTa.trim().slice(0, 200)
          : 'தற்காலிக சாலைப் பணி மாற்றம்.',
      verificationStatus: 'verified_authority',
      authorityName:
        typeof authorityName === 'string' && authorityName.trim()
          ? authorityName.trim().slice(0, 80)
          : 'Verified Transport Admin',
      updatedAt: new Date().toISOString(),
      active: true,
    };

    tempOverridesStore.unshift(override);
    res.status(201).json({
      override,
      tempOverrides: tempOverridesStore.filter((o) => o.active),
    });
  });

  app.post('/api/admin/routes', (req, res) => {
    const { routeNumber, corridorEn, corridorTa, originStopId, destinationStopId, estimatedDurationMins } =
      req.body ?? {};
    const origin = stopsStore.find((s) => s.id === originStopId);
    const dest = stopsStore.find((s) => s.id === destinationStopId);

    if (
      typeof routeNumber !== 'string' ||
      !routeNumber.trim() ||
      !origin ||
      !dest ||
      origin.id === dest.id
    ) {
      res.status(400).json({ error: 'Valid route number and distinct origin/destination stops are required.' });
      return;
    }

    const newRoute: BusRoute = {
      id: `custom-${routeNumber.toLowerCase().replace(/[^a-z0-9]/g, '')}-${Date.now()}`,
      routeNumber: routeNumber.trim().toUpperCase().slice(0, 12),
      operatorName: 'Authority Custom Route',
      corridorEn:
        typeof corridorEn === 'string' && corridorEn.trim()
          ? corridorEn.trim().slice(0, 120)
          : `Direct ${origin.nameEn} to ${dest.nameEn}`,
      corridorTa:
        typeof corridorTa === 'string' && corridorTa.trim()
          ? corridorTa.trim().slice(0, 120)
          : `${origin.nameTa} - ${dest.nameTa}`,
      originStopId: origin.id,
      destinationStopId: dest.id,
      stopIds: [origin.id, dest.id],
      polyline: [
        { lat: origin.lat, lng: origin.lng },
        { lat: (origin.lat + dest.lat) / 2, lng: (origin.lng + dest.lng) / 2 },
        { lat: dest.lat, lng: dest.lng },
      ],
      wrongBusDeviationPath: [
        { lat: origin.lat, lng: origin.lng },
        { lat: origin.lat + 0.014, lng: origin.lng - 0.015 },
      ],
      estimatedDurationMins:
        Number.isFinite(Number(estimatedDurationMins)) && Number(estimatedDurationMins) > 0
          ? Math.round(Number(estimatedDurationMins))
          : 30,
      dataSourceLabel: 'Authority Added Route',
      verificationStatus: 'verified_authority',
    };

    routesStore.unshift(newRoute);
    res.status(201).json({ route: newRoute, routes: routesStore });
  });

  // Server-side Gemini Route Recommendation Analysis (with Google Maps or Search Grounding)
  app.post('/api/ai/recommend', async (req, res) => {
    try {
      const {
        destinationStop,
        recommendations,
        savedRoutes,
        userLatLng,
        groundingMode,
        language,
      } = req.body ?? {};

      if (!destinationStop || !Array.isArray(recommendations) || recommendations.length === 0) {
        res.status(400).json({ error: 'Destination stop and candidate recommendations are required.' });
        return;
      }

      const ai = getGeminiClient();
      const model = 'gemini-4-hydrogen';

      const savedList = Array.isArray(savedRoutes)
        ? savedRoutes.map((r: BusRoute) => `${r.routeNumber} (${r.corridorEn})`).join('; ') || 'None yet'
        : 'None yet';

      const candidateSummary = recommendations
        .map(
          (rec: {
            route: BusRoute;
            score: number;
            reasons: string[];
            hasActiveDiversionReport: boolean;
            hasTempStopShift: boolean;
          }) =>
            `- Bus ${rec.route.routeNumber} (${rec.route.corridorEn}), ~${rec.route.estimatedDurationMins} min demo, score ${rec.score}/100, reasons: ${rec.reasons.join(', ')}`
        )
        .join('\n');

      const targetLang = resolveLanguageName(language);
      const prompt = `Analyze these bus route candidates to ${destinationStop.nameEn} (${destinationStop.nameTa}) in Chennai based on the commuter's saved routes (${savedList}).
Candidate routes:
${candidateSummary}

Provide a concise, practical 3-4 sentence recommendation in ${targetLang}: explain why the top-ranked bus corridor fits best given their saved history, note any stop/landmark context near ${
        destinationStop.nameEn
      }, and remind them to confirm the corridor board before boarding. Never invent live bus arrival times.`;

      const isMaps = groundingMode === 'maps';
      const config: Record<string, unknown> = {
        systemInstruction:
          'You are WAYLO, a helpful Indian public bus commute advisor. Be concise, practical, and honest about demonstration bus schedules vs real-world landmarks.',
        tools: isMaps ? [{ googleMaps: {} }] : [{ googleSearch: {} }],
      };

      if (isMaps) {
        const lat = Number(userLatLng?.lat) || destinationStop.lat || 13.0418;
        const lng = Number(userLatLng?.lng) || destinationStop.lng || 80.2341;
        config.toolConfig = {
          retrievalConfig: {
            latLng: { latitude: lat, longitude: lng },
          },
        };
      }

      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config,
      });

      const groundingLinks = extractGroundingLinks(
        response.candidates?.[0]?.groundingMetadata?.groundingChunks
      );

      res.json({
        analysis: response.text ?? 'Unable to generate recommendation explanation.',
        modelUsed: model,
        groundingLinks,
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Server-side Multi-Turn Gemini Chatbot (with optional Maps or Search Grounding)
  app.post('/api/ai/chat', async (req, res) => {
    try {
      const {
        history,
        message,
        modelTier,
        groundingMode,
        savedRoutesSummary,
        userLatLng,
        language,
      } = req.body ?? {};

      if (typeof message !== 'string' || !message.trim()) {
        res.status(400).json({ error: 'Message text is required.' });
        return;
      }

      const ai = getGeminiClient();
      const model =
        modelTier === 'fast' && groundingMode === 'none'
          ? 'gemini-3.1-flash-lite'
          : 'gemini-4-hydrogen';

      const targetLang = resolveLanguageName(language);
      const sysInstruction = `You are WAYLO, a warm, natural, reliable public bus travel companion for commuters in India (especially Chennai MTC corridors).
User's preferred language: ${targetLang}. Reply naturally in that language unless the user writes in another Indian language or mixes languages (like Tanglish or Hinglish), in which case match their language comfortably.
User's saved/historical routes context: ${savedRoutesSummary || 'None saved yet'}.
Available demonstration routes in app: ${buildHumanRouteCatalogSummary()}.
Rules:
1. Sound friendly, human, and conversational — easy to listen to aloud or read on a phone screen. Avoid cluttered markdown tables or symbols.
2. Help users choose the right bus corridor, avoid boarding the wrong bus going to the same destination via a different road, and understand stop alerts/diversions.
3. Never fabricate live bus GPS arrival times or official real-time schedules—state clearly when referring to the app's sample demonstration routes.
4. Keep answers crisp and actionable (2-4 short sentences unless more detail is asked).`;

      const formattedHistory = Array.isArray(history)
        ? history
            .filter(
              (m: { role?: string; text?: string }) =>
                (m.role === 'user' || m.role === 'assistant') && typeof m.text === 'string'
            )
            .slice(-14)
            .map((m: { role: string; text: string }) => ({
              role: m.role === 'assistant' ? 'model' : 'user',
              parts: [{ text: m.text }],
            }))
        : [];

      const chatConfig: Record<string, unknown> = {
        systemInstruction: sysInstruction,
      };

      if (groundingMode === 'search') {
        chatConfig.tools = [{ googleSearch: {} }];
      } else if (groundingMode === 'maps') {
        chatConfig.tools = [{ googleMaps: {} }];
        const lat = Number(userLatLng?.lat) || 13.0418;
        const lng = Number(userLatLng?.lng) || 80.2341;
        chatConfig.toolConfig = {
          retrievalConfig: {
            latLng: { latitude: lat, longitude: lng },
          },
        };
      }

      const chat = ai.chats.create({
        model,
        history: formattedHistory,
        config: chatConfig,
      });

      const response = await chat.sendMessage({ message: message.trim() });
      const groundingLinks = extractGroundingLinks(
        response.candidates?.[0]?.groundingMetadata?.groundingChunks
      );

      res.json({
        reply: response.text ?? '',
        modelUsed: model,
        groundingLinks,
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Server-side Neural TTS for Tamil, Hindi, Telugu, Kannada, Malayalam & English (gemini-3.8-flash-lite-tts)
  app.post('/api/ai/tts', async (req, res) => {
    try {
      const { text, language, urgent, voiceName } = req.body ?? {};
      if (typeof text !== 'string' || !text.trim()) {
        res.status(400).json({ error: 'Text is required for speech synthesis.' });
        return;
      }

      const cleanText = text.trim().slice(0, 600);
      const targetLang = resolveLanguageName(language);
      const resolvedVoice = resolveVoiceName(voiceName);
      const style = urgent
        ? `Clear, brisk, attentive transit stop arrival alert spoken naturally in ${targetLang} with crisp pronunciation of bus numbers and stop names.`
        : `Warm, natural, friendly Indian commuter voice assistant speaking clearly in ${targetLang} with conversational pacing and natural pronunciation of local bus stop names.`;

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: cleanText,
                speechMetadata: {
                  style,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: resolvedVoice },
            },
          },
        },
      });

      const base64Audio =
        response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

      if (!base64Audio) {
        res.status(502).json({ error: 'No audio data returned by TTS model.' });
        return;
      }

      res.json({
        audioBase64: base64Audio,
        mimeType: 'audio/wav',
        modelUsed: 'gemini-3.8-flash-lite-tts',
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const server = http.createServer(app);

  // WebSocket bridge for Gemini Live API (gemini-3.8-live) real-time voice conversations
  const wss = new WebSocketServer({ noServer: true });
  server.on('upgrade', (request, socket, head) => {
    const reqUrl = new URL(request.url ?? '/', `http://${request.headers.host ?? 'localhost'}`);
    if (reqUrl.pathname === '/live') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    }
  });

  wss.on('connection', async (clientWs: WebSocket, req) => {
    const reqUrl = new URL(req.url ?? '/', `http://${req.headers.host ?? 'localhost'}`);
    const langParam = reqUrl.searchParams.get('lang') ?? 'en';
    const voiceParam = resolveVoiceName(reqUrl.searchParams.get('voice'));
    const targetLanguageName = resolveLanguageName(langParam);
    const routeDirectory = buildHumanRouteCatalogSummary();
    let liveSession: Awaited<ReturnType<GoogleGenAI['live']['connect']>> | null = null;

    try {
      const ai = getGeminiClient();
      liveSession = await ai.live.connect({
        model: 'gemini-3.8-live',
        config: {
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: voiceParam },
            },
          },
          systemInstruction: `You are WAYLO, a warm, natural, human-sounding voice companion for Indian bus commuters.
Language behavior:
- Default preferred language: ${targetLanguageName}.
- Automatically understand and reply fluently in whichever Indian language the commuter speaks — Tamil (தமிழ்), Hindi (हिन्दी), Telugu (తెలుగు), Kannada (ಕನ್ನಡ), Malayalam (മലയാളം), Indian English, or natural mixed speech like Tanglish or Hinglish.
- Always use clear, everyday spoken phrasing that sounds like a helpful local friend, never robotic, scripted, or formal.

Spoken style rules:
- Speak naturally with warm conversational flow (1 to 3 concise sentences per turn so it is effortless to hear on a busy bus).
- Never speak markdown characters, asterisks, bullet numbers, or internal underscore IDs. Say bus numbers and stop names naturally.
- If the commuter interrupts you, acknowledge naturally and address their new question right away.
- Ask a brief, helpful follow-up if needed (such as which stop they are boarding from).

Sample demonstration routes in WAYLO:
${routeDirectory}

Safety honesty: Remind commuters that two buses heading to the same destination often travel along different roads, and never invent live official GPS arrival times.`,
        },
        callbacks: {
          onopen: () => {
            if (clientWs.readyState === clientWs.OPEN) {
              clientWs.send(JSON.stringify({ type: 'ready' }));
            }
          },
          onmessage: (message: LiveServerMessage) => {
            if (clientWs.readyState !== clientWs.OPEN) return;
            const content = message.serverContent;
            if (content?.inputTranscription?.text) {
              clientWs.send(
                JSON.stringify({ type: 'inputTranscript', text: content.inputTranscription.text })
              );
            }
            if (content?.outputTranscription?.text) {
              clientWs.send(
                JSON.stringify({ type: 'outputTranscript', text: content.outputTranscription.text })
              );
            }
            for (const part of content?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                clientWs.send(JSON.stringify({ type: 'audio', data: part.inlineData.data }));
              }
            }
            if (content?.interrupted) {
              clientWs.send(JSON.stringify({ type: 'interrupted' }));
            }
            if (content?.turnComplete) {
              clientWs.send(JSON.stringify({ type: 'turnComplete' }));
            }
          },
          onerror: (err) => {
            if (clientWs.readyState === clientWs.OPEN) {
              clientWs.send(
                JSON.stringify({
                  type: 'error',
                  message: err instanceof Error ? err.message : 'Live session error',
                })
              );
            }
          },
          onclose: () => {
            if (clientWs.readyState === clientWs.OPEN) {
              clientWs.send(JSON.stringify({ type: 'closed' }));
            }
          },
        },
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      if (clientWs.readyState === clientWs.OPEN) {
        clientWs.send(JSON.stringify({ type: 'error', message: formatted.message }));
        clientWs.close();
      }
      return;
    }

    clientWs.on('message', (raw) => {
      if (!liveSession) return;
      try {
        const msg = JSON.parse(raw.toString()) as { type?: string; audio?: string; text?: string };
        if (msg.type === 'audio' && typeof msg.audio === 'string') {
          liveSession.sendRealtimeInput({
            audio: { data: msg.audio, mimeType: 'audio/pcm;rate=16000' },
          });
        } else if (msg.type === 'text' && typeof msg.text === 'string') {
          liveSession.sendRealtimeInput({ text: msg.text });
        }
      } catch {
        // ignore malformed frames
      }
    });

    clientWs.on('close', () => {
      try {
        liveSession?.close();
      } catch {
        // ignore
      }
      liveSession = null;
    });
  });

  const PORT = Number(process.env.PORT) || 3000;
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`WAYLO server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();

import type {
  BusRoute,
  BusStop,
  GroundingLink,
  LatLng,
  RouteRecommendation,
  SupportedLanguage,
} from '../types/transit.ts';

export interface AiRecommendationResponse {
  analysis: string;
  modelUsed: string;
  groundingLinks: GroundingLink[];
}

export async function fetchAiRouteRecommendation(payload: {
  destinationStop: BusStop;
  recommendations: RouteRecommendation[];
  savedRoutes: BusRoute[];
  userLatLng: LatLng | null;
  groundingMode: 'maps' | 'search';
  language: SupportedLanguage;
}): Promise<AiRecommendationResponse> {
  const res = await fetch('/api/ai/recommend', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error ?? `Recommendation request failed (${res.status})`);
  }
  return data as AiRecommendationResponse;
}

export interface AiChatResponse {
  reply: string;
  modelUsed: string;
  groundingLinks: GroundingLink[];
}

export async function sendTransitChatMessage(payload: {
  history: { role: 'user' | 'assistant'; text: string }[];
  message: string;
  modelTier: 'general' | 'fast';
  groundingMode: 'none' | 'maps' | 'search';
  savedRoutesSummary: string;
  userLatLng: LatLng | null;
  language: SupportedLanguage;
}): Promise<AiChatResponse> {
  const res = await fetch('/api/ai/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error ?? `Chat request failed (${res.status})`);
  }
  return data as AiChatResponse;
}

export async function fetchMapsClientConfig(): Promise<{ apiKey: string }> {
  try {
    const res = await fetch('/api/maps-config', { cache: 'no-store' });
    if (!res.ok) return { apiKey: '' };
    return (await res.json()) as { apiKey: string };
  } catch {
    return { apiKey: '' };
  }
}

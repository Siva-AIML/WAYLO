import type {
  AppSettings,
  AuthorityAlert,
  BusRoute,
  BusStop,
  CrowdednessReport,
  DiversionReport,
  JourneyHistoryRecord,
  TemporaryStopOverride,
} from '../types/transit.ts';

const SETTINGS_KEY = 'ssg_settings_v1';
const SAVED_ROUTES_KEY = 'ssg_saved_routes_v1';
const JOURNEY_HISTORY_KEY = 'ssg_journey_history_v1';
const CACHED_CATALOG_KEY = 'ssg_cached_catalog_v1';
const PENDING_REPORTS_KEY = 'ssg_pending_reports_v1';
const PENDING_CROWDEDNESS_KEY = 'ssg_pending_crowdedness_v1';
const AUTHORITY_ALERTS_CACHE_KEY = 'ssg_authority_alerts_cache_v1';
const DISMISSED_ALERTS_KEY = 'ssg_dismissed_authority_alerts_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  language: 'en',
  voiceEnabled: true,
  voiceVolume: 0.9,
  vibrationEnabled: true,
  alertDistances: {
    earlyMeters: 1000,
    approachingMeters: 500,
    finalMeters: 200,
  },
  theme: 'dark',
  onboardingCompleted: false,
  batterySaver: false,
  wakeMeUpEnabled: true,
  nightModeSchedule: {
    enabled: false,
    lat: null,
    lng: null,
    lastSyncedAt: null,
  },
  accessibility: {
    highContrast: false,
    largeFont: false,
    screenReaderAssist: false,
  },
  farePerKmInr: 2.5,
  voiceName: 'Zephyr',
};

export interface CachedTransitCatalog {
  stops: BusStop[];
  routes: BusRoute[];
  tempOverrides: TemporaryStopOverride[];
  reports: DiversionReport[];
  crowdednessReports?: CrowdednessReport[];
  cachedAt: string;
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      alertDistances: {
        ...DEFAULT_SETTINGS.alertDistances,
        ...(parsed.alertDistances ?? {}),
      },
      nightModeSchedule: {
        ...DEFAULT_SETTINGS.nightModeSchedule,
        ...(parsed.nightModeSchedule ?? {}),
      },
      accessibility: {
        ...DEFAULT_SETTINGS.accessibility,
        ...(parsed.accessibility ?? {}),
      },
      farePerKmInr:
        typeof parsed.farePerKmInr === 'number' &&
        Number.isFinite(parsed.farePerKmInr) &&
        parsed.farePerKmInr >= 0.5 &&
        parsed.farePerKmInr <= 50
          ? parsed.farePerKmInr
          : DEFAULT_SETTINGS.farePerKmInr,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage quota errors
  }
}

export interface SavedOfflineRoute {
  route: BusRoute;
  stops: BusStop[];
  savedAt: string;
}

export function loadSavedRoutes(): SavedOfflineRoute[] {
  try {
    const raw = localStorage.getItem(SAVED_ROUTES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveRouteOffline(route: BusRoute, allStops: BusStop[]): SavedOfflineRoute[] {
  const existing = loadSavedRoutes().filter((item) => item.route.id !== route.id);
  const routeStops = route.stopIds
    .map((id) => allStops.find((s) => s.id === id))
    .filter((s): s is BusStop => Boolean(s));

  const next: SavedOfflineRoute[] = [
    {
      route,
      stops: routeStops,
      savedAt: new Date().toISOString(),
    },
    ...existing,
  ];
  try {
    localStorage.setItem(SAVED_ROUTES_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function removeSavedRoute(routeId: string): SavedOfflineRoute[] {
  const next = loadSavedRoutes().filter((item) => item.route.id !== routeId);
  try {
    localStorage.setItem(SAVED_ROUTES_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function loadJourneyHistory(): JourneyHistoryRecord[] {
  try {
    const raw = localStorage.getItem(JOURNEY_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function recordJourneyHistory(entry: Omit<JourneyHistoryRecord, 'id' | 'timestamp'>): JourneyHistoryRecord[] {
  const existing = loadJourneyHistory();
  const next: JourneyHistoryRecord[] = [
    {
      ...entry,
      id: `hist-${Date.now()}`,
      timestamp: new Date().toISOString(),
    },
    ...existing.slice(0, 49),
  ];
  try {
    localStorage.setItem(JOURNEY_HISTORY_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function saveCachedCatalog(catalog: CachedTransitCatalog): void {
  try {
    localStorage.setItem(CACHED_CATALOG_KEY, JSON.stringify(catalog));
  } catch {
    // ignore
  }
}

export function loadCachedCatalog(): CachedTransitCatalog | null {
  try {
    const raw = localStorage.getItem(CACHED_CATALOG_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as CachedTransitCatalog;
  } catch {
    return null;
  }
}

export function loadPendingReports(): DiversionReport[] {
  try {
    const raw = localStorage.getItem(PENDING_REPORTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function savePendingReports(reports: DiversionReport[]): void {
  try {
    localStorage.setItem(PENDING_REPORTS_KEY, JSON.stringify(reports));
  } catch {
    // ignore
  }
}

export function loadPendingCrowdednessReports(): CrowdednessReport[] {
  try {
    const raw = localStorage.getItem(PENDING_CROWDEDNESS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function savePendingCrowdednessReports(reports: CrowdednessReport[]): void {
  try {
    localStorage.setItem(PENDING_CROWDEDNESS_KEY, JSON.stringify(reports));
  } catch {
    // ignore
  }
}

export function loadCachedAuthorityAlerts(): AuthorityAlert[] {
  try {
    const raw = localStorage.getItem(AUTHORITY_ALERTS_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCachedAuthorityAlerts(alerts: AuthorityAlert[]): void {
  try {
    localStorage.setItem(AUTHORITY_ALERTS_CACHE_KEY, JSON.stringify(alerts));
  } catch {
    // ignore
  }
}

export function loadDismissedAuthorityAlertIds(): string[] {
  try {
    const raw = localStorage.getItem(DISMISSED_ALERTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export function saveDismissedAuthorityAlertIds(ids: string[]): void {
  try {
    localStorage.setItem(DISMISSED_ALERTS_KEY, JSON.stringify(ids.slice(-100)));
  } catch {
    // ignore
  }
}



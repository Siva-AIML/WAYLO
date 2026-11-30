import {
  DEMO_DATASET_NOTICE,
  DEMO_ROUTES,
  DEMO_STOPS,
  INITIAL_CROWDEDNESS_REPORTS,
  INITIAL_REPORTS,
  INITIAL_TEMP_STOP_OVERRIDES,
} from '../data/demoRoutes.ts';
import type {
  BusRoute,
  BusStop,
  CrowdednessLevel,
  CrowdednessReport,
  DiversionReport,
  TemporaryStopOverride,
} from '../types/transit.ts';
import {
  loadCachedCatalog,
  loadPendingCrowdednessReports,
  loadPendingReports,
  saveCachedCatalog,
  savePendingCrowdednessReports,
  savePendingReports,
} from './storageService.ts';

export interface TransitCatalogResponse {
  notice: string;
  stops: BusStop[];
  routes: BusRoute[];
  tempOverrides: TemporaryStopOverride[];
  reports: DiversionReport[];
  crowdednessReports: CrowdednessReport[];
  isFromCache: boolean;
  cachedAt?: string;
}

export async function fetchTransitCatalog(forceOffline: boolean): Promise<TransitCatalogResponse> {
  if (!forceOffline && typeof navigator !== 'undefined' && navigator.onLine) {
    try {
      const response = await fetch('/api/routes', { cache: 'no-store' });
      if (response.ok) {
        const data = await response.json();
        const cachedAt = new Date().toISOString();
        const serverCrowdedness: CrowdednessReport[] = Array.isArray(data.crowdednessReports)
          ? data.crowdednessReports
          : [];
        const pendingCrowdedness = loadPendingCrowdednessReports();
        saveCachedCatalog({
          stops: data.stops,
          routes: data.routes,
          tempOverrides: data.tempOverrides,
          reports: data.reports,
          crowdednessReports: serverCrowdedness,
          cachedAt,
        });
        return {
          notice: data.notice ?? DEMO_DATASET_NOTICE,
          stops: data.stops,
          routes: data.routes,
          tempOverrides: data.tempOverrides,
          reports: data.reports,
          crowdednessReports: [...pendingCrowdedness, ...serverCrowdedness],
          isFromCache: false,
          cachedAt,
        };
      }
    } catch {
      // fall through to local cache
    }
  }

  const cached = loadCachedCatalog();
  if (cached) {
    const pending = loadPendingReports();
    const pendingCrowdedness = loadPendingCrowdednessReports();
    return {
      notice: DEMO_DATASET_NOTICE,
      stops: cached.stops,
      routes: cached.routes,
      tempOverrides: cached.tempOverrides,
      reports: [...pending, ...cached.reports],
      crowdednessReports: [
        ...pendingCrowdedness,
        ...(cached.crowdednessReports ?? []),
      ],
      isFromCache: true,
      cachedAt: cached.cachedAt,
    };
  }

  return {
    notice: DEMO_DATASET_NOTICE,
    stops: DEMO_STOPS,
    routes: DEMO_ROUTES,
    tempOverrides: INITIAL_TEMP_STOP_OVERRIDES,
    reports: [...loadPendingReports(), ...INITIAL_REPORTS],
    crowdednessReports: [
      ...loadPendingCrowdednessReports(),
      ...INITIAL_CROWDEDNESS_REPORTS,
    ],
    isFromCache: true,
  };
}

export async function submitRiderReport(
  payload: {
    routeId: string;
    routeNumber: string;
    reportType: 'route_diversion' | 'temp_stop_shift' | 'wrong_stop_info' | 'feedback';
    description: string;
    locationNote: string;
  },
  forceOffline: boolean
): Promise<{ report: DiversionReport; queuedOffline: boolean }> {
  if (!forceOffline && typeof navigator !== 'undefined' && navigator.onLine) {
    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = await res.json();
        return { report: data.report, queuedOffline: false };
      }
    } catch {
      // fall through to offline queue
    }
  }

  const offlineReport: DiversionReport = {
    id: `rep-offline-${Date.now()}`,
    ...payload,
    verificationStatus: 'unverified_rider_report',
    createdAt: new Date().toISOString(),
    synced: false,
  };
  const existing = loadPendingReports();
  savePendingReports([offlineReport, ...existing]);
  return { report: offlineReport, queuedOffline: true };
}

export async function syncPendingReports(): Promise<number> {
  const pending = loadPendingReports();
  if (pending.length === 0) return 0;

  let syncedCount = 0;
  const remaining: DiversionReport[] = [];

  for (const item of pending) {
    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          routeId: item.routeId,
          routeNumber: item.routeNumber,
          reportType: item.reportType,
          description: item.description,
          locationNote: item.locationNote,
        }),
      });
      if (res.ok) {
        syncedCount++;
      } else {
        remaining.push(item);
      }
    } catch {
      remaining.push(item);
    }
  }

  savePendingReports(remaining);
  return syncedCount;
}

export async function submitCrowdednessReport(
  payload: {
    routeId: string;
    routeNumber: string;
    level: CrowdednessLevel;
  },
  forceOffline: boolean
): Promise<{ report: CrowdednessReport; queuedOffline: boolean }> {
  if (!forceOffline && typeof navigator !== 'undefined' && navigator.onLine) {
    try {
      const res = await fetch('/api/crowdedness', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = await res.json();
        const cached = loadCachedCatalog();
        if (cached) {
          saveCachedCatalog({
            ...cached,
            crowdednessReports: [data.report, ...(cached.crowdednessReports ?? [])],
          });
        }
        return { report: data.report, queuedOffline: false };
      }
    } catch {
      // fall through to offline queue
    }
  }

  const offlineReport: CrowdednessReport = {
    id: `crowd-offline-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    ...payload,
    createdAt: new Date().toISOString(),
    synced: false,
  };
  const existing = loadPendingCrowdednessReports();
  savePendingCrowdednessReports([offlineReport, ...existing]);
  return { report: offlineReport, queuedOffline: true };
}

export async function syncPendingCrowdednessReports(): Promise<number> {
  const pending = loadPendingCrowdednessReports();
  if (pending.length === 0) return 0;

  let syncedCount = 0;
  const remaining: CrowdednessReport[] = [];

  for (const item of pending) {
    try {
      const res = await fetch('/api/crowdedness', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          routeId: item.routeId,
          routeNumber: item.routeNumber,
          level: item.level,
        }),
      });
      if (res.ok) {
        syncedCount++;
      } else {
        remaining.push(item);
      }
    } catch {
      remaining.push(item);
    }
  }

  savePendingCrowdednessReports(remaining);
  return syncedCount;
}

export async function publishAuthorityStopOverride(payload: {
  stopId: string;
  routeId?: string;
  tempLat: number;
  tempLng: number;
  walkingDistanceM: number;
  walkingDirectionsEn: string;
  walkingDirectionsTa: string;
  reasonEn: string;
  reasonTa: string;
  authorityName: string;
}): Promise<TemporaryStopOverride[]> {
  const res = await fetch('/api/admin/stop-updates', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Failed to publish authority update' }));
    throw new Error(err.error ?? 'Failed to publish authority update');
  }
  const data = await res.json();
  return data.tempOverrides;
}

export async function clearAuthorityStopOverride(stopId: string): Promise<TemporaryStopOverride[]> {
  const res = await fetch('/api/admin/stop-updates', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ deactivateStopId: stopId }),
  });
  if (!res.ok) {
    throw new Error('Failed to clear temporary stop update');
  }
  const data = await res.json();
  return data.tempOverrides;
}

export async function createAuthorityRoute(payload: {
  routeNumber: string;
  corridorEn: string;
  corridorTa: string;
  originStopId: string;
  destinationStopId: string;
  estimatedDurationMins: number;
}): Promise<BusRoute[]> {
  const res = await fetch('/api/admin/routes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Failed to add route' }));
    throw new Error(err.error ?? 'Failed to add route');
  }
  const data = await res.json();
  return data.routes;
}

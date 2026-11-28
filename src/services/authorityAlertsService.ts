import { INITIAL_AUTHORITY_ALERTS } from '../data/demoRoutes.ts';
import type {
  AuthorityAlert,
  AuthorityAlertCategory,
  AuthorityAlertSeverity,
} from '../types/transit.ts';
import {
  loadCachedAuthorityAlerts,
  saveCachedAuthorityAlerts,
} from './storageService.ts';

export interface AuthorityAlertsPollResult {
  alerts: AuthorityAlert[];
  polledAt: string;
  fromCache: boolean;
}

export async function fetchAuthorityAlerts(
  forceOffline: boolean
): Promise<AuthorityAlertsPollResult> {
  if (!forceOffline && typeof navigator !== 'undefined' && navigator.onLine) {
    try {
      const response = await fetch('/api/authority-alerts', { cache: 'no-store' });
      if (response.ok) {
        const data = await response.json();
        const alerts: AuthorityAlert[] = Array.isArray(data.alerts)
          ? data.alerts.filter((a: AuthorityAlert) => a && a.active)
          : [];
        saveCachedAuthorityAlerts(alerts);
        return {
          alerts,
          polledAt:
            typeof data.polledAt === 'string'
              ? data.polledAt
              : new Date().toISOString(),
          fromCache: false,
        };
      }
    } catch {
      // fall through to cached alerts
    }
  }

  const cached = loadCachedAuthorityAlerts();
  if (cached.length > 0) {
    return {
      alerts: cached.filter((a) => a.active),
      polledAt: new Date().toISOString(),
      fromCache: true,
    };
  }

  return {
    alerts: INITIAL_AUTHORITY_ALERTS.filter((a) => a.active),
    polledAt: new Date().toISOString(),
    fromCache: true,
  };
}

export async function publishAuthorityAlert(payload: {
  category: AuthorityAlertCategory;
  severity?: AuthorityAlertSeverity;
  titleEn: string;
  titleTa?: string;
  messageEn: string;
  messageTa?: string;
  affectedRoutes: string[];
  authorityName: string;
}): Promise<AuthorityAlert[]> {
  const res = await fetch('/api/admin/authority-alerts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Failed to publish authority alert' }));
    throw new Error(err.error ?? 'Failed to publish authority alert');
  }
  const data = await res.json();
  const alerts: AuthorityAlert[] = Array.isArray(data.alerts) ? data.alerts : [];
  saveCachedAuthorityAlerts(alerts);
  return alerts;
}

export async function clearAuthorityAlert(alertId: string): Promise<AuthorityAlert[]> {
  const res = await fetch('/api/admin/authority-alerts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ deactivateAlertId: alertId }),
  });
  if (!res.ok) {
    throw new Error('Failed to clear authority alert');
  }
  const data = await res.json();
  const alerts: AuthorityAlert[] = Array.isArray(data.alerts) ? data.alerts : [];
  saveCachedAuthorityAlerts(alerts);
  return alerts;
}

export interface AuthorityAlertsPollerOptions {
  intervalMs: number;
  forceOffline: boolean;
  onUpdate: (result: AuthorityAlertsPollResult) => void;
}

export interface AuthorityAlertsPoller {
  start: () => void;
  stop: () => void;
  pollNow: () => Promise<void>;
}

export function createAuthorityAlertsPoller(
  options: AuthorityAlertsPollerOptions
): AuthorityAlertsPoller {
  let timerId: number | null = null;
  let stopped = true;
  let inFlight = false;

  const executePoll = async () => {
    if (stopped || inFlight) return;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
      return;
    }
    inFlight = true;
    try {
      const result = await fetchAuthorityAlerts(options.forceOffline);
      if (!stopped) {
        options.onUpdate(result);
      }
    } finally {
      inFlight = false;
    }
  };

  const handleVisibilityChange = () => {
    if (!stopped && document.visibilityState === 'visible') {
      void executePoll();
    }
  };

  return {
    start: () => {
      if (!stopped) return;
      stopped = false;
      void executePoll();
      timerId = window.setInterval(() => {
        void executePoll();
      }, options.intervalMs);
      if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', handleVisibilityChange);
      }
    },
    stop: () => {
      stopped = true;
      if (timerId !== null) {
        window.clearInterval(timerId);
        timerId = null;
      }
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibilityChange);
      }
    },
    pollNow: async () => {
      await executePoll();
    },
  };
}

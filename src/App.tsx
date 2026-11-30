import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MotionConfig } from 'motion/react';
import {
  Bookmark,
  LocateFixed,
  MessageSquare,
  Search,
  Settings as SettingsIcon,
  WifiOff,
} from 'lucide-react';
import { AuthorityAlertBar } from './components/AuthorityAlertBar.tsx';
import { CommuterDashboard } from './components/CommuterDashboard.tsx';
import { DeviationWarningOverlay } from './components/DeviationWarningOverlay.tsx';
import { JourneyMap } from './components/JourneyMap.tsx';
import { JourneySummaryModal } from './components/JourneySummaryModal.tsx';
import { LiveTrackerView } from './components/LiveTrackerView.tsx';
import { OnboardingSplash } from './components/OnboardingSplash.tsx';
import { QuickAccessibilityFab } from './components/QuickAccessibilityFab.tsx';
import { ReportsAndAdminView } from './components/ReportsAndAdminView.tsx';
import { RouteRecommendationPanel } from './components/RouteRecommendationPanel.tsx';
import { RouteSelectionSheet } from './components/RouteSelectionSheet.tsx';
import { SavedRoutesView } from './components/SavedRoutesView.tsx';
import { SettingsView } from './components/SettingsView.tsx';
import { StopAlertOverlay } from './components/StopAlertOverlay.tsx';
import { TransitAssistantView } from './components/TransitAssistantView.tsx';
import { VoiceSearchHome } from './components/VoiceSearchHome.tsx';
import { WayloLogo } from './components/WayloLogo.tsx';
import { DEMO_ROUTES, DEMO_STOPS } from './data/demoRoutes.ts';
import { useOnlineStatus } from './hooks/useOnlineStatus.ts';
import { TRANSLATIONS } from './i18n/translations.ts';
import { fetchMapsClientConfig } from './services/aiApi.ts';
import {
  cancelSpokenGuidance,
  playAlertChime,
  setPreferredVoiceName,
  speakGuidance,
  triggerHapticAlert,
  unlockSpeechAudio,
} from './services/speechService.ts';
import {
  clearAuthorityAlert,
  createAuthorityAlertsPoller,
  publishAuthorityAlert,
} from './services/authorityAlertsService.ts';
import {
  wakeUpAlarmEngine,
  type WakeUpAlarmStatus,
} from './services/wakeUpAlarmService.ts';
import {
  loadCachedAuthorityAlerts,
  loadDismissedAuthorityAlertIds,
  loadJourneyHistory,
  loadSavedRoutes,
  loadSettings,
  recordJourneyHistory,
  removeSavedRoute,
  saveDismissedAuthorityAlertIds,
  saveRouteOffline,
  saveSettings,
  type SavedOfflineRoute,
} from './services/storageService.ts';
import {
  clearAuthorityStopOverride,
  createAuthorityRoute,
  fetchTransitCatalog,
  publishAuthorityStopOverride,
  submitCrowdednessReport,
  submitRiderReport,
  syncPendingCrowdednessReports,
  syncPendingReports,
} from './services/transitApi.ts';
import {
  clearRecentDestinationSearches,
  loadRecentDestinationSearches,
  removeRecentDestinationSearch,
  saveRecentDestinationSearch,
} from './services/offlineSearchDb.ts';
import type {
  AccessibilitySettings,
  ActiveAlertStage,
  AppSettings,
  AuthorityAlert,
  BusRoute,
  BusStop,
  CachedDestinationSearch,
  CrowdednessLevel,
  CrowdednessReport,
  DiversionReport,
  GpsHealthState,
  GpsReading,
  GpsSourceMode,
  JourneyHistoryRecord,
  JourneySession,
  JourneySummary,
  LatLng,
  TemporaryStopOverride,
} from './types/transit.ts';
import { aggregateCrowdednessByRoute } from './utils/crowdedness.ts';
import { calculateStopToStopDistanceKm } from './utils/fare.ts';
import {
  distanceToPolylineMeters,
  estimateLiveDelay,
  findMatchingStops,
  findRoutesForDestination,
  haversineMeters,
} from './utils/geo.ts';
import {
  analyzeRouteRecommendations,
  getPersonalizedDestinationSuggestions,
} from './utils/recommendations.ts';
import { getSolarTimes } from './utils/solar.ts';

type AppTab = 'home' | 'track' | 'guide' | 'saved' | 'settings';

function interpolateAlongPath(path: LatLng[], progress: number): LatLng {
  if (path.length === 0) return { lat: 13.0418, lng: 80.2341 };
  if (path.length === 1 || progress <= 0) return path[0];
  if (progress >= 1) return path[path.length - 1];

  const segments: number[] = [];
  let total = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const d = haversineMeters(path[i], path[i + 1]);
    segments.push(d);
    total += d;
  }
  if (total === 0) return path[0];

  const targetDist = progress * total;
  let covered = 0;
  for (let i = 0; i < segments.length; i++) {
    const segLen = segments[i];
    if (covered + segLen >= targetDist) {
      const localT = segLen > 0 ? (targetDist - covered) / segLen : 0;
      return {
        lat: path[i].lat + (path[i + 1].lat - path[i].lat) * localT,
        lng: path[i].lng + (path[i + 1].lng - path[i].lng) * localT,
      };
    }
    covered += segLen;
  }
  return path[path.length - 1];
}

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [guideSubTab, setGuideSubTab] = useState<'ai' | 'reports'>('ai');

  // Google Maps Platform key & Case A Demo Quota monitoring
  const [mapsApiKey, setMapsApiKey] = useState<string>(
    () => (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) ?? ''
  );
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);

  // Transit catalog & historical state
  const [stops, setStops] = useState<BusStop[]>(DEMO_STOPS);
  const [routes, setRoutes] = useState<BusRoute[]>(DEMO_ROUTES);
  const [tempOverrides, setTempOverrides] = useState<TemporaryStopOverride[]>([]);
  const [reports, setReports] = useState<DiversionReport[]>([]);
  const [crowdednessReports, setCrowdednessReports] = useState<CrowdednessReport[]>([]);
  const [authorityAlerts, setAuthorityAlerts] = useState<AuthorityAlert[]>(() =>
    loadCachedAuthorityAlerts()
  );
  const [dismissedAlertIds, setDismissedAlertIds] = useState<string[]>(() =>
    loadDismissedAuthorityAlertIds()
  );
  const [savedRoutes, setSavedRoutes] = useState<SavedOfflineRoute[]>(() =>
    loadSavedRoutes()
  );
  const [journeyHistory, setJourneyHistory] = useState<JourneyHistoryRecord[]>(() =>
    loadJourneyHistory()
  );

  // Connectivity & loading
  const [simulatedOffline, setSimulatedOffline] = useState(false);
  const { isOnline } = useOnlineStatus(simulatedOffline);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  // Search & route selection
  const [query, setQuery] = useState('');
  const [selectedStop, setSelectedStop] = useState<BusStop | null>(null);
  const [matchedStops, setMatchedStops] = useState<BusStop[]>([]);
  const [spokenFeedback, setSpokenFeedback] = useState('');
  const [recentSearches, setRecentSearches] = useState<CachedDestinationSearch[]>([]);

  // Active journey & GPS tracking
  const [session, setSession] = useState<JourneySession | null>(null);
  const [gpsSourceMode, setGpsSourceMode] = useState<GpsSourceMode>('sim_normal');
  const [gpsHealth, setGpsHealth] = useState<GpsHealthState>('idle');
  const [currentGps, setCurrentGps] = useState<GpsReading | null>(null);
  const [gpsHistory, setGpsHistory] = useState<GpsReading[]>([]);
  const simProgressRef = useRef(0.15);

  // Wrong-bus detection state
  const [offRouteMeters, setOffRouteMeters] = useState(0);
  const [consecutiveOffRoute, setConsecutiveOffRoute] = useState(0);
  const [showDeviationModal, setShowDeviationModal] = useState(false);
  const deviationDismissedRef = useRef(false);

  // Stop alert state, Wake Me Up alarm & repeat timer
  const [activeAlertStage, setActiveAlertStage] = useState<ActiveAlertStage>('none');
  const [repeatSecondsLeft, setRepeatSecondsLeft] = useState<number | null>(null);
  const lastAnnouncedStageRef = useRef<ActiveAlertStage>('none');
  const [alarmStatus, setAlarmStatus] = useState<WakeUpAlarmStatus>(() =>
    wakeUpAlarmEngine.getStatus()
  );

  useEffect(() => {
    return wakeUpAlarmEngine.subscribe((status) => {
      setAlarmStatus(status);
    });
  }, []);

  // Post-journey summary & cumulative ride telemetry
  const [completedSummary, setCompletedSummary] = useState<JourneySummary | null>(null);
  const journeyMetricsRef = useRef({
    distanceMeters: 0,
    lastPoint: null as GpsReading | null,
    deviationCount: 0,
    inDeviationEpisode: false,
    maxOffRouteMeters: 0,
    delayEventsCount: 0,
    inDelayEpisode: false,
    maxEstimatedDelayMins: 0,
    totalSamples: 0,
  });

  const [srAnnouncement, setSrAnnouncement] = useState('');
  const prevTabRef = useRef<AppTab>(activeTab);

  const t = TRANSLATIONS[settings.language];

  // Listen for Google Maps Platform quota events
  useEffect(() => {
    const onQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  // Fetch Maps config if VITE_GOOGLE_MAPS_API_KEY was injected server-side
  useEffect(() => {
    if (!mapsApiKey && isOnline) {
      fetchMapsClientConfig().then((cfg) => {
        if (cfg.apiKey) setMapsApiKey(cfg.apiKey);
      });
    }
  }, [mapsApiKey, isOnline]);

  // Sync Tailwind dark, battery-saver, and accessibility classes on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    if (settings.batterySaver) {
      root.classList.add('battery-saver');
    } else {
      root.classList.remove('battery-saver');
    }
    if (settings.accessibility.highContrast) {
      root.classList.add('high-contrast');
    } else {
      root.classList.remove('high-contrast');
    }
    if (settings.accessibility.largeFont) {
      root.classList.add('large-font');
    } else {
      root.classList.remove('large-font');
    }
    if (settings.accessibility.screenReaderAssist) {
      root.classList.add('sr-assist');
    } else {
      root.classList.remove('sr-assist');
    }
    setPreferredVoiceName(settings.voiceName);
    saveSettings(settings);
  }, [settings]);

  // Announce navigation tab changes when Screen Reader Assist is enabled
  useEffect(() => {
    if (prevTabRef.current === activeTab) return;
    prevTabRef.current = activeTab;
    if (!settings.accessibility.screenReaderAssist) return;

    const tabNames: Record<AppTab, string> = {
      home: t.navHome,
      track: t.navTrack,
      guide: settings.language === 'ta' ? 'உதவி மற்றும் தகவல்கள்' : 'Guide & Updates',
      saved: t.navSaved,
      settings: t.navSettings,
    };
    const msg =
      settings.language === 'ta'
        ? `${tabNames[activeTab]} திரைக்கு மாற்றப்பட்டது.`
        : `Navigated to ${tabNames[activeTab]} screen.`;
    setSrAnnouncement(msg);
    if (!session?.voiceMutedForSession) {
      speakGuidance(msg, settings.language, {
        enabled: true,
        volume: settings.voiceVolume,
      });
    }
  }, [
    activeTab,
    settings.accessibility.screenReaderAssist,
    settings.language,
    settings.voiceVolume,
    session?.voiceMutedForSession,
    t.navHome,
    t.navSaved,
    t.navSettings,
    t.navTrack,
  ]);

  const handleToggleAccessibility = useCallback(
    (key: keyof AccessibilitySettings) => {
      setSettings((prev) => {
        const nextVal = !prev.accessibility[key];
        const nextAcc = {
          ...prev.accessibility,
          [key]: nextVal,
        };
        const labels: Record<keyof AccessibilitySettings, string> = {
          highContrast: TRANSLATIONS[prev.language].highContrastLabel,
          largeFont: TRANSLATIONS[prev.language].increaseFontLabel,
          screenReaderAssist: TRANSLATIONS[prev.language].screenReaderAssistLabel,
        };
        const statusMsg =
          prev.language === 'ta'
            ? `${labels[key]} ${nextVal ? 'இயக்கப்பட்டது' : 'நிறுத்தப்பட்டது'}`
            : `${labels[key]} ${nextVal ? 'enabled' : 'disabled'}`;
        setSrAnnouncement(statusMsg);
        if (nextAcc.screenReaderAssist || (key === 'screenReaderAssist' && nextVal)) {
          speakGuidance(statusMsg, prev.language, {
            enabled: true,
            volume: prev.voiceVolume,
          });
        }
        return {
          ...prev,
          accessibility: nextAcc,
        };
      });
    },
    []
  );

  // Automatic Night Mode scheduler based on local sunrise & sunset
  useEffect(() => {
    const { enabled, lat, lng } = settings.nightModeSchedule;
    if (!enabled || lat === null || lng === null) return;

    const applySolarTheme = () => {
      const { isNight } = getSolarTimes(new Date(), lat, lng);
      const desiredTheme = isNight ? 'dark' : 'light';
      setSettings((prev) => {
        if (!prev.nightModeSchedule.enabled || prev.theme === desiredTheme) {
          return prev;
        }
        return { ...prev, theme: desiredTheme };
      });
    };

    applySolarTheme();
    const timer = window.setInterval(applySolarTheme, 60000);
    return () => window.clearInterval(timer);
  }, [
    settings.nightModeSchedule.enabled,
    settings.nightModeSchedule.lat,
    settings.nightModeSchedule.lng,
  ]);

  const refreshCatalog = useCallback(async () => {
    setLoadingCatalog(true);
    try {
      if (isOnline) {
        await Promise.all([syncPendingReports(), syncPendingCrowdednessReports()]);
      }
      const catalog = await fetchTransitCatalog(!isOnline);
      setStops(catalog.stops);
      setRoutes(catalog.routes);
      setTempOverrides(catalog.tempOverrides);
      setReports(catalog.reports);
      setCrowdednessReports(catalog.crowdednessReports);
    } finally {
      setLoadingCatalog(false);
    }
  }, [isOnline]);

  useEffect(() => {
    refreshCatalog();
  }, [refreshCatalog]);

  // Poll official transport authority alerts (respects Battery Saver & tab visibility)
  useEffect(() => {
    const poller = createAuthorityAlertsPoller({
      intervalMs: settings.batterySaver ? 90000 : 30000,
      forceOffline: !isOnline,
      onUpdate: (result) => {
        setAuthorityAlerts(result.alerts);
      },
    });
    poller.start();
    return () => poller.stop();
  }, [isOnline, settings.batterySaver]);

  const handleDismissAuthorityAlert = useCallback((alertId: string) => {
    setDismissedAlertIds((prev) => {
      if (prev.includes(alertId)) return prev;
      const next = [...prev, alertId];
      saveDismissedAuthorityAlertIds(next);
      return next;
    });
  }, []);

  const visibleAuthorityAlerts = useMemo(
    () => authorityAlerts.filter((a) => a.active && !dismissedAlertIds.includes(a.id)),
    [authorityAlerts, dismissedAlertIds]
  );

  // Hydrate recent destination searches cached in IndexedDB
  useEffect(() => {
    let active = true;
    loadRecentDestinationSearches().then((items) => {
      if (active) setRecentSearches(items);
    });
    return () => {
      active = false;
    };
  }, []);

  const activeTempOverride = useMemo(() => {
    const targetStopId = session?.destinationStop.id ?? selectedStop?.id;
    if (!targetStopId) return null;
    return (
      tempOverrides.find(
        (ov) =>
          ov.active &&
          ov.stopId === targetStopId &&
          (!ov.routeId || !session || ov.routeId === session.route.id)
      ) ?? null
    );
  }, [tempOverrides, session, selectedStop]);

  const persistSearchToCache = useCallback(
    (
      searchQuery: string,
      targetStop: BusStop | null,
      matched: BusStop[],
      source: 'voice' | 'text' | 'quick_pick'
    ) => {
      const candidateStopIds = targetStop
        ? [targetStop.id]
        : matched.map((m) => m.id);

      const seenRouteIds = new Set<string>();
      const cachedRoutes: BusRoute[] = [];
      for (const sid of candidateStopIds) {
        for (const r of findRoutesForDestination(sid, routes)) {
          if (!seenRouteIds.has(r.id)) {
            seenRouteIds.add(r.id);
            cachedRoutes.push(r);
          }
        }
      }

      const stopIdsNeeded = new Set<string>(candidateStopIds);
      for (const r of cachedRoutes) {
        for (const sid of r.stopIds) stopIdsNeeded.add(sid);
      }

      const routeStops = Array.from(stopIdsNeeded)
        .map((id) => stops.find((s) => s.id === id))
        .filter((s): s is BusStop => Boolean(s));

      const relevantOverrides = tempOverrides.filter(
        (ov) => ov.active && candidateStopIds.includes(ov.stopId)
      );

      saveRecentDestinationSearch({
        query: searchQuery.trim() || (targetStop ? targetStop.nameEn : ''),
        destinationStop: targetStop,
        matchedStops: matched,
        matchingRoutes: cachedRoutes,
        routeStops,
        tempOverrides: relevantOverrides,
        source,
      }).then((updated) => {
        setRecentSearches(updated);
      });
    },
    [routes, stops, tempOverrides]
  );

  const handleSelectRecentSearch = useCallback(
    (entry: CachedDestinationSearch) => {
      // Ensure cached stops, routes, and overrides are merged into state even when fully offline
      const incomingStops = [
        ...entry.routeStops,
        ...entry.matchedStops,
        ...(entry.destinationStop ? [entry.destinationStop] : []),
      ];
      if (incomingStops.length > 0) {
        setStops((prev) => {
          const knownIds = new Set(prev.map((s) => s.id));
          const additions = incomingStops.filter((s) => !knownIds.has(s.id));
          return additions.length > 0 ? [...prev, ...additions] : prev;
        });
      }
      if (entry.matchingRoutes.length > 0) {
        setRoutes((prev) => {
          const knownIds = new Set(prev.map((r) => r.id));
          const additions = entry.matchingRoutes.filter((r) => !knownIds.has(r.id));
          return additions.length > 0 ? [...prev, ...additions] : prev;
        });
      }
      if (entry.tempOverrides.length > 0) {
        setTempOverrides((prev) => {
          const knownIds = new Set(prev.map((ov) => ov.id));
          const additions = entry.tempOverrides.filter((ov) => !knownIds.has(ov.id));
          return additions.length > 0 ? [...prev, ...additions] : prev;
        });
      }

      if (entry.destinationStop) {
        const stop = entry.destinationStop;
        setSelectedStop(stop);
        setMatchedStops([stop]);
        setQuery(settings.language === 'ta' ? stop.nameTa : stop.nameEn);
        const routeCount = Math.max(
          entry.matchingRoutes.length,
          findRoutesForDestination(stop.id, routes).length
        );
        const msg =
          settings.language === 'ta'
            ? `${stop.nameTa} ஆஃப்லைன் சேமிப்பிலிருந்து தேர்வு செய்யப்பட்டது. ${routeCount} வழிகள் உள்ளன.`
            : `Loaded ${stop.nameEn} from offline cache. ${routeCount} route option${
                routeCount === 1 ? '' : 's'
              } ready.`;
        setSpokenFeedback(msg);
        speakGuidance(msg, settings.language, {
          enabled: settings.voiceEnabled,
          volume: settings.voiceVolume,
        });
      } else {
        setSelectedStop(null);
        setMatchedStops(entry.matchedStops);
        setQuery(entry.query);
        const msg =
          settings.language === 'ta'
            ? `${entry.matchedStops.length} நிறுத்தங்கள் ஆஃப்லைன் சேமிப்பிலிருந்து ஏற்றப்பட்டன.`
            : `Loaded ${entry.matchedStops.length} cached stops for "${entry.query}".`;
        setSpokenFeedback(msg);
        speakGuidance(msg, settings.language, {
          enabled: settings.voiceEnabled,
          volume: settings.voiceVolume,
        });
      }

      saveRecentDestinationSearch({
        query: entry.query,
        destinationStop: entry.destinationStop,
        matchedStops: entry.matchedStops,
        matchingRoutes: entry.matchingRoutes,
        routeStops: entry.routeStops,
        tempOverrides: entry.tempOverrides,
        source: entry.source,
      }).then((updated) => setRecentSearches(updated));
    },
    [routes, settings.language, settings.voiceEnabled, settings.voiceVolume]
  );

  const handleRemoveRecentSearch = useCallback((id: string) => {
    removeRecentDestinationSearch(id).then((updated) => setRecentSearches(updated));
  }, []);

  const handleClearRecentSearches = useCallback(() => {
    clearRecentDestinationSearches().then((updated) => setRecentSearches(updated));
  }, []);

  const handleSearchSubmit = (rawText: string, source: 'voice' | 'text' = 'text') => {
    const matches = findMatchingStops(rawText, stops);
    if (matches.length === 0) {
      const normalized = rawText.trim().toLowerCase();
      const cachedHit = normalized
        ? recentSearches.find((entry) => {
            if (entry.query.toLowerCase().includes(normalized)) return true;
            if (entry.destinationStop) {
              return (
                entry.destinationStop.nameEn.toLowerCase().includes(normalized) ||
                entry.destinationStop.nameTa.toLowerCase().includes(normalized) ||
                entry.destinationStop.aliases.some((a) =>
                  a.toLowerCase().includes(normalized)
                )
              );
            }
            return false;
          })
        : undefined;

      if (cachedHit) {
        handleSelectRecentSearch(cachedHit);
        return;
      }
    }

    setMatchedStops(matches);
    if (matches.length === 1) {
      const stop = matches[0];
      setSelectedStop(stop);
      persistSearchToCache(rawText, stop, matches, source);
      const matchingRoutes = findRoutesForDestination(stop.id, routes);
      const msg =
        settings.language === 'ta'
          ? `${stop.nameTa} செல்ல ${matchingRoutes.length} பேருந்து வழிகள் உள்ளன. சரியான பேருந்தை உறுதிப்படுத்தவும்.`
          : `Found ${matchingRoutes.length} bus route${matchingRoutes.length === 1 ? '' : 's'} to ${stop.nameEn}. Please confirm the exact bus.`;
      setSpokenFeedback(msg);
      speakGuidance(msg, settings.language, {
        enabled: settings.voiceEnabled,
        volume: settings.voiceVolume,
      });
    } else if (matches.length > 1) {
      setSelectedStop(null);
      persistSearchToCache(rawText, null, matches, source);
      const msg =
        settings.language === 'ta'
          ? `${matches.length} நிறுத்தங்கள் பொருந்துகின்றன. பட்டியலிலிருந்து தேர்ந்தெடுக்கவும்.`
          : `Multiple stops match "${rawText}". Please tap the exact stop.`;
      setSpokenFeedback(msg);
      speakGuidance(msg, settings.language, {
        enabled: settings.voiceEnabled,
        volume: settings.voiceVolume,
      });
    } else {
      setSelectedStop(null);
      setSpokenFeedback(t.noRoutesFound);
      speakGuidance(t.noRoutesFound, settings.language, {
        enabled: settings.voiceEnabled,
        volume: settings.voiceVolume,
      });
    }
  };

  const handleSelectQuickStop = (stop: BusStop) => {
    setSelectedStop(stop);
    setMatchedStops([stop]);
    const displayLabel = settings.language === 'ta' ? stop.nameTa : stop.nameEn;
    setQuery(displayLabel);
    persistSearchToCache(displayLabel, stop, [stop], 'quick_pick');
    const matchingRoutes = findRoutesForDestination(stop.id, routes);
    const msg =
      settings.language === 'ta'
        ? `${stop.nameTa} தேர்வு செய்யப்பட்டது. ${matchingRoutes.length} வழிகள் உள்ளன.`
        : `Selected ${stop.nameEn}. ${matchingRoutes.length} route option${matchingRoutes.length === 1 ? '' : 's'} available.`;
    setSpokenFeedback(msg);
    speakGuidance(msg, settings.language, {
      enabled: settings.voiceEnabled,
      volume: settings.voiceVolume,
    });
  };

  const matchingRoutes = useMemo(() => {
    if (!selectedStop) return [];
    return findRoutesForDestination(selectedStop.id, routes);
  }, [selectedStop, routes]);

  // Route Recommendation Engine Output
  const recommendations = useMemo(() => {
    if (!selectedStop) return [];
    return analyzeRouteRecommendations({
      destinationStop: selectedStop,
      candidateRoutes: matchingRoutes,
      allStops: stops,
      savedRoutes,
      journeyHistory,
      tempOverrides,
      reports,
      language: settings.language,
    });
  }, [
    selectedStop,
    matchingRoutes,
    stops,
    savedRoutes,
    journeyHistory,
    tempOverrides,
    reports,
    settings.language,
  ]);

  const personalizedShortcuts = useMemo(
    () =>
      getPersonalizedDestinationSuggestions({
        allStops: stops,
        savedRoutes,
        journeyHistory,
      }),
    [stops, savedRoutes, journeyHistory]
  );

  const crowdednessByRoute = useMemo(
    () => aggregateCrowdednessByRoute(crowdednessReports),
    [crowdednessReports]
  );

  const handleSubmitCrowdedness = useCallback(
    async (route: BusRoute, level: CrowdednessLevel) => {
      const res = await submitCrowdednessReport(
        {
          routeId: route.id,
          routeNumber: route.routeNumber,
          level,
        },
        !isOnline
      );
      setCrowdednessReports((prev) => [res.report, ...prev]);
    },
    [isOnline]
  );

  const handleStartTracking = (route: BusRoute, boardingStop: BusStop, destOverride?: BusStop) => {
    const destinationStop = destOverride ?? selectedStop;
    if (!destinationStop) return;

    simProgressRef.current = 0.08;
    lastAnnouncedStageRef.current = 'none';
    deviationDismissedRef.current = false;
    setConsecutiveOffRoute(0);
    setOffRouteMeters(0);
    setShowDeviationModal(false);
    setActiveAlertStage('none');
    setRepeatSecondsLeft(null);
    wakeUpAlarmEngine.stop();
    if (settings.wakeMeUpEnabled) {
      wakeUpAlarmEngine.unlock();
    }

    const updatedHist = recordJourneyHistory({
      routeId: route.id,
      routeNumber: route.routeNumber,
      boardingStopId: boardingStop.id,
      destinationStopId: destinationStop.id,
      completed: false,
    });
    setJourneyHistory(updatedHist);

    setSession({
      route,
      boardingStop,
      destinationStop,
      confirmedAt: Date.now(),
      acknowledgedStages: [],
      gotDownConfirmed: false,
      voiceMutedForSession: false,
    });

    const initialReading: GpsReading = {
      lat: boardingStop.lat,
      lng: boardingStop.lng,
      accuracyM: 18,
      speedMps: 7.5,
      heading: 0,
      timestamp: Date.now(),
    };
    journeyMetricsRef.current = {
      distanceMeters: 0,
      lastPoint: initialReading,
      deviationCount: 0,
      inDeviationEpisode: false,
      maxOffRouteMeters: 0,
      delayEventsCount: 0,
      inDelayEpisode: false,
      maxEstimatedDelayMins: 0,
      totalSamples: 1,
    };
    setCompletedSummary(null);
    setCurrentGps(initialReading);
    setGpsHistory([initialReading]);
    setGpsHealth('active');
    setActiveTab('track');

    const destLabel =
      settings.language === 'ta' ? destinationStop.nameTa : destinationStop.nameEn;
    const msg = t.voiceConfirmRoute(route.routeNumber, destLabel);
    setSpokenFeedback(msg);
    speakGuidance(msg, settings.language, {
      enabled: settings.voiceEnabled,
      volume: settings.voiceVolume,
    });
  };

  // GPS Watcher / Simulator Effect (supports Battery Saver polling reduction)
  useEffect(() => {
    if (!session || session.gotDownConfirmed) return;

    if (gpsSourceMode === 'sim_gps_loss') {
      setGpsHealth('signal_lost');
      return;
    }

    if (gpsSourceMode === 'live_gps') {
      if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
        setGpsHealth('unsupported');
        return;
      }

      if (settings.batterySaver) {
        let cancelled = false;
        let pollTimer: number | null = null;
        const approachRadiusM = Math.max(1500, settings.alertDistances.earlyMeters * 1.5);

        const scheduleNext = (delayMs: number, nearStop: boolean) => {
          if (cancelled) return;
          pollTimer = window.setTimeout(() => pollOnce(nearStop), delayMs);
        };

        const pollOnce = (highAccuracy: boolean) => {
          if (cancelled) return;
          setGpsHealth((prev) => (prev === 'idle' ? 'requesting' : prev));
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              if (cancelled) return;
              setGpsHealth('active');
              const reading: GpsReading = {
                lat: pos.coords.latitude,
                lng: pos.coords.longitude,
                accuracyM: pos.coords.accuracy ?? 25,
                speedMps: pos.coords.speed,
                heading: pos.coords.heading,
                timestamp: pos.timestamp,
              };
              setCurrentGps(reading);
              setGpsHistory((prev) => [...prev.slice(-11), reading]);

              const targetPt = activeTempOverride
                ? { lat: activeTempOverride.tempLat, lng: activeTempOverride.tempLng }
                : session.destinationStop;
              const dist = haversineMeters(reading, targetPt);
              const nearStop = dist <= approachRadiusM;
              scheduleNext(nearStop ? 5000 : 15000, nearStop);
            },
            (err) => {
              if (cancelled) return;
              if (err.code === err.PERMISSION_DENIED) {
                setGpsHealth('permission_denied');
                return;
              }
              setGpsHealth('signal_lost');
              scheduleNext(15000, false);
            },
            {
              enableHighAccuracy: highAccuracy,
              maximumAge: highAccuracy ? 3000 : 12000,
              timeout: 10000,
            }
          );
        };

        pollOnce(false);
        return () => {
          cancelled = true;
          if (pollTimer !== null) {
            window.clearTimeout(pollTimer);
          }
        };
      }

      setGpsHealth('requesting');
      const watchId = navigator.geolocation.watchPosition(
        (pos) => {
          setGpsHealth('active');
          const reading: GpsReading = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracyM: pos.coords.accuracy ?? 25,
            speedMps: pos.coords.speed,
            heading: pos.coords.heading,
            timestamp: pos.timestamp,
          };
          setCurrentGps(reading);
          setGpsHistory((prev) => [...prev.slice(-11), reading]);
        },
        (err) => {
          if (err.code === err.PERMISSION_DENIED) {
            setGpsHealth('permission_denied');
          } else {
            setGpsHealth('signal_lost');
          }
        },
        {
          enableHighAccuracy: true,
          maximumAge: 3000,
          timeout: 10000,
        }
      );
      return () => navigator.geolocation.clearWatch(watchId);
    }

    setGpsHealth('active');
    const simIntervalMs = settings.batterySaver ? 4500 : 1200;
    const isSlowTraffic = gpsSourceMode === 'sim_slow_traffic';
    const simProgressStep = isSlowTraffic
      ? settings.batterySaver
        ? 0.024
        : 0.011
      : settings.batterySaver
      ? 0.07
      : 0.035;
    const simSpeedMps = isSlowTraffic ? 2.5 : 8.6;
    const interval = window.setInterval(() => {
      simProgressRef.current = Math.min(0.99, simProgressRef.current + simProgressStep);
      const path =
        gpsSourceMode === 'sim_wrong_bus'
          ? session.route.wrongBusDeviationPath
          : session.route.polyline;
      const pt = interpolateAlongPath(path, simProgressRef.current);
      const reading: GpsReading = {
        lat: pt.lat,
        lng: pt.lng,
        accuracyM: 15,
        speedMps: simSpeedMps,
        heading: null,
        timestamp: Date.now(),
      };
      setCurrentGps(reading);
      setGpsHistory((prev) => [...prev.slice(-11), reading]);
    }, simIntervalMs);

    return () => window.clearInterval(interval);
  }, [
    session,
    gpsSourceMode,
    settings.batterySaver,
    settings.alertDistances.earlyMeters,
    activeTempOverride,
  ]);

  // Evaluate Stop Alerts, Cumulative Ride Metrics & Multi-Sample Wrong Bus Detection
  useEffect(() => {
    if (!session || !currentGps || session.gotDownConfirmed) return;

    const metrics = journeyMetricsRef.current;
    if (metrics.lastPoint !== currentGps && currentGps.accuracyM <= 120) {
      if (metrics.lastPoint) {
        const stepMeters = haversineMeters(metrics.lastPoint, currentGps);
        metrics.distanceMeters += stepMeters;
      }
      metrics.lastPoint = currentGps;
      metrics.totalSamples += 1;
    }

    const offsetM = distanceToPolylineMeters(currentGps, session.route.polyline);
    setOffRouteMeters(offsetM);
    metrics.maxOffRouteMeters = Math.max(metrics.maxOffRouteMeters, offsetM);

    if (offsetM > 350 && currentGps.accuracyM <= 120) {
      setConsecutiveOffRoute((prev) => {
        const next = prev + 1;
        if (next >= 3 && !metrics.inDeviationEpisode) {
          metrics.deviationCount += 1;
          metrics.inDeviationEpisode = true;
        }
        if (next >= 3 && !deviationDismissedRef.current && !showDeviationModal) {
          setShowDeviationModal(true);
          const warnMsg = t.voiceWrongBus(session.route.routeNumber);
          speakGuidance(warnMsg, settings.language, {
            enabled: settings.voiceEnabled && !session.voiceMutedForSession,
            volume: settings.voiceVolume,
            urgent: true,
          });
          playAlertChime(true);
          if (settings.vibrationEnabled) {
            triggerHapticAlert([400, 150, 400, 150, 400]);
          }
        }
        return next;
      });
    } else if (offsetM <= 250) {
      metrics.inDeviationEpisode = false;
      setConsecutiveOffRoute(0);
    }

    const targetPoint = activeTempOverride
      ? { lat: activeTempOverride.tempLat, lng: activeTempOverride.tempLng }
      : session.destinationStop;

    const distToDest = haversineMeters(currentGps, targetPoint);

    const liveDelay = estimateLiveDelay({
      route: session.route,
      gpsHistory,
      remainingMeters: distToDest,
      gpsHealth,
    });
    if (liveDelay.status === 'delayed') {
      if (!metrics.inDelayEpisode) {
        metrics.delayEventsCount += 1;
        metrics.inDelayEpisode = true;
      }
      metrics.maxEstimatedDelayMins = Math.max(
        metrics.maxEstimatedDelayMins,
        liveDelay.estimatedDelayMins ?? 0
      );
    } else if (liveDelay.status === 'on_pace') {
      metrics.inDelayEpisode = false;
    }
    const { earlyMeters, approachingMeters, finalMeters } = settings.alertDistances;

    let nextStage: ActiveAlertStage = 'none';
    if (distToDest <= finalMeters) nextStage = 'final';
    else if (distToDest <= approachingMeters) nextStage = 'approaching';
    else if (distToDest <= earlyMeters) nextStage = 'early';

    if (
      nextStage !== 'none' &&
      nextStage !== lastAnnouncedStageRef.current &&
      !session.acknowledgedStages.includes(nextStage)
    ) {
      lastAnnouncedStageRef.current = nextStage;
      setActiveAlertStage(nextStage);

      const stopLabel =
        settings.language === 'ta'
          ? session.destinationStop.nameTa
          : session.destinationStop.nameEn;

      const spokenText =
        nextStage === 'final'
          ? t.voiceAlertFinal(stopLabel)
          : nextStage === 'approaching'
          ? t.voiceAlertApproaching(Math.round(distToDest), stopLabel)
          : t.voiceAlertEarly(Math.round(distToDest), stopLabel);

      speakGuidance(spokenText, settings.language, {
        enabled: settings.voiceEnabled && !session.voiceMutedForSession,
        volume: settings.voiceVolume,
        urgent: nextStage === 'final',
      });
      playAlertChime(nextStage === 'final');

      if (settings.vibrationEnabled) {
        triggerHapticAlert(
          nextStage === 'final' ? [350, 120, 350, 120, 500] : [250, 120, 250]
        );
      }

      if (nextStage === 'final') {
        if (settings.wakeMeUpEnabled) {
          wakeUpAlarmEngine.start({
            stopName: stopLabel,
            vibrationEnabled: settings.vibrationEnabled,
          });
          setRepeatSecondsLeft(null);
        } else {
          setRepeatSecondsLeft(12);
        }
      }
    }
  }, [currentGps, session, activeTempOverride, settings, showDeviationModal, t, gpsHistory, gpsHealth]);

  // Auto-repeat unacknowledged Final Alert voice every 12 seconds when Wake Me Up alarm is not sounding
  useEffect(() => {
    if (
      activeAlertStage !== 'final' ||
      !session ||
      session.gotDownConfirmed ||
      alarmStatus.active
    ) {
      setRepeatSecondsLeft(null);
      return;
    }
    if (session.acknowledgedStages.includes('final')) {
      setRepeatSecondsLeft(null);
      return;
    }

    const timer = window.setInterval(() => {
      setRepeatSecondsLeft((prev) => {
        if (prev === null) return 12;
        if (prev <= 1) {
          const stopLabel =
            settings.language === 'ta'
              ? session.destinationStop.nameTa
              : session.destinationStop.nameEn;
          speakGuidance(t.voiceAlertFinal(stopLabel), settings.language, {
            enabled: settings.voiceEnabled && !session.voiceMutedForSession,
            volume: settings.voiceVolume,
            urgent: true,
          });
          playAlertChime(true);
          if (settings.vibrationEnabled) {
            triggerHapticAlert([350, 120, 350, 120, 500]);
          }
          return 12;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [activeAlertStage, session, settings, t, alarmStatus.active]);

  const handleJumpNearStop = (targetMeters: number) => {
    if (!session) return;
    wakeUpAlarmEngine.stop();
    if (settings.wakeMeUpEnabled) {
      wakeUpAlarmEngine.unlock();
    }
    setGpsSourceMode('sim_normal');
    const targetPoint = activeTempOverride
      ? { lat: activeTempOverride.tempLat, lng: activeTempOverride.tempLng }
      : session.destinationStop;

    const latOffset = targetMeters / 111132;
    simProgressRef.current = 0.85;
    lastAnnouncedStageRef.current = 'none';
    setSession((prev) =>
      prev
        ? {
            ...prev,
            acknowledgedStages: [],
          }
        : null
    );
    setCurrentGps({
      lat: targetPoint.lat + latOffset,
      lng: targetPoint.lng,
      accuracyM: 12,
      speedMps: 7.2,
      heading: 180,
      timestamp: Date.now(),
    });
  };

  const handleAcknowledgeAlert = () => {
    if (!session || activeAlertStage === 'none') return;
    wakeUpAlarmEngine.stop();
    setSession({
      ...session,
      acknowledgedStages: [...session.acknowledgedStages, activeAlertStage],
    });
    setActiveAlertStage('none');
    setRepeatSecondsLeft(null);
  };

  const handleGotDown = () => {
    if (!session) return;
    wakeUpAlarmEngine.stop();
    const completedAt = Date.now();
    const metrics = journeyMetricsRef.current;

    const summarySnapshot: JourneySummary = {
      route: session.route,
      boardingStop: session.boardingStop,
      destinationStop: session.destinationStop,
      startedAt: session.confirmedAt,
      completedAt,
      durationMs: Math.max(1000, completedAt - session.confirmedAt),
      distanceTraveledMeters: Math.round(metrics.distanceMeters),
      deviationCount: metrics.deviationCount,
      maxOffRouteMeters: Math.round(metrics.maxOffRouteMeters),
      delayEventsCount: metrics.delayEventsCount,
      maxEstimatedDelayMins: metrics.maxEstimatedDelayMins,
      tempStopUsed: activeTempOverride,
      gpsSamplesCount: metrics.totalSamples,
    };

    const stopLabel =
      settings.language === 'ta'
        ? session.destinationStop.nameTa
        : session.destinationStop.nameEn;
    speakGuidance(t.voiceGotDown(stopLabel), settings.language, {
      enabled: settings.voiceEnabled && !session.voiceMutedForSession,
      volume: settings.voiceVolume,
    });
    const measuredKm =
      summarySnapshot.distanceTraveledMeters > 100
        ? Number((summarySnapshot.distanceTraveledMeters / 1000).toFixed(2))
        : Number(
            calculateStopToStopDistanceKm({
              boardingStop: session.boardingStop,
              destinationStop: session.destinationStop,
              route: session.route,
              allStops: stops,
            }).toFixed(2)
          );

    const updatedHist = recordJourneyHistory({
      routeId: session.route.id,
      routeNumber: session.route.routeNumber,
      boardingStopId: session.boardingStop.id,
      destinationStopId: session.destinationStop.id,
      completed: true,
      durationMins: Math.max(1, Math.round(summarySnapshot.durationMs / 60000)),
      distanceKm: measuredKm,
    });
    setJourneyHistory(updatedHist);
    setActiveAlertStage('none');
    setRepeatSecondsLeft(null);
    setShowDeviationModal(false);
    setSession(null);
    setCurrentGps(null);
    setGpsHistory([]);
    setGpsHealth('idle');
    setCompletedSummary(summarySnapshot);
  };

  const handleChangeGpsSourceMode = (mode: GpsSourceMode) => {
    setGpsSourceMode(mode);
    setGpsHistory([]);
  };

  const handleToggleSaveRoute = (route: BusRoute) => {
    const exists = savedRoutes.some((item) => item.route.id === route.id);
    if (exists) {
      setSavedRoutes(removeSavedRoute(route.id));
    } else {
      setSavedRoutes(saveRouteOffline(route, stops));
    }
  };

  if (!settings.onboardingCompleted) {
    return (
      <>
        <div role="status" aria-live="polite" className="sr-only">
          {srAnnouncement}
        </div>
        <OnboardingSplash
          language={settings.language}
          onSelectLanguage={(lang) => setSettings((prev) => ({ ...prev, language: lang }))}
          onComplete={() => setSettings((prev) => ({ ...prev, onboardingCompleted: true }))}
        />
        <QuickAccessibilityFab
          settings={settings}
          onToggleSetting={handleToggleAccessibility}
        />
      </>
    );
  }

  const remainingDistanceToStop =
    session && currentGps
      ? haversineMeters(
          currentGps,
          activeTempOverride
            ? { lat: activeTempOverride.tempLat, lng: activeTempOverride.tempLng }
            : session.destinationStop
        )
      : 0;

  const delayEstimation = session
    ? estimateLiveDelay({
        route: session.route,
        gpsHistory,
        remainingMeters: remainingDistanceToStop,
        gpsHealth,
      })
    : {
        status: 'insufficient_data' as const,
        sampleCount: 0,
        observedSpeedKmh: null,
        typicalSpeedKmh: 20,
        estimatedDelayMins: null,
        observedRemainingMins: null,
        typicalRemainingMins: null,
        reasonEn: 'No active journey.',
        reasonTa: 'செயலில் பயணம் இல்லை.',
      };

  const previewRoute = session?.route ?? recommendations[0]?.route ?? matchingRoutes[0] ?? null;
  const previewDest = session?.destinationStop ?? selectedStop ?? null;
  const previewBoarding =
    session?.boardingStop ??
    recommendations[0]?.suggestedBoardingStop ??
    (previewRoute ? stops.find((s) => s.id === previewRoute.originStopId) ?? null : null);

  const navItems: { id: AppTab; label: string; icon: typeof Search }[] = [
    { id: 'home', label: t.navHome, icon: Search },
    { id: 'track', label: t.navTrack, icon: LocateFixed },
    { id: 'guide', label: settings.language === 'ta' ? 'உதவி' : 'Guide', icon: MessageSquare },
    { id: 'saved', label: t.navSaved, icon: Bookmark },
    { id: 'settings', label: t.navSettings, icon: SettingsIcon },
  ];

  return (
    <MotionConfig reducedMotion={settings.batterySaver ? 'always' : 'user'}>
      <div className="min-h-screen bg-slate-50 dark:bg-[#000000] text-slate-950 dark:text-slate-100 pb-20 lg:pb-10">
      <div role="status" aria-live="polite" className="sr-only">
        {srAnnouncement}
      </div>
      {/* Tier 1/2 Google Maps Demo Key Quota Warning Banner */}
      {gmpQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {/* Compact 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 h-14 bg-white/90 dark:bg-[#000000]/90 backdrop-blur-md border-b border-slate-200 dark:border-[#1B2336]">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            aria-label={t.appName}
            className="whitespace-nowrap shrink-0 text-left flex items-center"
          >
            <WayloLogo size="sm" showWordmark />
          </button>

          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-6 text-sm font-medium"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                    active
                      ? 'border-[#007BA7] dark:border-[#FF2E7E] text-[#007BA7] dark:text-[#FF4D94] font-semibold'
                      : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() =>
              setSettings((prev) => ({
                ...prev,
                language: prev.language === 'en' ? 'ta' : 'en',
              }))
            }
            className="min-h-[38px] px-3.5 rounded-xl bg-[#007BA7] hover:bg-[#0090C1] text-white text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
          >
            {settings.language === 'en' ? 'தமிழ்' : 'English'}
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-5">
        {!isOnline && activeTab !== 'track' && (
          <div
            role="status"
            className="mb-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/60 px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-amber-900 dark:text-amber-200"
          >
            <span className="flex items-center gap-2">
              <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
              {t.offlineBanner}
            </span>
            {simulatedOffline && (
              <button
                type="button"
                onClick={() => setSimulatedOffline(false)}
                className="font-semibold underline shrink-0"
              >
                Go Online
              </button>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 space-y-6">
            {activeTab === 'home' && (
              <>
                <AuthorityAlertBar
                  settings={settings}
                  alerts={visibleAuthorityAlerts}
                  onDismissAlert={handleDismissAuthorityAlert}
                />

                <VoiceSearchHome
                  settings={settings}
                  stops={stops}
                  query={query}
                  onQueryChange={setQuery}
                  onSearchSubmit={handleSearchSubmit}
                  onSelectQuickStop={handleSelectQuickStop}
                  matchedStops={matchedStops}
                  selectedStop={selectedStop}
                  spokenFeedback={spokenFeedback}
                  recentSearches={recentSearches}
                  isOnline={isOnline}
                  onSelectRecentSearch={handleSelectRecentSearch}
                  onRemoveRecentSearch={handleRemoveRecentSearch}
                  onClearRecentSearches={handleClearRecentSearches}
                />

                <RouteRecommendationPanel
                  settings={settings}
                  destinationStop={selectedStop}
                  recommendations={recommendations}
                  personalizedShortcuts={personalizedShortcuts}
                  savedRoutes={savedRoutes}
                  crowdednessByRoute={crowdednessByRoute}
                  allStops={stops}
                  userLatLng={currentGps ? { lat: currentGps.lat, lng: currentGps.lng } : null}
                  isOnline={isOnline}
                  onSelectRecommendation={(route, boardingStop) =>
                    handleStartTracking(route, boardingStop)
                  }
                  onSelectShortcutStop={handleSelectQuickStop}
                />

                {selectedStop && (
                  <RouteSelectionSheet
                    settings={settings}
                    destinationStop={selectedStop}
                    recommendations={recommendations}
                    allStops={stops}
                    tempOverrides={tempOverrides}
                    savedRouteIds={savedRoutes.map((s) => s.route.id)}
                    crowdednessByRoute={crowdednessByRoute}
                    onToggleSaveRoute={handleToggleSaveRoute}
                    onConfirmRoute={(route, boarding) =>
                      handleStartTracking(route, boarding)
                    }
                  />
                )}

                <CommuterDashboard
                  settings={settings}
                  journeyHistory={journeyHistory}
                  routes={routes}
                  stops={stops}
                />
              </>
            )}

            {activeTab === 'track' && (
              <>
                <div className="lg:hidden">
                  <JourneyMap
                    mapsApiKey={mapsApiKey}
                    route={previewRoute}
                    stops={stops}
                    boardingStop={previewBoarding}
                    destinationStop={previewDest}
                    tempOverride={activeTempOverride}
                    currentGps={currentGps}
                    gpsHistory={gpsHistory}
                    isOffline={!isOnline}
                    isDeviated={consecutiveOffRoute >= 3}
                    language={settings.language}
                    theme={settings.theme}
                    batterySaver={settings.batterySaver}
                  />
                </div>
                <LiveTrackerView
                  settings={settings}
                  session={session}
                  allStops={stops}
                  tempOverride={activeTempOverride}
                  gpsHealth={gpsHealth}
                  gpsSourceMode={gpsSourceMode}
                  currentGps={currentGps}
                  offRouteMeters={offRouteMeters}
                  consecutiveOffRoute={consecutiveOffRoute}
                  isOffline={!isOnline}
                  onChangeGpsMode={handleChangeGpsSourceMode}
                  onJumpNearStop={handleJumpNearStop}
                  onGotDown={handleGotDown}
                  onGoToSearch={() => setActiveTab('home')}
                  onToggleSimOffline={() => setSimulatedOffline((v) => !v)}
                  simulatedOffline={simulatedOffline}
                  onToggleBatterySaver={() =>
                    setSettings((prev) => ({ ...prev, batterySaver: !prev.batterySaver }))
                  }
                  onToggleWakeMeUp={() => {
                    const nextEnabled = !settings.wakeMeUpEnabled;
                    if (nextEnabled) {
                      wakeUpAlarmEngine.unlock();
                    } else {
                      wakeUpAlarmEngine.stop();
                    }
                    setSettings((prev) => ({ ...prev, wakeMeUpEnabled: nextEnabled }));
                  }}
                  onToggleSessionVoiceMute={() => {
                    setSession((prev) => {
                      if (!prev) return null;
                      const nextMuted = !prev.voiceMutedForSession;
                      if (nextMuted) {
                        cancelSpokenGuidance();
                      }
                      return { ...prev, voiceMutedForSession: nextMuted };
                    });
                  }}
                  delayEstimation={delayEstimation}
                />
              </>
            )}

            {activeTab === 'guide' && (
              <div className="space-y-5">
                <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200 dark:bg-[#080A10] border border-transparent dark:border-[#1B2336] w-fit">
                  <button
                    type="button"
                    onClick={() => setGuideSubTab('ai')}
                    className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold transition-colors ${
                      guideSubTab === 'ai'
                        ? 'bg-white dark:bg-[#007BA7] text-slate-950 dark:text-white'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    AI Chat & Live Voice
                  </button>
                  <button
                    type="button"
                    onClick={() => setGuideSubTab('reports')}
                    className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold transition-colors ${
                      guideSubTab === 'reports'
                        ? 'bg-white dark:bg-[#007BA7] text-slate-950 dark:text-white'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Diversions & Stop Admin
                  </button>
                </div>

                {guideSubTab === 'ai' ? (
                  <TransitAssistantView
                    settings={settings}
                    savedRoutes={savedRoutes}
                    userLatLng={
                      currentGps ? { lat: currentGps.lat, lng: currentGps.lng } : null
                    }
                    isOnline={isOnline}
                  />
                ) : (
                  <ReportsAndAdminView
                    settings={settings}
                    routes={routes}
                    stops={stops}
                    reports={reports}
                    tempOverrides={tempOverrides}
                    authorityAlerts={authorityAlerts}
                    isOffline={!isOnline}
                    onSubmitReport={async (payload) => {
                      const res = await submitRiderReport(payload, !isOnline);
                      setReports((prev) => [res.report, ...prev]);
                    }}
                    onPublishAuthorityOverride={async (payload) => {
                      const updated = await publishAuthorityStopOverride(payload);
                      setTempOverrides(updated);
                    }}
                    onClearAuthorityOverride={async (stopId) => {
                      const updated = await clearAuthorityStopOverride(stopId);
                      setTempOverrides(updated);
                    }}
                    onCreateRoute={async (payload) => {
                      const updatedRoutes = await createAuthorityRoute(payload);
                      setRoutes(updatedRoutes);
                    }}
                    onPublishAuthorityAlert={async (payload) => {
                      const updatedAlerts = await publishAuthorityAlert(payload);
                      setAuthorityAlerts(updatedAlerts);
                    }}
                    onClearAuthorityAlert={async (alertId) => {
                      const updatedAlerts = await clearAuthorityAlert(alertId);
                      setAuthorityAlerts(updatedAlerts);
                    }}
                  />
                )}
              </div>
            )}

            {activeTab === 'saved' && (
              <SavedRoutesView
                settings={settings}
                savedRoutes={savedRoutes}
                crowdednessReports={crowdednessReports}
                onStartTrackingSaved={(route, boarding, dest) =>
                  handleStartTracking(route, boarding, dest)
                }
                onRemoveSaved={(routeId) => setSavedRoutes(removeSavedRoute(routeId))}
              />
            )}

            {activeTab === 'settings' && (
              <SettingsView
                settings={settings}
                onUpdateSettings={(next) => setSettings(next)}
              />
            )}
          </div>

          <aside className="hidden lg:block lg:col-span-6 lg:sticky lg:top-20 space-y-4">
            <JourneyMap
              mapsApiKey={mapsApiKey}
              route={previewRoute}
              stops={stops}
              boardingStop={previewBoarding}
              destinationStop={previewDest}
              tempOverride={activeTempOverride}
              currentGps={currentGps}
              gpsHistory={gpsHistory}
              isOffline={!isOnline}
              isDeviated={consecutiveOffRoute >= 3}
              language={settings.language}
              theme={settings.theme}
              batterySaver={settings.batterySaver}
            />

            <div className="rounded-2xl bg-white dark:bg-[#080A10] border border-slate-200 dark:border-[#1B2336] p-4 flex items-center justify-between gap-4 text-xs text-slate-600 dark:text-slate-400">
              <span>
                {loadingCatalog
                  ? 'Loading transit catalog...'
                  : session
                  ? `Monitoring Bus ${session.route.routeNumber} → ${
                      settings.language === 'ta'
                        ? session.destinationStop.nameTa
                        : session.destinationStop.nameEn
                    }`
                  : previewDest
                  ? `Previewing corridor to ${
                      settings.language === 'ta' ? previewDest.nameTa : previewDest.nameEn
                    }`
                  : 'Select a destination to preview bus corridor on Google Maps'}
              </span>
              <span className="font-mono-tabular shrink-0 text-[#007BA7] dark:text-[#38BDF8]">
                {isOnline && mapsApiKey ? 'Google Maps' : 'Offline Vector'}
              </span>
            </div>
          </aside>
        </div>
      </main>

      <nav
        aria-label="Mobile bottom navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-16 bg-white/95 dark:bg-[#000000]/95 backdrop-blur-md border-t border-slate-200 dark:border-[#1B2336]"
      >
        <div className="grid grid-cols-5 h-full items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`h-full flex flex-col items-center justify-center gap-1 transition-colors ${
                  active
                    ? 'text-[#007BA7] dark:text-[#FF4D94]'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
                <span className="text-[11px] font-medium tracking-tight truncate max-w-[64px]">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {session && (
        <StopAlertOverlay
          settings={settings}
          stage={activeAlertStage}
          destinationStop={session.destinationStop}
          distanceMeters={remainingDistanceToStop}
          tempOverride={activeTempOverride}
          repeatSecondsLeft={repeatSecondsLeft}
          alarmStatus={alarmStatus}
          onAcknowledge={handleAcknowledgeAlert}
          onGotDown={handleGotDown}
          onReplayVoice={() => {
            const stopLabel =
              settings.language === 'ta'
                ? session.destinationStop.nameTa
                : session.destinationStop.nameEn;
            const msg =
              activeAlertStage === 'final'
                ? t.voiceAlertFinal(stopLabel)
                : t.voiceAlertApproaching(Math.round(remainingDistanceToStop), stopLabel);
            speakGuidance(msg, settings.language, {
              enabled: true,
              volume: settings.voiceVolume,
              urgent: true,
            });
          }}
        />
      )}

      {session && (
        <DeviationWarningOverlay
          settings={settings}
          visible={showDeviationModal}
          route={session.route}
          offRouteMeters={offRouteMeters}
          consecutiveReadings={consecutiveOffRoute}
          onDismiss={() => {
            deviationDismissedRef.current = true;
            setShowDeviationModal(false);
          }}
          onSwitchRoute={() => {
            wakeUpAlarmEngine.stop();
            setShowDeviationModal(false);
            setSession(null);
            setCurrentGps(null);
            setActiveTab('home');
          }}
          onReplayVoice={() =>
            speakGuidance(t.voiceWrongBus(session.route.routeNumber), settings.language, {
              enabled: true,
              volume: settings.voiceVolume,
              urgent: true,
            })
          }
        />
      )}
      <JourneySummaryModal
        settings={settings}
        summary={completedSummary}
        allStops={stops}
        onClose={() => {
          setCompletedSummary(null);
          setActiveTab('home');
        }}
        onOpenFeedback={() => {
          setCompletedSummary(null);
          setActiveTab('guide');
          setGuideSubTab('reports');
        }}
        onSubmitCrowdedness={handleSubmitCrowdedness}
      />

      <QuickAccessibilityFab
        settings={settings}
        onToggleSetting={handleToggleAccessibility}
      />
      </div>
    </MotionConfig>
  );
}

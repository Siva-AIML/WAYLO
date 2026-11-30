export type SupportedLanguage = 'en' | 'ta' | 'hi' | 'te' | 'kn' | 'ml';

export type NaturalVoiceName = 'Zephyr' | 'Kore' | 'Puck' | 'Charon' | 'Fenrir';

export type VerificationStatus = 'verified_authority' | 'unverified_rider_report' | 'demo_dataset';

export interface LatLng {
  lat: number;
  lng: number;
}

export interface BusStop {
  id: string;
  nameEn: string;
  nameTa: string;
  aliases: string[];
  lat: number;
  lng: number;
  landmarkEn?: string;
  landmarkTa?: string;
}

export interface TemporaryStopOverride {
  id: string;
  stopId: string;
  routeId?: string;
  originalNameEn: string;
  originalNameTa: string;
  tempLat: number;
  tempLng: number;
  walkingDistanceM: number;
  walkingDirectionsEn: string;
  walkingDirectionsTa: string;
  reasonEn: string;
  reasonTa: string;
  verificationStatus: 'verified_authority' | 'unverified_rider_report';
  authorityName?: string;
  updatedAt: string;
  active: boolean;
}

export interface BusRoute {
  id: string;
  routeNumber: string;
  operatorName: string;
  corridorEn: string;
  corridorTa: string;
  originStopId: string;
  destinationStopId: string;
  stopIds: string[];
  polyline: LatLng[];
  estimatedDurationMins: number;
  historicalAvgDurationMins?: number;
  transfersCount?: number;
  transferStopNameEn?: string;
  transferStopNameTa?: string;
  wrongBusDeviationPath: LatLng[];
  suggestedAlternativeBus?: string;
  dataSourceLabel: string;
  verificationStatus: VerificationStatus;
}

export interface DiversionReport {
  id: string;
  routeId: string;
  routeNumber: string;
  reportType: 'route_diversion' | 'temp_stop_shift' | 'wrong_stop_info' | 'feedback';
  description: string;
  locationNote: string;
  verificationStatus: 'unverified_rider_report' | 'verified_authority';
  createdAt: string;
  synced: boolean;
}

export interface AlertDistances {
  earlyMeters: number;
  approachingMeters: number;
  finalMeters: number;
}

export interface NightModeSchedule {
  enabled: boolean;
  lat: number | null;
  lng: number | null;
  lastSyncedAt: string | null;
}

export interface AccessibilitySettings {
  highContrast: boolean;
  largeFont: boolean;
  screenReaderAssist: boolean;
}

export interface AppSettings {
  language: SupportedLanguage;
  voiceEnabled: boolean;
  voiceVolume: number;
  vibrationEnabled: boolean;
  alertDistances: AlertDistances;
  theme: 'dark' | 'light';
  onboardingCompleted: boolean;
  batterySaver: boolean;
  wakeMeUpEnabled: boolean;
  nightModeSchedule: NightModeSchedule;
  accessibility: AccessibilitySettings;
  farePerKmInr: number;
  voiceName?: NaturalVoiceName;
}

export type GpsSourceMode =
  | 'live_gps'
  | 'sim_normal'
  | 'sim_slow_traffic'
  | 'sim_wrong_bus'
  | 'sim_gps_loss';

export type GpsHealthState =
  | 'idle'
  | 'requesting'
  | 'active'
  | 'signal_lost'
  | 'permission_denied'
  | 'unsupported';

export interface GpsReading {
  lat: number;
  lng: number;
  accuracyM: number;
  speedMps: number | null;
  heading: number | null;
  timestamp: number;
}

export type ActiveAlertStage = 'none' | 'early' | 'approaching' | 'final';

export interface JourneySession {
  route: BusRoute;
  boardingStop: BusStop;
  destinationStop: BusStop;
  confirmedAt: number;
  acknowledgedStages: ActiveAlertStage[];
  gotDownConfirmed: boolean;
  voiceMutedForSession?: boolean;
}

export interface JourneyHistoryRecord {
  id: string;
  routeId: string;
  routeNumber: string;
  boardingStopId: string;
  destinationStopId: string;
  timestamp: string;
  completed: boolean;
  durationMins?: number;
  distanceKm?: number;
}

export type RouteSortOption = 'recommended' | 'fastest' | 'fewest_transfers';

export interface RouteRecommendation {
  route: BusRoute;
  score: number;
  isTopPick: boolean;
  savedMatch: boolean;
  historicalTripsCount: number;
  historicalTravelMins: number;
  historicalSamplesCount: number;
  transfersCount: number;
  sharedFamiliarStopsCount: number;
  hasActiveDiversionReport: boolean;
  hasTempStopShift: boolean;
  reasons: string[];
  suggestedBoardingStop: BusStop | null;
}

export interface GroundingLink {
  title: string;
  uri: string;
  source: 'maps' | 'web';
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  modelUsed?: string;
  groundingMode?: 'none' | 'maps' | 'search';
  groundingLinks?: GroundingLink[];
  timestamp: string;
}

export interface CachedDestinationSearch {
  id: string;
  query: string;
  destinationStop: BusStop | null;
  matchedStops: BusStop[];
  matchingRoutes: BusRoute[];
  routeStops: BusStop[];
  tempOverrides: TemporaryStopOverride[];
  searchedAt: string;
  source: 'voice' | 'text' | 'quick_pick';
}

export type DelayStatus = 'insufficient_data' | 'on_pace' | 'delayed';

export interface LiveDelayEstimation {
  status: DelayStatus;
  sampleCount: number;
  observedSpeedKmh: number | null;
  typicalSpeedKmh: number;
  estimatedDelayMins: number | null;
  observedRemainingMins: number | null;
  typicalRemainingMins: number | null;
  reasonEn: string;
  reasonTa: string;
}

export interface JourneySummary {
  route: BusRoute;
  boardingStop: BusStop;
  destinationStop: BusStop;
  startedAt: number;
  completedAt: number;
  durationMs: number;
  distanceTraveledMeters: number;
  deviationCount: number;
  maxOffRouteMeters: number;
  delayEventsCount: number;
  maxEstimatedDelayMins: number;
  tempStopUsed: TemporaryStopOverride | null;
  gpsSamplesCount: number;
}

export type CrowdednessLevel = 'low' | 'medium' | 'high';

export interface CrowdednessReport {
  id: string;
  routeId: string;
  routeNumber: string;
  level: CrowdednessLevel;
  createdAt: string;
  localHour?: number;
  synced: boolean;
}

export interface RouteCrowdednessSummary {
  routeId: string;
  totalReports: number;
  counts: Record<CrowdednessLevel, number>;
  dominantLevel: CrowdednessLevel | null;
  latestLevel: CrowdednessLevel | null;
  latestReportedAt: string | null;
}

export interface BoardingWindowStat {
  id: string;
  labelEn: string;
  labelTa: string;
  windowText: string;
  startHour: number;
  endHour: number;
  reportCount: number;
  lowCount: number;
  mediumCount: number;
  highCount: number;
  avgCongestionScore: number;
  expectedLevel: CrowdednessLevel;
}

export interface OptimalBoardingSuggestion {
  routeId: string;
  hasEnoughData: boolean;
  totalReports: number;
  recommendedWindow: BoardingWindowStat | null;
  peakWindowToAvoid: BoardingWindowStat | null;
  windowStats: BoardingWindowStat[];
  lowCrowdSharePct: number;
}

export type AuthorityAlertCategory =
  | 'strike'
  | 'road_block'
  | 'major_delay'
  | 'service_notice';

export type AuthorityAlertSeverity = 'critical' | 'warning' | 'info';

export interface AuthorityAlert {
  id: string;
  category: AuthorityAlertCategory;
  severity: AuthorityAlertSeverity;
  titleEn: string;
  titleTa: string;
  messageEn: string;
  messageTa: string;
  affectedRoutes: string[];
  authorityName: string;
  issuedAt: string;
  active: boolean;
}

export interface VectorTileRoad {
  id: string;
  name?: string;
  kind: 'major' | 'secondary' | 'corridor';
  points: LatLng[];
}

export interface VectorTilePlace {
  id: string;
  name: string;
  lat: number;
  lng: number;
  kind: 'stop' | 'landmark' | 'water';
}

export interface CachedVectorTile {
  key: string; // e.g. "14/11843/7606"
  z: number;
  x: number;
  y: number;
  bounds: {
    north: number;
    south: number;
    east: number;
    west: number;
  };
  roads: VectorTileRoad[];
  places: VectorTilePlace[];
  source: 'osm_overpass' | 'corridor_vector';
  cachedAt: string;
}



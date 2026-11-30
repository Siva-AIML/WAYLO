import React from 'react';
import {
  AlarmClock,
  BatteryCharging,
  CheckCircle2,
  Clock,
  Gauge,
  LocateFixed,
  Navigation,
  Radio,
  SatelliteDish,
  SlidersHorizontal,
  Ticket,
  Volume2,
  VolumeX,
  WifiOff,
} from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations.ts';
import type {
  AppSettings,
  BusStop,
  GpsHealthState,
  GpsReading,
  GpsSourceMode,
  JourneySession,
  LiveDelayEstimation,
  TemporaryStopOverride,
} from '../types/transit.ts';
import { calculateEstimatedTicketFare } from '../utils/fare.ts';
import {
  computeReliableEtaMinutes,
  findNextUpcomingStop,
  formatDistance,
  haversineMeters,
} from '../utils/geo.ts';

interface LiveTrackerViewProps {
  settings: AppSettings;
  session: JourneySession | null;
  allStops: BusStop[];
  tempOverride: TemporaryStopOverride | null;
  gpsHealth: GpsHealthState;
  gpsSourceMode: GpsSourceMode;
  currentGps: GpsReading | null;
  offRouteMeters: number;
  consecutiveOffRoute: number;
  isOffline: boolean;
  onChangeGpsMode: (mode: GpsSourceMode) => void;
  onJumpNearStop: (targetMeters: number) => void;
  onGotDown: () => void;
  onGoToSearch: () => void;
  onToggleSimOffline: () => void;
  simulatedOffline: boolean;
  onToggleBatterySaver: () => void;
  onToggleWakeMeUp: () => void;
  onToggleSessionVoiceMute: () => void;
  delayEstimation: LiveDelayEstimation;
}

export const LiveTrackerView: React.FC<LiveTrackerViewProps> = ({
  settings,
  session,
  allStops,
  tempOverride,
  gpsHealth,
  gpsSourceMode,
  currentGps,
  offRouteMeters,
  consecutiveOffRoute,
  isOffline,
  onChangeGpsMode,
  onJumpNearStop,
  onGotDown,
  onGoToSearch,
  onToggleSimOffline,
  simulatedOffline,
  onToggleBatterySaver,
  onToggleWakeMeUp,
  onToggleSessionVoiceMute,
  delayEstimation,
}) => {
  const t = TRANSLATIONS[settings.language];

  if (!session) {
    return (
      <div className="rounded-3xl bg-white dark:bg-[#080A10] border border-slate-200 dark:border-[#1B2336] p-6 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-[#007BA7]/15 text-[#007BA7] dark:text-[#38BDF8] flex items-center justify-center mx-auto">
          <LocateFixed className="w-6 h-6" aria-hidden="true" />
        </div>
        <h2 className="font-display text-xl font-bold">{t.noActiveJourney}</h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
          {t.selectRoutePrompt}
        </p>
        <button
          type="button"
          onClick={onGoToSearch}
          className="min-h-[48px] px-6 rounded-2xl bg-[#007BA7] hover:bg-[#0090C1] text-white font-display font-bold text-sm transition-colors"
        >
          {t.searchButton}
        </button>
      </div>
    );
  }

  const targetLatLng = tempOverride
    ? { lat: tempOverride.tempLat, lng: tempOverride.tempLng }
    : session.destinationStop;

  const remainingMeters = currentGps
    ? haversineMeters(currentGps, targetLatLng)
    : Infinity;

  const routeStops = session.route.stopIds
    .map((id) => allStops.find((s) => s.id === id))
    .filter((s): s is BusStop => Boolean(s));

  const nextInfo = currentGps
    ? findNextUpcomingStop(currentGps, routeStops, session.destinationStop.id)
    : null;

  const etaMins = currentGps
    ? computeReliableEtaMinutes(remainingMeters, currentGps.speedMps)
    : null;

  const fareInfo = calculateEstimatedTicketFare({
    boardingStop: session.boardingStop,
    destinationStop: session.destinationStop,
    route: session.route,
    allStops,
    farePerKmInr: settings.farePerKmInr,
  });

  return (
    <div className="space-y-4">
      {/* Honest Connectivity & GPS Health Banners */}
      {isOffline && (
        <div
          role="status"
          className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/60 px-4 py-3 flex items-center gap-2.5 text-xs text-amber-900 dark:text-amber-200"
        >
          <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{t.offlineBanner}</span>
        </div>
      )}

      {gpsHealth === 'signal_lost' && (
        <div
          role="status"
          className="rounded-2xl bg-orange-50 dark:bg-orange-950/40 border border-orange-300 dark:border-orange-700/60 px-4 py-3 flex items-center gap-2.5 text-xs text-orange-900 dark:text-orange-200"
        >
          <SatelliteDish className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{t.gpsSignalLost}</span>
        </div>
      )}

      {gpsHealth === 'permission_denied' && (
        <div
          role="alert"
          className="rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-700/60 px-4 py-3 flex items-center gap-2.5 text-xs text-red-900 dark:text-red-200"
        >
          <SatelliteDish className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{t.gpsPermissionDenied}</span>
        </div>
      )}

      {settings.batterySaver && (
        <div
          role="status"
          className="rounded-2xl bg-[#007BA7]/10 dark:bg-[#007BA7]/20 border border-[#007BA7]/50 px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-sky-950 dark:text-sky-100"
        >
          <span className="flex items-center gap-2">
            <BatteryCharging className="w-4 h-4 shrink-0 text-[#007BA7] dark:text-[#38BDF8]" aria-hidden="true" />
            <span>{t.batterySaverActiveBanner}</span>
          </span>
          <button
            type="button"
            onClick={onToggleBatterySaver}
            className="min-h-[32px] px-2.5 rounded-lg bg-[#007BA7]/20 hover:bg-[#007BA7]/35 font-semibold shrink-0"
          >
            {settings.language === 'ta' ? 'நிறுத்து' : 'Turn Off'}
          </button>
        </div>
      )}

      {/* Primary Live Telemetry Card */}
      <section className="rounded-3xl bg-white dark:bg-[#080A10] border border-slate-200 dark:border-[#1B2336] p-5 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.activeJourney} · {session.route.dataSourceLabel}
            </p>
            <div className="flex items-baseline gap-2.5 mt-1">
              <span className="font-mono-tabular text-2xl font-bold text-[#007BA7] dark:text-[#38BDF8]">
                {session.route.routeNumber}
              </span>
              <span className="font-display text-xl font-bold">
                {settings.language === 'ta'
                  ? session.destinationStop.nameTa
                  : session.destinationStop.nameEn}
              </span>
            </div>
          </div>

          <span className="text-xs font-mono-tabular text-slate-600 dark:text-slate-300 flex items-center gap-1.5 shrink-0">
            <Radio
              className={`w-4 h-4 ${
                gpsHealth === 'active'
                  ? 'text-[#007BA7] dark:text-[#38BDF8]'
                  : 'text-[#C81259] dark:text-[#FF4D94]'
              }`}
              aria-hidden="true"
            />
            {gpsHealth === 'active' ? t.gpsActive : gpsHealth.replace('_', ' ')}
          </span>
        </div>

        {/* Distance & Next Stop Grid */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-slate-100 dark:bg-[#040509] border border-slate-200 dark:border-[#1B2336] p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">{t.distanceRemaining}</p>
            <p className="font-mono-tabular text-2xl sm:text-3xl font-bold text-[#C81259] dark:text-[#FF4D94] mt-1">
              {formatDistance(remainingMeters, settings.language)}
            </p>
          </div>
          <div className="rounded-2xl bg-slate-100 dark:bg-[#040509] border border-slate-200 dark:border-[#1B2336] p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400">{t.nextStop}</p>
            <p className="font-display text-base sm:text-lg font-bold mt-1 truncate">
              {nextInfo
                ? settings.language === 'ta'
                  ? nextInfo.nextStop.nameTa
                  : nextInfo.nextStop.nameEn
                : '--'}
            </p>
            {nextInfo && (
              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular mt-0.5">
                {formatDistance(nextInfo.distanceToNextM, settings.language)}
              </p>
            )}
          </div>
        </div>

        {/* Honest ETA, Ticket Fare & Corridor Alignment */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400 pt-2 border-t border-slate-200 dark:border-[#1B2336]">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>
              <strong className="text-slate-800 dark:text-slate-200">{t.etaLabel}:</strong>{' '}
              {etaMins !== null ? `~${etaMins} min` : t.etaUnavailable}
            </span>
            <span className="inline-flex items-center gap-1 font-mono-tabular text-slate-800 dark:text-slate-200">
              <Ticket className="w-3.5 h-3.5 text-[#007BA7] dark:text-[#38BDF8] shrink-0" aria-hidden="true" />
              <span>
                {t.estimatedFareLabel}:{' '}
                <strong className="text-[#C81259] dark:text-[#FF4D94]">
                  ~₹{fareInfo.estimatedFareInr}
                </strong>{' '}
                <span className="text-slate-500 dark:text-slate-400">
                  ({fareInfo.distanceKm.toFixed(1)} km)
                </span>
              </span>
            </span>
          </div>
          <span className="font-mono-tabular">
            Corridor offset: {formatDistance(offRouteMeters, settings.language)} (
            {consecutiveOffRoute}/3 checks)
          </span>
        </div>

        {/* Live Delay Estimation from GPS Pace Analysis */}
        <div
          role="status"
          aria-live="polite"
          className={`rounded-2xl border p-3.5 text-xs space-y-1.5 ${
            delayEstimation.status === 'delayed'
              ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-700/60 text-amber-950 dark:text-amber-100'
              : delayEstimation.status === 'on_pace'
              ? 'bg-[#007BA7]/10 dark:bg-[#007BA7]/15 border-[#007BA7]/50 text-sky-950 dark:text-sky-100'
              : 'bg-slate-100 dark:bg-[#040509] border-slate-200 dark:border-[#1B2336] text-slate-700 dark:text-slate-300'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold flex items-center gap-1.5">
              {delayEstimation.status === 'insufficient_data' ? (
                <Clock className="w-4 h-4 shrink-0 text-slate-500" aria-hidden="true" />
              ) : (
                <Gauge
                  className={`w-4 h-4 shrink-0 ${
                    delayEstimation.status === 'delayed'
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-[#007BA7] dark:text-[#38BDF8]'
                  }`}
                  aria-hidden="true"
                />
              )}
              <span>{t.delayEstimationLabel}</span>
            </span>
            <span className="font-mono-tabular font-bold">
              {delayEstimation.status === 'delayed'
                ? settings.language === 'ta'
                  ? `+${delayEstimation.estimatedDelayMins} நிமிடம் தாமதம்`
                  : `+${delayEstimation.estimatedDelayMins} min slower`
                : delayEstimation.status === 'on_pace'
                ? settings.language === 'ta'
                  ? 'சரியான வேகம்'
                  : 'On pace'
                : settings.language === 'ta'
                ? 'தகவல் சேகரிப்பு'
                : 'Sampling GPS'}
            </span>
          </div>

          <p className="opacity-90">
            {settings.language === 'ta' ? delayEstimation.reasonTa : delayEstimation.reasonEn}
          </p>

          {delayEstimation.observedSpeedKmh !== null && (
            <p className="font-mono-tabular text-[11px] opacity-80">
              {settings.language === 'ta' ? 'தற்போதைய வேகம்' : 'Observed'}:{' '}
              {delayEstimation.observedSpeedKmh} km/h ·{' '}
              {settings.language === 'ta' ? 'வழக்கமான வேகம்' : 'Typical'}:{' '}
              {delayEstimation.typicalSpeedKmh} km/h
              {delayEstimation.observedRemainingMins !== null &&
              delayEstimation.typicalRemainingMins !== null
                ? ` · ~${delayEstimation.observedRemainingMins}m vs ~${delayEstimation.typicalRemainingMins}m`
                : ''}
            </p>
          )}
        </div>

        {/* Temporary Stop Override Banner during ride */}
        {tempOverride && (
          <div className="rounded-2xl bg-[#FF2E7E]/10 dark:bg-[#FF2E7E]/15 border border-[#FF2E7E]/60 p-3.5 text-xs space-y-1">
            <p className="font-semibold text-[#C81259] dark:text-[#FF4D94] flex items-center gap-1.5">
              <Navigation className="w-4 h-4 shrink-0" aria-hidden="true" />
              {t.tempStopShiftTitle} · {t.verifiedAuthorityLabel}
            </p>
            <p className="text-slate-700 dark:text-slate-300">
              {settings.language === 'ta'
                ? tempOverride.walkingDirectionsTa
                : tempOverride.walkingDirectionsEn}
            </p>
          </div>
        )}

        {/* Wake Me Up Alarm Quick Toggle */}
        <div className="rounded-2xl bg-slate-100 dark:bg-[#040509] border border-slate-200 dark:border-[#1B2336] px-3.5 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <AlarmClock
              className={`w-4 h-4 shrink-0 ${
                settings.wakeMeUpEnabled
                  ? 'text-[#C81259] dark:text-[#FF4D94]'
                  : 'text-slate-400'
              }`}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                {t.wakeMeUpLiveLabel}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {settings.wakeMeUpEnabled
                  ? t.wakeMeUpSilentBypassNote
                  : settings.language === 'ta'
                  ? 'இறுதி 200மீ அலாரம் நிறுத்தப்பட்டது'
                  : 'Final 200m escalating alarm muted'}
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.wakeMeUpEnabled}
            aria-label={t.wakeMeUpLiveLabel}
            onClick={onToggleWakeMeUp}
            className={`min-h-[36px] px-3.5 rounded-xl text-xs font-bold shrink-0 transition-colors ${
              settings.wakeMeUpEnabled
                ? 'bg-[#FF2E7E] text-black'
                : 'bg-slate-200 dark:bg-[#111726] text-slate-600 dark:text-slate-300'
            }`}
          >
            {settings.wakeMeUpEnabled ? 'ON' : 'OFF'}
          </button>
        </div>

        {/* Temporary Mute Voice Alerts (Session Only, Vibration Kept Active) */}
        <div
          className={`rounded-2xl border px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors ${
            session.voiceMutedForSession
              ? 'bg-[#FF2E7E]/10 dark:bg-[#FF2E7E]/15 border-[#FF2E7E]/60'
              : 'bg-slate-100 dark:bg-[#040509] border-slate-200 dark:border-[#1B2336]'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {session.voiceMutedForSession ? (
              <VolumeX
                className="w-4 h-4 shrink-0 text-[#C81259] dark:text-[#FF4D94]"
                aria-hidden="true"
              />
            ) : (
              <Volume2
                className="w-4 h-4 shrink-0 text-[#007BA7] dark:text-[#38BDF8]"
                aria-hidden="true"
              />
            )}
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                {t.muteVoiceSessionLabel}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {session.voiceMutedForSession
                  ? t.muteVoiceSessionActiveDesc
                  : t.muteVoiceSessionIdleDesc}
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={Boolean(session.voiceMutedForSession)}
            aria-label={t.muteVoiceSessionLabel}
            onClick={onToggleSessionVoiceMute}
            className={`min-h-[36px] px-3.5 rounded-xl text-xs font-bold shrink-0 transition-colors ${
              session.voiceMutedForSession
                ? 'bg-[#FF2E7E] text-black'
                : 'bg-slate-200 dark:bg-[#111726] text-slate-600 dark:text-slate-300'
            }`}
          >
            {session.voiceMutedForSession ? 'ON' : 'OFF'}
          </button>
        </div>

        {/* Primary Confirm Alighting Button */}
        <button
          type="button"
          onClick={onGotDown}
          className="w-full min-h-[52px] rounded-2xl bg-[#FF2E7E] hover:bg-[#FF4D94] text-black font-display font-bold text-base flex items-center justify-center gap-2 transition-colors active:scale-[0.99]"
        >
          <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
          <span>{t.iGotDown}</span>
        </button>
      </section>

      {/* Built-in Field Test & GPS/Network Failure Simulator */}
      <section className="rounded-3xl bg-white dark:bg-[#080A10] border border-slate-200 dark:border-[#1B2336] p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-[#007BA7] dark:text-[#38BDF8]" aria-hidden="true" />
            <span>{t.fieldTestTitle}</span>
          </h3>
          <button
            type="button"
            onClick={onToggleSimOffline}
            aria-pressed={simulatedOffline}
            className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors ${
              simulatedOffline
                ? 'bg-[#FF2E7E] text-black'
                : 'bg-slate-100 dark:bg-[#111726] text-slate-700 dark:text-slate-300'
            }`}
          >
            {simulatedOffline ? 'Offline Test: ON' : 'Test Offline Mode'}
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {(
            [
              { id: 'sim_normal', label: t.simNormal },
              { id: 'sim_slow_traffic', label: t.simSlowTraffic },
              { id: 'sim_wrong_bus', label: t.simWrongBus },
              { id: 'sim_gps_loss', label: t.simGpsLoss },
              { id: 'live_gps', label: t.simLiveGps },
            ] as { id: GpsSourceMode; label: string }[]
          ).map((mode) => {
            const active = gpsSourceMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => onChangeGpsMode(mode.id)}
                aria-pressed={active}
                className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                  active
                    ? 'bg-[#007BA7] border-[#38BDF8] text-white'
                    : 'bg-slate-50 dark:bg-[#040509] border-slate-200 dark:border-[#1B2336] hover:border-[#007BA7]'
                }`}
              >
                {mode.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-xs text-slate-500 dark:text-slate-400 mr-1">
            {t.jumpNearStop}:
          </span>
          <button
            type="button"
            onClick={() => onJumpNearStop(settings.alertDistances.earlyMeters - 60)}
            className="min-h-[36px] px-3 rounded-lg bg-slate-100 dark:bg-[#111726] hover:bg-[#007BA7] hover:text-white text-xs font-mono-tabular transition-colors"
          >
            {settings.alertDistances.earlyMeters}m
          </button>
          <button
            type="button"
            onClick={() => onJumpNearStop(settings.alertDistances.approachingMeters - 40)}
            className="min-h-[36px] px-3 rounded-lg bg-slate-100 dark:bg-[#111726] hover:bg-[#007BA7] hover:text-white text-xs font-mono-tabular transition-colors"
          >
            {settings.alertDistances.approachingMeters}m
          </button>
          <button
            type="button"
            onClick={() => onJumpNearStop(settings.alertDistances.finalMeters - 30)}
            className="min-h-[36px] px-3 rounded-lg bg-[#FF2E7E]/20 text-[#C81259] dark:text-[#FF4D94] hover:bg-[#FF2E7E] hover:text-black text-xs font-mono-tabular font-semibold transition-colors"
          >
            {settings.alertDistances.finalMeters}m (Final)
          </button>
        </div>
      </section>
    </div>
  );
};

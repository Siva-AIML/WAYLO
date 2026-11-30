import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Gauge,
  MapPin,
  MessageSquarePlus,
  Route as RouteIcon,
  ShieldCheck,
  Ticket,
  Users,
} from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations.ts';
import type {
  AppSettings,
  BusRoute,
  BusStop,
  CrowdednessLevel,
  JourneySummary,
} from '../types/transit.ts';
import { calculateEstimatedTicketFare } from '../utils/fare.ts';
import { formatDistance } from '../utils/geo.ts';

interface JourneySummaryModalProps {
  settings: AppSettings;
  summary: JourneySummary | null;
  allStops?: BusStop[];
  onClose: () => void;
  onOpenFeedback: () => void;
  onSubmitCrowdedness: (route: BusRoute, level: CrowdednessLevel) => Promise<void> | void;
}

function formatJourneyDuration(durationMs: number, lang: AppSettings['language']): string {
  const totalSec = Math.max(1, Math.round(durationMs / 1000));
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;

  if (hours > 0) {
    return lang === 'ta' ? `${hours}ம ${mins}நி` : `${hours}h ${mins}m`;
  }
  if (mins > 0) {
    return lang === 'ta' ? `${mins}நி ${secs}வி` : `${mins}m ${secs}s`;
  }
  return lang === 'ta' ? `${secs} வி` : `${secs}s`;
}

export const JourneySummaryModal: React.FC<JourneySummaryModalProps> = ({
  settings,
  summary,
  allStops,
  onClose,
  onOpenFeedback,
  onSubmitCrowdedness,
}) => {
  const [selectedCrowd, setSelectedCrowd] = useState<CrowdednessLevel | null>(null);
  const [submittingCrowd, setSubmittingCrowd] = useState(false);
  const [crowdSaved, setCrowdSaved] = useState(false);

  useEffect(() => {
    setSelectedCrowd(null);
    setSubmittingCrowd(false);
    setCrowdSaved(false);
  }, [summary?.completedAt]);

  if (!summary) return null;

  const t = TRANSLATIONS[settings.language];
  const lang = settings.language;

  const handleSelectCrowd = async (level: CrowdednessLevel) => {
    if (submittingCrowd || crowdSaved) return;
    setSelectedCrowd(level);
    setSubmittingCrowd(true);
    try {
      await onSubmitCrowdedness(summary.route, level);
      setCrowdSaved(true);
    } finally {
      setSubmittingCrowd(false);
    }
  };

  const crowdOptions: {
    level: CrowdednessLevel;
    label: string;
    desc: string;
    activeClass: string;
    idleClass: string;
  }[] = [
    {
      level: 'low',
      label: t.crowdednessLow,
      desc: t.crowdednessLowDesc,
      activeClass:
        'bg-[#007BA7]/15 dark:bg-[#007BA7]/25 border-[#007BA7] text-[#005B7F] dark:text-[#7DD3FC]',
      idleClass:
        'bg-white dark:bg-[#080A10] border-slate-200 dark:border-[#1B2336] hover:border-[#007BA7] text-slate-900 dark:text-slate-100',
    },
    {
      level: 'medium',
      label: t.crowdednessMedium,
      desc: t.crowdednessMediumDesc,
      activeClass:
        'bg-amber-100 dark:bg-amber-950/50 border-amber-500 text-amber-950 dark:text-amber-200',
      idleClass:
        'bg-white dark:bg-[#080A10] border-slate-200 dark:border-[#1B2336] hover:border-amber-500 text-slate-900 dark:text-slate-100',
    },
    {
      level: 'high',
      label: t.crowdednessHigh,
      desc: t.crowdednessHighDesc,
      activeClass:
        'bg-orange-100 dark:bg-orange-950/50 border-orange-500 text-orange-950 dark:text-orange-200',
      idleClass:
        'bg-white dark:bg-[#080A10] border-slate-200 dark:border-[#1B2336] hover:border-orange-500 text-slate-900 dark:text-slate-100',
    },
  ];

  const boardingName =
    lang === 'ta' ? summary.boardingStop.nameTa : summary.boardingStop.nameEn;
  const destName =
    lang === 'ta' ? summary.destinationStop.nameTa : summary.destinationStop.nameEn;

  const hasDeviations = summary.deviationCount > 0;
  const hasDelays = summary.delayEventsCount > 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="journey-summary-heading"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-6"
    >
      <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#080A10] border border-slate-200 dark:border-[#1B2336] text-slate-950 dark:text-slate-100 p-5 sm:p-6 space-y-5 shadow-2xl max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start gap-3">
          <div className="w-12 h-12 rounded-2xl bg-[#FF2E7E] text-black flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <h2
              id="journey-summary-heading"
              className="font-display text-xl font-bold leading-snug"
            >
              {t.journeySummaryTitle}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex flex-wrap items-center gap-1.5">
              <span className="font-mono-tabular font-bold text-[#007BA7] dark:text-[#38BDF8]">
                Bus {summary.route.routeNumber}
              </span>
              <span>·</span>
              <span className="truncate">{boardingName}</span>
              <ArrowRight className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span className="truncate font-semibold text-slate-700 dark:text-slate-200">
                {destName}
              </span>
            </p>
          </div>
        </div>

        {/* Distance, Duration & Estimated Ticket Fare Metrics */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-slate-100 dark:bg-[#040509] border border-slate-200 dark:border-[#1B2336] p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <RouteIcon className="w-3.5 h-3.5 text-[#007BA7] dark:text-[#38BDF8]" aria-hidden="true" />
              <span>{t.totalDistanceLabel}</span>
            </p>
            <p className="font-mono-tabular text-2xl sm:text-3xl font-bold text-[#C81259] dark:text-[#FF4D94] mt-1.5">
              {summary.distanceTraveledMeters > 0
                ? formatDistance(summary.distanceTraveledMeters, lang)
                : lang === 'ta'
                ? '0 மீ'
                : '0 m'}
            </p>
          </div>

          <div className="rounded-2xl bg-slate-100 dark:bg-[#040509] border border-slate-200 dark:border-[#1B2336] p-4">
            <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#007BA7] dark:text-[#38BDF8]" aria-hidden="true" />
              <span>{t.journeyDurationLabel}</span>
            </p>
            <p className="font-mono-tabular text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1.5">
              {formatJourneyDuration(summary.durationMs, lang)}
            </p>
          </div>
        </div>

        {(() => {
          const fareInfo = calculateEstimatedTicketFare({
            boardingStop: summary.boardingStop,
            destinationStop: summary.destinationStop,
            route: summary.route,
            allStops,
            farePerKmInr: settings.farePerKmInr,
          });
          return (
            <div className="rounded-2xl bg-slate-100 dark:bg-[#040509] border border-slate-200 dark:border-[#1B2336] px-4 py-3 flex items-center justify-between gap-3">
              <span className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-2 font-semibold">
                <Ticket className="w-4 h-4 text-[#C81259] dark:text-[#FF4D94] shrink-0" aria-hidden="true" />
                <span>{t.estimatedFareLabel}</span>
              </span>
              <span className="font-mono-tabular text-sm font-bold text-[#C81259] dark:text-[#FF4D94]">
                ~₹{fareInfo.estimatedFareInr}{' '}
                <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                  ({fareInfo.distanceKm.toFixed(1)} km @ ₹{fareInfo.farePerKmInr.toFixed(1)}/km)
                </span>
              </span>
            </div>
          );
        })()}

        {/* Deviations & Delays Brief Report */}
        <div className="rounded-2xl bg-slate-50 dark:bg-[#040509] border border-slate-200 dark:border-[#1B2336] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {t.rideReportHeading}
            </h3>
            <span className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400">
              {summary.gpsSamplesCount} GPS {lang === 'ta' ? 'அளவீடுகள்' : 'samples'}
            </span>
          </div>

          {/* Deviation Finding */}
          <div
            className={`rounded-xl border p-3 text-xs flex items-start gap-2.5 ${
              hasDeviations
                ? 'bg-orange-50 dark:bg-orange-950/30 border-orange-300 dark:border-orange-700/60 text-orange-900 dark:text-orange-200'
                : 'bg-[#007BA7]/10 dark:bg-[#007BA7]/15 border-[#007BA7]/40 text-[#005B7F] dark:text-[#7DD3FC]'
            }`}
          >
            {hasDeviations ? (
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-orange-500" aria-hidden="true" />
            ) : (
              <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-[#007BA7] dark:text-[#38BDF8]" aria-hidden="true" />
            )}
            <div>
              <p className="font-semibold">
                {hasDeviations
                  ? lang === 'ta'
                    ? `${summary.deviationCount} வழிமாற்ற எச்சரிக்கை பதிவானது`
                    : `${summary.deviationCount} route deviation warning${
                        summary.deviationCount === 1 ? '' : 's'
                      } triggered`
                  : lang === 'ta'
                  ? 'வழிமாற்றம் எதுவும் இல்லை'
                  : 'No route deviations detected'}
              </p>
              <p className="opacity-85 mt-0.5">
                {hasDeviations
                  ? lang === 'ta'
                    ? `அதிகபட்ச விலகல்: ${formatDistance(summary.maxOffRouteMeters, lang)}.`
                    : `Peak corridor offset reached ${formatDistance(summary.maxOffRouteMeters, lang)}.`
                  : lang === 'ta'
                  ? `பேருந்து ${summary.route.routeNumber} வழித்தடத்திலேயே பயணித்தது.`
                  : `Bus stayed along the Bus ${summary.route.routeNumber} corridor.`}
              </p>
            </div>
          </div>

          {/* Delay Finding */}
          <div
            className={`rounded-xl border p-3 text-xs flex items-start gap-2.5 ${
              hasDelays
                ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-700/60 text-amber-900 dark:text-amber-200'
                : 'bg-[#007BA7]/10 dark:bg-[#007BA7]/15 border-[#007BA7]/40 text-[#005B7F] dark:text-[#7DD3FC]'
            }`}
          >
            <Gauge
              className={`w-4 h-4 shrink-0 mt-0.5 ${
                hasDelays ? 'text-amber-500' : 'text-[#007BA7] dark:text-[#38BDF8]'
              }`}
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold">
                {hasDelays
                  ? lang === 'ta'
                    ? `${summary.delayEventsCount} தாமத நிலை பதிவானது`
                    : `${summary.delayEventsCount} slowdown period${
                        summary.delayEventsCount === 1 ? '' : 's'
                      } encountered`
                  : lang === 'ta'
                  ? 'குறிப்பிடத்தக்க தாமதம் இல்லை'
                  : 'No significant delays encountered'}
              </p>
              <p className="opacity-85 mt-0.5">
                {hasDelays
                  ? lang === 'ta'
                    ? `சராசரி வேகத்தை விட அதிகபட்சம் ~${summary.maxEstimatedDelayMins} நிமிடம் தாமதம் கணிக்கப்பட்டது.`
                    : `Pace slowed by up to ~${summary.maxEstimatedDelayMins} min compared to typical route duration.`
                  : lang === 'ta'
                  ? 'வழக்கமான நேரத்திற்குள் பயணம் முடிந்தது.'
                  : 'Observed GPS pace stayed aligned with typical route duration.'}
              </p>
            </div>
          </div>

          {summary.tempStopUsed && (
            <div className="rounded-xl border border-yellow-300 dark:border-yellow-700/60 bg-yellow-50 dark:bg-yellow-950/25 p-3 text-xs text-yellow-900 dark:text-yellow-200 flex items-start gap-2.5">
              <MapPin className="w-4 h-4 shrink-0 mt-0.5 text-yellow-500" aria-hidden="true" />
              <div>
                <p className="font-semibold">{t.tempStopShiftTitle}</p>
                <p className="opacity-85 mt-0.5">
                  {lang === 'ta'
                    ? summary.tempStopUsed.walkingDirectionsTa
                    : summary.tempStopUsed.walkingDirectionsEn}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Bus Crowdedness Report */}
        <div className="rounded-2xl bg-slate-50 dark:bg-[#040509] border border-slate-200 dark:border-[#1B2336] p-4 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-[#007BA7] dark:text-[#38BDF8]" aria-hidden="true" />
                <span>{t.crowdednessQuestion}</span>
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {t.crowdednessHint}
              </p>
            </div>
          </div>

          <div
            role="group"
            aria-label={t.crowdednessQuestion}
            className="grid grid-cols-3 gap-2"
          >
            {crowdOptions.map((opt) => {
              const isSelected = selectedCrowd === opt.level;
              return (
                <button
                  key={opt.level}
                  type="button"
                  disabled={submittingCrowd || (crowdSaved && !isSelected)}
                  onClick={() => handleSelectCrowd(opt.level)}
                  aria-pressed={isSelected}
                  className={`min-h-[58px] rounded-xl border p-2.5 text-left transition-colors disabled:opacity-55 ${
                    isSelected ? opt.activeClass : opt.idleClass
                  }`}
                >
                  <span className="block font-display text-xs sm:text-sm font-bold leading-tight">
                    {opt.label}
                  </span>
                  <span className="block text-[11px] opacity-80 mt-0.5 leading-tight">
                    {opt.desc}
                  </span>
                </button>
              );
            })}
          </div>

          {crowdSaved && (
            <p
              role="status"
              className="text-xs font-semibold text-[#C81259] dark:text-[#FF4D94] flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{t.crowdednessSaved}</span>
            </p>
          )}
        </div>

        {/* Actions */}
        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[52px] rounded-2xl bg-[#FF2E7E] hover:bg-[#FF4D94] text-black font-display font-bold text-base flex items-center justify-center gap-2 transition-colors"
          >
            <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
            <span>{t.summaryDoneCta}</span>
          </button>

          <button
            type="button"
            onClick={onOpenFeedback}
            className="w-full min-h-[46px] rounded-2xl bg-slate-100 dark:bg-[#111726] hover:bg-slate-200 dark:hover:bg-[#1B2336] text-slate-800 dark:text-slate-200 font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
          >
            <MessageSquarePlus className="w-4 h-4" aria-hidden="true" />
            <span>{t.summaryFeedbackCta}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

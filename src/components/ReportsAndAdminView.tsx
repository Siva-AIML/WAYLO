import React, { useState } from 'react';
import { ShieldAlert, ShieldCheck, Send, PlusCircle, Trash2, Megaphone } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations.ts';
import type {
  AppSettings,
  AuthorityAlert,
  AuthorityAlertCategory,
  BusRoute,
  BusStop,
  DiversionReport,
  TemporaryStopOverride,
} from '../types/transit.ts';

interface ReportsAndAdminViewProps {
  settings: AppSettings;
  routes: BusRoute[];
  stops: BusStop[];
  reports: DiversionReport[];
  tempOverrides: TemporaryStopOverride[];
  authorityAlerts: AuthorityAlert[];
  isOffline: boolean;
  onSubmitReport: (payload: {
    routeId: string;
    routeNumber: string;
    reportType: 'route_diversion' | 'temp_stop_shift' | 'wrong_stop_info' | 'feedback';
    description: string;
    locationNote: string;
  }) => Promise<void>;
  onPublishAuthorityOverride: (payload: {
    stopId: string;
    tempLat: number;
    tempLng: number;
    walkingDistanceM: number;
    walkingDirectionsEn: string;
    walkingDirectionsTa: string;
    reasonEn: string;
    reasonTa: string;
    authorityName: string;
  }) => Promise<void>;
  onClearAuthorityOverride: (stopId: string) => Promise<void>;
  onCreateRoute: (payload: {
    routeNumber: string;
    corridorEn: string;
    corridorTa: string;
    originStopId: string;
    destinationStopId: string;
    estimatedDurationMins: number;
  }) => Promise<void>;
  onPublishAuthorityAlert: (payload: {
    category: AuthorityAlertCategory;
    titleEn: string;
    messageEn: string;
    affectedRoutes: string[];
    authorityName: string;
  }) => Promise<void>;
  onClearAuthorityAlert: (alertId: string) => Promise<void>;
}

export const ReportsAndAdminView: React.FC<ReportsAndAdminViewProps> = ({
  settings,
  routes,
  stops,
  reports,
  tempOverrides,
  authorityAlerts,
  isOffline,
  onSubmitReport,
  onPublishAuthorityOverride,
  onClearAuthorityOverride,
  onCreateRoute,
  onPublishAuthorityAlert,
  onClearAuthorityAlert,
}) => {
  const t = TRANSLATIONS[settings.language];
  const [activeTab, setActiveTab] = useState<'rider' | 'admin'>('rider');

  // Rider report form
  const [reportRouteId, setReportRouteId] = useState(routes[0]?.id ?? '');
  const [reportType, setReportType] = useState<
    'route_diversion' | 'temp_stop_shift' | 'wrong_stop_info' | 'feedback'
  >('route_diversion');
  const [locationNote, setLocationNote] = useState('');
  const [description, setDescription] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Admin temporary stop shift form
  const [adminStopId, setAdminStopId] = useState(stops[0]?.id ?? 't_nagar');
  const [walkDistM, setWalkDistM] = useState('160');
  const [walkDirEn, setWalkDirEn] = useState(
    'Walk 160m north past the junction toward the temporary shelter.'
  );
  const [reasonEn, setReasonEn] = useState('Stormwater drain construction at primary stop bay.');
  const [authorityName, setAuthorityName] = useState('MTC Traffic Control (Demo Admin)');

  // Admin add route form
  const [newRouteNum, setNewRouteNum] = useState('');
  const [newOriginId, setNewOriginId] = useState(stops[0]?.id ?? '');
  const [newDestId, setNewDestId] = useState(stops[12]?.id ?? stops[1]?.id ?? '');
  const [newCorridorEn, setNewCorridorEn] = useState('');
  const [newDuration, setNewDuration] = useState('35');

  // Admin authority alert form
  const [alertCategory, setAlertCategory] = useState<AuthorityAlertCategory>('major_delay');
  const [alertTitle, setAlertTitle] = useState('');
  const [alertMessage, setAlertMessage] = useState('');
  const [alertRoutesText, setAlertRoutesText] = useState('29C, 5B');

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const route = routes.find((r) => r.id === reportRouteId) ?? routes[0];
    if (!route || description.trim().length < 5) {
      setStatusMessage('Please enter at least 5 characters describing the issue.');
      return;
    }
    setSubmitting(true);
    setStatusMessage(null);
    try {
      await onSubmitReport({
        routeId: route.id,
        routeNumber: route.routeNumber,
        reportType,
        description,
        locationNote,
      });
      setDescription('');
      setLocationNote('');
      setStatusMessage(
        isOffline
          ? 'Saved locally offline — will sync automatically when internet returns.'
          : 'Report submitted and marked as Unverified Rider Report.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handlePublishOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    const stop = stops.find((s) => s.id === adminStopId);
    if (!stop) return;
    setSubmitting(true);
    setStatusMessage(null);
    try {
      await onPublishAuthorityOverride({
        stopId: stop.id,
        tempLat: Number((stop.lat + 0.0014).toFixed(5)),
        tempLng: Number((stop.lng + 0.0009).toFixed(5)),
        walkingDistanceM: Number(walkDistM) || 150,
        walkingDirectionsEn: walkDirEn,
        walkingDirectionsTa: walkDirEn,
        reasonEn,
        reasonTa: reasonEn,
        authorityName,
      });
      setStatusMessage(`Published verified temporary stop update for ${stop.nameEn}.`);
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Failed to publish update');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddRoute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRouteNum.trim() || newOriginId === newDestId) {
      setStatusMessage('Enter a bus number and select different origin & destination stops.');
      return;
    }
    setSubmitting(true);
    setStatusMessage(null);
    try {
      await onCreateRoute({
        routeNumber: newRouteNum,
        corridorEn: newCorridorEn,
        corridorTa: newCorridorEn,
        originStopId: newOriginId,
        destinationStopId: newDestId,
        estimatedDurationMins: Number(newDuration) || 30,
      });
      setNewRouteNum('');
      setNewCorridorEn('');
      setStatusMessage('Added new authority route to dataset.');
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Failed to add route');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePublishAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (alertTitle.trim().length < 4 || alertMessage.trim().length < 6) {
      setStatusMessage('Enter an official alert title and message.');
      return;
    }
    setSubmitting(true);
    setStatusMessage(null);
    try {
      const parsedRoutes = alertRoutesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      await onPublishAuthorityAlert({
        category: alertCategory,
        titleEn: alertTitle,
        messageEn: alertMessage,
        affectedRoutes: parsedRoutes,
        authorityName,
      });
      setAlertTitle('');
      setAlertMessage('');
      setStatusMessage('Published official transport authority alert.');
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Failed to publish authority alert');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 className="font-display text-xl font-bold">{t.reportsTitle}</h2>
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200 dark:bg-[#040509] border border-transparent dark:border-[#1B2336] w-fit">
          <button
            type="button"
            onClick={() => setActiveTab('rider')}
            className={`min-h-[40px] px-3.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'rider'
                ? 'bg-white dark:bg-[#007BA7] text-slate-950 dark:text-white'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {t.riderReportTab}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('admin')}
            className={`min-h-[40px] px-3.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'admin'
                ? 'bg-white dark:bg-[#007BA7] text-slate-950 dark:text-white'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {t.authorityAdminTab}
          </button>
        </div>
      </div>

      {statusMessage && (
        <div className="rounded-2xl bg-[#007BA7]/10 dark:bg-[#007BA7]/15 border border-[#007BA7]/40 px-4 py-3 text-xs text-[#005B7F] dark:text-[#7DD3FC]">
          {statusMessage}
        </div>
      )}

      {activeTab === 'rider' ? (
        <div className="space-y-5">
          <form
            onSubmit={handleReportSubmit}
            className="rounded-3xl bg-white dark:bg-[#080A10] border border-slate-200 dark:border-[#1B2336] p-5 space-y-4"
          >
            <p className="text-xs text-amber-700 dark:text-amber-300">
              Rider submissions are strictly marked as unverified reports until confirmed by a transit authority.
            </p>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                  Bus Route
                </label>
                <select
                  value={reportRouteId}
                  onChange={(e) => setReportRouteId(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl bg-slate-100 dark:bg-[#040509] border border-slate-200 dark:border-[#1B2336] px-3 text-sm"
                >
                  {routes.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.routeNumber} — {r.corridorEn}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                  Report Type
                </label>
                <select
                  value={reportType}
                  onChange={(e) =>
                    setReportType(
                      e.target.value as
                        | 'route_diversion'
                        | 'temp_stop_shift'
                        | 'wrong_stop_info'
                        | 'feedback'
                    )
                  }
                  className="w-full min-h-[44px] rounded-xl bg-slate-100 dark:bg-[#040509] border border-slate-200 dark:border-[#1B2336] px-3 text-sm"
                >
                  <option value="route_diversion">Route Diversion</option>
                  <option value="temp_stop_shift">Temporary Stop Shift</option>
                  <option value="wrong_stop_info">Incorrect Stop Info</option>
                  <option value="feedback">App Feedback</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                Junction / Landmark
              </label>
              <input
                type="text"
                value={locationNote}
                onChange={(e) => setLocationNote(e.target.value)}
                placeholder="e.g. Near Gemini Flyover Northbound"
                className="w-full min-h-[44px] rounded-xl bg-slate-100 dark:bg-[#040509] border border-slate-200 dark:border-[#1B2336] px-3 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                What changed?
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the diversion or stop change clearly..."
                className="w-full rounded-xl bg-slate-100 dark:bg-[#040509] border border-slate-200 dark:border-[#1B2336] p-3 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[48px] rounded-xl bg-[#007BA7] hover:bg-[#0090C1] text-white font-display font-bold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>{t.submitReport}</span>
            </button>
          </form>

          {/* Feed separating Verified vs Unverified */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300">
              Active Stop Shifts & Rider Reports
            </h3>

            {tempOverrides.map((ov) => (
              <div
                key={ov.id}
                className="rounded-2xl bg-white dark:bg-[#080A10] border border-[#007BA7]/50 p-4 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#007BA7] dark:text-[#38BDF8] flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                    {t.verifiedAuthorityLabel}
                  </span>
                  <span className="text-slate-500 font-mono-tabular">
                    {ov.authorityName}
                  </span>
                </div>
                <p className="font-semibold text-sm">
                  {ov.originalNameEn} (Shifted {ov.walkingDistanceM}m)
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {ov.walkingDirectionsEn}
                </p>
              </div>
            ))}

            {reports.map((rep) => (
              <div
                key={rep.id}
                className="rounded-2xl bg-white dark:bg-[#080A10] border border-slate-200 dark:border-[#1B2336] p-4 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4" aria-hidden="true" />
                    {t.unverifiedReportLabel}
                  </span>
                  <span className="text-slate-500 font-mono-tabular">
                    Bus {rep.routeNumber} · {rep.synced ? 'Synced' : 'Queued Offline'}
                  </span>
                </div>
                <p className="text-sm">{rep.description}</p>
                {rep.locationNote && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Location: {rep.locationNote}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <form
            onSubmit={handlePublishOverride}
            className="rounded-3xl bg-white dark:bg-[#080A10] border border-slate-200 dark:border-[#1B2336] p-5 space-y-4"
          >
            <h3 className="font-display text-base font-bold">
              Publish Verified Temporary Stop Relocation
            </h3>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                  Target Bus Stop
                </label>
                <select
                  value={adminStopId}
                  onChange={(e) => setAdminStopId(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl bg-slate-100 dark:bg-[#040509] border border-slate-200 dark:border-[#1B2336] px-3 text-sm"
                >
                  {stops.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nameEn}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                  Walking Shift Distance (m)
                </label>
                <input
                  type="number"
                  value={walkDistM}
                  onChange={(e) => setWalkDistM(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl bg-slate-100 dark:bg-[#040509] border border-slate-200 dark:border-[#1B2336] px-3 text-sm font-mono-tabular"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                Walking Directions to Temporary Stop
              </label>
              <input
                type="text"
                value={walkDirEn}
                onChange={(e) => setWalkDirEn(e.target.value)}
                className="w-full min-h-[44px] rounded-xl bg-slate-100 dark:bg-[#040509] border border-slate-200 dark:border-[#1B2336] px-3 text-sm"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                  Official Reason
                </label>
                <input
                  type="text"
                  value={reasonEn}
                  onChange={(e) => setReasonEn(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl bg-slate-100 dark:bg-[#040509] border border-slate-200 dark:border-[#1B2336] px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                  Authority Name
                </label>
                <input
                  type="text"
                  value={authorityName}
                  onChange={(e) => setAuthorityName(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl bg-slate-100 dark:bg-[#040509] border border-slate-200 dark:border-[#1B2336] px-3 text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || isOffline}
              className="w-full min-h-[48px] rounded-xl bg-[#FF2E7E] hover:bg-[#FF4D94] text-black font-display font-bold text-sm transition-colors disabled:opacity-50"
            >
              Publish Verified Stop Shift
            </button>

            {tempOverrides.length > 0 && (
              <div className="pt-3 border-t border-slate-200 dark:border-[#1B2336] space-y-2">
                <p className="text-xs font-semibold text-slate-500">Active Overrides</p>
                {tempOverrides.map((ov) => (
                  <div
                    key={ov.id}
                    className="flex items-center justify-between gap-2 text-xs bg-slate-100 dark:bg-[#040509] px-3 py-2 rounded-xl"
                  >
                    <span>
                      {ov.originalNameEn} ({ov.walkingDistanceM}m)
                    </span>
                    <button
                      type="button"
                      onClick={() => onClearAuthorityOverride(ov.stopId)}
                      className="min-h-[36px] px-2.5 rounded-lg text-red-500 hover:bg-red-500/10 flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Clear
                    </button>
                  </div>
                ))}
              </div>
            )}
          </form>

          <form
            onSubmit={handleAddRoute}
            className="rounded-3xl bg-white dark:bg-[#080A10] border border-slate-200 dark:border-[#1B2336] p-5 space-y-4"
          >
            <h3 className="font-display text-base font-bold">Add Official / Custom Route</h3>
            <div className="grid sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={newRouteNum}
                onChange={(e) => setNewRouteNum(e.target.value)}
                placeholder="Route No (e.g. M70)"
                className="min-h-[44px] rounded-xl bg-slate-100 dark:bg-[#040509] border border-slate-200 dark:border-[#1B2336] px-3 text-sm"
              />
              <input
                type="number"
                value={newDuration}
                onChange={(e) => setNewDuration(e.target.value)}
                placeholder="Duration mins"
                className="min-h-[44px] rounded-xl bg-slate-100 dark:bg-[#040509] border border-slate-200 dark:border-[#1B2336] px-3 text-sm font-mono-tabular"
              />
              <select
                value={newOriginId}
                onChange={(e) => setNewOriginId(e.target.value)}
                className="min-h-[44px] rounded-xl bg-slate-100 dark:bg-[#040509] border border-slate-200 dark:border-[#1B2336] px-3 text-sm"
              >
                {stops.map((s) => (
                  <option key={s.id} value={s.id}>
                    From: {s.nameEn}
                  </option>
                ))}
              </select>
              <select
                value={newDestId}
                onChange={(e) => setNewDestId(e.target.value)}
                className="min-h-[44px] rounded-xl bg-slate-100 dark:bg-[#040509] border border-slate-200 dark:border-[#1B2336] px-3 text-sm"
              >
                {stops.map((s) => (
                  <option key={s.id} value={s.id}>
                    To: {s.nameEn}
                  </option>
                ))}
              </select>
            </div>
            <input
              type="text"
              value={newCorridorEn}
              onChange={(e) => setNewCorridorEn(e.target.value)}
              placeholder="Corridor description (e.g. Via Guindy & Inner Ring Rd)"
              className="w-full min-h-[44px] rounded-xl bg-slate-100 dark:bg-[#040509] border border-slate-200 dark:border-[#1B2336] px-3 text-sm"
            />
            <button
              type="submit"
              disabled={submitting || isOffline}
              className="w-full min-h-[48px] rounded-xl bg-[#007BA7] hover:bg-[#0090C1] text-white font-display font-bold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
            >
              <PlusCircle className="w-4 h-4" aria-hidden="true" />
              <span>Add Route to Catalog</span>
            </button>
          </form>

          <form
            onSubmit={handlePublishAlert}
            className="rounded-3xl bg-white dark:bg-[#080A10] border border-slate-200 dark:border-[#1B2336] p-5 space-y-4"
          >
            <h3 className="font-display text-base font-bold flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-amber-500" aria-hidden="true" />
              <span>Broadcast Official Authority Alert</span>
            </h3>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                  Alert Category
                </label>
                <select
                  value={alertCategory}
                  onChange={(e) => setAlertCategory(e.target.value as AuthorityAlertCategory)}
                  className="w-full min-h-[44px] rounded-xl bg-slate-100 dark:bg-[#040509] border border-slate-200 dark:border-[#1B2336] px-3 text-sm"
                >
                  <option value="strike">Transit Strike</option>
                  <option value="road_block">Road Block</option>
                  <option value="major_delay">Major Delay</option>
                  <option value="service_notice">Service Notice</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                  Affected Routes (comma-separated)
                </label>
                <input
                  type="text"
                  value={alertRoutesText}
                  onChange={(e) => setAlertRoutesText(e.target.value)}
                  placeholder="e.g. 29C, 5B"
                  className="w-full min-h-[44px] rounded-xl bg-slate-100 dark:bg-[#040509] border border-slate-200 dark:border-[#1B2336] px-3 text-sm font-mono-tabular"
                />
              </div>
            </div>
            <input
              type="text"
              value={alertTitle}
              onChange={(e) => setAlertTitle(e.target.value)}
              placeholder="Headline (e.g. Mount Road Closure Near Spencer Plaza)"
              className="w-full min-h-[44px] rounded-xl bg-slate-100 dark:bg-[#040509] border border-slate-200 dark:border-[#1B2336] px-3 text-sm"
            />
            <textarea
              rows={2}
              value={alertMessage}
              onChange={(e) => setAlertMessage(e.target.value)}
              placeholder="Details for riders (diversions, expected delay, or strike advisory)..."
              className="w-full rounded-xl bg-slate-100 dark:bg-[#040509] border border-slate-200 dark:border-[#1B2336] p-3 text-sm"
            />
            <button
              type="submit"
              disabled={submitting || isOffline}
              className="w-full min-h-[48px] rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
            >
              <Megaphone className="w-4 h-4" aria-hidden="true" />
              <span>Publish Authority Alert</span>
            </button>

            {authorityAlerts.length > 0 && (
              <div className="pt-3 border-t border-slate-200 dark:border-[#1B2336] space-y-2">
                <p className="text-xs font-semibold text-slate-500">Active Authority Alerts</p>
                {authorityAlerts.map((alert) => (
                  <div
                    key={alert.id}
                    className="flex items-center justify-between gap-2 text-xs bg-slate-100 dark:bg-[#040509] px-3 py-2 rounded-xl"
                  >
                    <span className="truncate font-medium">{alert.titleEn}</span>
                    <button
                      type="button"
                      onClick={() => onClearAuthorityAlert(alert.id)}
                      className="min-h-[36px] px-2.5 rounded-lg text-red-500 hover:bg-red-500/10 flex items-center gap-1 shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Clear
                    </button>
                  </div>
                ))}
              </div>
            )}
          </form>
        </div>
      )}
    </div>
  );
};

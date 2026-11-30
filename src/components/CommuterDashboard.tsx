import React, { useMemo, useState } from 'react';
import { BarChart3, Calendar, Route as RouteIcon } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TRANSLATIONS } from '../i18n/translations.ts';
import type {
  AppSettings,
  BusRoute,
  BusStop,
  JourneyHistoryRecord,
} from '../types/transit.ts';
import { calculateStopToStopDistanceKm } from '../utils/fare.ts';

interface CommuterDashboardProps {
  settings: AppSettings;
  journeyHistory: JourneyHistoryRecord[];
  routes: BusRoute[];
  stops: BusStop[];
}

type DashboardChartMode = 'frequency' | 'distance';

interface RouteFreqPoint {
  routeNumber: string;
  trips: number;
  km: number;
}

interface DailyDistPoint {
  dateLabel: string;
  km: number;
  trips: number;
}

function buildSampleMonthHistory(
  routes: BusRoute[],
  stops: BusStop[]
): JourneyHistoryRecord[] {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const currentDay = Math.max(8, now.getDate());

  const specs = [
    { routeId: 'mtc-29c-tnagar', routeNumber: '29C', board: 'perambur', dest: 't_nagar', offset: 1, km: 11.4 },
    { routeId: 'mtc-29c-tnagar', routeNumber: '29C', board: 'central', dest: 't_nagar', offset: 2, km: 7.2 },
    { routeId: 'mtc-47a-tnagar', routeNumber: '47A', board: 'anna_nagar', dest: 't_nagar', offset: 2, km: 6.8 },
    { routeId: 'mtc-29c-tnagar', routeNumber: '29C', board: 'perambur', dest: 't_nagar', offset: 4, km: 11.4 },
    { routeId: 'mtc-5b-adyar', routeNumber: '5B', board: 't_nagar', dest: 'adyar', offset: 5, km: 8.6 },
    { routeId: 'mtc-47a-tnagar', routeNumber: '47A', board: 'koyambedu', dest: 't_nagar', offset: 6, km: 5.4 },
    { routeId: 'mtc-15f-koyambedu', routeNumber: '15F', board: 'broadway', dest: 'koyambedu', offset: 7, km: 9.8 },
    { routeId: 'mtc-29c-tnagar', routeNumber: '29C', board: 'egmore', dest: 't_nagar', offset: 0, km: 4.9 },
  ];

  return specs.map((item, idx) => {
    const day = Math.max(1, currentDay - item.offset);
    const dt = new Date(year, month, day, 9 + (idx % 9), 15, 0);
    const route = routes.find((r) => r.id === item.routeId);
    const bStop = stops.find((s) => s.id === item.board);
    const dStop = stops.find((s) => s.id === item.dest);
    const computedKm =
      route && bStop && dStop
        ? Number(
            calculateStopToStopDistanceKm({
              boardingStop: bStop,
              destinationStop: dStop,
              route,
              allStops: stops,
            }).toFixed(1)
          )
        : item.km;

    return {
      id: `sample-${idx}`,
      routeId: item.routeId,
      routeNumber: item.routeNumber,
      boardingStopId: item.board,
      destinationStopId: item.dest,
      timestamp: dt.toISOString(),
      completed: true,
      distanceKm: computedKm > 0 ? computedKm : item.km,
    };
  });
}

export const CommuterDashboard: React.FC<CommuterDashboardProps> = ({
  settings,
  journeyHistory,
  routes,
  stops,
}) => {
  const t = TRANSLATIONS[settings.language];
  const lang = settings.language;
  const [chartMode, setChartMode] = useState<DashboardChartMode>('frequency');
  const [previewSample, setPreviewSample] = useState(false);

  const now = new Date();
  const activeMonth = now.getMonth();
  const activeYear = now.getFullYear();

  const monthLabel = now.toLocaleDateString(lang === 'ta' ? 'ta-IN' : 'en-IN', {
    month: 'long',
    year: 'numeric',
  });

  const realMonthTrips = useMemo(() => {
    return journeyHistory.filter((rec) => {
      if (!rec.completed) return false;
      const dt = new Date(rec.timestamp);
      if (Number.isNaN(dt.getTime())) return false;
      return dt.getMonth() === activeMonth && dt.getFullYear() === activeYear;
    });
  }, [journeyHistory, activeMonth, activeYear]);

  const usingSample = realMonthTrips.length === 0 && previewSample;

  const activeTrips = useMemo(() => {
    if (realMonthTrips.length > 0) return realMonthTrips;
    if (usingSample) return buildSampleMonthHistory(routes, stops);
    return [];
  }, [realMonthTrips, usingSample, routes, stops]);

  const metrics = useMemo(() => {
    let totalKm = 0;
    const byRoute = new Map<string, RouteFreqPoint>();
    const byDay = new Map<number, DailyDistPoint>();

    for (const trip of activeTrips) {
      let distKm = typeof trip.distanceKm === 'number' && trip.distanceKm > 0 ? trip.distanceKm : 0;
      if (distKm <= 0) {
        const route = routes.find((r) => r.id === trip.routeId);
        const board = stops.find((s) => s.id === trip.boardingStopId);
        const dest = stops.find((s) => s.id === trip.destinationStopId);
        if (board && dest) {
          distKm = calculateStopToStopDistanceKm({
            boardingStop: board,
            destinationStop: dest,
            route,
            allStops: stops,
          });
        }
      }

      totalKm += distKm;

      const rEntry = byRoute.get(trip.routeNumber) ?? {
        routeNumber: trip.routeNumber,
        trips: 0,
        km: 0,
      };
      rEntry.trips += 1;
      rEntry.km = Number((rEntry.km + distKm).toFixed(1));
      byRoute.set(trip.routeNumber, rEntry);

      const dt = new Date(trip.timestamp);
      const dayOfMonth = dt.getDate();
      const dEntry = byDay.get(dayOfMonth) ?? {
        dateLabel: dt.toLocaleDateString(lang === 'ta' ? 'ta-IN' : 'en-IN', {
          month: 'short',
          day: 'numeric',
        }),
        km: 0,
        trips: 0,
      };
      dEntry.km = Number((dEntry.km + distKm).toFixed(1));
      dEntry.trips += 1;
      byDay.set(dayOfMonth, dEntry);
    }

    const routeFrequency = Array.from(byRoute.values()).sort((a, b) => {
      if (b.trips !== a.trips) return b.trips - a.trips;
      return b.km - a.km;
    });

    const dailyTrend = Array.from(byDay.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([, val]) => val);

    return {
      totalKm: Number(totalKm.toFixed(1)),
      tripsCount: activeTrips.length,
      topRoute: routeFrequency[0] ?? null,
      routeFrequency,
      dailyTrend,
    };
  }, [activeTrips, routes, stops, lang]);

  const isDark = settings.theme === 'dark';
  const gridColor = isDark ? '#182032' : '#E2E8F0';
  const axisTickColor = isDark ? '#94A3B8' : '#475569';

  return (
    <section
      aria-labelledby="commuter-dashboard-heading"
      className="rounded-3xl bg-white dark:bg-[#080A10] border border-slate-200 dark:border-[#1B2336] p-5 sm:p-6 space-y-5"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            id="commuter-dashboard-heading"
            className="font-display text-lg font-bold flex items-center gap-2 text-slate-950 dark:text-slate-100"
          >
            <BarChart3 className="w-5 h-5 text-[#007BA7] dark:text-[#38BDF8] shrink-0" aria-hidden="true" />
            <span>{t.commuterDashboardTitle}</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{monthLabel}</span>
            {usingSample && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#C81259] dark:text-[#FF4D94] font-medium">
                  {t.sampleCommuteNotice}
                </span>
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {usingSample && (
            <button
              type="button"
              onClick={() => setPreviewSample(false)}
              className="min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-[#1B2336] text-xs font-semibold text-slate-700 dark:text-slate-300 hover:border-[#FF2E7E] transition-colors"
            >
              {t.clearSampleCommuteBtn}
            </button>
          )}

          <div
            role="tablist"
            aria-label="Commute chart mode"
            className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-[#040509] border border-slate-200 dark:border-[#1B2336]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={chartMode === 'frequency'}
              onClick={() => setChartMode('frequency')}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                chartMode === 'frequency'
                  ? 'bg-white dark:bg-[#007BA7] text-slate-950 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {t.routeFrequencyTab}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={chartMode === 'distance'}
              onClick={() => setChartMode('distance')}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                chartMode === 'distance'
                  ? 'bg-white dark:bg-[#007BA7] text-slate-950 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {t.dailyDistanceTab}
            </button>
          </div>
        </div>
      </div>

      {/* Divided 3-Column Aggregate KPI Strip (no nested cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-[#1B2336] border-y border-slate-200 dark:border-[#1B2336] py-3.5">
        <div className="py-2 sm:py-0 sm:pr-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t.totalKmThisMonthLabel}
          </p>
          <p className="font-mono-tabular text-2xl sm:text-3xl font-bold text-[#C81259] dark:text-[#FF4D94] mt-1">
            {metrics.totalKm.toFixed(1)}{' '}
            <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">
              {lang === 'ta' ? 'கி.மீ' : 'km'}
            </span>
          </p>
        </div>

        <div className="py-2 sm:py-0 sm:px-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t.tripsThisMonthLabel}
          </p>
          <p className="font-mono-tabular text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white mt-1">
            {metrics.tripsCount}
          </p>
        </div>

        <div className="py-2 sm:py-0 sm:pl-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t.topRouteLabel}
          </p>
          <p className="font-mono-tabular text-xl sm:text-2xl font-bold text-[#007BA7] dark:text-[#38BDF8] mt-1 truncate">
            {metrics.topRoute
              ? `Bus ${metrics.topRoute.routeNumber}`
              : '--'}
          </p>
          {metrics.topRoute && (
            <p className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
              {metrics.topRoute.trips}{' '}
              {lang === 'ta'
                ? 'பயணங்கள்'
                : metrics.topRoute.trips === 1
                ? 'trip'
                : 'trips'}{' '}
              · {metrics.topRoute.km.toFixed(1)} km
            </p>
          )}
        </div>
      </div>

      {/* Visualization Area */}
      {activeTrips.length === 0 ? (
        <div className="py-6 text-center space-y-3">
          <RouteIcon className="w-7 h-7 text-slate-400 mx-auto" aria-hidden="true" />
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
            {t.commuterDashboardEmpty}
          </p>
          <button
            type="button"
            onClick={() => setPreviewSample(true)}
            className="min-h-[44px] px-4 rounded-xl bg-slate-100 dark:bg-[#111726] hover:bg-[#007BA7] hover:text-white text-xs font-semibold text-slate-800 dark:text-slate-200 transition-colors"
          >
            {t.loadSampleCommuteBtn}
          </button>
        </div>
      ) : (
        <div className="w-full h-[220px]" aria-label={chartMode === 'frequency' ? t.routeFrequencyTab : t.dailyDistanceTab}>
          <ResponsiveContainer width="100%" height="100%">
            {chartMode === 'frequency' ? (
              <BarChart
                data={metrics.routeFrequency}
                margin={{ top: 8, right: 12, left: -16, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis
                  dataKey="routeNumber"
                  tick={{ fill: axisTickColor, fontSize: 12 }}
                  axisLine={{ stroke: gridColor }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: axisTickColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: isDark ? 'rgba(0,123,167,0.16)' : 'rgba(0,123,167,0.08)' }}
                  contentStyle={{
                    backgroundColor: isDark ? '#000000' : '#FFFFFF',
                    borderColor: isDark ? '#1B2336' : '#CBD5E1',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: isDark ? '#F1F5F9' : '#0F172A',
                  }}
                  formatter={(value: unknown, _name: unknown, item: { payload?: RouteFreqPoint }) => {
                    const count = typeof value === 'number' ? value : Number(value ?? 0);
                    const km = item?.payload?.km ?? 0;
                    return [
                      `${count} ${count === 1 ? 'trip' : 'trips'} (${km.toFixed(1)} km)`,
                      'Frequency',
                    ];
                  }}
                  labelFormatter={(label) => `Bus ${String(label)}`}
                />
                <Bar dataKey="trips" radius={[6, 6, 0, 0]} maxBarSize={44}>
                  {metrics.routeFrequency.map((entry, idx) => (
                    <Cell
                      key={entry.routeNumber}
                      fill={idx === 0 ? '#FF2E7E' : '#007BA7'}
                    />
                  ))}
                </Bar>
              </BarChart>
            ) : (
              <AreaChart
                data={metrics.dailyTrend}
                margin={{ top: 8, right: 12, left: -12, bottom: 4 }}
              >
                <defs>
                  <linearGradient id="commuteKmGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0EA5E9" stopOpacity={0.42} />
                    <stop offset="95%" stopColor="#007BA7" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis
                  dataKey="dateLabel"
                  tick={{ fill: axisTickColor, fontSize: 11 }}
                  axisLine={{ stroke: gridColor }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: axisTickColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  unit=" km"
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: isDark ? '#000000' : '#FFFFFF',
                    borderColor: isDark ? '#1B2336' : '#CBD5E1',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: isDark ? '#F1F5F9' : '#0F172A',
                  }}
                  formatter={(value: unknown, _name: unknown, item: { payload?: DailyDistPoint }) => {
                    const km = typeof value === 'number' ? value : Number(value ?? 0);
                    const trips = item?.payload?.trips ?? 0;
                    return [
                      `${km.toFixed(1)} km (${trips} ${trips === 1 ? 'trip' : 'trips'})`,
                      'Distance',
                    ];
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="km"
                  stroke="#0EA5E9"
                  strokeWidth={2.5}
                  fill="url(#commuteKmGradient)"
                  dot={{ r: 3.5, fill: '#FF2E7E', strokeWidth: 0 }}
                  activeDot={{ r: 5, fill: '#FF2E7E' }}
                />
              </AreaChart>
            )}
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
};

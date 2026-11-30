import type {
  BoardingWindowStat,
  CrowdednessLevel,
  CrowdednessReport,
  OptimalBoardingSuggestion,
  RouteCrowdednessSummary,
} from '../types/transit.ts';

interface TimeBucketDef {
  id: string;
  labelEn: string;
  labelTa: string;
  windowText: string;
  startHour: number;
  endHour: number;
}

const DEPARTURE_WINDOWS: TimeBucketDef[] = [
  {
    id: 'early_morning',
    labelEn: 'Early Morning',
    labelTa: 'அதிகாலை',
    windowText: '6:00 AM – 8:00 AM',
    startHour: 6,
    endHour: 8,
  },
  {
    id: 'morning_peak',
    labelEn: 'Morning Commute',
    labelTa: 'காலை நேரம்',
    windowText: '8:00 AM – 10:00 AM',
    startHour: 8,
    endHour: 10,
  },
  {
    id: 'late_morning',
    labelEn: 'Late Morning',
    labelTa: 'முற்பகல்',
    windowText: '10:00 AM – 12:00 PM',
    startHour: 10,
    endHour: 12,
  },
  {
    id: 'midday',
    labelEn: 'Midday',
    labelTa: 'மதியம்',
    windowText: '12:00 PM – 4:00 PM',
    startHour: 12,
    endHour: 16,
  },
  {
    id: 'evening_peak',
    labelEn: 'Evening Rush',
    labelTa: 'மாலை நெரிசல்',
    windowText: '4:00 PM – 8:00 PM',
    startHour: 16,
    endHour: 20,
  },
  {
    id: 'night',
    labelEn: 'Evening / Night',
    labelTa: 'இரவு நேரம்',
    windowText: '8:00 PM – 11:00 PM',
    startHour: 20,
    endHour: 23,
  },
  {
    id: 'late_night',
    labelEn: 'Late Night',
    labelTa: 'நள்ளிரவு',
    windowText: '11:00 PM – 6:00 AM',
    startHour: 23,
    endHour: 6,
  },
];

function findWindowForHour(hour: number): TimeBucketDef {
  for (const w of DEPARTURE_WINDOWS) {
    if (w.startHour < w.endHour) {
      if (hour >= w.startHour && hour < w.endHour) return w;
    } else {
      if (hour >= w.startHour || hour < w.endHour) return w;
    }
  }
  return DEPARTURE_WINDOWS[3];
}

function levelScore(level: CrowdednessLevel): number {
  if (level === 'low') return 1;
  if (level === 'medium') return 2;
  return 3;
}

function scoreToLevel(score: number): CrowdednessLevel {
  if (score <= 1.55) return 'low';
  if (score <= 2.35) return 'medium';
  return 'high';
}

export function aggregateCrowdednessByRoute(
  reports: CrowdednessReport[]
): Record<string, RouteCrowdednessSummary> {
  const grouped: Record<string, CrowdednessReport[]> = {};

  for (const report of reports) {
    if (!grouped[report.routeId]) {
      grouped[report.routeId] = [];
    }
    grouped[report.routeId].push(report);
  }

  const result: Record<string, RouteCrowdednessSummary> = {};

  for (const [routeId, routeReports] of Object.entries(grouped)) {
    const sorted = [...routeReports].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    const counts: Record<CrowdednessLevel, number> = {
      low: 0,
      medium: 0,
      high: 0,
    };

    for (const r of sorted) {
      counts[r.level] += 1;
    }

    const totalReports = sorted.length;
    const latest = sorted[0] ?? null;

    let dominantLevel: CrowdednessLevel | null = null;
    if (totalReports > 0) {
      // Break ties using the most recent reported level first
      const orderedLevels: CrowdednessLevel[] = latest
        ? [
            latest.level,
            ...(['low', 'medium', 'high'] as CrowdednessLevel[]).filter(
              (lvl) => lvl !== latest.level
            ),
          ]
        : ['low', 'medium', 'high'];

      let maxCount = -1;
      for (const lvl of orderedLevels) {
        if (counts[lvl] > maxCount) {
          maxCount = counts[lvl];
          dominantLevel = lvl;
        }
      }
    }

    result[routeId] = {
      routeId,
      totalReports,
      counts,
      dominantLevel,
      latestLevel: latest?.level ?? null,
      latestReportedAt: latest?.createdAt ?? null,
    };
  }

  return result;
}

/**
 * Analyzes historical crowdedness reports for a route across time-of-day windows
 * to recommend the least-congested boarding departure window.
 */
export function suggestOptimalBoardingTime(
  routeId: string,
  reports: CrowdednessReport[]
): OptimalBoardingSuggestion {
  const routeReports = reports.filter((r) => r.routeId === routeId);

  if (routeReports.length === 0) {
    return {
      routeId,
      hasEnoughData: false,
      totalReports: 0,
      recommendedWindow: null,
      peakWindowToAvoid: null,
      windowStats: [],
      lowCrowdSharePct: 0,
    };
  }

  const buckets = new Map<
    string,
    {
      def: TimeBucketDef;
      lowCount: number;
      mediumCount: number;
      highCount: number;
      scoreSum: number;
      reportCount: number;
    }
  >();

  for (const report of routeReports) {
    const parsed = new Date(report.createdAt);
    const hour =
      typeof report.localHour === 'number' &&
      Number.isFinite(report.localHour) &&
      report.localHour >= 0 &&
      report.localHour <= 23
        ? report.localHour
        : Number.isNaN(parsed.getTime())
        ? 12
        : parsed.getHours();

    const def = findWindowForHour(hour);
    const entry = buckets.get(def.id) ?? {
      def,
      lowCount: 0,
      mediumCount: 0,
      highCount: 0,
      scoreSum: 0,
      reportCount: 0,
    };

    if (report.level === 'low') entry.lowCount += 1;
    else if (report.level === 'medium') entry.mediumCount += 1;
    else entry.highCount += 1;

    entry.scoreSum += levelScore(report.level);
    entry.reportCount += 1;
    buckets.set(def.id, entry);
  }

  const windowStats: BoardingWindowStat[] = DEPARTURE_WINDOWS.filter((def) =>
    buckets.has(def.id)
  ).map((def) => {
    const b = buckets.get(def.id)!;
    const avg = b.scoreSum / b.reportCount;
    return {
      id: def.id,
      labelEn: def.labelEn,
      labelTa: def.labelTa,
      windowText: def.windowText,
      startHour: def.startHour,
      endHour: def.endHour,
      reportCount: b.reportCount,
      lowCount: b.lowCount,
      mediumCount: b.mediumCount,
      highCount: b.highCount,
      avgCongestionScore: avg,
      expectedLevel: scoreToLevel(avg),
    };
  });

  const rankedForComfort = [...windowStats].sort((a, b) => {
    if (Math.abs(a.avgCongestionScore - b.avgCongestionScore) > 0.05) {
      return a.avgCongestionScore - b.avgCongestionScore;
    }
    if (a.lowCount !== b.lowCount) {
      return b.lowCount - a.lowCount;
    }
    return b.reportCount - a.reportCount;
  });

  const recommendedWindow = rankedForComfort[0] ?? null;

  const rankedForPeak = [...windowStats].sort((a, b) => {
    if (Math.abs(b.avgCongestionScore - a.avgCongestionScore) > 0.05) {
      return b.avgCongestionScore - a.avgCongestionScore;
    }
    return b.highCount - a.highCount;
  });

  const highest = rankedForPeak[0] ?? null;
  const peakWindowToAvoid =
    highest &&
    recommendedWindow &&
    highest.id !== recommendedWindow.id &&
    highest.avgCongestionScore >= 2.0
      ? highest
      : null;

  const totalLow = routeReports.filter((r) => r.level === 'low').length;
  const lowCrowdSharePct = Math.round((totalLow / routeReports.length) * 100);

  return {
    routeId,
    hasEnoughData: true,
    totalReports: routeReports.length,
    recommendedWindow,
    peakWindowToAvoid,
    windowStats,
    lowCrowdSharePct,
  };
}

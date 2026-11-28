import type {
  CrowdednessLevel,
  CrowdednessReport,
  RouteCrowdednessSummary,
} from '../types/transit.ts';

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

export interface SolarScheduleResult {
  sunrise: Date | null;
  sunset: Date | null;
  isNight: boolean;
}

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

/**
 * Computes local sunrise and sunset times for a given calendar date and coordinates
 * using the NOAA solar zenith (90.833 deg) calculation.
 */
function calculateSolarEventUtcMinutes(
  date: Date,
  lat: number,
  lng: number,
  isSunrise: boolean
): number | null {
  const startOfYear = new Date(Date.UTC(date.getFullYear(), 0, 0));
  const currentUtcMidnight = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const dayOfYear = Math.floor((currentUtcMidnight - startOfYear.getTime()) / 86400000);

  const lngHour = lng / 15;
  const approxTimeDays = isSunrise
    ? dayOfYear + (6 - lngHour) / 24
    : dayOfYear + (18 - lngHour) / 24;

  const meanAnomaly = 0.9856 * approxTimeDays - 3.289;
  let trueLng =
    meanAnomaly +
    1.916 * Math.sin(meanAnomaly * DEG_TO_RAD) +
    0.02 * Math.sin(2 * meanAnomaly * DEG_TO_RAD) +
    282.634;
  trueLng = ((trueLng % 360) + 360) % 360;

  let rightAscension = RAD_TO_DEG * Math.atan(0.91764 * Math.tan(trueLng * DEG_TO_RAD));
  rightAscension = ((rightAscension % 360) + 360) % 360;

  const lQuadrant = Math.floor(trueLng / 90) * 90;
  const raQuadrant = Math.floor(rightAscension / 90) * 90;
  rightAscension = (rightAscension + (lQuadrant - raQuadrant)) / 15;

  const sinDec = 0.39782 * Math.sin(trueLng * DEG_TO_RAD);
  const cosDec = Math.cos(Math.asin(sinDec));

  // Official sunrise/sunset solar zenith = 90 deg 50' (90.8333 deg)
  const cosHourAngle =
    (Math.cos(90.8333 * DEG_TO_RAD) - sinDec * Math.sin(lat * DEG_TO_RAD)) /
    (cosDec * Math.cos(lat * DEG_TO_RAD));

  if (cosHourAngle > 1 || cosHourAngle < -1) {
    return null;
  }

  let hourAngle = isSunrise
    ? 360 - RAD_TO_DEG * Math.acos(cosHourAngle)
    : RAD_TO_DEG * Math.acos(cosHourAngle);
  hourAngle /= 15;

  const localMeanTime = hourAngle + rightAscension - 0.06571 * approxTimeDays - 6.622;
  let utcHours = ((localMeanTime - lngHour) % 24 + 24) % 24;
  return utcHours * 60;
}

function buildLocalDateFromUtcMinutes(baseDate: Date, utcMinutes: number): Date {
  const utcMidnight = Date.UTC(
    baseDate.getFullYear(),
    baseDate.getMonth(),
    baseDate.getDate(),
    0,
    0,
    0,
    0
  );
  return new Date(utcMidnight + Math.round(utcMinutes * 60 * 1000));
}

export function getSolarTimes(now: Date, lat: number, lng: number): SolarScheduleResult {
  const sunriseMins = calculateSolarEventUtcMinutes(now, lat, lng, true);
  const sunsetMins = calculateSolarEventUtcMinutes(now, lat, lng, false);

  if (sunriseMins === null || sunsetMins === null) {
    const hour = now.getHours();
    return {
      sunrise: null,
      sunset: null,
      isNight: hour >= 18 || hour < 6,
    };
  }

  let sunrise = buildLocalDateFromUtcMinutes(now, sunriseMins);
  let sunset = buildLocalDateFromUtcMinutes(now, sunsetMins);

  // Align events around the local calendar day if UTC wrap placed sunrise/sunset across midnight
  const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0).getTime();
  const dayEnd = dayStart + 86400000;

  if (sunrise.getTime() < dayStart) sunrise = new Date(sunrise.getTime() + 86400000);
  if (sunrise.getTime() >= dayEnd) sunrise = new Date(sunrise.getTime() - 86400000);

  if (sunset.getTime() < dayStart) sunset = new Date(sunset.getTime() + 86400000);
  if (sunset.getTime() >= dayEnd) sunset = new Date(sunset.getTime() - 86400000);

  const nowMs = now.getTime();
  const isNight =
    sunrise.getTime() < sunset.getTime()
      ? nowMs < sunrise.getTime() || nowMs >= sunset.getTime()
      : nowMs >= sunset.getTime() && nowMs < sunrise.getTime();

  return {
    sunrise,
    sunset,
    isNight,
  };
}

export function formatSolarTime(date: Date | null): string {
  if (!date) return '--:--';
  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

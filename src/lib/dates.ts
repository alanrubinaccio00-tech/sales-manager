import { formatInTimeZone, toZonedTime, fromZonedTime } from "date-fns-tz";
import { addDays, format, startOfWeek as dfStartOfWeek } from "date-fns";

export const TZ = "America/New_York";

/**
 * Monday 00:00 → Sunday 23:59 in America/New_York, returned as date strings
 * (YYYY-MM-DD) which is what daily_reports.report_date stores.
 */
export function weekRangeNY(reference: Date = new Date()) {
  const zoned = toZonedTime(reference, TZ);
  const monday = dfStartOfWeek(zoned, { weekStartsOn: 1 });
  const sunday = addDays(monday, 6);
  return {
    mondayDate: monday,
    sundayDate: sunday,
    monday: format(monday, "yyyy-MM-dd"),
    sunday: format(sunday, "yyyy-MM-dd"),
  };
}

export function todayNY(): string {
  return formatInTimeZone(new Date(), TZ, "yyyy-MM-dd");
}

export function isoWeekStart(reference: Date = new Date()): string {
  return weekRangeNY(reference).monday;
}

/** Returns array of the last N week-starts (Monday YYYY-MM-DD), oldest first. */
export function lastNWeekStarts(n: number, reference: Date = new Date()): string[] {
  const current = weekRangeNY(reference);
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = addDays(current.mondayDate, -7 * i);
    out.push(format(d, "yyyy-MM-dd"));
  }
  return out;
}

export function weekRangeFromMonday(mondayDate: string) {
  const monday = fromZonedTime(`${mondayDate}T00:00:00`, TZ);
  const sunday = addDays(monday, 6);
  return {
    monday: mondayDate,
    sunday: format(toZonedTime(sunday, TZ), "yyyy-MM-dd"),
  };
}

export function prettyDate(d: string) {
  return format(new Date(d + "T12:00:00"), "MMM d");
}

export function prettyWeek(mondayDate: string) {
  const { sunday } = weekRangeFromMonday(mondayDate);
  return `${prettyDate(mondayDate)} – ${prettyDate(sunday)}`;
}

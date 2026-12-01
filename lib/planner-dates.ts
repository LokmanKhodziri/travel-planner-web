import { localDateKey } from "./trip-dates";

type ZonedParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
};

const zonedFormatters = new Map<string, Intl.DateTimeFormat>();

function formatterFor(timeZone: string) {
  const existing = zonedFormatters.get(timeZone);
  if (existing) return existing;
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  zonedFormatters.set(timeZone, formatter);
  return formatter;
}

/** The wall-clock parts of an instant in a specific IANA timezone. */
export function zonedParts(date: Date, timeZone: string): ZonedParts {
  const values: Record<string, string> = {};
  for (const part of formatterFor(timeZone).formatToParts(date)) {
    if (part.type !== "literal") values[part.type] = part.value;
  }
  return {
    year: Number(values.year),
    month: Number(values.month),
    day: Number(values.day),
    hour: Number(values.hour) % 24,
    minute: Number(values.minute),
    second: Number(values.second),
  };
}

/**
 * A local Date whose components match the wall clock in `timeZone`.
 *
 * Timeline layout compares hours and minutes, so mapping the zoned wall time
 * to a local Date keeps the existing grid maths unchanged while making the
 * labels reflect the destination instead of the viewer's device.
 */
export function wallClockDate(date: Date, timeZone?: string | null) {
  if (!timeZone) return new Date(date);
  const parts = zonedParts(date, timeZone);
  return new Date(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
  );
}

export function plannerDateKey(date: Date, timeZone?: string | null) {
  if (!timeZone) return localDateKey(date);
  const parts = zonedParts(date, timeZone);
  return `${parts.year}-${String(parts.month).padStart(2, "0")}-${String(
    parts.day,
  ).padStart(2, "0")}`;
}

export function dayStart(dateKey: string) {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(year, month - 1, day, 0, 0, 0, 0);
}

export function dayEndExclusive(dateKey: string) {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(year, month - 1, day + 1, 0, 0, 0, 0);
}

export function activityPrimaryDateKey(
  activity: { startTime: string },
  timeZone?: string | null,
) {
  return plannerDateKey(new Date(activity.startTime), timeZone);
}

export function activityOverlapsDate(
  activity: { startTime: string; endTime: string },
  dateKey: string,
  timeZone?: string | null,
) {
  const rangeStart = dayStart(dateKey);
  const rangeEnd = dayEndExclusive(dateKey);
  const activityStart = wallClockDate(new Date(activity.startTime), timeZone);
  const activityEnd = wallClockDate(new Date(activity.endTime), timeZone);
  return activityStart < rangeEnd && activityEnd > rangeStart;
}

export function clipActivityToDay(
  activity: { startTime: string; endTime: string },
  dateKey: string,
  timeZone?: string | null,
) {
  const rangeStart = dayStart(dateKey);
  const rangeEnd = dayEndExclusive(dateKey);
  const fullStartAt = wallClockDate(new Date(activity.startTime), timeZone);
  const fullEndAt = wallClockDate(new Date(activity.endTime), timeZone);
  const startAt = fullStartAt < rangeStart ? rangeStart : fullStartAt;
  const endAt =
    fullEndAt > rangeEnd ? new Date(rangeEnd.getTime() - 1) : fullEndAt;

  return {
    startAt,
    endAt,
    fullStartAt,
    fullEndAt,
    continuesFromPreviousDay: fullStartAt < rangeStart,
    continuesToNextDay: fullEndAt > rangeEnd,
  };
}

export function getActivitiesOverlappingDate<
  T extends { startTime: string; endTime: string },
>(activities: T[], dateKey: string, timeZone?: string | null): T[] {
  return activities
    .filter((activity) => activityOverlapsDate(activity, dateKey, timeZone))
    .sort((left, right) => {
      const leftStart = clipActivityToDay(
        left,
        dateKey,
        timeZone,
      ).startAt.getTime();
      const rightStart = clipActivityToDay(
        right,
        dateKey,
        timeZone,
      ).startAt.getTime();
      return leftStart - rightStart;
    });
}

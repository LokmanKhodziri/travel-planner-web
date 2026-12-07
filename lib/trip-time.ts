/**
 * Helpers for converting between UTC instants and wall-clock times in a trip's
 * timezone. `datetime-local` inputs are always wall clock, while the API stores
 * UTC ISO strings, so every conversion must name the destination timezone.
 */

export interface ZonedParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

function pad(value: number) {
  return String(value).padStart(2, "0");
}

export function zonedParts(date: Date, timeZone: string): ZonedParts {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);

  const values: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== "literal") values[part.type] = part.value;
  }

  return {
    year: Number(values.year),
    month: Number(values.month),
    day: Number(values.day),
    hour: Number(values.hour),
    minute: Number(values.minute),
    second: Number(values.second),
  };
}

function offsetMs(date: Date, timeZone: string) {
  const parts = zonedParts(date, timeZone);
  const asUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
  );
  return asUtc - Math.floor(date.getTime() / 1000) * 1000;
}

/** Format an ISO instant as a `datetime-local` value in the trip timezone. */
export function isoToDateTimeLocal(iso: string, timeZone: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const parts = zonedParts(date, timeZone);
  return `${parts.year}-${pad(parts.month)}-${pad(parts.day)}T${pad(parts.hour)}:${pad(parts.minute)}`;
}

/** Interpret a `datetime-local` value as wall-clock time in the trip timezone. */
export function dateTimeLocalToIso(value: string, timeZone: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?/.exec(
    value,
  );
  if (!match) {
    const fallback = new Date(value);
    return Number.isNaN(fallback.getTime())
      ? ""
      : fallback.toISOString();
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = Number(match[6] ?? "0");
  const utcGuess = Date.UTC(year, month - 1, day, hour, minute, second);

  let instant = utcGuess - offsetMs(new Date(utcGuess), timeZone);
  const refined = utcGuess - offsetMs(new Date(instant), timeZone);
  if (refined !== instant) instant = refined;

  return new Date(instant).toISOString();
}

/**
 * A Date whose UTC fields hold the trip-local wall clock. Use it for calendar
 * maths (day starts, opening hours) that should not depend on the viewer.
 */
export function wallClockDate(iso: string, timeZone: string): Date {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return new Date(Number.NaN);
  const parts = zonedParts(date, timeZone);
  return new Date(
    Date.UTC(
      parts.year,
      parts.month - 1,
      parts.day,
      parts.hour,
      parts.minute,
      parts.second,
    ),
  );
}

/** A wall-clock Date from a trip-local `datetime-local` value. */
export function wallClockFromLocal(value: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/.exec(value);
  if (!match) return new Date(Number.NaN);
  return new Date(
    Date.UTC(
      Number(match[1]),
      Number(match[2]) - 1,
      Number(match[3]),
      Number(match[4]),
      Number(match[5]),
    ),
  );
}

/** Format the UTC fields of a wall-clock Date as `YYYY-MM-DDTHH:mm`. */
export function wallClockToLocal(date: Date): string {
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(
    date.getUTCDate(),
  )}T${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}`;
}

export function wallClockDayStart(dateKey: string): Date {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

export function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60 * 1000);
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

/** Minutes since midnight for an instant in the trip timezone. */
export function minutesInTimeZone(date: Date, timeZone: string): number {
  const parts = zonedParts(date, timeZone);
  return parts.hour * 60 + parts.minute;
}

export function localDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function startOfDay(date: Date) {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

export function endOfDay(date: Date) {
  const copy = new Date(date);
  copy.setHours(23, 59, 59, 999);
  return copy;
}

function tripDateKey(value: string) {
  return value.slice(0, 10);
}

function dayNumberFromKey(key: string) {
  const [year, month, day] = key.split("-").map(Number);
  return Date.UTC(year, month - 1, day);
}

function localDayNumber(date: Date) {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
}

export function isTripActiveOnDate(
  trip: { startDate: string; endDate: string },
  date: Date,
) {
  const key = localDateKey(date);
  return (
    key >= tripDateKey(trip.startDate) && key <= tripDateKey(trip.endDate)
  );
}

export function isTripUpcoming(
  trip: { startDate: string; endDate: string },
  date: Date,
) {
  return localDateKey(date) < tripDateKey(trip.startDate);
}

export function isTripPast(
  trip: { startDate: string; endDate: string },
  date: Date,
) {
  return localDateKey(date) > tripDateKey(trip.endDate);
}

export function getTripDayNumber(startDate: string, today: Date) {
  return (
    Math.round(
      (localDayNumber(today) - dayNumberFromKey(tripDateKey(startDate))) /
        86_400_000,
    ) + 1
  );
}

export function getTotalTripDays(startDate: string, endDate: string) {
  return (
    Math.round(
      (dayNumberFromKey(tripDateKey(endDate)) -
        dayNumberFromKey(tripDateKey(startDate))) /
        86_400_000,
    ) + 1
  );
}

/** Format a date-only value without letting the device timezone shift the day. */
export function formatDateOnly(
  value: string | Date,
  options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" },
  locale?: string,
) {
  const key = (value instanceof Date ? value.toISOString() : value).slice(
    0,
    10,
  );
  const date = new Date(`${key}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(locale, { ...options, timeZone: "UTC" });
}

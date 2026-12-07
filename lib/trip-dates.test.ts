import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { test } from "node:test";
import {
  formatDateOnly,
  getTotalTripDays,
  getTripDayNumber,
  isTripActiveOnDate,
  isTripPast,
  isTripUpcoming,
  localDateKey,
} from "./trip-dates";

test("formats local dates as YYYY-MM-DD", () => {
  assert.equal(localDateKey(new Date(2026, 0, 5)), "2026-01-05");
  assert.equal(localDateKey(new Date(2026, 10, 29)), "2026-11-29");
});

test("detects whether a trip is active, upcoming or past", () => {
  const trip = { startDate: "2026-11-24", endDate: "2026-11-28" };
  assert.equal(isTripActiveOnDate(trip, new Date(2026, 10, 26, 12)), true);
  assert.equal(isTripUpcoming(trip, new Date(2026, 10, 20, 12)), true);
  assert.equal(isTripActiveOnDate(trip, new Date(2026, 11, 1, 12)), false);
});

test("counts trip days inclusively", () => {
  assert.equal(getTotalTripDays("2026-11-24", "2026-11-28"), 5);
  assert.equal(
    getTripDayNumber("2026-11-24", new Date(2026, 10, 28, 12)),
    5,
  );
});

test("formats date-only values without shifting the day", () => {
  assert.equal(
    formatDateOnly(
      "2026-12-10T00:00:00.000Z",
      { day: "numeric", month: "short" },
      "en-GB",
    ),
    "10 Dec",
  );
  assert.equal(
    formatDateOnly("2026-12-10", { day: "numeric", month: "short" }, "en-GB"),
    "10 Dec",
  );
  assert.equal(formatDateOnly("not-a-date"), "");
});

test("keeps the day when the device is west of UTC", () => {
  const output = execFileSync(
    process.execPath,
    [
      "--import",
      "tsx",
      "-e",
      'import { formatDateOnly } from "./lib/trip-dates.ts"; console.log(formatDateOnly("2026-12-10T00:00:00.000Z", { day: "numeric", month: "short" }, "en-GB"));',
    ],
    {
      cwd: process.cwd(),
      env: { ...process.env, TZ: "America/Los_Angeles" },
      encoding: "utf8",
    },
  ).trim();
  assert.equal(output, "10 Dec");
});

test("treats trip ranges as inclusive calendar days", () => {
  const trip = {
    startDate: "2026-12-10T00:00:00.000Z",
    endDate: "2026-12-14T00:00:00.000Z",
  };
  assert.equal(isTripActiveOnDate(trip, new Date(2026, 11, 10, 12)), true);
  assert.equal(isTripActiveOnDate(trip, new Date(2026, 11, 14, 12)), true);
  assert.equal(isTripActiveOnDate(trip, new Date(2026, 11, 15, 12)), false);
  assert.equal(isTripUpcoming(trip, new Date(2026, 11, 9, 12)), true);
  assert.equal(isTripPast(trip, new Date(2026, 11, 15, 12)), true);
  assert.equal(getTotalTripDays(trip.startDate, trip.endDate), 5);
  assert.equal(getTripDayNumber(trip.startDate, new Date(2026, 11, 10, 12)), 1);
  assert.equal(getTripDayNumber(trip.startDate, new Date(2026, 11, 14, 12)), 5);
});

test("counts day one correctly when the device is west of UTC", () => {
  const output = execFileSync(
    process.execPath,
    [
      "--import",
      "tsx",
      "-e",
      'import { getTripDayNumber, isTripActiveOnDate } from "./lib/trip-dates.ts"; const trip = { startDate: "2026-12-10T00:00:00.000Z", endDate: "2026-12-14T00:00:00.000Z" }; const d = new Date(2026, 11, 10, 12); console.log(getTripDayNumber(trip.startDate, d), isTripActiveOnDate(trip, d));',
    ],
    {
      cwd: process.cwd(),
      env: { ...process.env, TZ: "America/Los_Angeles" },
      encoding: "utf8",
    },
  ).trim();
  assert.equal(output, "1 true");
});

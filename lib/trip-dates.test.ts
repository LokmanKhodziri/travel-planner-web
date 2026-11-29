import assert from "node:assert/strict";
import { test } from "node:test";
import {
  getTotalTripDays,
  getTripDayNumber,
  isTripActiveOnDate,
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

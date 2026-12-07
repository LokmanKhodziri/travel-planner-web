import assert from "node:assert/strict";
import { test } from "node:test";
import {
  dateTimeLocalToIso,
  isoToDateTimeLocal,
  minutesInTimeZone,
  wallClockDate,
  wallClockFromLocal,
  wallClockToLocal,
} from "./trip-time";

test("converts trip wall clock to UTC", () => {
  assert.equal(
    dateTimeLocalToIso("2026-12-10T07:00", "Asia/Bangkok"),
    "2026-12-10T00:00:00.000Z",
  );
  assert.equal(
    dateTimeLocalToIso("2026-12-10T09:00", "Asia/Kolkata"),
    "2026-12-10T03:30:00.000Z",
  );
});

test("honours daylight saving when converting", () => {
  assert.equal(
    dateTimeLocalToIso("2026-07-01T09:00", "America/New_York"),
    "2026-07-01T13:00:00.000Z",
  );
  assert.equal(
    dateTimeLocalToIso("2026-01-15T09:00", "America/New_York"),
    "2026-01-15T14:00:00.000Z",
  );
});

test("round-trips UTC instants through the trip timezone", () => {
  const iso = "2026-12-10T00:00:00.000Z";
  const local = isoToDateTimeLocal(iso, "Asia/Bangkok");
  assert.equal(local, "2026-12-10T07:00");
  assert.equal(dateTimeLocalToIso(local, "Asia/Bangkok"), iso);
});

test("exposes the wall clock without the device timezone", () => {
  const wall = wallClockDate("2026-12-10T00:00:00.000Z", "Asia/Bangkok");
  assert.equal(wall.getUTCHours(), 7);
  assert.equal(wall.getUTCDate(), 10);
  assert.equal(minutesInTimeZone(new Date("2026-12-10T00:00:00.000Z"), "Asia/Bangkok"), 420);
});

test("formats and parses wall-clock inputs", () => {
  const wall = wallClockFromLocal("2026-12-10T07:30");
  assert.equal(wallClockToLocal(wall), "2026-12-10T07:30");
  assert.equal(wall.getUTCHours(), 7);
});

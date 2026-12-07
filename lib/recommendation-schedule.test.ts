import assert from "node:assert/strict";
import { test } from "node:test";
import type { ApiActivity, NearbyPlace } from "@/types/api";
import {
  getOpeningHoursLabel,
  isVisitWithinOpeningHours,
  suggestRecommendationTimeSlot,
} from "./recommendation-schedule";
import { wallClockFromLocal } from "./trip-time";

function place(overrides: Partial<NearbyPlace> = {}): NearbyPlace {
  return {
    id: "place-1",
    name: "Museum",
    address: "Bangkok",
    latitude: 13.75,
    longitude: 100.5,
    about: "A museum",
    openingHours: {
      weekdayText: [
        "Sunday: 9:00 AM – 9:00 PM",
        "Monday: 9:00 AM – 9:00 PM",
        "Tuesday: 9:00 AM – 9:00 PM",
        "Wednesday: 9:00 AM – 9:00 PM",
        "Thursday: 9:00 AM – 9:00 PM",
        "Friday: 9:00 AM – 9:00 PM",
        "Saturday: 9:00 AM – 9:00 PM",
      ],
      periods: [
        { openDay: 4, openTime: "0900", closeDay: 4, closeTime: "2100" },
      ],
    },
    ...overrides,
  };
}

function activity(startTime: string, endTime: string): ApiActivity {
  return {
    id: startTime,
    title: "Existing",
    description: null,
    address: null,
    latitude: null,
    longitude: null,
    startTime,
    endTime,
    order: 0,
  } as ApiActivity;
}

test("schedules recommendations in the trip timezone", () => {
  const slot = suggestRecommendationTimeSlot({
    place: place(),
    dateKey: "2026-12-10",
    activities: [],
    durationMinutes: 60,
    timeZone: "Asia/Bangkok",
  });

  assert.equal(slot.startTime, "2026-12-10T09:00");
  assert.equal(slot.endTime, "2026-12-10T10:00");
});

test("avoids activities using the trip wall clock", () => {
  // 09:00–10:00 in Bangkok.
  const slot = suggestRecommendationTimeSlot({
    place: place(),
    dateKey: "2026-12-10",
    activities: [
      activity("2026-12-10T02:00:00.000Z", "2026-12-10T03:00:00.000Z"),
    ],
    durationMinutes: 60,
    timeZone: "Asia/Bangkok",
  });

  assert.equal(slot.startTime, "2026-12-10T10:15");
  assert.equal(slot.endTime, "2026-12-10T11:15");
});

test("resolves weekday labels from the trip date", () => {
  assert.equal(
    getOpeningHoursLabel(place().openingHours, "2026-12-10"),
    "Thursday: 9:00 AM – 9:00 PM",
  );
});

test("checks visits against opening hours", () => {
  const start = wallClockFromLocal("2026-12-10T09:30");
  const end = wallClockFromLocal("2026-12-10T10:30");
  assert.equal(
    isVisitWithinOpeningHours(place(), start, end, "2026-12-10").ok,
    true,
  );

  const lateStart = wallClockFromLocal("2026-12-10T21:30");
  const lateEnd = wallClockFromLocal("2026-12-10T22:30");
  assert.equal(
    isVisitWithinOpeningHours(place(), lateStart, lateEnd, "2026-12-10").ok,
    false,
  );
});

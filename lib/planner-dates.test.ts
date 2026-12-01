import assert from "node:assert/strict";
import { test } from "node:test";
import {
  activityPrimaryDateKey,
  clipActivityToDay,
  getActivitiesOverlappingDate,
} from "./planner-dates";

const activity = {
  startTime: "2026-12-01T00:30:00.000Z",
  endTime: "2026-12-01T02:30:00.000Z",
};

test("groups activities by the trip timezone, not the device", () => {
  assert.equal(
    activityPrimaryDateKey(activity, "Asia/Bangkok"),
    "2026-12-01",
  );
  assert.equal(
    activityPrimaryDateKey(activity, "America/Los_Angeles"),
    "2026-11-30",
  );
});

test("clips activities to the trip wall clock", () => {
  const clipped = clipActivityToDay(activity, "2026-12-01", "Asia/Bangkok");
  assert.equal(clipped.startAt.getHours(), 7);
  assert.equal(clipped.startAt.getMinutes(), 30);
  assert.equal(clipped.endAt.getHours(), 9);
});

test("day overlap respects the trip timezone", () => {
  assert.equal(
    getActivitiesOverlappingDate([activity], "2026-12-01", "Asia/Bangkok")
      .length,
    1,
  );
  assert.equal(
    getActivitiesOverlappingDate(
      [activity],
      "2026-12-01",
      "America/Los_Angeles",
    ).length,
    0,
  );
});

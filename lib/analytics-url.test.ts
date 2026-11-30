import assert from "node:assert/strict";
import { test } from "node:test";
import {
  redactAnalyticsPath,
  redactAnalyticsUrl,
} from "./analytics-url";

test("redacts shared trip tokens", () => {
  assert.equal(redactAnalyticsPath("/shared/abc123"), "/shared/[redacted]");
  assert.equal(
    redactAnalyticsUrl("https://app.example.com/shared/abc123?from=wa"),
    "https://app.example.com/shared/[redacted]",
  );
});

test("removes verification and reset query tokens", () => {
  assert.equal(
    redactAnalyticsUrl("/verify-email?token=secret"),
    "/verify-email",
  );
  assert.equal(
    redactAnalyticsUrl("/reset-password?token=secret"),
    "/reset-password",
  );
});

test("keeps normal paths but drops query strings and hashes", () => {
  assert.equal(
    redactAnalyticsUrl("https://app.example.com/trips/123?tab=expenses#top"),
    "https://app.example.com/trips/123",
  );
  assert.equal(redactAnalyticsUrl("/dashboard"), "/dashboard");
});

"use client";

import { useEffect } from "react";
import posthog from "posthog-js";
import {
  redactAnalyticsPath,
  redactAnalyticsUrl,
} from "@/lib/analytics-url";

const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
const host =
  process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://us.i.posthog.com";

let initialized = false;

export default function PostHogAnalytics() {
  useEffect(() => {
    if (!key || initialized) return;
    initialized = true;

    posthog.init(key, {
      api_host: host,
      capture_pageview: "history_change",
      autocapture: false,
      disable_session_recording: true,
      person_profiles: "identified_only",
      respect_dnt: true,
      cross_subdomain_cookie: false,
      sanitize_properties: (properties) => {
        for (const key of Object.keys(properties)) {
          const value = properties[key];
          if (typeof value !== "string") continue;
          if (key === "$pathname") {
            properties[key] = redactAnalyticsPath(value);
          } else if (key.includes("url") || key.includes("referrer")) {
            properties[key] = redactAnalyticsUrl(value);
          }
        }
        return properties;
      },
    });
  }, []);

  return null;
}

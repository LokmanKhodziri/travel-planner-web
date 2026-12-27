import { track } from "@vercel/analytics";
import posthog from "posthog-js";

/**
 * Small, PII-free product analytics wrapper.
 *
 * We track activation moments and their shape, never trip titles, notes,
 * messages, emails or URLs that could contain an identifier.
 */
export type AnalyticsEvent =
  | "trip_created"
  | "sample_trip_opened"
  | "booking_imported"
  | "calendar_imported"
  | "offline_map_downloaded"
  | "feedback_sent"
  | "share_link_created"
  | "guest_suggestion_created"
  | "expense_created"
  | "traveler_followed"
  | "ai_trip_clarified"
  | "ai_trip_drafted"
  | "ai_trip_budget_estimated"
  | "ai_itinerary_revised"
  | "ai_expenses_suggested"
  | "expense_bill_scanned"
  | "halal_label_scanned"
  | "halal_product_searched"
  | "login_completed"
  | "signup_completed"
  | "trip_duplicated"
  | "print_opened";

type AnalyticsProperties = Record<string, string | number | boolean>;

export function trackEvent(
  event: AnalyticsEvent,
  properties?: AnalyticsProperties,
) {
  if (typeof window === "undefined") return;

  try {
    track(event, properties);
  } catch {
    // Vercel Analytics must never interrupt a product action.
  }

  if (!process.env.NEXT_PUBLIC_POSTHOG_KEY) return;

  try {
    posthog.capture(event, properties);
  } catch {
    // PostHog must never interrupt a product action.
  }
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Ban,
  CalendarPlus,
  CalendarX,
  Loader2,
  Receipt,
  Share2,
  ShieldCheck,
  Trash2,
  UserMinus,
  UserPlus,
} from "lucide-react";
import { api } from "@/lib/api";
import type { ApiTripEvent, TripEventType } from "@/types/api";

function timeAgo(value: string) {
  const seconds = Math.max(
    1,
    Math.floor((Date.now() - new Date(value).getTime()) / 1000),
  );
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(value).toLocaleDateString("en-GB");
}

function roleLabel(value: unknown) {
  if (typeof value !== "string") return "member";
  return value.toLowerCase();
}

function memberName(metadata: Record<string, unknown> | null) {
  const value = metadata?.memberName;
  return typeof value === "string" && value.trim() ? value : "a traveler";
}

function metaText(
  metadata: Record<string, unknown> | null,
  key: string,
  fallback: string,
) {
  const value = metadata?.[key];
  return typeof value === "string" && value.trim() ? value : fallback;
}

const eventIcons: Record<TripEventType, typeof UserPlus> = {
  MEMBER_ADDED: UserPlus,
  MEMBER_REMOVED: UserMinus,
  ROLE_CHANGED: ShieldCheck,
  SHARED_FOLLOWERS: Share2,
  SHARING_STOPPED: Ban,
  EXPENSE_ADDED: Receipt,
  EXPENSE_DELETED: Trash2,
  ACTIVITY_ADDED: CalendarPlus,
  ACTIVITY_DELETED: CalendarX,
};

function describe(event: ApiTripEvent) {
  const metadata = event.metadata;
  switch (event.type) {
    case "MEMBER_ADDED":
      return `added ${memberName(metadata)} as ${roleLabel(metadata?.role)}`;
    case "MEMBER_REMOVED":
      return metadata?.left
        ? "left the trip"
        : `removed ${memberName(metadata)}`;
    case "ROLE_CHANGED":
      return `changed ${memberName(metadata)}'s role from ${roleLabel(
        metadata?.fromRole,
      )} to ${roleLabel(metadata?.toRole)}`;
    case "SHARED_FOLLOWERS":
      return "shared the plan with followers";
    case "SHARING_STOPPED":
      return "stopped sharing the plan with followers";
    case "EXPENSE_ADDED": {
      const currency = metaText(metadata, "currency", "");
      const amount = metadata?.amount;
      const amountText =
        typeof amount === "number" ? `${currency} ${amount}`.trim() : "";
      return `added an expense: ${metaText(
        metadata,
        "title",
        "an expense",
      )}${amountText ? ` (${amountText})` : ""}`;
    }
    case "EXPENSE_DELETED":
      return `deleted an expense: ${metaText(
        metadata,
        "title",
        "an expense",
      )}`;
    case "ACTIVITY_ADDED":
      return `added an activity: ${metaText(
        metadata,
        "title",
        "an activity",
      )}`;
    case "ACTIVITY_DELETED":
      return `deleted an activity: ${metaText(
        metadata,
        "title",
        "an activity",
      )}`;
    default:
      return "updated the trip";
  }
}

export default function TripActivity({ tripId }: { tripId: string }) {
  const [events, setEvents] = useState<ApiTripEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .getTripActivity(tripId)
      .then((result) => {
        if (!cancelled) setEvents(result);
      })
      .catch((e) => {
        if (!cancelled) {
          setError(
            e instanceof Error ? e.message : "Could not load trip activity",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [tripId]);

  return (
    <section className='rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5'>
      <h2 className='font-display text-xl font-semibold text-foreground'>
        Trip activity
      </h2>
      <p className='mt-0.5 text-sm text-muted-foreground'>
        Membership, roles and sharing changes on this trip.
      </p>

      {error && (
        <p className='mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700' role='alert'>
          {error}
        </p>
      )}

      {loading ? (
        <p className='mt-4 flex items-center gap-2 text-sm text-muted-foreground'>
          <Loader2 className='h-4 w-4 animate-spin' />
          Loading activity…
        </p>
      ) : events.length === 0 ? (
        <p className='mt-4 rounded-xl border border-dashed border-border bg-background/60 p-3 text-sm text-muted-foreground'>
          No activity yet. Member and sharing changes will appear here.
        </p>
      ) : (
        <ol className='mt-4 space-y-3'>
          {events.map((event) => {
            const Icon = eventIcons[event.type] ?? ShieldCheck;
            return (
              <li
                key={event.id}
                className='flex items-start gap-3 rounded-xl border border-border bg-background/60 p-3'
              >
                <span className='flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary'>
                  <Icon className='h-4 w-4' />
                </span>
                <div className='min-w-0 flex-1'>
                  <p className='text-sm leading-6 text-foreground'>
                    <Link
                      href={`/u/${event.actor.username}`}
                      className='font-semibold hover:text-primary hover:underline'
                    >
                      {event.actor.name ?? `@${event.actor.username}`}
                    </Link>{" "}
                    <span className='text-muted-foreground'>
                      {describe(event)}
                    </span>
                  </p>
                  <p className='mt-0.5 text-[11px] text-muted-foreground'>
                    {timeAgo(event.createAt)}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, Printer } from "lucide-react";
import { api } from "@/lib/api";
import type { ApiActivity, ApiTripShell } from "@/types/api";
import {
  getActivitiesOverlappingDate,
  plannerDateKey,
} from "@/lib/planner-dates";
import { Button } from "./ui/button";

interface PrintableTripProps {
  tripId: string;
}

function dateKeysBetween(startDate: string, endDate: string) {
  const keys: string[] = [];
  const start = new Date(`${startDate.slice(0, 10)}T00:00:00.000Z`);
  const end = new Date(`${endDate.slice(0, 10)}T00:00:00.000Z`);
  const cursor = new Date(start);

  while (cursor <= end && keys.length < 62) {
    keys.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return keys;
}

function formatDayLabel(key: string) {
  return new Date(`${key}T12:00:00Z`).toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

function formatTime(value: string, timeZone: string) {
  return new Date(value).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone,
  });
}

export default function PrintableTrip({ tripId }: PrintableTripProps) {
  const [trip, setTrip] = useState<ApiTripShell | null>(null);
  const [activities, setActivities] = useState<ApiActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .getTripShell(tripId)
      .then(async (loadedTrip) => {
        if (cancelled) return;
        const loadedActivities =
          loadedTrip.activities ?? (await api.getActivities(tripId));
        if (cancelled) return;
        setTrip(loadedTrip);
        setActivities(loadedActivities);
      })
      .catch((e) => {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "Could not load the trip");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [tripId]);

  if (loading) {
    return (
      <main className="page-shell flex min-h-[50vh] items-center justify-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
      </main>
    );
  }

  if (error || !trip) {
    return (
      <main className="page-shell py-16 text-center">
        <p className="text-gray-700">{error ?? "Trip not found."}</p>
        <Link
          href="/dashboard"
          className="mt-4 inline-block text-blue-700 underline"
        >
          Back to trips
        </Link>
      </main>
    );
  }

  const days = dateKeysBetween(trip.startDate, trip.endDate);
  const dateLabel = trip.isDraft
    ? `Draft plan · ${days.length}-day plan · dates not set`
    : `${new Date(`${trip.startDate.slice(0, 10)}T12:00:00Z`).toLocaleDateString(
        "en-GB",
        { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" },
      )} – ${new Date(`${trip.endDate.slice(0, 10)}T12:00:00Z`).toLocaleDateString(
        "en-GB",
        { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" },
      )}`;

  return (
    <main className="page-shell print-page py-8">
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/trips/${trip.id}`}
          className="inline-flex items-center gap-2 text-sm font-medium text-blue-700 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to trip
        </Link>
        <Button
          type="button"
          onClick={() => window.print()}
          className="gap-2"
        >
          <Printer className="h-4 w-4" />
          Print / Save PDF
        </Button>
      </div>

      <article className="rounded-2xl border border-gray-200 bg-white p-6 text-gray-900 shadow-sm sm:p-8">
        <header className="border-b border-gray-200 pb-4">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-700">
            {trip.isDraft ? "Musafir-Go draft itinerary" : "Musafir-Go itinerary"}
          </p>
          <h1 className="mt-1 text-2xl font-bold sm:text-3xl">{trip.title}</h1>
          <p className="mt-1 text-sm text-gray-600">{dateLabel}</p>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-gray-600">
            <span>
              {trip.locations?.length ?? 0} location
              {(trip.locations?.length ?? 0) === 1 ? "" : "s"}
            </span>
            <span>
              {activities.length} activit{activities.length === 1 ? "y" : "ies"}
            </span>
            {(trip.travelers?.length ?? 0) > 0 && (
              <span>Travellers: {trip.travelers?.join(", ")}</span>
            )}
          </div>
          {trip.description && (
            <p className="mt-3 text-sm leading-6 text-gray-700">
              {trip.description}
            </p>
          )}
        </header>

        <section className="mt-6 space-y-7">
          {days.map((dayKey, dayIndex) => {
            const dayActivities = getActivitiesOverlappingDate(
              activities,
              dayKey,
            );
            return (
              <div key={dayKey} className="print-day">
                <div className="flex items-baseline justify-between gap-3 border-b border-gray-100 pb-1">
                  <h2 className="text-lg font-semibold">
                    {trip.isDraft ? `Day ${dayIndex + 1}` : formatDayLabel(dayKey)}
                  </h2>
                  {!trip.isDraft && (
                    <span className="text-xs text-gray-500">
                      {plannerDateKey(new Date(`${dayKey}T12:00:00`))}
                    </span>
                  )}
                </div>

                {dayActivities.length === 0 ? (
                  <p className="mt-3 text-sm italic text-gray-500">
                    Free day — no activities planned.
                  </p>
                ) : (
                  <ul className="mt-3 space-y-4">
                    {dayActivities.map((activity) => (
                      <li
                        key={activity.id}
                        className="print-activity border-l-2 border-blue-200 pl-3"
                      >
                        <div className="flex flex-wrap items-baseline gap-x-3">
                          <span className="text-sm font-semibold text-blue-700">
                            {formatTime(
                              activity.startTime,
                              trip.timeZone ?? "UTC",
                            )}{" "}
                            –{" "}
                            {formatTime(
                              activity.endTime,
                              trip.timeZone ?? "UTC",
                            )}
                          </span>
                          <span className="font-semibold text-gray-900">
                            {activity.title}
                          </span>
                        </div>
                        {activity.address && (
                          <p className="mt-0.5 text-sm text-gray-600">
                            {activity.address}
                          </p>
                        )}
                        {activity.description && (
                          <p className="mt-0.5 text-sm text-gray-600">
                            {activity.description}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </section>

        {(trip.locations?.length ?? 0) > 0 && (
          <section className="mt-8 border-t border-gray-200 pt-4">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
              Saved places
            </h2>
            <ul className="mt-2 grid gap-1 text-sm text-gray-700 sm:grid-cols-2">
              {trip.locations?.map((location) => (
                <li key={location.id}>• {location.locationTitle}</li>
              ))}
            </ul>
          </section>
        )}

        <footer className="mt-8 border-t border-gray-200 pt-3 text-xs text-gray-500">
          Generated {new Date().toLocaleDateString("en-GB")} · Musafir-Go ·
          musafirgo.vercel.app
        </footer>
      </article>
    </main>
  );
}

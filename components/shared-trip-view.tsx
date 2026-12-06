"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import type { SharedTrip } from "@/types/api";
import { api } from "@/lib/api";
import { isUnoptimizedTripImage } from "@/lib/trip-image";
import { Button } from "@/components/ui/button";
import SharedSuggestions from "@/components/shared-suggestions";
import TripComments from "@/components/trip-comments";
import TripCoverCredit from "@/components/trip-cover-credit";
import {
  ArrowLeft,
  CalendarDays,
  Clock,
  Copy,
  Loader2,
  Lock,
  MapPin,
  MessageSquarePlus,
  Moon,
  Sparkles,
} from "lucide-react";

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function formatDay(value: string, timeZone: string) {
  return new Date(value).toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone,
  });
}

function formatTime(value: string, timeZone: string) {
  return new Date(value).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone,
  });
}

export default function SharedTripView({
  trip,
  token,
  variant = "shared",
  backHref,
  backLabel,
  copySource,
}: {
  trip: SharedTrip;
  token?: string | null;
  variant?: "shared" | "follower";
  backHref?: string;
  backLabel?: string;
  copySource?: { username: string; tripId: string };
}) {
  const router = useRouter();
  const timeZone = trip.timeZone ?? "UTC";
  const [copying, setCopying] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);
  const [suggestionContext, setSuggestionContext] = useState<{
    id: string;
    title: string;
  } | null>(null);

  function suggestActivity(activity: SharedTrip["activities"][number]) {
    setSuggestionContext({ id: activity.id, title: activity.title });
    window.requestAnimationFrame(() => {
      document
        .getElementById("guest-suggestions")
        ?.scrollIntoView({ block: "start" });
    });
  }
  const days = new Map<
    string,
    { dateKey: string; label: string; activities: SharedTrip["activities"] }
  >();

  for (const activity of trip.activities) {
    const dateKey = activity.startTime.slice(0, 10);
    const current = days.get(dateKey);
    if (current) {
      current.activities.push(activity);
    } else {
      const dayNumber = days.size + 1;
      days.set(dateKey, {
        dateKey,
        label: trip.isDraft ? `Day ${dayNumber}` : formatDay(activity.startTime, timeZone),
        activities: [activity],
      });
    }
  }

  async function copyPlan() {
    if (!copySource || copying) return;
    setCopying(true);
    setCopyError(null);
    try {
      const copy = await api.copyFollowerTrip(
        copySource.username,
        copySource.tripId,
      );
      router.push(`/trips/${copy.id}`);
    } catch (e) {
      setCopyError(e instanceof Error ? e.message : "Could not copy this plan");
      setCopying(false);
    }
  }

  const dayList = Array.from(days.values()).sort((left, right) =>
    left.dateKey.localeCompare(right.dateKey),
  );

  return (
    <main className='page-shell max-w-4xl space-y-6 py-6 sm:py-10'>
      {backHref && (
        <Link
          href={backHref}
          className='inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition hover:text-foreground'
        >
          <ArrowLeft className='h-4 w-4' />
          {backLabel ?? "Back to profile"}
        </Link>
      )}
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <span className='inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 ring-1 ring-blue-100'>
          <Sparkles className='h-3.5 w-3.5' />
          {variant === "follower" ? "Shared with followers" : "Shared itinerary"}
        </span>
        <div className='flex flex-wrap items-center gap-2'>
          {copySource && (
            <button
              type='button'
              onClick={() => void copyPlan()}
              disabled={copying}
              className='inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-xs font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-60'
            >
              {copying ? (
                <Loader2 className='h-3.5 w-3.5 animate-spin' />
              ) : (
                <Copy className='h-3.5 w-3.5' />
              )}
              {copying ? "Copying…" : "Copy this plan"}
            </button>
          )}
          <span className='inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-600'>
            <Lock className='h-3.5 w-3.5' />
            View only
          </span>
        </div>
      </div>

      {copyError && (
        <p className='rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700' role='alert'>
          {copyError}
        </p>
      )}

      {trip.imageUrl && (
        <div className='relative h-56 w-full overflow-hidden rounded-2xl shadow-lg sm:h-72'>
          <Image
            src={trip.imageUrl}
            alt={trip.title}
            fill
            sizes='100vw'
            priority
            className='object-cover'
            unoptimized={isUnoptimizedTripImage(trip.imageUrl)}
          />
          <TripCoverCredit
            credit={trip.imageCredit}
            url={trip.imageCreditUrl}
          />
        </div>
      )}

      <section className='rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-7'>
        <h1 className='text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl'>
          {trip.title}
        </h1>
        <p className='mt-2 flex items-center gap-2 text-sm text-gray-600 sm:text-base'>
          <CalendarDays className='h-4 w-4 shrink-0 text-primary' />
          {trip.isDraft
            ? "Draft plan · dates not set"
            : `${formatDate(trip.startDate)} – ${formatDate(trip.endDate)}`}
        </p>
        {trip.description && (
          <p className='mt-4 leading-7 text-gray-600'>{trip.description}</p>
        )}

        <div className='mt-5 grid grid-cols-3 gap-2 sm:gap-3'>
          <div className='rounded-xl bg-gray-50 p-3 text-center'>
            <p className='text-xl font-bold text-gray-900'>{dayList.length}</p>
            <p className='text-[11px] text-gray-500'>days</p>
          </div>
          <div className='rounded-xl bg-gray-50 p-3 text-center'>
            <p className='text-xl font-bold text-gray-900'>
              {trip.locations.length}
            </p>
            <p className='text-[11px] text-gray-500'>places</p>
          </div>
          <div className='rounded-xl bg-gray-50 p-3 text-center'>
            <p className='text-xl font-bold text-gray-900'>
              {trip.activities.length}
            </p>
            <p className='text-[11px] text-gray-500'>activities</p>
          </div>
        </div>
      </section>

      {trip.locations.length > 0 && (
        <section className='rounded-2xl border border-gray-200 bg-white p-5 shadow-sm'>
          <h2 className='text-lg font-semibold text-gray-900'>Places to visit</h2>
          <ul className='mt-3 grid gap-2 sm:grid-cols-2'>
            {trip.locations.map((location, index) => (
              <li
                key={location.id}
                className='flex items-start gap-2 rounded-xl border border-gray-100 bg-gray-50 p-3'
              >
                <MapPin className='mt-0.5 h-4 w-4 shrink-0 text-blue-600' />
                <span className='text-sm text-gray-700'>
                  <span className='font-medium text-gray-900'>
                    {index + 1}. {location.locationTitle}
                  </span>
                  {trip.destinationCity &&
                  index === 0 &&
                  trip.destinationCity !== location.locationTitle
                    ? ` · ${trip.destinationCity}`
                    : ""}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className='space-y-4'>
        <div>
          <h2 className='text-xl font-bold text-gray-900'>Day-by-day plan</h2>
          <p className='mt-1 text-sm text-gray-500'>
            Read-only itinerary shared by the trip owner.
          </p>
        </div>

        {dayList.length === 0 ? (
          <div className='rounded-2xl border border-dashed border-gray-300 bg-gray-50 p-8 text-center'>
            <Moon className='mx-auto h-8 w-8 text-gray-400' />
            <p className='mt-3 font-medium text-gray-800'>
              No activities have been added yet.
            </p>
            <p className='mt-1 text-sm text-gray-500'>
              The places list above is the current plan.
            </p>
          </div>
        ) : (
          dayList.map((day, dayIndex) => (
            <article
              key={day.dateKey}
              className='rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5'
            >
              <div className='flex items-center justify-between gap-3'>
                <div>
                  <p className='text-xs font-semibold uppercase tracking-wide text-blue-600'>
                    Day {dayIndex + 1}
                  </p>
                  <h3 className='mt-0.5 text-lg font-semibold text-gray-900'>
                    {day.label}
                  </h3>
                </div>
                <span className='rounded-full bg-gray-100 px-2.5 py-1 text-xs text-gray-500'>
                  {day.activities.length} activities
                </span>
              </div>

              <ol className='mt-4 space-y-3'>
                {day.activities.map((activity) => (
                  <li
                    key={activity.id}
                    className='rounded-xl border border-gray-100 bg-gray-50 p-3'
                  >
                    <div className='flex flex-wrap items-baseline justify-between gap-2'>
                      <p className='font-semibold text-gray-900'>
                        {activity.title}
                      </p>
                      <p className='flex items-center gap-1 text-xs text-gray-500'>
                        <Clock className='h-3.5 w-3.5' />
                        {formatTime(activity.startTime, timeZone)} –{" "}
                        {formatTime(activity.endTime, timeZone)}
                      </p>
                    </div>
                    {activity.address && (
                      <p className='mt-1 flex items-start gap-1.5 text-sm text-gray-600'>
                        <MapPin className='mt-0.5 h-3.5 w-3.5 shrink-0 text-gray-400' />
                        {activity.address}
                      </p>
                    )}
                    {activity.description && (
                      <p className='mt-2 text-sm leading-6 text-gray-600'>
                        {activity.description}
                      </p>
                    )}
                    {token && (
                      <button
                        type='button'
                        onClick={() => suggestActivity(activity)}
                        className='mt-2 inline-flex items-center gap-1 rounded-lg px-1.5 py-1 text-xs font-medium text-blue-700 hover:bg-blue-50'
                        aria-label={`Suggest a change to ${activity.title}`}
                      >
                        <MessageSquarePlus className='h-3.5 w-3.5' />
                        Suggest a change
                      </button>
                    )}
                  </li>
                ))}
              </ol>
            </article>
          ))
        )}
      </section>

      {token && (
        <SharedSuggestions
          token={token}
          activities={trip.activities}
          context={suggestionContext}
        />
      )}

      {copySource && (
        <TripComments
          mode='follower'
          tripId={copySource.tripId}
          username={copySource.username}
        />
      )}

      <section className='rounded-2xl bg-gradient-to-br from-blue-600 to-emerald-600 p-6 text-center text-white shadow-lg sm:p-8'>
        <Moon className='mx-auto h-7 w-7 text-blue-100' />
        <h2 className='mt-3 text-xl font-bold sm:text-2xl'>
          Planning a Muslim-friendly trip?
        </h2>
        <p className='mx-auto mt-2 max-w-lg text-sm text-blue-50'>
          Build your own day-by-day plan with prayer times, nearby mosques,
          Halal food and a shared budget.
        </p>
        <div className='mt-5 flex flex-col justify-center gap-2 sm:flex-row'>
          <Button asChild className='bg-white text-blue-700 hover:bg-blue-50'>
            <Link href='/'>Explore Musafir-Go</Link>
          </Button>
          <Button
            asChild
            variant='outline'
            className='border-white/40 bg-transparent text-white hover:bg-white/10 hover:text-white'
          >
            <Link href='/login'>Sign in</Link>
          </Button>
        </div>
      </section>

      <footer className='pb-4 text-center text-xs text-gray-500'>
        {variant === "follower"
          ? "Shared by a traveler you follow · View only"
          : "Shared with Musafir-Go · View only"}
      </footer>
    </main>
  );
}

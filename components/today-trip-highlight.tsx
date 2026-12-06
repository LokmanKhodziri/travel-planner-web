import { Button } from "@/components/ui/button";
import TripCoverCredit from "@/components/trip-cover-credit";
import type { ApiActivity, ApiLocation, ApiTrip, PrayerTimings } from "@/types/api";
import {
  getTotalTripDays,
  getTripDayNumber,
} from "@/lib/trip-dates";
import {
  activityPrimaryDateKey,
  plannerDateKey,
} from "@/lib/planner-dates";
import { isUnoptimizedTripImage } from "@/lib/trip-image";
import {
  ArrowRight,
  CalendarDays,
  Clock,
  MapPin,
  Moon,
  Sparkles,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";

interface TodayTripHighlightProps {
  trip: ApiTrip & { locations: ApiLocation[]; activities: ApiActivity[] };
  prayerTimes: PrayerTimings | null;
  todayKey: string;
}

const PRAYER_ORDER = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;

function timeLabel(value: string, timeZone: string) {
  return new Date(value).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone,
  });
}

function parsePrayerMinutes(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

function minutesInTimeZone(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const values: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== "literal") values[part.type] = part.value;
  }
  return Number(values.hour) * 60 + Number(values.minute);
}

function getNextPrayer(
  timings: PrayerTimings["timings"],
  now: Date,
  timeZone: string,
) {
  const nowMinutes = minutesInTimeZone(now, timeZone);

  for (const name of PRAYER_ORDER) {
    if (parsePrayerMinutes(timings[name]) > nowMinutes) {
      return { name, time: timings[name] };
    }
  }

  return null;
}

export default function TodayTripHighlight({
  trip,
  prayerTimes,
  todayKey,
}: TodayTripHighlightProps) {
  const now = new Date();
  const timeZone = trip.timeZone ?? "UTC";
  const localTodayKey = plannerDateKey(now, timeZone);
  const dayKey = todayKey || localTodayKey;
  const dayNumber = getTripDayNumber(
    trip.startDate,
    new Date(`${dayKey}T12:00:00`),
  );
  const totalDays = getTotalTripDays(trip.startDate, trip.endDate);
  const todayActivities = [...(trip.activities ?? [])]
    .filter((activity) => activityPrimaryDateKey(activity, timeZone) === dayKey)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const currentActivity = todayActivities.find((activity) => {
    const start = new Date(activity.startTime);
    const end = new Date(activity.endTime);
    return start <= now && end >= now;
  });

  const nextActivity = todayActivities.find(
    (activity) => new Date(activity.startTime) > now,
  );

  const nextPrayer = prayerTimes
    ? getNextPrayer(prayerTimes.timings, now, timeZone)
    : null;
  const previewActivities = todayActivities.slice(0, 4);

  return (
    <section className='relative overflow-hidden rounded-[1.75rem] border border-primary/20 bg-card shadow-lg shadow-primary/5'>
      <div className='pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary via-saffron to-primary/20' />
      <div className='grid gap-0 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]'>
        <div className='p-6 sm:p-8'>
          <div className='mb-4 flex flex-wrap items-center gap-2'>
            <span className='inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-primary-foreground'>
              <Sparkles className='h-3 w-3' />
              Happening today
            </span>
            <span className='rounded-full border border-border bg-secondary px-3 py-1 text-[10px] font-semibold uppercase tracking-wide text-foreground/70'>
              Day {dayNumber} of {totalDays}
            </span>
          </div>

          <h2 className='font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl'>
            {trip.title}
          </h2>
          <p className='mt-2 max-w-xl text-sm leading-6 text-muted-foreground'>
            {trip.description}
          </p>

          <div className='mt-5 grid grid-cols-3 gap-2 sm:gap-3'>
            {[
              {
                label: "Today's plan",
                value: todayActivities.length,
                hint: `activit${todayActivities.length === 1 ? "y" : "ies"}`,
                tone: "text-foreground",
              },
              {
                label: "Locations",
                value: trip.locations.length,
                hint: "saved stops",
                tone: "text-foreground",
              },
              {
                label: "Next prayer",
                value: nextPrayer ? nextPrayer.name : "—",
                hint: nextPrayer
                  ? nextPrayer.time
                  : trip.locations.length > 0
                    ? "Unavailable"
                    : "Add a location",
                tone: "text-primary",
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className='rounded-xl border border-border bg-background/60 p-3'
              >
                <p className='text-[10px] font-semibold uppercase leading-tight tracking-wide text-muted-foreground'>
                  {stat.label}
                </p>
                <p
                  className={`mt-1 font-display text-xl font-semibold leading-none sm:text-2xl ${stat.tone}`}
                >
                  {stat.value}
                </p>
                <p className='mt-1 text-[10px] leading-tight text-muted-foreground'>
                  {stat.hint}
                </p>
              </div>
            ))}
          </div>

          <div className='mt-5 rounded-xl border border-dashed border-border bg-background/60 p-4'>
            {currentActivity ? (
              <div>
                <p className='text-[10px] font-bold uppercase tracking-[0.16em] text-primary'>
                  Right now
                </p>
                <p className='mt-1 font-display text-lg font-semibold text-foreground'>
                  {currentActivity.title}
                </p>
                <p className='mt-1 flex items-center gap-1 text-sm text-muted-foreground'>
                  <Clock className='h-4 w-4' />
                  Until {timeLabel(currentActivity.endTime, trip.timeZone ?? "UTC")}
                </p>
              </div>
            ) : nextActivity ? (
              <div>
                <p className='text-[10px] font-bold uppercase tracking-[0.16em] text-primary'>
                  Up next
                </p>
                <p className='mt-1 font-display text-lg font-semibold text-foreground'>
                  {nextActivity.title}
                </p>
                <p className='mt-1 flex items-center gap-1 text-sm text-muted-foreground'>
                  <Clock className='h-4 w-4' />
                  Starts at {timeLabel(nextActivity.startTime, trip.timeZone ?? "UTC")}
                </p>
              </div>
            ) : todayActivities.length > 0 ? (
              <p className='text-sm text-muted-foreground'>
                No more activities left for today. Great job finishing your plan!
              </p>
            ) : (
              <p className='text-sm text-muted-foreground'>
                No activities planned for today yet. Open the planner to build
                your day.
              </p>
            )}
          </div>

          <div className='mt-5 flex flex-wrap gap-2.5'>
            <Button asChild className='gap-2'>
              <Link href={`/trips/${trip.id}?tab=activities`}>
                <CalendarDays className='h-4 w-4' />
                Open today&apos;s planner
              </Link>
            </Button>
            <Button asChild variant='outline' className='gap-2'>
              <Link href={`/trips/${trip.id}?tab=prayer`}>
                <Moon className='h-4 w-4' />
                Prayer times
              </Link>
            </Button>
            <Button asChild variant='ghost' className='gap-2'>
              <Link href={`/trips/${trip.id}`}>
                Full trip
                <ArrowRight className='h-4 w-4' />
              </Link>
            </Button>
          </div>
        </div>

        <div className='border-t border-border bg-background/40 p-6 lg:border-l lg:border-t-0 lg:p-8'>
          <div className='arch-sm relative mb-5 h-40 overflow-hidden border border-border'>
            {trip.imageUrl ? (
              <Image
                src={trip.imageUrl}
                alt={trip.title}
                fill
                sizes='(max-width: 768px) 100vw, 50vw'
                unoptimized={isUnoptimizedTripImage(trip.imageUrl)}
                className='object-cover'
              />
            ) : (
              <div className='flex h-full items-center justify-center bg-secondary text-muted-foreground'>
                No trip image
              </div>
            )}
            <div className='absolute inset-0 bg-gradient-to-t from-ink/60 via-transparent to-transparent' />
            <TripCoverCredit credit={trip.imageCredit} />
          </div>

          <h3 className='mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-foreground'>
            <span className='h-px w-5 bg-saffron' />
            Today&apos;s schedule
          </h3>

          {previewActivities.length === 0 ? (
            <p className='rounded-xl border border-dashed border-border bg-card p-4 text-sm text-muted-foreground'>
              Your timeline is empty for today. Add activities from the planner or
              recommendations.
            </p>
          ) : (
            <ol className='relative space-y-2 border-l border-dashed border-border pl-4'>
              {previewActivities.map((activity, index) => {
                const isCurrent = currentActivity?.id === activity.id;
                const isNext = !currentActivity && nextActivity?.id === activity.id;

                return (
                  <li
                    key={activity.id}
                    className={`relative rounded-xl border px-3 py-2.5 ${
                      isCurrent
                        ? "border-primary/30 bg-primary/10"
                        : isNext
                          ? "border-saffron/40 bg-saffron-soft/60"
                          : "border-border bg-card"
                    }`}
                  >
                    <span
                      className={`absolute -left-[1.42rem] top-3 h-2 w-2 rounded-full ring-2 ring-background ${
                        isCurrent || isNext ? "bg-primary" : "bg-saffron"
                      }`}
                    />
                    <div className='flex items-start justify-between gap-3'>
                      <div className='min-w-0'>
                        <p className='truncate text-sm font-semibold text-foreground'>
                          {index + 1}. {activity.title}
                        </p>
                        <p className='mt-0.5 flex items-center gap-1 text-xs text-muted-foreground'>
                          <Clock className='h-3.5 w-3.5' />
                          {timeLabel(activity.startTime, trip.timeZone ?? "UTC")} –{" "}
                          {timeLabel(activity.endTime, trip.timeZone ?? "UTC")}
                        </p>
                        {activity.address ? (
                          <p className='mt-1 flex items-start gap-1 text-xs text-muted-foreground'>
                            <MapPin className='mt-0.5 h-3 w-3 shrink-0' />
                            <span className='line-clamp-1'>{activity.address}</span>
                          </p>
                        ) : null}
                      </div>
                      {isCurrent ? (
                        <span className='shrink-0 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary-foreground'>
                          Now
                        </span>
                      ) : isNext ? (
                        <span className='shrink-0 rounded-full bg-saffron px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-ink'>
                          Next
                        </span>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}

          {todayActivities.length > previewActivities.length && (
            <Link
              href={`/trips/${trip.id}?tab=activities`}
              className='mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline'
            >
              View all {todayActivities.length} activities
              <ArrowRight className='h-4 w-4' />
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}

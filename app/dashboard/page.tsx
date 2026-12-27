import { plannerDateKey } from "@/lib/planner-dates";
import { getSession, fetchApiServer } from "@/lib/auth";
import TodayTripHighlight from "@/components/today-trip-highlight";
import TripListCard from "@/components/trip-list-card";
import PageHeader from "@/components/page-header";
import SampleTripButton from "@/components/sample-trip-button";
import { Button } from "@/components/ui/button";
import type {
  ApiActivity,
  ApiLocation,
  ApiTrip,
  PrayerTimings,
} from "@/types/api";
import { ArrowRight, Globe2, MapIcon, PlusIcon, ScanLine } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

import {
  isTripActiveOnDate,
  isTripUpcoming,
} from "@/lib/trip-dates";

export default async function DashboardPage() {
  const [session, tripList] = await Promise.all([
    getSession(),
    fetchApiServer<ApiTrip[]>("/api/trips").catch(() => [] as ApiTrip[]),
  ]);

  if (!session) {
    redirect("/login");
  }

  const trips: ApiTrip[] = tripList;

  const sortedTrips = [...trips].sort(
    (a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime(),
  );
  const tripDay = (trip: ApiTrip) =>
    new Date(
      `${plannerDateKey(new Date(), trip.timeZone ?? "UTC")}T12:00:00`,
    );
  const draftTrips = sortedTrips.filter((trip) => trip.isDraft === true);
  const todayTrips = sortedTrips.filter(
    (trip) => !trip.isDraft && isTripActiveOnDate(trip, tripDay(trip)),
  );
  const upcomingTrips = sortedTrips.filter(
    (trip) => !trip.isDraft && isTripUpcoming(trip, tripDay(trip)),
  );
  const recentTrips = sortedTrips
    .filter((trip) => !todayTrips.some((todayTrip) => todayTrip.id === trip.id))
    .slice(0, 3);

  let todayTripDetail:
    | (ApiTrip & { locations: ApiLocation[]; activities: ApiActivity[] })
    | null = null;
  let todayPrayerTimes: PrayerTimings | null = null;

  const selectedTodayKey = todayTrips[0]
    ? plannerDateKey(new Date(), todayTrips[0].timeZone ?? "UTC")
    : null;

  if (todayTrips[0] && selectedTodayKey) {
    const tripId = todayTrips[0].id;
    const [detail, prayers] = await Promise.all([
      fetchApiServer<
        ApiTrip & { locations: ApiLocation[]; activities: ApiActivity[] }
      >(`/api/trips/${tripId}`).catch(() => null),
      fetchApiServer<PrayerTimings>(
        `/api/trips/${tripId}/prayer-times?date=${encodeURIComponent(selectedTodayKey)}`,
      ).catch(() => null),
    ]);
    todayTripDetail = detail;
    todayPrayerTimes =
      detail && detail.locations.length > 0 ? prayers : null;
  }

  const stats = [
    { label: "Total trips", value: trips.length },
    { label: "Upcoming", value: upcomingTrips.length },
    { label: "Happening today", value: todayTrips.length },
  ];

  return (
    <main className='page-shell space-y-10 py-10'>
      <PageHeader
        eyebrow='Your journeys'
        title='Dashboard'
        description="Today's trip, upcoming plans and every journey you have saved."
        actions={
          <Button asChild className='gap-2'>
            <Link href='/trips/new'>
              <PlusIcon className='h-4 w-4' />
              New trip
            </Link>
          </Button>
        }
      />

      {todayTripDetail && (
        <TodayTripHighlight
          trip={todayTripDetail}
          prayerTimes={todayPrayerTimes}
          todayKey={selectedTodayKey ?? ""}
        />
      )}

      <section className='pattern-lattice relative overflow-hidden rounded-[1.75rem] bg-emerald-deep px-6 py-7 text-[#f7f1e6] shadow-xl shadow-primary/15 sm:px-8 sm:py-8'>
        <div className='pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full border border-white/10' />
        <div className='relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between'>
          <div className='max-w-xl'>
            <p className='text-[0.7rem] font-bold uppercase tracking-[0.2em] text-[#f2cd85]'>
              {todayTrips.length > 0 ? "You are on the road" : "Welcome back"}
            </p>
            <h2 className='mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl'>
              {session.name ? `Assalamu alaikum, ${session.name}.` : "Assalamu alaikum."}
            </h2>
            <p className='mt-2 text-sm leading-6 text-[#d9e5dd]/85'>
              {trips.length === 0
                ? "You have no trips yet. Create your first one and we will build the days for you."
                : todayTrips.length > 0
                  ? `You have ${todayTrips.length} trip${todayTrips.length > 1 ? "s" : ""} happening today and ${upcomingTrips.length} more coming up.`
                  : `You have ${trips.length} trip${trips.length > 1 ? "s" : ""} saved, with ${upcomingTrips.length} coming up${
                      draftTrips.length > 0
                        ? ` and ${draftTrips.length} draft plan${
                            draftTrips.length === 1 ? "" : "s"
                          }`
                        : ""
                    }.`}
            </p>
            <div className='mt-5 flex flex-wrap gap-2.5'>
              <Button
                asChild
                className='gap-2 bg-[#f7f1e6] text-[#0a3d30] hover:bg-[#efe6d5]'
              >
                <Link href='/trips'>
                  <MapIcon className='h-4 w-4' />
                  My trips
                </Link>
              </Button>
              <Button
                asChild
                variant='outline'
                className='gap-2 border-white/25 bg-transparent text-[#f7f1e6] hover:bg-white/10 hover:text-[#f7f1e6]'
              >
                <Link href='/globe'>
                  <Globe2 className='h-4 w-4' />
                  Explore globe
                </Link>
              </Button>
              <Button
                asChild
                variant='outline'
                className='gap-2 border-white/25 bg-transparent text-[#f7f1e6] hover:bg-white/10 hover:text-[#f7f1e6]'
              >
                <Link href='/halal-scanner'>
                  <ScanLine className='h-4 w-4' />
                  Halal scanner
                </Link>
              </Button>
            </div>
          </div>

          <div className='grid grid-cols-3 gap-3 lg:min-w-[19rem]'>
            {stats.map((stat) => (
              <div
                key={stat.label}
                className='rounded-2xl border border-white/10 bg-white/5 px-3 py-4 text-center backdrop-blur-sm'
              >
                <p className='font-display text-3xl font-semibold tabular-nums'>
                  {stat.value}
                </p>
                <p className='mt-1 text-[10px] font-semibold uppercase leading-tight tracking-[0.12em] text-[#cfe0d7]'>
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section>
        <div className='mb-4 flex items-end justify-between gap-4'>
          <div>
            <div className='mb-2 flex items-center gap-2'>
              <span className='h-px w-6 bg-saffron' />
              <span className='eyebrow'>Saved journeys</span>
            </div>
            <h2 className='font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl'>
              {todayTrips.length > 0 ? "More trips" : "Recent trips"}
            </h2>
          </div>
          {trips.length > 0 && (
            <Link
              href='/trips'
              className='inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-primary hover:underline'
            >
              View all
              <ArrowRight className='h-4 w-4' />
            </Link>
          )}
        </div>

        {recentTrips.length === 0 ? (
          trips.length === 0 ? (
            <div className='editorial-card p-6 sm:p-8'>
              <div className='grid gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-center'>
                <div>
                  <p className='eyebrow'>Start here</p>
                  <h3 className='mt-1 font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl'>
                    Your first journey starts with one trip
                  </h3>
                  <p className='mt-2 max-w-md text-sm leading-6 text-muted-foreground'>
                    Create a trip, save a few stops, and Musafir-Go builds the
                    days around prayer, Halal food, travel time and your budget.
                  </p>
                  <div className='mt-5 flex flex-col gap-2 sm:flex-row sm:flex-wrap'>
                    <Button asChild>
                      <Link href='/trips/new'>Create my trip</Link>
                    </Button>
                    <SampleTripButton />
                  </div>
                </div>
                <ol className='space-y-3'>
                  {[
                    {
                      step: "01",
                      title: "Create the trip",
                      text: "Set the dates and a first destination.",
                    },
                    {
                      step: "02",
                      title: "Add the stops",
                      text: "Save places, then drag them onto a day.",
                    },
                    {
                      step: "03",
                      title: "Travel with it",
                      text: "Today's plan, prayer times and the map stay with you.",
                    },
                  ].map((item) => (
                    <li
                      key={item.step}
                      className='flex gap-3 rounded-xl border border-border bg-background/50 p-3.5'
                    >
                      <span className='flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 font-display text-sm font-semibold text-primary'>
                        {item.step}
                      </span>
                      <div>
                        <p className='font-display text-base font-semibold text-foreground'>
                          {item.title}
                        </p>
                        <p className='mt-0.5 text-xs leading-5 text-muted-foreground'>
                          {item.text}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          ) : (
            <div className='editorial-card flex flex-col items-center justify-center px-6 py-14 text-center'>
              <div className='arch-sm flex h-16 w-14 items-center justify-center border border-border bg-secondary text-primary'>
                <CompassMark />
              </div>
              <h3 className='mt-5 font-display text-2xl font-semibold text-foreground'>
                You&apos;re focused on today&apos;s trip
              </h3>
              <p className='mt-2 max-w-sm text-sm leading-6 text-muted-foreground'>
                Other trips will appear here when you have more planned.
              </p>
            </div>
          )
        ) : (
          <div className='grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3'>
            {recentTrips.map((trip) => (
              <TripListCard key={trip.id} trip={trip} />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

function CompassMark() {
  return (
    <svg
      viewBox='0 0 24 24'
      className='h-7 w-7'
      fill='none'
      stroke='currentColor'
      strokeWidth='1.6'
      aria-hidden='true'
    >
      <circle cx='12' cy='12' r='9' />
      <path d='m15.5 8.5-2.1 4.9-4.9 2.1 2.1-4.9 4.9-2.1Z' />
    </svg>
  );
}

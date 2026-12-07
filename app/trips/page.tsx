import { getSession, fetchApiServer } from "@/lib/auth";
import TodayTripHighlight from "@/components/today-trip-highlight";
import TripListCard from "@/components/trip-list-card";
import PageHeader from "@/components/page-header";
import SampleTripButton from "@/components/sample-trip-button";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { ApiActivity, ApiLocation, ApiTrip, PrayerTimings } from "@/types/api";
import {
  isTripActiveOnDate,
  isTripPast,
  isTripUpcoming,
  localDateKey,
} from "@/lib/trip-dates";
import { plannerDateKey } from "@/lib/planner-dates";
import { MapPin, PlusIcon, Sparkles } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

export default async function TripsPage() {
  const [session, tripList] = await Promise.all([
    getSession(),
    fetchApiServer<ApiTrip[]>("/api/trips").catch(() => [] as ApiTrip[]),
  ]);

  if (!session) {
    redirect("/login");
  }

  const trips: ApiTrip[] = tripList;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayKey = localDateKey(today);

  const sortedTrips = [...trips].sort(
    (a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime(),
  );

  const tripDay = (trip: ApiTrip) =>
    new Date(
      `${plannerDateKey(new Date(), trip.timeZone ?? "UTC")}T12:00:00`,
    );
  const draftTrips = sortedTrips.filter((trip) => trip.isDraft === true);
  const activeTrips = sortedTrips.filter(
    (trip) => !trip.isDraft && isTripActiveOnDate(trip, tripDay(trip)),
  );
  const upcomingTrips = sortedTrips.filter(
    (trip) => !trip.isDraft && isTripUpcoming(trip, tripDay(trip)),
  );
  const pastTrips = sortedTrips
    .filter((trip) => !trip.isDraft && isTripPast(trip, tripDay(trip)))
    .sort(
      (a, b) => new Date(b.endDate).getTime() - new Date(a.endDate).getTime(),
    );

  const primaryActiveTrip = activeTrips[0] ?? null;
  const otherActiveTrips = activeTrips.slice(1);
  const activeTripTodayKey = primaryActiveTrip
    ? plannerDateKey(new Date(), primaryActiveTrip.timeZone ?? "UTC")
    : todayKey;

  let activeTripDetail:
    | (ApiTrip & { locations: ApiLocation[]; activities: ApiActivity[] })
    | null = null;
  let activeTripPrayerTimes: PrayerTimings | null = null;

  if (primaryActiveTrip) {
    const tripId = primaryActiveTrip.id;
    const [detail, prayers] = await Promise.all([
      fetchApiServer<
        ApiTrip & { locations: ApiLocation[]; activities: ApiActivity[] }
      >(`/api/trips/${tripId}`).catch(() => null),
      fetchApiServer<PrayerTimings>(
        `/api/trips/${tripId}/prayer-times?date=${encodeURIComponent(activeTripTodayKey)}`,
      ).catch(() => null),
    ]);
    activeTripDetail = detail;
    activeTripPrayerTimes =
      detail && detail.locations.length > 0 ? prayers : null;
  }

  return (
    <main className='page-shell space-y-8 py-10'>
      <PageHeader
        eyebrow='Your journeys'
        title='My Trips'
        description={
          activeTrips.length > 0
            ? "Your active trip is front and centre — upcoming and past trips below."
            : "Browse and manage all of your planned trips."
        }
        actions={
          <Button asChild className='flex w-full items-center justify-center gap-2 sm:w-auto'>
            <Link href='/trips/new'>
              <PlusIcon className='h-5 w-5' />
              New Trip
            </Link>
          </Button>
        }
      />

      {trips.length === 0 ? (
        <div className='editorial-card p-6 sm:p-8'>
          <div className='mx-auto max-w-2xl text-center'>
            <div className='arch-sm mx-auto flex h-16 w-14 items-center justify-center border border-border bg-primary/10 text-primary'>
              <MapPin className='h-6 w-6' />
            </div>
            <h2 className='mt-5 font-display text-2xl font-semibold text-foreground'>
              No trips yet
            </h2>
            <p className='mt-2 text-sm leading-6 text-muted-foreground'>
              Create your first trip, or explore a ready-made sample to see how
              the planner, prayer times and budget fit together.
            </p>
            <div className='mt-6 flex flex-col justify-center gap-2 sm:flex-row'>
              <Button asChild>
                <Link href='/trips/new'>Create a trip</Link>
              </Button>
              <SampleTripButton />
            </div>
          </div>
        </div>
      ) : (
        <div className='space-y-10'>
          {draftTrips.length > 0 && (
            <section className='space-y-5'>
              <div className='flex flex-wrap items-end justify-between gap-3'>
                <div>
                  <div className='mb-2 flex items-center gap-2'>
                    <span className='h-px w-6 bg-saffron' />
                    <span className='eyebrow'>Dates not set</span>
                  </div>
                  <h2 className='font-display text-2xl font-semibold tracking-tight text-foreground'>
                    Draft plans ({draftTrips.length})
                  </h2>
                </div>
                <p className='max-w-sm text-sm leading-6 text-muted-foreground'>
                  Plan now, set the dates when the deal is right. The whole
                  itinerary moves with you.
                </p>
              </div>
              <div className='grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3'>
                {draftTrips.map((trip) => (
                  <TripListCard key={trip.id} trip={trip} />
                ))}
              </div>
            </section>
          )}

          {activeTrips.length > 0 && (
            <section className='space-y-5'>
              <div className='flex items-center gap-2'>
                <span className='inline-flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100 text-emerald-700'>
                  <Sparkles className='h-4 w-4' />
                </span>
                <div>
                  <h2 className='text-xl font-semibold text-gray-900'>
                    Active now ({activeTrips.length})
                  </h2>
                  <p className='text-sm text-gray-500'>
                    Trips happening today — jump back into your planner.
                  </p>
                </div>
              </div>

              {activeTripDetail ? (
                <TodayTripHighlight
                  trip={activeTripDetail}
                  prayerTimes={activeTripPrayerTimes}
                  todayKey={activeTripTodayKey}
                />
              ) : primaryActiveTrip ? (
                <Link href={`/trips/${primaryActiveTrip.id}`}>
                  <Card className='border-2 border-emerald-300 bg-gradient-to-r from-emerald-50 to-white p-6 transition-shadow hover:shadow-md'>
                    <div className='flex flex-wrap items-center justify-between gap-4'>
                      <div>
                        <span className='rounded-full bg-emerald-600 px-2.5 py-1 text-xs font-semibold uppercase tracking-wide text-white'>
                          Active now
                        </span>
                        <h3 className='mt-3 text-2xl font-bold text-gray-900'>
                          {primaryActiveTrip.title}
                        </h3>
                        <p className='mt-1 text-gray-600'>
                          {primaryActiveTrip.description}
                        </p>
                      </div>
                      <Button>Open trip</Button>
                    </div>
                  </Card>
                </Link>
              ) : null}

              {otherActiveTrips.length > 0 && (
                <TripGrid trips={otherActiveTrips} variant='active' />
              )}
            </section>
          )}

          {upcomingTrips.length > 0 && (
            <section>
              <h2 className='mb-1 text-xl font-semibold text-gray-900'>
                Upcoming ({upcomingTrips.length})
              </h2>
              <p className='mb-4 text-sm text-gray-500'>
                Trips starting soon — review your plan before you go.
              </p>
              <TripGrid trips={upcomingTrips} />
            </section>
          )}

          {pastTrips.length > 0 && (
            <section>
              <h2 className='mb-1 text-xl font-semibold text-gray-900'>
                Past ({pastTrips.length})
              </h2>
              <p className='mb-4 text-sm text-gray-500'>
                Completed trips you can revisit anytime.
              </p>
              <TripGrid trips={pastTrips} variant='past' />
            </section>
          )}

          {activeTrips.length === 0 &&
            upcomingTrips.length === 0 &&
            pastTrips.length > 0 && (
              <Card className='border-dashed bg-gray-50/80'>
                <CardContent className='flex flex-col items-start gap-3 p-5 sm:flex-row sm:items-center sm:justify-between'>
                  <div className='flex items-start gap-3'>
                    <MapPin className='mt-0.5 h-5 w-5 text-gray-400' />
                    <div>
                      <p className='font-medium text-gray-900'>
                        No active or upcoming trips
                      </p>
                      <p className='text-sm text-gray-500'>
                        Plan your next adventure whenever you&apos;re ready.
                      </p>
                    </div>
                  </div>
                  <Button asChild variant='outline'>
                    <Link href='/trips/new'>Plan a new trip</Link>
                  </Button>
                </CardContent>
              </Card>
            )}
        </div>
      )}
    </main>
  );
}

function TripGrid({
  trips,
  variant = "default",
}: {
  trips: ApiTrip[];
  variant?: "default" | "active" | "past";
}) {
  return (
    <div className='grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3'>
      {trips.map((trip) => (
        <TripListCard key={trip.id} trip={trip} variant={variant} />
      ))}
    </div>
  );
}

"use client";

import type { ApiTrip, ApiLocation, ApiActivity } from "@/types/api";
import Image from "next/image";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  ArrowRight,
  Calendar,
  CalendarClock,
  CalendarPlus,
  Clock,
  Copy,
  MapPin,
  Plus,
  Printer,
} from "lucide-react";
import { Button } from "./ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "./ui/tabs";
import { useState, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import SortableItinerary from "./sortable-itinerary";
import PrayerTimesPanel from "./prayer-times-panel";
import DeleteTripButton from "./delete-trip-button";
import ShareTripButton from "./share-trip-button";
import TripComments from "./trip-comments";
import TripActivity from "./trip-activity";
import TripMembersButton from "./trip-members-button";
import TripCoverCredit from "./trip-cover-credit";
import SetTripDatesDialog from "./set-trip-dates-dialog";
import DateOptionsCard from "./date-options-card";

const panelLoading = (label: string) => (
  <div className='flex min-h-40 items-center justify-center rounded-2xl border border-border bg-card text-sm text-muted-foreground'>
    {label}
  </div>
);

// Tabs keep these components out of the first paint until the tab is opened.
const TripMap = dynamic(() => import("./map"), {
  ssr: false,
  loading: () => panelLoading("Loading map…"),
});
const NearbyPlacesPanel = dynamic(() => import("./nearby-places-panel"), {
  ssr: false,
  loading: () => panelLoading("Loading nearby places…"),
});
const ItineraryActivities = dynamic(() => import("./itinerary-activities"), {
  ssr: false,
  loading: () => panelLoading("Loading planner…"),
});
const TripExpensesPanel = dynamic(() => import("./trip-expenses-panel"), {
  ssr: false,
  loading: () => panelLoading("Loading expenses…"),
});
const TripPhotosPanel = dynamic(() => import("./trip-photos-panel"), {
  ssr: false,
  loading: () => panelLoading("Loading photos…"),
});
const OfflineMapPanel = dynamic(() => import("./offline-map-panel"), {
  ssr: false,
  loading: () => panelLoading("Loading offline map…"),
});
const AiItineraryAssistant = dynamic(
  () => import("./ai-itinerary-assistant"),
  {
    ssr: false,
    loading: () => (
      <span
        aria-hidden
        className='inline-block h-9 w-24 animate-pulse rounded-full bg-secondary'
      />
    ),
  },
);
const AiExpenseAssistant = dynamic(() => import("./ai-expense-assistant"), {
  ssr: false,
  loading: () => (
    <span
      aria-hidden
      className='inline-block h-9 w-24 animate-pulse rounded-full bg-secondary'
    />
  ),
});

import { formatDate } from "@/lib/utils";
import { isUnoptimizedTripImage } from "@/lib/trip-image";
import { CURRENCY_OPTIONS, currencyLabel } from "@/lib/expense-categories";
import { api } from "@/lib/api";
import { trackEvent } from "@/lib/analytics";
import {
  saveBudget,
  saveExpenses,
  savePrayerTimes,
  saveTripPlan,
} from "@/lib/offline-pack";
import {
  getActivitiesOverlappingDate,
  plannerDateKey,
} from "@/lib/planner-dates";

type TripActivity = Omit<ApiActivity, "createAt" | "updateAt"> & {
  createAt: Date;
  updateAt: Date | null;
};

export type TripWithLocations = Omit<
  ApiTrip,
  "startDate" | "endDate" | "locations" | "activities"
> & {
  startDate: Date;
  endDate: Date;
  locations: (Omit<ApiLocation, "createAt" | "updateAt"> & {
    createAt: Date;
    updateAt: Date | null;
  })[];
  activities?: TripActivity[];
};

interface TripDetailClientProps {
  trip: TripWithLocations;
  currentUserId: string;
  preferredCurrency: string | null;
  autoConvertCurrency: boolean;
}

interface OverviewDay {
  dateKey: string;
  label: string;
  shortDate: string;
}

function toDateKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

function buildOverviewDays(startDate: Date, endDate: Date): OverviewDay[] {
  const cursor = new Date(
    Date.UTC(
      startDate.getUTCFullYear(),
      startDate.getUTCMonth(),
      startDate.getUTCDate(),
    ),
  );
  const finalDay = new Date(
    Date.UTC(endDate.getUTCFullYear(), endDate.getUTCMonth(), endDate.getUTCDate()),
  );
  const days: OverviewDay[] = [];

  while (cursor <= finalDay && days.length < 31) {
    const dateKey = toDateKey(cursor);
    days.push({
      dateKey,
      label: `Day ${days.length + 1}`,
      shortDate: new Date(`${dateKey}T12:00:00Z`).toLocaleDateString("en-GB", {
        weekday: "short",
        day: "numeric",
        month: "short",
        timeZone: "UTC",
      }),
    });
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  return days;
}

function timeOnly(value: string, timeZone?: string | null) {
  return new Date(value).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: timeZone || undefined,
  });
}

function locationsAreNearby(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number },
) {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const earthRadiusM = 6371000;
  const dLat = toRad(b.latitude - a.latitude);
  const dLng = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const haversine =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  const distanceM = earthRadiusM * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
  return distanceM < 150;
}

export default function TripDetailClient({
  trip,
  currentUserId,
  preferredCurrency,
  autoConvertCurrency,
}: TripDetailClientProps) {
  const role = trip.role ?? "OWNER";
  const canEdit = role !== "VIEWER";
  const isOwner = role === "OWNER";
  const searchParams = useSearchParams();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("overview");
  const [tripLocations, setTripLocations] = useState(trip.locations);
  const [travelers, setTravelers] = useState<string[]>(
    trip.travelers ?? [],
  );
  const [tripActivities, setTripActivities] = useState<TripActivity[]>(
    trip.activities ?? [],
  );
  const [activitiesLoading, setActivitiesLoading] = useState(
    !trip.activities,
  );
  const [activitiesError, setActivitiesError] = useState<string | null>(null);
  const [localCurrency, setLocalCurrency] = useState(
    trip.localCurrency ?? "MYR",
  );
  const [savingCurrency, setSavingCurrency] = useState(false);
  const [currencyError, setCurrencyError] = useState<string | null>(null);
  const [duplicating, setDuplicating] = useState(false);
  const [duplicateError, setDuplicateError] = useState<string | null>(null);
  const [showSetDates, setShowSetDates] = useState(false);

  useEffect(() => {
    const tab = searchParams.get("tab");
    const validTabs = canEdit
      ? [
          "overview",
          "itinerary",
          "activities",
          "expenses",
          "photos",
          "prayer",
          "nearby",
          "map",
          "comments",
          "activity",
        ]
      : [
          "overview",
          "itinerary",
          "photos",
          "prayer",
          "nearby",
          "map",
          "comments",
          "activity",
        ];
    if (tab && validTabs.includes(tab)) {
      setActiveTab(tab);
    }
  }, [searchParams, canEdit]);

  const handleLocationAdded = (location: ApiLocation) => {
    setTripLocations((prev) => {
      if (prev.some((item) => item.id === location.id)) return prev;
      if (
        prev.some((item) =>
          locationsAreNearby(item, {
            latitude: location.latitude,
            longitude: location.longitude,
          }),
        )
      ) {
        return prev;
      }
      return [
        ...prev,
        {
          ...location,
          createAt: new Date(location.createAt),
          updateAt: location.updateAt ? new Date(location.updateAt) : null,
        },
      ].sort((a, b) => a.order - b.order);
    });
  };

  useEffect(() => {
    let cancelled = false;

    api
      .syncLocationsFromActivities(trip.id)
      .then((locations) => {
        if (cancelled) return;
        setTripLocations(
          locations.map((location) => ({
            ...location,
            createAt: new Date(location.createAt),
            updateAt: location.updateAt ? new Date(location.updateAt) : null,
          })),
        );
      })
      .catch((err) => {
        console.error("Failed to sync planner places to locations:", err);
      });

    return () => {
      cancelled = true;
    };
  }, [trip.id]);

  useEffect(() => {
    if (trip.activities) return;

    let cancelled = false;
    setActivitiesLoading(true);
    setActivitiesError(null);

    api
      .getActivities(trip.id)
      .then((list) => {
        if (cancelled) return;
        setTripActivities(
          list.map((activity) => ({
            ...activity,
            createAt: new Date(activity.createAt),
            updateAt: activity.updateAt ? new Date(activity.updateAt) : null,
          })),
        );
      })
      .catch((err) => {
        if (!cancelled) {
          setActivitiesError(
            err instanceof Error
              ? err.message
              : "Could not load the planner",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setActivitiesLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [trip.id, trip.activities]);

  const hasLocations = tripLocations.length > 0;
  const tripStartKey = trip.startDate.toISOString().slice(0, 10);
  const tripEndKey = trip.endDate.toISOString().slice(0, 10);
  const todayKey = plannerDateKey(new Date());
  const tripIsActiveToday =
    todayKey >= tripStartKey && todayKey <= tripEndKey;
  const defaultDate = tripIsActiveToday ? todayKey : tripStartKey;
  const overviewDays = buildOverviewDays(trip.startDate, trip.endDate);

  useEffect(() => {
    if (activitiesLoading) return;

    saveTripPlan({
      id: trip.id,
      title: trip.title,
      description: trip.description,
      imageUrl: trip.imageUrl,
      startDate: trip.startDate.toISOString(),
      endDate: trip.endDate.toISOString(),
      locations: tripLocations.map((location) => ({
        id: location.id,
        locationTitle: location.locationTitle,
        latitude: location.latitude,
        longitude: location.longitude,
        order: location.order,
      })),
      activities: tripActivities.map((activity) => ({
        id: activity.id,
        title: activity.title,
        description: activity.description,
        address: activity.address ?? null,
        startTime: activity.startTime,
        endTime: activity.endTime,
      })),
    });
  }, [
    trip.id,
    trip.title,
    trip.description,
    trip.imageUrl,
    trip.startDate,
    trip.endDate,
    tripActivities,
    tripLocations,
    activitiesLoading,
  ]);

  // Prefetch today's prayer times so the offline pack is useful on the day,
  // even if the traveller never opens the Prayer tab.
  useEffect(() => {
    if (!tripIsActiveToday) return;
    let cancelled = false;

    api
      .getPrayerTimes(trip.id, todayKey)
      .then((timings) => {
        if (!cancelled) savePrayerTimes(trip.id, timings);
      })
      .catch(() => {
        // Best-effort: the panel still loads on demand.
      });

    return () => {
      cancelled = true;
    };
  }, [trip.id, todayKey, tripIsActiveToday]);

  // Keep the offline budget snapshot current without requiring the Expenses tab.
  useEffect(() => {
    let cancelled = false;

    Promise.allSettled([
      api.getExpenses(trip.id),
      api.getTripBudget(trip.id),
    ]).then(([expenses, budget]) => {
      if (cancelled) return;
      if (expenses.status === "fulfilled") {
        saveExpenses(trip.id, expenses.value);
      }
      if (budget.status === "fulfilled") {
        saveBudget(trip.id, budget.value);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [trip.id]);

  const activitiesByDate = overviewDays.reduce<Record<string, TripActivity[]>>(
    (groups, day) => {
      groups[day.dateKey] = getActivitiesOverlappingDate(
        tripActivities,
        day.dateKey,
        trip.timeZone,
      );
      return groups;
    },
    {},
  );
  const plannedDayCount = overviewDays.filter(
    (day) => (activitiesByDate[day.dateKey]?.length ?? 0) > 0,
  ).length;

  async function handleLocalCurrencyChange(next: string) {
    if (next === localCurrency) return;
    const previous = localCurrency;
    setLocalCurrency(next);
    setSavingCurrency(true);
    setCurrencyError(null);
    try {
      await api.updateTrip(trip.id, { localCurrency: next });
    } catch (e) {
      setLocalCurrency(previous);
      setCurrencyError(
        e instanceof Error ? e.message : "Could not save the trip currency",
      );
    } finally {
      setSavingCurrency(false);
    }
  }

  async function handleDuplicate() {
    if (duplicating) return;
    setDuplicating(true);
    setDuplicateError(null);
    try {
      const copy = await api.duplicateTrip(trip.id);
      trackEvent("trip_duplicated");
      router.push(`/trips/${copy.id}`);
    } catch (e) {
      setDuplicateError(
        e instanceof Error ? e.message : "Could not duplicate the trip",
      );
    } finally {
      setDuplicating(false);
    }
  }

  return (
    <div className='page-shell-wide min-w-0 space-y-6 py-6 sm:space-y-8 sm:py-8'>
      {trip.imageUrl ? (
        <div className='relative h-64 w-full overflow-hidden rounded-[1.75rem] border border-border shadow-xl shadow-primary/10 sm:h-80 md:h-96'>
          <Image
            src={trip.imageUrl}
            alt={trip.title}
            className='object-cover'
            fill
            sizes='100vw'
            priority
            unoptimized={isUnoptimizedTripImage(trip.imageUrl)}
          />
          <div className='absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/25 to-transparent' />
          <div className='absolute inset-x-0 bottom-0 p-5 text-[#f7f1e6] sm:p-8'>
            <p className='text-[0.7rem] font-bold uppercase tracking-[0.2em] text-[#f2cd85]'>
              {trip.isDraft ? "Draft plan" : "Your journey"}
            </p>
            <h1 className='mt-1.5 break-words font-display text-3xl font-semibold leading-tight tracking-tight sm:text-5xl'>
              {trip.title}
            </h1>
            <p className='mt-2 flex items-center gap-2 text-sm text-[#e8efe9]'>
              <Calendar className='h-4 w-4 shrink-0' />
              {trip.isDraft
                ? `Dates not set · ${Math.round(
                    (trip.endDate.getTime() - trip.startDate.getTime()) /
                      86_400_000,
                  ) + 1}-day plan`
                : `${formatDate(trip.startDate)} – ${formatDate(trip.endDate)}`}
            </p>
          </div>
          <TripCoverCredit
            credit={trip.imageCredit}
            url={trip.imageCreditUrl}
          />
        </div>
      ) : (
        <div className='pattern-lattice relative overflow-hidden rounded-[1.75rem] bg-emerald-deep p-6 text-[#f7f1e6] sm:p-8'>
          <div className='pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full border border-white/10' />
          <p className='text-[0.7rem] font-bold uppercase tracking-[0.2em] text-[#f2cd85]'>
            {trip.isDraft ? "Draft plan" : "Your journey"}
          </p>
          <h1 className='mt-1.5 break-words font-display text-3xl font-semibold leading-tight tracking-tight sm:text-5xl'>
            {trip.title}
          </h1>
          <p className='mt-2 flex items-center gap-2 text-sm text-[#e8efe9]'>
            <Calendar className='h-4 w-4 shrink-0' />
            {trip.isDraft
              ? `Dates not set · ${Math.round(
                  (trip.endDate.getTime() - trip.startDate.getTime()) /
                    86_400_000,
                ) + 1}-day plan`
              : `${formatDate(trip.startDate)} – ${formatDate(trip.endDate)}`}
          </p>
        </div>
      )}

      <div className='editorial-card p-4 sm:p-5'>
        <div className='flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between'>
          <div className='flex flex-wrap items-center gap-x-4 gap-y-2'>
            {role !== "OWNER" && (
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                  role === "EDITOR"
                    ? "border-primary/25 bg-primary/10 text-primary"
                    : "border-border bg-secondary text-muted-foreground"
                }`}
              >
                {role === "EDITOR" ? "Editor access" : "View only"}
              </span>
            )}
            {trip.isDraft && (
              <span className='inline-flex items-center gap-1 rounded-full border border-saffron/40 bg-saffron-soft px-2.5 py-0.5 text-xs font-semibold text-amber-800'>
                <CalendarClock className='h-3.5 w-3.5' />
                Draft plan · dates not set
              </span>
            )}
            <div className='flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto'>
              <span className='whitespace-nowrap text-xs font-semibold uppercase tracking-wide text-muted-foreground'>
                Trip currency
              </span>
              {canEdit ? (
                <select
                  value={localCurrency}
                  onChange={(event) =>
                    void handleLocalCurrencyChange(event.target.value)
                  }
                  disabled={savingCurrency}
                  aria-label='Trip currency'
                  className='w-full min-w-0 rounded-full border border-border bg-card px-3 py-1.5 text-sm font-medium text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 sm:w-auto'
                >
                  {CURRENCY_OPTIONS.map((code) => (
                    <option key={code} value={code}>
                      {code} · {currencyLabel(code)}
                    </option>
                  ))}
                </select>
              ) : (
                <span className='font-semibold text-foreground'>
                  {localCurrency}
                </span>
              )}
              {savingCurrency && (
                <span className='text-xs text-muted-foreground'>Saving…</span>
              )}
            </div>
            {currencyError && (
              <p className='text-xs text-destructive' role='alert'>
                {currencyError}
              </p>
            )}
          </div>
          <div className='flex flex-wrap items-center gap-2 lg:justify-end'>
            {canEdit && (
              <Button
                type='button'
                variant={trip.isDraft ? "default" : "outline"}
                onClick={() => setShowSetDates(true)}
                className='w-full gap-2 sm:w-auto'
              >
                <CalendarClock className='h-4 w-4' />
                {trip.isDraft ? "Set dates" : "Change dates"}
              </Button>
            )}
            {canEdit && (
              <Button asChild className='w-full sm:w-auto'>
                <Link href={`/trips/${trip.id}/itinerary/new`}>
                  <Plus className='mr-1.5 h-5 w-5 sm:mr-2' />
                  Add Location
                </Link>
              </Button>
            )}
            <TripMembersButton
              tripId={trip.id}
              tripTitle={trip.title}
              role={role}
              currentUserId={currentUserId}
            />
            {canEdit && (
              <AiItineraryAssistant
                tripId={trip.id}
                tripTitle={trip.title}
                activities={tripActivities.map((activity) => ({
                  id: activity.id,
                  title: activity.title,
                }))}
              />
            )}
            {canEdit && (
              <AiExpenseAssistant
                tripId={trip.id}
                tripTitle={trip.title}
                currency={localCurrency}
              />
            )}
            {!trip.isDraft && (
              <Button asChild variant='outline' className='w-10 px-0 sm:w-auto sm:px-4'>
                <a
                  href={api.getTripCalendarUrl(trip.id)}
                  aria-label='Add trip to calendar'
                >
                  <CalendarPlus className='h-4 w-4' />
                  <span className='hidden sm:inline'>Calendar</span>
                </a>
              </Button>
            )}
            <Button
              type='button'
              variant='outline'
              onClick={() => void handleDuplicate()}
              disabled={duplicating}
              className='w-10 px-0 sm:w-auto sm:px-4'
              aria-label='Duplicate trip'
            >
              <Copy className='h-4 w-4' />
              <span className='hidden sm:inline'>
                {duplicating ? "Duplicating…" : "Duplicate"}
              </span>
            </Button>
            <Button asChild variant='outline' className='w-10 px-0 sm:w-auto sm:px-4'>
              <Link
                href={`/trips/${trip.id}/print`}
                aria-label='Print itinerary'
                onClick={() => trackEvent("print_opened")}
              >
                <Printer className='h-4 w-4' />
                <span className='hidden sm:inline'>Print</span>
              </Link>
            </Button>
            {isOwner && (
              <ShareTripButton
                tripId={trip.id}
                tripTitle={trip.title}
                visibility={trip.visibility ?? "PRIVATE"}
              />
            )}
            {isOwner && (
              <>
                <div className='sm:hidden'>
                  <DeleteTripButton
                    tripId={trip.id}
                    tripTitle={trip.title}
                    variant='icon'
                  />
                </div>
                <div className='hidden sm:block'>
                  <DeleteTripButton tripId={trip.id} tripTitle={trip.title} />
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {duplicateError && (
        <p className='text-sm text-red-600' role='alert'>
          {duplicateError}
        </p>
      )}

      <div className='min-w-0 overflow-x-hidden rounded-[1.5rem] border border-border bg-card p-3 shadow-sm sm:p-4 md:p-6'>
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <div className='mb-4 sm:mb-6'>
            <TabsList>
            <TabsTrigger
              value='overview'
              className='shrink-0 px-3 py-2 text-sm font-semibold whitespace-nowrap'
            >
              Overview
            </TabsTrigger>
            <TabsTrigger
              value='itinerary'
              className='shrink-0 px-3 py-2 text-sm font-semibold whitespace-nowrap'
            >
              Locations
            </TabsTrigger>
            {canEdit && (
              <>
                <TabsTrigger
                  value='activities'
                  className='shrink-0 px-3 py-2 text-sm font-semibold whitespace-nowrap'
                >
                  Planner
                </TabsTrigger>
                <TabsTrigger
                  value='expenses'
                  className='shrink-0 px-3 py-2 text-sm font-semibold whitespace-nowrap'
                >
                  Expenses
                </TabsTrigger>
              </>
            )}
            <TabsTrigger
              value='photos'
              className='shrink-0 px-3 py-2 text-sm font-semibold whitespace-nowrap'
            >
              Photos
            </TabsTrigger>
            <TabsTrigger
              value='prayer'
              className='shrink-0 px-3 py-2 text-sm font-semibold whitespace-nowrap'
            >
              <span className='sm:hidden'>Prayer</span>
              <span className='hidden sm:inline'>Prayer Times</span>
            </TabsTrigger>
            <TabsTrigger
              value='nearby'
              className='shrink-0 px-3 py-2 text-sm font-semibold whitespace-nowrap'
            >
              Nearby
            </TabsTrigger>
            <TabsTrigger
              value='map'
              className='shrink-0 px-3 py-2 text-sm font-semibold whitespace-nowrap'
            >
              Map
            </TabsTrigger>
            <TabsTrigger
              value='comments'
              className='shrink-0 px-3 py-2 text-sm font-semibold whitespace-nowrap'
            >
              Comments
            </TabsTrigger>
            <TabsTrigger
              value='activity'
              className='shrink-0 px-3 py-2 text-sm font-semibold whitespace-nowrap'
            >
              Activity
            </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value='overview'>
            <div className='space-y-6'>
              <div className='flex flex-wrap items-end justify-between gap-3'>
                <div>
                  <div className='mb-2 flex items-center gap-2'>
                    <span className='h-px w-6 bg-saffron' />
                    <span className='eyebrow'>The plan</span>
                  </div>
                  <h2 className='font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl'>
                    Overview
                  </h2>
                </div>
                {canEdit && (
                  <Button
                    type='button'
                    size='sm'
                    onClick={() => setActiveTab("activities")}
                    className='gap-2'
                  >
                    Open planner
                    <ArrowRight className='h-4 w-4' />
                  </Button>
                )}
              </div>

              <div className='grid gap-5 xl:grid-cols-[0.82fr_1.18fr] xl:items-start'>
                <div className='space-y-4'>
                  <div className='editorial-card p-5'>
                    <div className='grid gap-4 sm:grid-cols-2'>
                      <div className='flex items-start gap-3'>
                        <span className='flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary'>
                          <Calendar className='h-5 w-5' />
                        </span>
                        <div>
                          <p className='text-xs font-semibold uppercase tracking-wide text-muted-foreground'>
                            Dates
                          </p>
                          <p className='mt-1 text-sm font-semibold text-foreground'>
                            {trip.isDraft
                              ? "Dates not set"
                              : `${formatDate(trip.startDate)} – ${formatDate(
                                  trip.endDate,
                                )}`}
                          </p>
                          <p className='text-xs text-muted-foreground'>
                            {`${Math.round(
                              (trip.endDate.getTime() - trip.startDate.getTime()) /
                                (1000 * 60 * 60 * 24),
                            ) + 1} days${trip.isDraft ? " · draft" : ""}`}
                          </p>
                        </div>
                      </div>
                      <div className='flex items-start gap-3'>
                        <span className='flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-saffron-soft text-amber-800'>
                          <MapPin className='h-5 w-5' />
                        </span>
                        <div>
                          <p className='text-xs font-semibold uppercase tracking-wide text-muted-foreground'>
                            Destinations
                          </p>
                          <p className='mt-1 text-sm font-semibold text-foreground'>
                            {tripLocations.length} location
                            {tripLocations.length !== 1 ? "s" : ""}
                          </p>
                          <p className='text-xs text-muted-foreground'>
                            Saved stops
                          </p>
                        </div>
                      </div>
                    </div>
                    <p className='mt-4 rounded-xl border border-dashed border-border bg-background/60 p-3 text-xs leading-5 text-muted-foreground'>
                      Prayer times, nearby mosques and Halal food are built into
                      every day of this trip.
                    </p>
                  </div>

                  <div className='editorial-card p-5'>
                    <p className='eyebrow'>Trip notes</p>
                    <p className='mt-2 text-sm leading-6 text-muted-foreground'>
                      {trip.description ||
                        "No notes yet. Add a description so the plan has a little context."}
                    </p>
                  </div>

                  {(trip.isDraft ||
                    (trip.dateOptions?.length ?? 0) > 0) && (
                    <DateOptionsCard
                      tripId={trip.id}
                      options={trip.dateOptions ?? []}
                      canEdit={canEdit}
                      isDraft={trip.isDraft === true}
                      defaultCurrency={localCurrency}
                    />
                  )}
                </div>

                <div className='editorial-card p-5'>
                  <div className='flex flex-wrap items-center justify-between gap-2'>
                    <div>
                      <p className='eyebrow'>Day by day</p>
                      <h3 className='mt-1 font-display text-xl font-semibold text-foreground'>
                        Daily plan summary
                      </h3>
                    </div>
                    <span className='rounded-full border border-border bg-background px-3 py-1 text-xs font-semibold text-muted-foreground'>
                      {plannedDayCount} of {overviewDays.length} planned
                    </span>
                  </div>
                  <p className='mt-2 text-sm leading-6 text-muted-foreground'>
                    {activitiesError
                      ? activitiesError
                      : activitiesLoading
                        ? "Loading your plan…"
                        : `${plannedDayCount} of ${overviewDays.length} day${
                            overviewDays.length === 1 ? "" : "s"
                          } have planned activities.`}
                  </p>

                  <div className='mt-4 grid gap-3 sm:grid-cols-2'>
                    {overviewDays.map((day) => {
                      const dayActivities = activitiesByDate[day.dateKey] ?? [];
                      const firstActivity = dayActivities[0];
                      const lastActivity = dayActivities[dayActivities.length - 1];

                      return (
                        <div
                          key={day.dateKey}
                          className='rounded-xl border border-border bg-background/50 p-4'
                        >
                          <div className='flex items-start justify-between gap-2'>
                            <div>
                              <p className='font-display text-base font-semibold text-foreground'>
                                {day.label}
                              </p>
                              <p className='text-xs text-muted-foreground'>
                                {trip.isDraft ? "Draft day" : day.shortDate}
                              </p>
                            </div>
                            <span className='shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary'>
                              {dayActivities.length} activit
                              {dayActivities.length === 1 ? "y" : "ies"}
                            </span>
                          </div>

                          {activitiesLoading ? (
                            <p className='mt-3 text-xs text-muted-foreground'>
                              Loading activities…
                            </p>
                          ) : dayActivities.length === 0 ? (
                            <p className='mt-3 text-xs text-muted-foreground'>
                              No activities planned yet.
                            </p>
                          ) : (
                            <div className='mt-3 space-y-2.5'>
                              <p
                                className='flex items-center gap-1.5 text-xs font-medium text-muted-foreground'
                                suppressHydrationWarning
                              >
                                <Clock className='h-3.5 w-3.5 text-primary' />
                                {timeOnly(firstActivity.startTime, trip.timeZone)} –{" "}
                                {timeOnly(lastActivity.endTime, trip.timeZone)}
                              </p>
                              <ul className='space-y-1 text-xs text-foreground/80'>
                                {dayActivities.slice(0, 3).map((activity) => (
                                  <li key={activity.id} className='truncate'>
                                    {activity.title}
                                  </li>
                                ))}
                              </ul>
                              {dayActivities.length > 3 && (
                                <p className='text-[10px] font-medium text-muted-foreground'>
                                  +{dayActivities.length - 3} more in Planner
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </TabsContent>
          <TabsContent value='itinerary'>
            <div className='space-y-6'>
              {tripLocations.length === 0 ? (
                <div className='editorial-card flex flex-col items-center justify-center px-6 py-14 text-center'>
                  <span className='flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary'>
                    <MapPin className='h-6 w-6' />
                  </span>
                  <h2 className='mt-4 font-display text-2xl font-semibold text-foreground'>
                    No locations added yet
                  </h2>
                  <p className='mt-2 max-w-sm text-sm leading-6 text-muted-foreground'>
                    Save the places you want to visit. They become the stops
                    behind your planner, map and nearby search.
                  </p>
                  {canEdit && (
                    <Button asChild className='mt-6'>
                      <Link href={`/trips/${trip.id}/itinerary/new`}>
                        <Plus className='mr-2 h-5 w-5' />
                        Add your first location
                      </Link>
                    </Button>
                  )}
                </div>
              ) : (
                <>
                  <div className='flex items-end justify-between gap-3'>
                    <div>
                      <div className='mb-2 flex items-center gap-2'>
                        <span className='h-px w-6 bg-saffron' />
                        <span className='eyebrow'>Saved places</span>
                      </div>
                      <h2 className='font-display text-2xl font-semibold tracking-tight text-foreground'>
                        Full itinerary
                      </h2>
                    </div>
                    {canEdit && (
                      <Button asChild size='sm'>
                        <Link href={`/trips/${trip.id}/itinerary/new`}>
                          <Plus className='mr-2 h-4 w-4' />
                          Add Location
                        </Link>
                      </Button>
                    )}
                  </div>
                  <div className='content-well mt-4'>
                    <SortableItinerary
                      tripId={trip.id}
                      readOnly={!canEdit}
                      locations={tripLocations.map((loc) => ({
                        id: loc.id,
                        locationTitle: loc.locationTitle,
                        tripId: loc.tripId,
                        latitude: loc.latitude,
                        longitude: loc.longitude,
                        order: loc.order,
                        createAt: loc.createAt,
                        updateAt: loc.updateAt,
                      }))}
                    />
                  </div>
                </>
              )}
            </div>
          </TabsContent>
          {canEdit && (
            <TabsContent value='activities' className='mt-0'>
              <div className='-mx-3 sm:-mx-4 md:-mx-6'>
              <ItineraryActivities
                tripId={trip.id}
                isDraft={trip.isDraft === true}
                startDate={trip.startDate.toISOString()}
                endDate={trip.endDate.toISOString()}
                locations={tripLocations.map((loc) => ({
                  id: loc.id,
                  locationTitle: loc.locationTitle,
                  latitude: loc.latitude,
                  longitude: loc.longitude,
                  order: loc.order,
                }))}
                hasLocations={hasLocations}
                timeZone={trip.timeZone}
                onLocationAdded={handleLocationAdded}
              />
              </div>
            </TabsContent>
          )}
          {canEdit && (
            <TabsContent value='expenses'>
              <TripExpensesPanel
                tripId={trip.id}
                isDraft={trip.isDraft === true}
                startDate={trip.startDate.toISOString()}
                endDate={trip.endDate.toISOString()}
                travelers={travelers}
                onTravelersChange={setTravelers}
                preferredCurrency={preferredCurrency}
                autoConvertCurrency={autoConvertCurrency}
                tripCurrency={localCurrency}
                activities={tripActivities.map((activity) => ({
                  id: activity.id,
                  title: activity.title,
                  startTime: activity.startTime,
                  endTime: activity.endTime,
                }))}
              />
            </TabsContent>
          )}
          <TabsContent value='photos'>
            <TripPhotosPanel
              tripId={trip.id}
              role={role}
              currentUserId={currentUserId}
            />
          </TabsContent>
          <TabsContent value='prayer'>
            <PrayerTimesPanel
              tripId={trip.id}
              isDraft={trip.isDraft === true}
              defaultDate={defaultDate}
              hasLocations={hasLocations}
              latitude={tripLocations[0]?.latitude}
              longitude={tripLocations[0]?.longitude}
            />
          </TabsContent>
          <TabsContent value='nearby'>
            <NearbyPlacesPanel
              tripId={trip.id}
              hasLocations={hasLocations}
              activities={tripActivities.map((activity) => ({
                id: activity.id,
                title: activity.title,
                startTime: activity.startTime,
                endTime: activity.endTime,
                latitude: activity.latitude,
                longitude: activity.longitude,
              }))}
            />
          </TabsContent>
          <TabsContent value='map'>
            <div className='space-y-4'>
              <div>
                <div className='mb-2 flex items-center gap-2'>
                  <span className='h-px w-6 bg-saffron' />
                  <span className='eyebrow'>The route</span>
                </div>
                <h2 className='font-display text-2xl font-semibold tracking-tight text-foreground'>
                  Map
                </h2>
              </div>
              <OfflineMapPanel
                tripId={trip.id}
                tripTitle={trip.title}
                locations={tripLocations}
              />
              <div className='h-[26rem] overflow-hidden rounded-2xl border border-border sm:h-[32rem] lg:h-[36rem]'>
                <TripMap
                  itineraries={tripLocations.map((loc, idx) => ({
                    ...loc,
                    order: idx,
                  }))}
                />
              </div>
            </div>
          </TabsContent>
          <TabsContent value='comments'>
            <TripComments mode='trip' tripId={trip.id} />
          </TabsContent>
          <TabsContent value='activity'>
            <TripActivity tripId={trip.id} />
          </TabsContent>
        </Tabs>
      </div>

      <SetTripDatesDialog
        open={showSetDates}
        tripId={trip.id}
        isDraft={trip.isDraft === true}
        onClose={() => setShowSetDates(false)}
      />

      <div className='mt-8 text-center text-sm text-gray-500'>
        <Button asChild variant='outline'>
          <Link href='/trips'>Back to Trip Overview</Link>
        </Button>
      </div>
    </div>
  );
}

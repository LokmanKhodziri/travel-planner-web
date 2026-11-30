"use client";

import type { ApiTrip, ApiLocation, ApiActivity } from "@/types/api";
import Image from "next/image";
import Link from "next/link";
import { Calendar, CalendarPlus, Clock, Copy, MapPin, Plus, Printer } from "lucide-react";
import { Button } from "./ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "./ui/tabs";
import { useState, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Map from "./map";
import SortableItinerary from "./sortable-itinerary";
import PrayerTimesPanel from "./prayer-times-panel";
import NearbyPlacesPanel from "./nearby-places-panel";
import ItineraryActivities from "./itinerary-activities";
import TripExpensesPanel from "./trip-expenses-panel";
import TripPhotosPanel from "./trip-photos-panel";
import DeleteTripButton from "./delete-trip-button";
import ShareTripButton from "./share-trip-button";
import TripMembersButton from "./trip-members-button";
import TripCoverCredit from "./trip-cover-credit";
import { formatDate } from "@/lib/utils";
import { isUnoptimizedTripImage } from "@/lib/trip-image";
import { CURRENCY_OPTIONS, currencyLabel } from "@/lib/expense-categories";
import { api } from "@/lib/api";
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
  return plannerDateKey(date);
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
    days.push({
      dateKey: toDateKey(cursor),
      label: `Day ${days.length + 1}`,
      shortDate: cursor.toLocaleDateString("en-GB", {
        weekday: "short",
        day: "numeric",
        month: "short",
      }),
    });
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  return days;
}

function timeOnly(value: string) {
  return new Date(value).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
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
        ]
      : ["overview", "itinerary", "photos", "prayer", "nearby", "map"];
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
      groups[day.dateKey] = getActivitiesOverlappingDate(tripActivities, day.dateKey);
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
      {trip.imageUrl && (
        <div className='relative h-56 w-full overflow-hidden rounded-xl shadow-lg sm:h-72 md:h-96'>
          <Image
            src={trip.imageUrl}
            alt={trip.title}
            className='object-cover'
            fill
            priority
            unoptimized={isUnoptimizedTripImage(trip.imageUrl)}
          />
          <TripCoverCredit
            credit={trip.imageCredit}
            url={trip.imageCreditUrl}
          />
        </div>
      )}
      <div className='flex flex-col gap-4 rounded-xl bg-white p-4 shadow sm:p-6 md:flex-row md:items-center md:justify-between'>
        <div className='min-w-0 text-center md:text-left'>
          <h1 className='mb-2 break-words text-2xl font-extrabold text-gray-800 sm:text-3xl'>
            {trip.title}
          </h1>
          {role !== "OWNER" && (
            <span
              className={`mb-2 inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                role === "EDITOR"
                  ? "border-blue-200 bg-blue-50 text-blue-800"
                  : "border-gray-200 bg-gray-50 text-gray-700"
              }`}
            >
              {role === "EDITOR" ? "Editor access" : "View only"}
            </span>
          )}
          <div className='flex flex-col items-center gap-2 text-gray-600 md:flex-row'>
            <Calendar className='h-5 w-5 shrink-0 text-gray-500' />
            <span className='text-base sm:text-lg'>
              {formatDate(trip.startDate)} - {formatDate(trip.endDate)}
            </span>
          </div>
          <div className='mt-2 flex flex-wrap items-center justify-center gap-2 text-sm text-gray-600 md:justify-start'>
            <span className='font-medium'>Trip currency</span>
            {canEdit ? (
              <select
                value={localCurrency}
                onChange={(event) =>
                  void handleLocalCurrencyChange(event.target.value)
                }
                disabled={savingCurrency}
                aria-label='Trip currency'
                className='rounded-lg border border-gray-300 bg-white px-2 py-1 text-sm text-gray-900'
              >
                {CURRENCY_OPTIONS.map((code) => (
                  <option key={code} value={code}>
                    {code} · {currencyLabel(code)}
                  </option>
                ))}
              </select>
            ) : (
              <span className='font-semibold text-gray-800'>
                {localCurrency}
              </span>
            )}
            {savingCurrency && (
              <span className='text-xs text-gray-500'>Saving…</span>
            )}
          </div>
          {currencyError && (
            <p className='mt-1 text-xs text-red-600' role='alert'>
              {currencyError}
            </p>
          )}
        </div>
        <div className='flex flex-wrap items-center justify-center gap-2 md:justify-end'>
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
          <Button asChild variant='outline' className='w-10 px-0 sm:w-auto sm:px-4'>
            <a
              href={api.getTripCalendarUrl(trip.id)}
              aria-label='Add trip to calendar'
            >
              <CalendarPlus className='h-4 w-4' />
              <span className='hidden sm:inline'>Calendar</span>
            </a>
          </Button>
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
            >
              <Printer className='h-4 w-4' />
              <span className='hidden sm:inline'>Print</span>
            </Link>
          </Button>
          {isOwner && (
            <ShareTripButton tripId={trip.id} tripTitle={trip.title} />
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

      {duplicateError && (
        <p className='text-sm text-red-600' role='alert'>
          {duplicateError}
        </p>
      )}

      <div className='min-w-0 overflow-x-hidden rounded-lg bg-white p-3 shadow sm:p-4 md:p-6'>
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <div className='mb-4 sm:mb-6'>
            <TabsList className='flex h-auto w-full flex-wrap justify-start gap-1 p-1'>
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
            </TabsList>
          </div>

          <TabsContent value='overview'>
            <div>
              <h2 className='text-xl font-semibold mb-4'>Overview</h2>
              <div className='grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] xl:items-start'>
              <div>
                <div className='grid gap-4 sm:grid-cols-2'>
                <div className='flex items-start'>
                  <Calendar className='h-6 w-6 mr-3 text-gray-500 shrink-0' />
                  <div className='text-gray-700'>
                    <p className='font-medium'>Dates</p>
                    <p className='text-sm text-gray-500'>
                      {formatDate(trip.startDate)} - {formatDate(trip.endDate)}
                      <br />
                      {`${Math.round(
                        (trip.endDate.getTime() - trip.startDate.getTime()) /
                          (1000 * 60 * 60 * 24),
                      ) + 1} days`}
                    </p>
                  </div>
                </div>
                <div className='flex items-start'>
                  <MapPin className='h-6 w-6 mr-3 text-gray-500 shrink-0' />
                  <div className='text-gray-700'>
                    <p className='font-medium'>Destinations</p>
                    <p className='text-sm text-gray-500'>
                      {tripLocations.length} location
                      {tripLocations.length !== 1 ? "s" : ""}
                    </p>
                  </div>
                </div>
                </div>
                <p className='text-sm text-emerald-700 mt-4'>
                  Muslim-friendly features: prayer times, nearby mosques, and
                  Halal food.
                </p>
              <p className='text-gray-500 mt-4 leading-relaxed max-w-3xl'>
                {trip.description}
              </p>
              </div>
              <div className='rounded-xl border border-blue-100 bg-blue-50/40 p-4 xl:p-5'>
                <div className='flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
                  <div>
                    <h3 className='text-lg font-semibold text-gray-900'>
                      Daily plan summary
                    </h3>
                    <p className='text-sm text-gray-600'>
                      {activitiesError
                        ? activitiesError
                        : activitiesLoading
                          ? "Loading your plan…"
                          : `${plannedDayCount} of ${overviewDays.length} day${
                              overviewDays.length === 1 ? "" : "s"
                            } have planned activities.`}
                    </p>
                  </div>
                  {canEdit && (
                    <Button
                      type='button'
                      size='sm'
                      onClick={() => setActiveTab("activities")}
                    >
                      Open Planner
                    </Button>
                  )}
                </div>

                <div className='mt-4 grid gap-3 sm:grid-cols-2'>
                  {overviewDays.map((day) => {
                    const dayActivities = activitiesByDate[day.dateKey] ?? [];
                    const firstActivity = dayActivities[0];
                    const lastActivity = dayActivities[dayActivities.length - 1];

                    return (
                      <div
                        key={day.dateKey}
                        className='rounded-lg border border-blue-100 bg-white p-4'
                      >
                        <div className='flex items-start justify-between gap-3'>
                          <div>
                            <p className='font-semibold text-gray-900'>
                              {day.label}
                            </p>
                            <p className='text-sm text-gray-500'>
                              {day.shortDate}
                            </p>
                          </div>
                          <span className='rounded-full bg-blue-100 px-2 py-1 text-xs font-medium text-blue-700'>
                            {dayActivities.length} activit
                            {dayActivities.length === 1 ? "y" : "ies"}
                          </span>
                        </div>

                        {activitiesLoading ? (
                          <p className='mt-3 text-sm text-gray-500'>
                            Loading activities…
                          </p>
                        ) : dayActivities.length === 0 ? (
                          <p className='mt-3 text-sm text-gray-500'>
                            No activities planned yet.
                          </p>
                        ) : (
                          <div className='mt-3 space-y-3'>
                            <p
                              className='flex items-center gap-2 text-sm text-gray-600'
                              suppressHydrationWarning
                            >
                              <Clock className='h-4 w-4 text-blue-600' />
                              {timeOnly(firstActivity.startTime)} -{" "}
                              {timeOnly(lastActivity.endTime)}
                            </p>
                            <ul className='space-y-1 text-sm text-gray-700'>
                              {dayActivities.slice(0, 3).map((activity) => (
                                <li key={activity.id} className='truncate'>
                                  {activity.title}
                                </li>
                              ))}
                            </ul>
                            {dayActivities.length > 3 && (
                              <p className='text-xs text-gray-500'>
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
                <div className='flex flex-col items-center justify-center py-12 bg-gray-50 rounded-lg'>
                  <h2 className='text-xl text-gray-500 mb-4'>
                    No locations added yet.
                  </h2>
                  {canEdit && (
                    <Button asChild>
                      <Link href={`/trips/${trip.id}/itinerary/new`}>
                        <Plus className='mr-2 h-5 w-5' />
                        Add Your First Location
                      </Link>
                    </Button>
                  )}
                </div>
              ) : (
                <>
                  <div className='flex justify-between items-center'>
                    <h2 className='text-xl font-semibold'>Full Itinerary</h2>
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
                onLocationAdded={handleLocationAdded}
              />
              </div>
            </TabsContent>
          )}
          {canEdit && (
            <TabsContent value='expenses'>
              <TripExpensesPanel
                tripId={trip.id}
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
            <div className='flex h-72 flex-col overflow-hidden rounded-lg md:h-96 lg:h-[28rem] 2xl:h-[32rem]'>
              <h2 className='mb-4 shrink-0 text-xl font-semibold'>Map</h2>
              <div className='min-h-0 flex-1'>
                <Map
                  itineraries={tripLocations.map((loc, idx) => ({
                    ...loc,
                    order: idx,
                  }))}
                />
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      <div className='mt-8 text-center text-sm text-gray-500'>
        <Button asChild variant='outline'>
          <Link href='/trips'>Back to Trip Overview</Link>
        </Button>
      </div>
    </div>
  );
}

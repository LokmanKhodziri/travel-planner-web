"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { saveNearbyPlaces } from "@/lib/offline-pack";
import type {
  ApiActivity,
  NearbyPlace,
  PlaceTrustSummary,
  PlaceTrustType,
  PlaceTrustVerdict,
  PrayerTimings,
} from "@/types/api";
import { activityPrimaryDateKey, plannerDateKey } from "@/lib/planner-dates";
import { minutesInTimeZone } from "@/lib/trip-time";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import {
  BadgeCheck,
  CalendarDays,
  Flag,
  LocateFixed,
  MapPin,
  RefreshCw,
  Route,
  ScanLine,
  ShieldAlert,
} from "lucide-react";

type NearbyMode = "itinerary" | "route" | "gps" | "trip";
type NearbyTab = "mosques" | "halal" | "explore";
type Coordinates = { latitude: number; longitude: number };

const RADIUS_OPTIONS = [
  { value: 1000, label: "1 km walk" },
  { value: 5000, label: "5 km ride" },
  { value: 15000, label: "15 km day" },
];

const ROUTE_BUFFER_OPTIONS = [
  { value: 250, label: "250 m" },
  { value: 500, label: "500 m" },
  { value: 1000, label: "1 km" },
];

const PRAYER_ORDER = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;

interface NearbyPlacesPanelProps {
  tripId: string;
  hasLocations: boolean;
  timeZone?: string | null;
  activities?: Pick<
    ApiActivity,
    "id" | "title" | "startTime" | "endTime" | "latitude" | "longitude"
  >[];
}

interface ItineraryContext {
  coords?: Coordinates;
  kind: "current" | "next" | "last" | "none";
  label: string;
  detail?: string;
}

function formatTime(value: string, timeZone: string) {
  return new Date(value).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone,
  });
}

function resolveItineraryContext(
  activities: NearbyPlacesPanelProps["activities"],
  now: Date,
  timeZone: string,
): ItineraryContext {
  const todayKey = plannerDateKey(now, timeZone);
  const today = (activities ?? [])
    .filter(
      (activity) =>
        activityPrimaryDateKey(activity, timeZone) === todayKey &&
        activity.latitude != null &&
        activity.longitude != null,
    )
    .sort((left, right) => left.startTime.localeCompare(right.startTime));

  const current = today.find(
    (activity) =>
      new Date(activity.startTime) <= now && new Date(activity.endTime) >= now,
  );
  const next = today.find((activity) => new Date(activity.startTime) > now);
  const last = [...today]
    .reverse()
    .find((activity) => new Date(activity.endTime) < now);
  const activity = current ?? next ?? last;

  if (!activity) {
    return {
      kind: "none",
      label: "No activity coordinates today — using your trip area.",
    };
  }

  const coords = {
    latitude: activity.latitude!,
    longitude: activity.longitude!,
  };
  const start = formatTime(activity.startTime, timeZone);
  const end = formatTime(activity.endTime, timeZone);

  if (current) {
    return {
      coords,
      kind: "current",
      label: `At “${activity.title}” now`,
      detail: `${start}–${end}`,
    };
  }

  if (next) {
    return {
      coords,
      kind: "next",
      label: `Around your next stop: “${activity.title}”`,
      detail: `Starts at ${start}`,
    };
  }

  return {
    coords,
    kind: "last",
    label: `Around your last stop: “${activity.title}”`,
    detail: `Ended at ${end}`,
  };
}

function distanceLabel(meters?: number) {
  if (meters == null || !Number.isFinite(meters)) return null;
  return meters < 950
    ? `${Math.round(meters)} m away`
    : `${(meters / 1000).toFixed(1)} km away`;
}

function trustKey(type: PlaceTrustType, place: NearbyPlace) {
  return `${type}:${place.id}`;
}

function trustRelative(value: string) {
  const then = new Date(value).getTime();
  if (!Number.isFinite(then)) return "";
  const days = Math.max(0, Math.round((Date.now() - then) / 86_400_000));
  if (days < 1) return "today";
  if (days === 1) return "yesterday";
  if (days < 30) return `${days} days ago`;
  return new Date(value).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function nextPrayer(
  timings: PrayerTimings["timings"],
  now: Date,
  timeZone: string,
) {
  const nowMinutes = minutesInTimeZone(now, timeZone);
  for (const name of PRAYER_ORDER) {
    const [hours, minutes] = timings[name].split(":").map(Number);
    const prayerMinutes = hours * 60 + minutes;
    if (prayerMinutes > nowMinutes) {
      return {
        name,
        time: timings[name],
        minutesUntil: prayerMinutes - nowMinutes,
      };
    }
  }
  return null;
}

function PlaceList({
  places,
  emptyMessage,
  trustType,
  trust,
  savingKey,
  onVerdict,
}: {
  places: NearbyPlace[];
  emptyMessage: string;
  trustType?: PlaceTrustType;
  trust?: Record<string, PlaceTrustSummary>;
  savingKey?: string | null;
  onVerdict?: (
    place: NearbyPlace,
    type: PlaceTrustType,
    verdict: PlaceTrustVerdict,
  ) => void;
}) {
  if (places.length === 0) {
    return <p className='text-gray-500'>{emptyMessage}</p>;
  }

  return (
    <ul className='max-h-[560px] space-y-3 overflow-y-auto pr-1'>
      {places.map((place) => {
        const key = trustType ? trustKey(trustType, place) : null;
        const summary = key ? trust?.[key] : undefined;
        const confirmed = summary?.confirmed ?? 0;
        const reported = summary?.reported ?? 0;
        const myVerdict = summary?.myVerdict ?? null;
        const saving = Boolean(key && savingKey === key);
        const tone =
          confirmed > 0 && confirmed >= reported
            ? "confirmed"
            : reported > 0
              ? "reported"
              : "none";

        return (
          <li
            key={place.id}
            className='rounded-lg border border-gray-200 bg-white p-4 shadow-sm'
          >
            <p className='font-semibold text-gray-900'>{place.name}</p>
            <p className='text-sm text-gray-600'>{place.address}</p>
            <div className='mt-2 flex flex-wrap gap-3 text-xs text-gray-500'>
              {place.rating != null && (
                <span>Rating: {place.rating.toFixed(1)}</span>
              )}
              {place.distanceMeters != null && (
                <span>{distanceLabel(place.distanceMeters)}</span>
              )}
              {place.category && place.category !== "Mosque" && (
                <span>{place.category}</span>
              )}
              {place.openNow != null && (
                <span>{place.openNow ? "Open now" : "Closed now"}</span>
              )}
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${place.latitude},${place.longitude}`}
                target='_blank'
                rel='noreferrer'
                className='text-blue-600 hover:underline'
              >
                Open in Google Maps
              </a>
            </div>

            {trustType && key && (
              <div className='mt-3 rounded-lg border border-gray-200 bg-gray-50 p-2.5'>
                <div className='flex flex-wrap items-center gap-x-2 gap-y-1'>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${
                      tone === "confirmed"
                        ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                        : tone === "reported"
                          ? "bg-amber-50 text-amber-700 ring-amber-200"
                          : "bg-white text-gray-500 ring-gray-200"
                    }`}
                  >
                    {tone === "confirmed" ? (
                      <BadgeCheck className='h-3 w-3' />
                    ) : (
                      <ShieldAlert className='h-3 w-3' />
                    )}
                    {tone === "confirmed"
                      ? "Community confirmed"
                      : tone === "reported"
                        ? "Needs review"
                        : "Unverified"}
                  </span>
                  {(confirmed > 0 || reported > 0) && (
                    <span className='text-[11px] text-gray-500'>
                      {confirmed} confirmed · {reported} reported
                    </span>
                  )}
                  {summary?.lastConfirmedAt && (
                    <span className='text-[11px] text-gray-400'>
                      Last confirmed {trustRelative(summary.lastConfirmedAt)}
                    </span>
                  )}
                </div>

                <div className='mt-2 flex flex-wrap gap-1.5'>
                  <Button
                    type='button'
                    size='sm'
                    variant={myVerdict === "CONFIRMED" ? "default" : "outline"}
                    disabled={saving}
                    onClick={() => onVerdict?.(place, trustType, "CONFIRMED")}
                    className='h-7 gap-1 px-2 text-[11px]'
                  >
                    <BadgeCheck className='h-3.5 w-3.5' />
                    {myVerdict === "CONFIRMED" ? "Confirmed" : "Confirm"}
                  </Button>
                  <Button
                    type='button'
                    size='sm'
                    variant='ghost'
                    disabled={saving}
                    onClick={() => onVerdict?.(place, trustType, "REPORTED")}
                    className='h-7 gap-1 px-2 text-[11px] text-amber-700 hover:bg-amber-50 hover:text-amber-800'
                  >
                    <Flag className='h-3.5 w-3.5' />
                    {myVerdict === "REPORTED" ? "Reported" : "Report"}
                  </Button>
                </div>
                <p className='mt-1 text-[10px] leading-4 text-gray-400'>
                  Community signal, not an official certification.
                </p>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export default function NearbyPlacesPanel({
  tripId,
  hasLocations,
  timeZone: timeZoneProp,
  activities = [],
}: NearbyPlacesPanelProps) {
  const timeZone = timeZoneProp ?? "UTC";
  const [mode, setMode] = useState<NearbyMode>("itinerary");
  const [radius, setRadius] = useState(5000);
  const [routeBuffer, setRouteBuffer] = useState(500);
  const [routeStops, setRouteStops] = useState(0);
  const [mosques, setMosques] = useState<NearbyPlace[]>([]);
  const [halal, setHalal] = useState<NearbyPlace[]>([]);
  const [explore, setExplore] = useState<NearbyPlace[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [gpsCoords, setGpsCoords] = useState<
    (Coordinates & { accuracy?: number }) | null
  >(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [prayerTimings, setPrayerTimings] = useState<PrayerTimings | null>(
    null,
  );
  const [now, setNow] = useState(() => new Date());
  const [activeTab, setActiveTab] = useState<NearbyTab>("explore");
  const [tabTouched, setTabTouched] = useState(false);
  const [trust, setTrust] = useState<Record<string, PlaceTrustSummary>>({});
  const [trustSavingKey, setTrustSavingKey] = useState<string | null>(null);
  const [trustError, setTrustError] = useState<string | null>(null);
  const todayKey = plannerDateKey(now, timeZone);

  const trustKeyString = useMemo(() => {
    const keys = [
      ...mosques.map((place) => trustKey("MOSQUE", place)),
      ...halal.map((place) => trustKey("HALAL", place)),
    ];
    return Array.from(new Set(keys)).join(",");
  }, [mosques, halal]);

  useEffect(() => {
    if (!trustKeyString) {
      setTrust({});
      return;
    }

    let cancelled = false;
    setTrustError(null);
    api
      .getPlaceVerifications(trustKeyString.split(","))
      .then((summaries) => {
        if (cancelled) return;
        const next: Record<string, PlaceTrustSummary> = {};
        for (const summary of summaries) {
          next[summary.placeKey] = summary;
        }
        setTrust(next);
      })
      .catch((error) => {
        if (cancelled) return;
        setTrustError(
          error instanceof Error
            ? error.message
            : "Could not load community trust signals",
        );
      });

    return () => {
      cancelled = true;
    };
  }, [trustKeyString]);

  const handleTrustVerdict = useCallback(
    async (
      place: NearbyPlace,
      type: PlaceTrustType,
      verdict: PlaceTrustVerdict,
    ) => {
      const key = trustKey(type, place);
      setTrustSavingKey(key);
      setTrustError(null);
      try {
        const summary = await api.submitPlaceVerification({
          placeKey: key,
          placeName: place.name,
          placeAddress: place.address,
          placeType: type,
          latitude: place.latitude,
          longitude: place.longitude,
          verdict,
        });
        setTrust((previous) => ({ ...previous, [key]: summary }));
      } catch (error) {
        setTrustError(
          error instanceof Error
            ? error.message
            : "Could not save your trust signal",
        );
      } finally {
        setTrustSavingKey(null);
      }
    },
    [],
  );

  useEffect(() => {
    const interval = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!hasLocations) return;
    let cancelled = false;
    api
      .getPrayerTimes(tripId, todayKey)
      .then((timings) => {
        if (!cancelled) setPrayerTimings(timings);
      })
      .catch(() => {
        if (!cancelled) setPrayerTimings(null);
      });
    return () => {
      cancelled = true;
    };
  }, [tripId, hasLocations, todayKey]);

  const itineraryContext = useMemo(
    () => resolveItineraryContext(activities, now, timeZone),
    [activities, now, timeZone],
  );

  const itineraryLatitude = itineraryContext.coords?.latitude;
  const itineraryLongitude = itineraryContext.coords?.longitude;

  // Depend on coordinates by value: the context recomputes every minute, but
  // the nearby lookup should only rerun when the location actually changes.
  const activeCoords = useMemo<Coordinates | undefined>(() => {
    if (mode === "gps") {
      return gpsCoords
        ? { latitude: gpsCoords.latitude, longitude: gpsCoords.longitude }
        : undefined;
    }
    if (
      mode === "itinerary" &&
      itineraryLatitude != null &&
      itineraryLongitude != null
    ) {
      return { latitude: itineraryLatitude, longitude: itineraryLongitude };
    }
    return undefined;
  }, [mode, gpsCoords, itineraryLatitude, itineraryLongitude]);

  const loadPlaces = useCallback(async () => {
    if (!hasLocations) return;

    setLoading(true);
    setErrors([]);

    if (mode === "route") {
      try {
        const result = await api.getNearbyRoute(
          tripId,
          todayKey,
          routeBuffer,
        );
        setMosques(result.mosques);
        setHalal(result.halal);
        setExplore(result.explore);
        setRouteStops(result.stops);
        saveNearbyPlaces(tripId, {
          mosques: result.mosques,
          halal: result.halal,
          explore: result.explore,
        });
      } catch (error) {
        setMosques([]);
        setHalal([]);
        setExplore([]);
        setRouteStops(0);
        setErrors([
          error instanceof Error
            ? `Today’s route: ${error.message}`
            : "Places along today’s route could not be loaded.",
        ]);
      } finally {
        setLoading(false);
      }
      return;
    }

    const [mosqueResult, halalResult, exploreResult] = await Promise.allSettled([
      api.getNearbyMosques(tripId, radius, activeCoords),
      api.getNearbyHalal(tripId, radius, activeCoords),
      api.getNearbyActivities(tripId, radius, activeCoords),
    ]);

    const nextErrors: string[] = [];
    const apply = (
      label: string,
      result: typeof mosqueResult,
      setter: (places: NearbyPlace[]) => void,
    ) => {
      if (result.status === "fulfilled") {
        setter(result.value);
        return;
      }
      setter([]);
      nextErrors.push(
        result.reason instanceof Error
          ? `${label}: ${result.reason.message}`
          : `${label} could not be loaded.`,
      );
    };

    apply("Mosques", mosqueResult, setMosques);
    apply("Halal", halalResult, setHalal);
    apply("Explore", exploreResult, setExplore);

    saveNearbyPlaces(tripId, {
      mosques: mosqueResult.status === "fulfilled" ? mosqueResult.value : [],
      halal: halalResult.status === "fulfilled" ? halalResult.value : [],
      explore: exploreResult.status === "fulfilled" ? exploreResult.value : [],
    });

    setErrors(nextErrors);
    setLoading(false);
  }, [
    tripId,
    hasLocations,
    mode,
    routeBuffer,
    todayKey,
    radius,
    activeCoords,
  ]);

  useEffect(() => {
    void loadPlaces();
  }, [loadPlaces]);

  const prayer = prayerTimings
    ? nextPrayer(prayerTimings.timings, now, timeZone)
    : null;
  const nowMinutes = minutesInTimeZone(now, timeZone);
  const isLunch = nowMinutes >= 11 * 60 + 30 && nowMinutes <= 14 * 60 + 30;
  const isDinner = nowMinutes >= 18 * 60 && nowMinutes <= 21 * 60;

  const suggestedTab = useMemo<NearbyTab>(() => {
    if (prayer && prayer.minutesUntil <= 45) return "mosques";
    if (isLunch || isDinner) return "halal";
    return "explore";
  }, [prayer, isLunch, isDinner]);

  useEffect(() => {
    if (!tabTouched) setActiveTab(suggestedTab);
  }, [suggestedTab, tabTouched]);

  function handleNearMe() {
    if (!navigator.geolocation) {
      setGpsError("This browser does not support location sharing.");
      return;
    }

    setGpsLoading(true);
    setGpsError(null);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setGpsCoords({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
        });
        setMode("gps");
        setGpsLoading(false);
      },
      (error) => {
        setGpsError(
          error.code === error.PERMISSION_DENIED
            ? "Location permission was denied. You can still use today’s plan or your trip area."
            : "Could not get your location. Try again or use today’s plan.",
        );
        setGpsLoading(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 10_000,
        maximumAge: 60_000,
      },
    );
  }

  const contextLabel =
    mode === "gps"
      ? gpsCoords
        ? `Using your current location${gpsCoords.accuracy ? ` · ±${Math.round(gpsCoords.accuracy)} m` : ""}`
        : "Waiting for your location…"
      : mode === "trip"
        ? "Around your trip area"
        : mode === "route"
          ? routeStops > 0
            ? `Along today’s route · ${routeStops} mapped stop${routeStops === 1 ? "" : "s"}`
            : "Today’s route has no mapped stops — using your trip area"
          : itineraryContext.label;

  const hint = prayer && prayer.minutesUntil <= 45
    ? `${prayer.name} in ${prayer.minutesUntil} min — mosques shown first.`
    : isLunch || isDinner
      ? "Meal time — halal food shown first."
      : "Explore food, attractions and nearby essentials.";

  if (!hasLocations) {
    return (
      <p className='text-gray-500'>
        Add at least one trip location to search for nearby mosques, halal food
        and attractions.
      </p>
    );
  }

  const hasResults = mosques.length + halal.length + explore.length > 0;
  const showTabs = hasResults || (!loading && errors.length === 0);

  return (
    <div className='space-y-4'>
      <div className='rounded-xl border border-gray-200 bg-white p-4 shadow-sm'>
        <div className='flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between'>
          <div>
            <p className='text-lg font-semibold text-gray-900'>Nearby now</p>
            <p className='mt-1 text-sm text-gray-600'>{contextLabel}</p>
            {mode === "itinerary" && itineraryContext.detail && (
              <p className='mt-0.5 text-xs text-gray-500'>
                {itineraryContext.detail}
              </p>
            )}
            {mode === "gps" && gpsCoords && (
              <button
                type='button'
                onClick={handleNearMe}
                disabled={gpsLoading}
                className='mt-1 text-xs font-medium text-blue-600 hover:underline'
              >
                {gpsLoading ? "Updating…" : "Update location"}
              </button>
            )}
          </div>

          <div className='sm:hidden'>
            <label
              htmlFor='nearby-mode'
              className='mb-1 block text-xs font-medium uppercase tracking-wide text-gray-500'
            >
              Search around
            </label>
            <select
              id='nearby-mode'
              value={mode}
              onChange={(event) => {
                const value = event.target.value as NearbyMode;
                if (value === "gps") {
                  handleNearMe();
                  return;
                }
                setMode(value);
              }}
              className='field'
            >
              <option value='itinerary'>Today’s plan</option>
              <option value='route'>Today’s route</option>
              <option value='gps'>
                {gpsLoading ? "Locating…" : "Near me"}
              </option>
              <option value='trip'>Trip area</option>
            </select>
          </div>

          <div className='hidden flex-wrap gap-2 sm:flex'>
            <Button
              type='button'
              size='sm'
              variant={mode === "itinerary" ? "default" : "outline"}
              onClick={() => setMode("itinerary")}
              className='gap-2'
            >
              <CalendarDays className='h-4 w-4' />
              Today’s plan
            </Button>
            <Button
              type='button'
              size='sm'
              variant={mode === "route" ? "default" : "outline"}
              onClick={() => setMode("route")}
              className='gap-2'
            >
              <Route className='h-4 w-4' />
              Today’s route
            </Button>
            <Button
              type='button'
              size='sm'
              variant={mode === "gps" ? "default" : "outline"}
              onClick={handleNearMe}
              disabled={gpsLoading}
              className='gap-2'
            >
              <LocateFixed
                className={`h-4 w-4 ${gpsLoading ? "animate-pulse" : ""}`}
              />
              {gpsLoading ? "Locating…" : "Near me"}
            </Button>
            <Button
              type='button'
              size='sm'
              variant={mode === "trip" ? "default" : "outline"}
              onClick={() => setMode("trip")}
              className='gap-2'
            >
              <MapPin className='h-4 w-4' />
              Trip area
            </Button>
          </div>
        </div>

        <div className='mt-4 flex flex-wrap items-center gap-2'>
          <span className='text-xs font-medium uppercase tracking-wide text-gray-500'>
            {mode === "route" ? "Corridor" : "Radius"}
          </span>
          {(mode === "route" ? ROUTE_BUFFER_OPTIONS : RADIUS_OPTIONS).map(
            (option) => {
              const isActive =
                mode === "route"
                  ? routeBuffer === option.value
                  : radius === option.value;
              return (
                <button
                  key={option.value}
                  type='button'
                  onClick={() => {
                    if (mode === "route") {
                      setRouteBuffer(option.value);
                    } else {
                      setRadius(option.value);
                    }
                  }}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                    isActive
                      ? "border-blue-600 bg-blue-50 text-blue-700"
                      : "border-gray-200 bg-white text-gray-600 hover:border-gray-300"
                  }`}
                >
                  {option.label}
                </button>
              );
            },
          )}
          <span className='ml-auto text-xs text-gray-500'>
            {mode === "route"
              ? `Places within ${routeBuffer} m of today’s route. ${hint}`
              : hint}
          </span>
        </div>

        {gpsError && (
          <p className='mt-3 rounded-lg bg-amber-50 p-2 text-xs text-amber-800'>
            {gpsError}
          </p>
        )}
      </div>

      {loading && !hasResults && (
        <p className='text-gray-500'>Searching near this place…</p>
      )}

      {errors.length > 0 && (
        <div className='rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900'>
          <p className='font-medium'>Some nearby results could not be loaded.</p>
          <p className='mt-1 text-xs text-amber-800'>{errors.join(" ")}</p>
          <Button
            type='button'
            size='sm'
            variant='outline'
            className='mt-2 gap-2 bg-white'
            onClick={() => void loadPlaces()}
            disabled={loading}
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            {loading ? "Retrying…" : "Retry"}
          </Button>
        </div>
      )}

      {trustError && (
        <p className='rounded-lg border border-amber-200 bg-amber-50 p-2 text-xs text-amber-800'>
          {trustError}
        </p>
      )}

      {showTabs && (
        <>
          <div className='flex items-center justify-between gap-3'>
            <p className='text-xs text-gray-500'>
              {mode === "route"
                ? `Along today’s route · ${routeBuffer} m corridor`
                : `${radius / 1000} km around ${mode === "gps" ? "you" : mode === "trip" ? "your trip area" : "this stop"}`}
            </p>
            <Button
              type='button'
              size='sm'
              variant='ghost'
              className='gap-1.5 text-xs'
              onClick={() => void loadPlaces()}
              disabled={loading}
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              />
              Refresh
            </Button>
          </div>

          <Tabs
            value={activeTab}
            onValueChange={(value) => {
              setTabTouched(true);
              setActiveTab(value as NearbyTab);
            }}
          >
            <TabsList>
              <TabsTrigger value='mosques'>
                Mosques ({mosques.length})
              </TabsTrigger>
              <TabsTrigger value='halal'>Halal ({halal.length})</TabsTrigger>
              <TabsTrigger value='explore'>
                Explore ({explore.length})
              </TabsTrigger>
            </TabsList>
            <p className='mt-2 text-[11px] text-gray-500'>
              Mosque and Halal labels include community confirmations. They are
              signals from other travellers, not official certification.
            </p>
            <TabsContent value='mosques' className='mt-4'>
              <PlaceList
                places={mosques}
                emptyMessage='No mosques found in this radius.'
                trustType='MOSQUE'
                trust={trust}
                savingKey={trustSavingKey}
                onVerdict={handleTrustVerdict}
              />
            </TabsContent>
            <TabsContent value='halal' className='mt-4'>
              <div className='mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3'>
                <div className='min-w-0'>
                  <p className='text-sm font-semibold text-foreground'>
                    Check packaged food
                  </p>
                  <p className='mt-0.5 text-xs leading-5 text-muted-foreground'>
                    Scan a label or search by brand, product or barcode for
                    pork, alcohol and additives that need verification.
                  </p>
                </div>
                <Button asChild size='sm' variant='outline' className='gap-2'>
                  <Link href='/halal-scanner'>
                    <ScanLine className='h-4 w-4' />
                    Open halal scanner
                  </Link>
                </Button>
              </div>
              <PlaceList
                places={halal}
                emptyMessage='No Halal restaurants found in this radius.'
                trustType='HALAL'
                trust={trust}
                savingKey={trustSavingKey}
                onVerdict={handleTrustVerdict}
              />
            </TabsContent>
            <TabsContent value='explore' className='mt-4'>
              <PlaceList
                places={explore}
                emptyMessage='No food or attractions found in this radius.'
              />
            </TabsContent>
          </Tabs>
        </>
      )}
    </div>
  );
}

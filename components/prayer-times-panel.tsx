"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { savePrayerTimes } from "@/lib/offline-pack";
import {
  asrSchoolLabel,
  highLatitudeRuleLabel,
  prayerMethodLabel,
} from "@/lib/prayer-settings";
import type { PrayerTimings } from "@/types/api";
import { Compass, MapPin } from "lucide-react";

interface PrayerTimesPanelProps {
  tripId: string;
  isDraft?: boolean;
  defaultDate: string;
  hasLocations: boolean;
  latitude?: number;
  longitude?: number;
}

const KAABA_LATITUDE = 21.4225;
const KAABA_LONGITUDE = 39.8262;

function toRadians(value: number) {
  return (value * Math.PI) / 180;
}

function qiblaBearing(latitude: number, longitude: number) {
  const dLng = toRadians(KAABA_LONGITUDE - longitude);
  const y = Math.sin(dLng);
  const x =
    Math.cos(toRadians(latitude)) * Math.tan(toRadians(KAABA_LATITUDE)) -
    Math.sin(toRadians(latitude)) * Math.cos(dLng);
  return (Math.atan2(y, x) * 180) / Math.PI + 360;
}

function normalizeDateKey(value: string) {
  const parts = value.split("-");
  if (parts.length !== 3) return value;
  return parts[0].length === 4
    ? value
    : `${parts[2]}-${parts[1]}-${parts[0]}`;
}

function displayDate(value: string) {
  const key = normalizeDateKey(value);
  const date = new Date(`${key}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export default function PrayerTimesPanel({
  tripId,
  isDraft = false,
  defaultDate,
  hasLocations,
  latitude,
  longitude,
}: PrayerTimesPanelProps) {
  const [date, setDate] = useState(defaultDate);
  const [data, setData] = useState<PrayerTimings | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!hasLocations) return;

    setLoading(true);
    setError(null);
    api
      .getPrayerTimes(tripId, date)
      .then((timings) => {
        setData(timings);
        savePrayerTimes(tripId, timings);
      })
      .catch((err) =>
        setError(
          err instanceof Error ? err.message : "Failed to load prayer times",
        ),
      )
      .finally(() => setLoading(false));
  }, [tripId, date, hasLocations]);

  if (!hasLocations) {
    return (
      <p className="text-gray-500">
        Add at least one trip location to view localized prayer times.
      </p>
    );
  }

  const bearing =
    latitude != null && longitude != null
      ? qiblaBearing(latitude, longitude) % 360
      : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">Prayer times</h2>
          <p className="mt-1 text-sm text-gray-500">
            Calculated for your first trip location, using your saved method.
          </p>
          {isDraft && (
            <p className="mt-3 rounded-xl border border-saffron/30 bg-saffron-soft/60 p-3 text-xs leading-5 text-amber-900">
              Dates are not set. Prayer times use the draft day until you set
              the real dates.
            </p>
          )}
        </div>
        <div>
          <label
            htmlFor="prayer-date"
            className="mb-2 block text-sm font-medium text-gray-700"
          >
            Date
          </label>
          <input
            id="prayer-date"
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            className="field"
          />
        </div>
      </div>

      {loading && <p className="text-gray-500">Loading prayer times…</p>}
      {error && <p className="text-red-600">{error}</p>}

      {data && !loading && (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {Object.entries(data.timings).map(([name, time]) => (
              <div
                key={name}
                className="rounded-xl border border-emerald-100 bg-emerald-50 p-3 sm:p-4"
              >
                <p className="text-sm text-emerald-700">{name}</p>
                <p className="text-2xl font-semibold text-emerald-900">
                  {time}
                </p>
              </div>
            ))}
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-gray-200 bg-white p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                Calculation
              </p>
              <dl className="mt-2 space-y-1.5 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-gray-500">Method</dt>
                  <dd className="text-right font-medium text-gray-900">
                    {prayerMethodLabel(data.method)}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-gray-500">Asr</dt>
                  <dd className="text-right font-medium text-gray-900">
                    {asrSchoolLabel(data.school)}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-gray-500">High latitude</dt>
                  <dd className="text-right font-medium text-gray-900">
                    {highLatitudeRuleLabel(data.latitudeAdjustmentMethod)}
                  </dd>
                </div>
              </dl>
              <p className="mt-2 text-xs text-gray-500">
                {displayDate(data.date)} · {data.timezone}
              </p>
              {data.hijri && (
                <p className="mt-1 text-xs text-emerald-700">
                  {data.hijri.day} {data.hijri.month} {data.hijri.year}{" "}
                  {data.hijri.designation ?? "AH"}
                </p>
              )}
              <Link
                href="/profile"
                className="mt-2 inline-block text-xs font-medium text-blue-600 hover:underline"
              >
                Change prayer settings
              </Link>
            </div>

            {bearing != null && latitude != null && longitude != null && (
              <div className="flex items-center gap-4 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
                <div className="relative h-20 w-20 shrink-0 rounded-full border border-emerald-300 bg-white">
                  <span className="absolute inset-x-0 top-1 text-center text-[10px] font-semibold text-gray-500">
                    N
                  </span>
                  <span className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-700" />
                  <span
                    className="absolute left-1/2 top-1/2 h-7 w-0.5 origin-bottom bg-emerald-600"
                    style={{
                      transform: `translate(-50%, -100%) rotate(${bearing}deg)`,
                      transformOrigin: "bottom center",
                    }}
                  />
                </div>
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-sm font-semibold text-gray-900">
                    <Compass className="h-4 w-4 text-emerald-700" />
                    Qibla direction
                  </p>
                  <p className="mt-1 text-2xl font-bold text-emerald-800">
                    {Math.round(bearing)}°
                  </p>
                  <p className="text-xs text-gray-600">
                    from true north, measured at your first trip location.
                  </p>
                  <p className="mt-1 flex items-start gap-1 text-[11px] text-gray-500">
                    <MapPin className="mt-0.5 h-3 w-3 shrink-0" />
                    {latitude.toFixed(4)}, {longitude.toFixed(4)}
                  </p>
                </div>
              </div>
            )}
          </div>

          <p className="text-xs text-gray-500">
            Source: Aladhan API. Times depend on the selected calculation
            method, Asr madhab and high-latitude rule.
          </p>
        </>
      )}
    </div>
  );
}

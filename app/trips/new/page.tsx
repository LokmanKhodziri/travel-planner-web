/* eslint-disable @next/next/no-img-element */
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import AiTripPlanner from "@/components/ai-trip-planner";
import { api } from "@/lib/api";
import { trackEvent } from "@/lib/analytics";
import { buildTripCoverUrl } from "@/lib/trip-image";
import {
  CURRENCY_OPTIONS,
  currencyLabel,
} from "@/lib/expense-categories";
import type { PlacePhotoResult } from "@/types/api";
import {
  CheckCircle2,
  Image as ImageIcon,
  Link2,
  Loader2,
  Map,
  MapPin,
  RefreshCw,
  Sparkles,
  Upload,
} from "lucide-react";

type CoverMode = "map" | "photo" | "upload";

const COVER_OPTIONS = [
  {
    id: "map" as const,
    label: "Map cover",
    description: "Clean map centred on your first stop",
    icon: Map,
  },
  {
    id: "photo" as const,
    label: "Place photo",
    description: "Find a photo of the destination",
    icon: ImageIcon,
  },
  {
    id: "upload" as const,
    label: "Upload",
    description: "Use your own image or a direct URL",
    icon: Upload,
  },
];

export default function NewTripsPage() {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);
  const [coverMode, setCoverMode] = useState<CoverMode>("map");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [manualUrl, setManualUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [photo, setPhoto] = useState<PlacePhotoResult | null>(null);
  const [photoQuery, setPhotoQuery] = useState("");
  const [photoLoading, setPhotoLoading] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [coverCoords, setCoverCoords] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [initialLocation, setInitialLocation] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [localCurrency, setLocalCurrency] = useState("MYR");
  const [durationAmount, setDurationAmount] = useState("");
  const [durationUnit, setDurationUnit] = useState<"days" | "months">("days");
  const [isDraft, setIsDraft] = useState(false);
  const [draftDays, setDraftDays] = useState("3");
  const [error, setError] = useState<string | null>(null);

  const tripLengthLabel =
    startDate && endDate ? getTripLengthLabel(startDate, endDate) : null;

  function updateEndDateFromDuration(
    nextStartDate: string,
    nextAmount = durationAmount,
    nextUnit = durationUnit,
  ) {
    if (!nextStartDate || !nextAmount) return;

    const calculatedEndDate = calculateEndDate(
      nextStartDate,
      Number(nextAmount),
      nextUnit,
    );
    if (calculatedEndDate) setEndDate(calculatedEndDate);
  }

  function handleStartDateChange(value: string) {
    setStartDate(value);

    if (durationAmount) {
      updateEndDateFromDuration(value);
      return;
    }

    if (!endDate || endDate < value) {
      setEndDate(value);
    }
  }

  function handleDurationAmountChange(value: string) {
    setDurationAmount(value);
    updateEndDateFromDuration(startDate, value);
  }

  function handleDurationUnitChange(value: "days" | "months") {
    setDurationUnit(value);
    updateEndDateFromDuration(startDate, durationAmount, value);
  }

  function handleLocationChange(value: string) {
    setInitialLocation(value);
    const trimmed = value.trim();
    if (photoQuery && trimmed !== photoQuery) {
      setPhotoQuery("");
      setPhoto(null);
      setCoverCoords(null);
      setPhotoError(null);
      if (coverMode === "photo") setCoverMode("map");
    }
  }

  async function findPlacePhoto(options?: {
    switchMode?: boolean;
    force?: boolean;
  }) {
    const query = initialLocation.trim();
    if (!query) {
      setPhotoError("Add an initial location first.");
      if (options?.switchMode) setCoverMode("photo");
      return;
    }

    if (!options?.force && photo?.imageUrl && photoQuery === query) {
      if (options?.switchMode) setCoverMode("photo");
      return;
    }

    setPhotoLoading(true);
    setPhotoError(null);
    try {
      const result = await api.findPlacePhoto(query);
      setPhoto(result);
      setPhotoQuery(query);
      setCoverCoords({
        latitude: result.latitude,
        longitude: result.longitude,
      });
      if (!result.imageUrl) {
        setPhotoError(
          "No place photo found for that location. Try a more specific name, use the map cover, or upload one.",
        );
      }
      if (options?.switchMode && result.imageUrl) setCoverMode("photo");
    } catch (err) {
      setPhotoError(
        err instanceof Error
          ? err.message
          : "Could not look up a photo for that place.",
      );
    } finally {
      setPhotoLoading(false);
    }
  }

  function selectCoverMode(mode: CoverMode) {
    setCoverMode(mode);
    setError(null);
    if (!initialLocation.trim() || photoLoading) return;
    if (mode === "photo" && !photo?.imageUrl) {
      void findPlacePhoto({ switchMode: true });
    }
    if (mode === "map" && !coverCoords) {
      void findPlacePhoto();
    }
  }

  function useManualImageUrl() {
    const url = manualUrl.trim();
    if (!/^https?:\/\//i.test(url)) {
      setUploadError("Enter a valid image URL starting with http(s).");
      return;
    }
    setImageUrl(url);
    setUploadError(null);
    setCoverMode("upload");
  }

  async function handleCoverFile(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setUploadError("Choose a JPEG, PNG, WebP or GIF image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError("Image must be 5MB or smaller.");
      return;
    }

    setUploading(true);
    setUploadError(null);
    try {
      const uploaded = await api.uploadImage(file);
      setImageUrl(uploaded.url);
      setCoverMode("upload");
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : "Could not upload the image",
      );
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);
    const title = formData.get("title")?.toString();
    const description = formData.get("description")?.toString();
    const location = formData.get("initialLocation")?.toString().trim();
    if (!title || !description) return;

    const parsedDraftDays = Number(draftDays);
    if (isDraft) {
      if (
        !Number.isFinite(parsedDraftDays) ||
        parsedDraftDays < 1 ||
        parsedDraftDays > 30
      ) {
        setError("Choose between 1 and 30 days for the draft plan.");
        return;
      }
    } else {
      if (!startDate || !endDate) {
        setError("Choose start and end dates, or plan without dates.");
        return;
      }
      if (endDate < startDate) {
        setError("End date cannot be before the start date.");
        return;
      }
    }

    const chosenImage =
      coverMode === "upload"
        ? imageUrl
        : coverMode === "photo"
          ? (photo?.imageUrl ?? null)
          : null;

    if (coverMode === "photo" && !chosenImage) {
      setError("Find a place photo first, or choose the map cover.");
      return;
    }
    if (coverMode === "upload" && !chosenImage) {
      setError("Upload an image or paste an image URL first.");
      return;
    }

    setIsPending(true);
    setError(null);
    try {
      const trip = await api.createTrip({
        title,
        description,
        ...(isDraft
          ? { isDraft: true, draftDays: parsedDraftDays }
          : { startDate, endDate }),
        localCurrency,
        ...(chosenImage ? { imageUrl: chosenImage } : {}),
        ...(coverMode === "photo" && photo
          ? {
              imageCredit: photo.imageCredit,
              imageCreditUrl: photo.imageCreditUrl,
            }
          : {}),
      });

      if (location) {
        const savedLocation = await api.addLocation(trip.id, location);
        if (coverMode === "map") {
          const coordinates =
            coverCoords ??
            (savedLocation?.latitude != null &&
            savedLocation?.longitude != null
              ? {
                  latitude: savedLocation.latitude,
                  longitude: savedLocation.longitude,
                }
              : null);
          if (coordinates) {
            try {
              await api.updateTrip(trip.id, {
                imageUrl: buildTripCoverUrl(
                  coordinates.latitude,
                  coordinates.longitude,
                ),
              });
            } catch (coverError) {
              console.error(
                "Could not set the generated trip cover:",
                coverError,
              );
            }
          }
        }
      }

      trackEvent("trip_created", {
        cover: coverMode,
        location: Boolean(location),
        draft: isDraft,
      });
      router.push(`/trips/${trip.id}`);
    } catch (err) {
      console.error(err);
      setError(
        err instanceof Error
          ? err.message
          : "Failed to create trip. Please try again.",
      );
    } finally {
      setIsPending(false);
    }
  }

  return (
    <main className='page-shell max-w-3xl space-y-6 py-8 sm:py-10'>
      <div>
        <p className='text-xs font-semibold uppercase tracking-[0.16em] text-blue-700'>
          Plan a trip
        </p>
        <h1 className='mt-1 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl'>
          Create a new trip
        </h1>
        <p className='mt-2 text-sm leading-6 text-gray-600 sm:text-base'>
          Add the basics, then choose a cover: an automatic map, a photo of the
          destination, or your own image.
        </p>
      </div>

      <AiTripPlanner />

      <Card>
        <CardContent className='pt-6'>
          <form className='space-y-6' onSubmit={handleSubmit}>
            <div>
              <label className='field-label'>Title</label>
              <input
                type='text'
                name='title'
                required
                placeholder='e.g. Kuala Lumpur & Langkawi'
                className='field mt-1'
              />
            </div>

            <div>
              <label className='field-label'>Description</label>
              <textarea
                name='description'
                required
                rows={3}
                placeholder='What is this trip about?'
                className='field mt-1 resize-y'
              />
            </div>

            <div>
              <label className='field-label'>Initial location</label>
              <input
                type='text'
                name='initialLocation'
                value={initialLocation}
                onChange={(event) => handleLocationChange(event.target.value)}
                onBlur={() => {
                  if (initialLocation.trim() && !coverCoords && !photoLoading) {
                    void findPlacePhoto();
                  }
                }}
                placeholder='e.g. Tokyo Tower, Japan'
                className='field mt-1'
              />
              <p className='mt-1 text-xs text-gray-500'>
                Optional. Adds your first stop and lets us look up a photo or
                map for the cover.
              </p>
            </div>

            <div className='rounded-xl border border-border bg-background/50 p-4'>
              <label className='flex cursor-pointer items-start gap-3'>
                <input
                  type='checkbox'
                  checked={isDraft}
                  onChange={(event) => {
                    setIsDraft(event.target.checked);
                    setError(null);
                  }}
                  className='mt-0.5 h-4 w-4 shrink-0 accent-primary'
                />
                <span>
                  <span className='block text-sm font-semibold text-foreground'>
                    I don&apos;t know my dates yet
                  </span>
                  <span className='mt-0.5 block text-xs leading-5 text-muted-foreground'>
                    Plan the days now. Set the real dates later and the whole
                    plan moves with you.
                  </span>
                </span>
              </label>
            </div>

            {isDraft ? (
              <div className='rounded-xl border border-border bg-background/50 p-4'>
                <label htmlFor='draft-days' className='field-label'>
                  How many days are you planning?
                </label>
                <div className='mt-1 flex items-center gap-3'>
                  <input
                    id='draft-days'
                    type='number'
                    min='1'
                    max='30'
                    value={draftDays}
                    onChange={(event) => setDraftDays(event.target.value)}
                    className='field w-28'
                  />
                  <span className='text-sm text-muted-foreground'>
                    days in the draft
                  </span>
                </div>
                <p className='mt-2 text-xs text-muted-foreground'>
                  You can change the dates later without losing the plan.
                </p>
              </div>
            ) : (
              <div className='grid gap-4 sm:grid-cols-2'>
                <div>
                  <label className='field-label' htmlFor='trip-start-date'>
                    Start date
                  </label>
                  <input
                    id='trip-start-date'
                    type='date'
                    name='startDate'
                    value={startDate}
                    onChange={(event) =>
                      handleStartDateChange(event.target.value)
                    }
                    required
                    className='field mt-1'
                  />
                </div>
                <div>
                  <label className='field-label' htmlFor='trip-end-date'>
                    End date
                  </label>
                  <input
                    id='trip-end-date'
                    type='date'
                    name='endDate'
                    value={endDate}
                    min={startDate || undefined}
                    onChange={(event) => setEndDate(event.target.value)}
                    required
                    className='field mt-1'
                  />
                </div>
              </div>
            )}

            <div>
              <label className='field-label' htmlFor='trip-currency'>
                Trip currency
              </label>
              <select
                id='trip-currency'
                value={localCurrency}
                onChange={(event) => setLocalCurrency(event.target.value)}
                className='field mt-1'
              >
                {CURRENCY_OPTIONS.map((code) => (
                  <option key={code} value={code}>
                    {code} · {currencyLabel(code)}
                  </option>
                ))}
              </select>
              <p className='mt-1 text-xs text-gray-500'>
                Used for new expenses and the trip budget. Totals can still be
                shown in your profile currency.
              </p>
            </div>

            {!isDraft && (
              <div className='rounded-xl border border-border bg-background/50 p-4'>
                <label className='field-label' htmlFor='trip-duration-amount'>
                  Trip duration
                </label>
                <div className='mt-1 grid grid-cols-[1fr_auto] gap-3'>
                  <input
                    id='trip-duration-amount'
                    type='number'
                    min='1'
                    value={durationAmount}
                    onChange={(event) =>
                      handleDurationAmountChange(event.target.value)
                    }
                    placeholder='e.g. 3'
                    className='field'
                  />
                  <select
                    value={durationUnit}
                    onChange={(event) =>
                      handleDurationUnitChange(
                        event.target.value as "days" | "months",
                      )
                    }
                    aria-label='Duration unit'
                    className='field'
                  >
                    <option value='days'>days</option>
                    <option value='months'>months</option>
                  </select>
                </div>
                <p className='mt-2 text-xs text-gray-500'>
                  Optional. Choose a start date, then type a duration to
                  auto-fill the end date.
                </p>
                {tripLengthLabel && (
                  <p className='mt-2 text-xs font-medium text-primary'>
                    {tripLengthLabel}
                  </p>
                )}
              </div>
            )}

            <section className='rounded-2xl border border-gray-200 bg-gray-50/60 p-4 sm:p-5'>
              <div className='flex flex-wrap items-start justify-between gap-2'>
                <div>
                  <p className='field-label'>Trip cover</p>
                  <p className='mt-1 text-xs text-gray-500'>
                    Pick the look of this trip on your dashboard and trips list.
                  </p>
                </div>
                {coverMode === "photo" && photo?.imageUrl && (
                  <span className='inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-semibold text-emerald-800'>
                    <CheckCircle2 className='h-3.5 w-3.5' />
                    Photo selected
                  </span>
                )}
              </div>

              <div className='mt-3 grid gap-2 sm:grid-cols-3'>
                {COVER_OPTIONS.map((option) => {
                  const Icon = option.icon;
                  const active = coverMode === option.id;
                  return (
                    <button
                      key={option.id}
                      type='button'
                      onClick={() => selectCoverMode(option.id)}
                      aria-pressed={active}
                      className={`rounded-xl border p-3 text-left transition ${
                        active
                          ? "border-blue-600 bg-blue-50 ring-1 ring-blue-200"
                          : "border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50"
                      }`}
                    >
                      <span
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-lg ${
                          active
                            ? "bg-blue-600 text-white"
                            : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        <Icon className='h-4 w-4' />
                      </span>
                      <span className='mt-2 block text-sm font-semibold text-gray-900'>
                        {option.label}
                      </span>
                      <span className='mt-0.5 block text-[11px] leading-4 text-gray-500'>
                        {option.description}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className='mt-3 overflow-hidden rounded-xl border border-gray-200 bg-white'>
                {coverMode === "map" && (
                  <div className='space-y-3 p-3'>
                    {coverCoords ? (
                      <img
                        src={buildTripCoverUrl(
                          coverCoords.latitude,
                          coverCoords.longitude,
                        )}
                        alt='Automatic map cover preview'
                        className='h-44 w-full rounded-lg object-cover'
                      />
                    ) : (
                      <div className='flex h-44 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-gray-300 bg-gray-50 px-4 text-center'>
                        <Map className='h-8 w-8 text-gray-400' />
                        <p className='text-sm font-medium text-gray-700'>
                          Automatic map cover
                        </p>
                        <p className='max-w-sm text-xs text-gray-500'>
                          Add an initial location and we will generate a clean
                          map centred on your first stop.
                        </p>
                      </div>
                    )}
                    <div className='flex flex-wrap items-center justify-between gap-2'>
                      <p className='text-xs text-gray-500'>
                        Map data © OpenStreetMap contributors.
                      </p>
                      {initialLocation.trim() && (
                        <Button
                          type='button'
                          size='sm'
                          variant='outline'
                          onClick={() => void findPlacePhoto()}
                          disabled={photoLoading}
                          className='gap-1.5'
                        >
                          {photoLoading ? (
                            <Loader2 className='h-3.5 w-3.5 animate-spin' />
                          ) : coverCoords ? (
                            <RefreshCw className='h-3.5 w-3.5' />
                          ) : (
                            <Map className='h-3.5 w-3.5' />
                          )}
                          {coverCoords ? "Refresh preview" : "Preview map"}
                        </Button>
                      )}
                    </div>
                  </div>
                )}

                {coverMode === "photo" && (
                  <div className='space-y-3 p-3'>
                    {photo?.imageUrl ? (
                      <>
                        <img
                          src={photo.imageUrl}
                          alt={
                            photo.placeName
                              ? `Photo of ${photo.placeName}`
                              : "Destination photo"
                          }
                          className='h-44 w-full rounded-lg object-cover'
                        />
                        <div className='flex flex-wrap items-center justify-between gap-2'>
                          <p className='min-w-0 text-[11px] text-gray-500'>
                            {initialLocation}
                            {photo.imageCredit && (
                              <>
                                {" · "}
                                {photo.imageCreditUrl ? (
                                  <a
                                    href={photo.imageCreditUrl}
                                    target='_blank'
                                    rel='noreferrer'
                                    className='underline hover:text-gray-700'
                                  >
                                    {photo.imageCredit}
                                  </a>
                                ) : (
                                  photo.imageCredit
                                )}
                              </>
                            )}
                          </p>
                          <div className='flex gap-2'>
                            <Button
                              type='button'
                              size='sm'
                              variant='outline'
                              onClick={() =>
                                void findPlacePhoto({
                                  switchMode: true,
                                  force: true,
                                })
                              }
                              disabled={photoLoading}
                              className='gap-1.5'
                            >
                              {photoLoading ? (
                                <Loader2 className='h-3.5 w-3.5 animate-spin' />
                              ) : (
                                <RefreshCw className='h-3.5 w-3.5' />
                              )}
                              Find another
                            </Button>
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className='flex min-h-44 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-gray-300 bg-gray-50 px-4 text-center'>
                        {photoLoading ? (
                          <>
                            <Loader2 className='h-8 w-8 animate-spin text-blue-500' />
                            <p className='text-sm text-gray-600'>
                              Looking for a photo of “{initialLocation}”…
                            </p>
                          </>
                        ) : (
                          <>
                            <ImageIcon className='h-8 w-8 text-gray-400' />
                            <p className='text-sm font-medium text-gray-700'>
                              Find a destination photo
                            </p>
                            <p className='max-w-sm text-xs text-gray-500'>
                              We will search Geoapify and Wikipedia for an image
                              related to your first stop.
                            </p>
                            <Button
                              type='button'
                              size='sm'
                              onClick={() =>
                                void findPlacePhoto({ switchMode: true })
                              }
                              disabled={!initialLocation.trim() || photoLoading}
                              className='mt-1 gap-1.5'
                            >
                              <Sparkles className='h-3.5 w-3.5' />
                              Find place photo
                            </Button>
                          </>
                        )}
                      </div>
                    )}
                    {photoError && (
                      <p className='rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800'>
                        {photoError}
                      </p>
                    )}
                    <p className='text-[11px] text-gray-500'>
                      Photo results may come from Wikimedia. Check the source
                      before using them.
                    </p>
                  </div>
                )}

                {coverMode === "upload" && (
                  <div className='space-y-3 p-3'>
                    {imageUrl ? (
                      <img
                        src={imageUrl}
                        alt='Uploaded trip cover preview'
                        className='h-44 w-full rounded-lg object-cover'
                      />
                    ) : (
                      <div className='flex h-44 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-gray-300 bg-gray-50 px-4 text-center'>
                        <Upload className='h-8 w-8 text-gray-400' />
                        <p className='text-sm font-medium text-gray-700'>
                          Use your own image
                        </p>
                        <p className='max-w-sm text-xs text-gray-500'>
                          Upload a JPG/PNG up to 4MB, or paste a direct image
                          URL.
                        </p>
                      </div>
                    )}
                    <div className='flex flex-wrap items-center gap-2'>
                      <label
                        className={`inline-flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-white transition ${
                          uploading
                            ? "cursor-not-allowed bg-blue-400"
                            : "bg-blue-600 hover:bg-blue-700"
                        }`}
                      >
                        {uploading ? (
                          <Loader2 className='h-4 w-4 animate-spin' />
                        ) : (
                          <Upload className='h-4 w-4' />
                        )}
                        {uploading ? "Uploading…" : "Upload image"}
                        <input
                          type='file'
                          accept='image/jpeg,image/png,image/webp,image/gif'
                          className='sr-only'
                          onChange={(event) => void handleCoverFile(event)}
                          disabled={uploading}
                        />
                      </label>
                      {imageUrl && (
                        <Button
                          type='button'
                          size='sm'
                          variant='ghost'
                          onClick={() => setImageUrl(null)}
                        >
                          Remove
                        </Button>
                      )}
                    </div>
                    <div className='flex flex-col gap-2 sm:flex-row'>
                      <input
                        type='url'
                        value={manualUrl}
                        onChange={(event) => setManualUrl(event.target.value)}
                        placeholder='https://example.com/photo.jpg'
                        className='field min-w-0 flex-1'
                      />
                      <Button
                        type='button'
                        variant='outline'
                        onClick={useManualImageUrl}
                        className='gap-1.5'
                      >
                        <Link2 className='h-4 w-4' />
                        Use URL
                      </Button>
                    </div>
                    {uploadError && (
                      <p className='rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700'>
                        {uploadError}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </section>

            {error && (
              <p role='alert' className='text-sm text-red-600'>
                {error}
              </p>
            )}

            <Button type='submit' disabled={isPending} className='w-full'>
              {isPending ? "Creating…" : "Create trip"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <p className='flex items-center justify-center gap-1.5 text-center text-xs text-gray-500'>
        <MapPin className='h-3.5 w-3.5' />
        You can change the cover later from the trip page.
      </p>
    </main>
  );
}

function parseDateInput(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return null;
  return new Date(year, month - 1, day);
}

function toDateInputValue(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function calculateEndDate(
  startDate: string,
  amount: number,
  unit: "days" | "months",
) {
  if (!Number.isFinite(amount) || amount < 1) return null;

  const date = parseDateInput(startDate);
  if (!date) return null;

  if (unit === "days") {
    date.setDate(date.getDate() + Math.floor(amount) - 1);
  } else {
    date.setMonth(date.getMonth() + Math.floor(amount));
  }

  return toDateInputValue(date);
}

function getTripLengthLabel(startDate: string, endDate: string) {
  const start = parseDateInput(startDate);
  const end = parseDateInput(endDate);
  if (!start || !end || end < start) return null;

  const days =
    Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;

  return `${days} day${days === 1 ? "" : "s"} selected`;
}

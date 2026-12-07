"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  CloudDownload,
  LoaderCircle,
  MapPinned,
  Trash2,
} from "lucide-react";
import { Button } from "./ui/button";
import { trackEvent } from "@/lib/analytics";
import type { ApiLocation } from "@/types/api";
import {
  downloadMapRegion,
  estimateRegion,
  formatBytes,
  getMapRegion,
  getStorageEstimate,
  removeMapRegion,
  type MapRegionMeta,
} from "@/lib/offline-map";

interface OfflineMapPanelProps {
  tripId: string;
  tripTitle: string;
  locations: Pick<
    ApiLocation,
    "id" | "latitude" | "longitude" | "locationTitle"
  >[];
}

export default function OfflineMapPanel({
  tripId,
  tripTitle,
  locations,
}: OfflineMapPanelProps) {
  const [region, setRegion] = useState<MapRegionMeta | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0, bytes: 0 });
  const [error, setError] = useState<string | null>(null);
  const [storage, setStorage] = useState<{ usage: number; quota: number } | null>(
    null,
  );
  const [supported, setSupported] = useState(true);
  const abortRef = useRef<AbortController | null>(null);

  const signature = useMemo(
    () =>
      locations
        .map(
          (location) =>
            `${location.id}:${location.latitude}:${location.longitude}`,
        )
        .join("|"),
    [locations],
  );

  const estimate = useMemo(() => estimateRegion(locations), [locations]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setSupported("caches" in window);
    setRegion(getMapRegion(tripId));
    void getStorageEstimate().then(setStorage);
  }, [tripId, signature]);

  async function handleDownload() {
    setDownloading(true);
    setError(null);
    setProgress({ done: 0, total: estimate?.tileCount ?? 0, bytes: 0 });

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const meta = await downloadMapRegion({
        tripId,
        label: tripTitle,
        locations,
        signal: controller.signal,
        onProgress: setProgress,
      });
      trackEvent("offline_map_downloaded", {
        tiles: meta.tileCount,
        zoom: meta.maxZoom,
        mb: Math.max(1, Math.round(meta.bytes / (1024 * 1024))),
      });
      setRegion(meta);
      setStorage(await getStorageEstimate());
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setError("Download cancelled. You can start again any time.");
      } else {
        setError(
          err instanceof Error ? err.message : "Could not download the map.",
        );
      }
    } finally {
      setDownloading(false);
      abortRef.current = null;
    }
  }

  async function handleRemove() {
    setError(null);
    await removeMapRegion(tripId);
    setRegion(null);
    setStorage(await getStorageEstimate());
  }

  const percent =
    progress.total > 0
      ? Math.min(100, Math.round((progress.done / progress.total) * 100))
      : 0;

  if (locations.length === 0) {
    return (
      <div className='editorial-card flex flex-wrap items-center gap-3 p-4'>
        <span className='flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-muted-foreground'>
          <MapPinned className='h-5 w-5' />
        </span>
        <div className='min-w-0'>
          <p className='eyebrow'>Offline map</p>
          <p className='mt-0.5 text-sm text-muted-foreground'>
            Add a location first, then you can save the map around your stops.
          </p>
        </div>
      </div>
    );
  }

  if (!supported) {
    return (
      <div className='editorial-card flex flex-wrap items-center gap-3 p-4'>
        <span className='flex h-10 w-10 items-center justify-center rounded-xl bg-secondary text-muted-foreground'>
          <CloudDownload className='h-5 w-5' />
        </span>
        <div className='min-w-0'>
          <p className='eyebrow'>Offline map</p>
          <p className='mt-0.5 text-sm text-muted-foreground'>
            This browser does not support offline map storage. Try the installed
            app or a recent Chrome, Safari or Firefox.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className='editorial-card p-4 sm:p-5'>
      <div className='flex flex-wrap items-start justify-between gap-4'>
        <div className='flex min-w-0 items-start gap-3'>
          <span className='flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary'>
            <MapPinned className='h-5 w-5' />
          </span>
          <div className='min-w-0'>
            <p className='eyebrow'>Offline map</p>
            <p className='mt-0.5 font-display text-lg font-semibold text-foreground'>
              {region ? "This map is with you" : "Take this map with you"}
            </p>
            <p className='mt-1 max-w-md text-sm leading-6 text-muted-foreground'>
              {region
                ? `${region.tileCount} tiles saved for ${tripTitle}. Open the map without a signal and your saved stops still appear.`
                : "Save the map around your saved stops so it still opens when the signal drops. Styles, labels and vector tiles are stored on this device."}
            </p>

            {region ? (
              <div className='mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground'>
                <span className='inline-flex items-center gap-1 font-semibold text-primary'>
                  <CheckCircle2 className='h-3.5 w-3.5' />
                  Available offline
                </span>
                <span>
                  {formatBytes(region.bytes)} · zoom {region.minZoom}–
                  {region.maxZoom}
                </span>
                <span>
                  Saved{" "}
                  {new Date(region.createdAt).toLocaleDateString(undefined, {
                    day: "numeric",
                    month: "short",
                  })}
                </span>
              </div>
            ) : estimate ? (
              <p className='mt-2 text-xs text-muted-foreground'>
                About {estimate.tileCount} tiles · zoom {estimate.maxZoom} and
                below · roughly {formatBytes(estimate.bytes)}
                {storage && storage.quota > 0
                  ? ` · ${formatBytes(Math.max(0, storage.quota - storage.usage))} free`
                  : ""}
              </p>
            ) : null}
          </div>
        </div>

        <div className='flex shrink-0 flex-wrap items-center gap-2'>
          {region && !downloading && (
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={() => void handleRemove()}
              className='gap-1.5 border-destructive/30 text-destructive hover:bg-destructive hover:text-destructive-foreground'
            >
              <Trash2 className='h-3.5 w-3.5' />
              Remove
            </Button>
          )}
          {!downloading && (
            <Button
              type='button'
              size='sm'
              onClick={() => void handleDownload()}
              className='gap-1.5'
            >
              <CloudDownload className='h-4 w-4' />
              {region ? "Update map" : "Download map"}
            </Button>
          )}
          {downloading && (
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={() => abortRef.current?.abort()}
            >
              Cancel
            </Button>
          )}
        </div>
      </div>

      {downloading && (
        <div className='mt-4'>
          <div className='flex items-center justify-between gap-3 text-xs font-medium text-muted-foreground'>
            <span className='inline-flex items-center gap-1.5'>
              <LoaderCircle className='h-3.5 w-3.5 animate-spin text-primary' />
              Downloading {progress.done} of {progress.total} tiles
            </span>
            <span>{formatBytes(progress.bytes)}</span>
          </div>
          <div
            className='mt-2 h-2 overflow-hidden rounded-full bg-secondary'
            role='progressbar'
            aria-label='Offline map download progress'
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
          >
            <div
              className='h-full rounded-full bg-primary transition-[width] duration-300'
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>
      )}

      {error && (
        <p className='mt-3 rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive'>
          {error}
        </p>
      )}
    </div>
  );
}

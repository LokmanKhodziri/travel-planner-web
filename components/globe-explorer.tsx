"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { GlobeMethods } from "react-globe.gl";
import dynamic from "next/dynamic";
import Link from "next/link";
import { api } from "@/lib/api";
import type { TransformedLocation } from "@/types/api";
import { Button } from "@/components/ui/button";
import { useMediaQuery } from "@/lib/use-media-query";
import {
  ChevronDown,
  Compass,
  Globe2,
  MapPin,
  Moon,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Route,
  Sun,
  Tag,
} from "lucide-react";

const Globe = dynamic(() => import("react-globe.gl"), { ssr: false });

const COUNTRY_GEOJSON_URL =
  "https://raw.githubusercontent.com/vasturiano/react-globe.gl/master/example/datasets/ne_110m_admin_0_countries.geojson";

const TRIP_COLORS = [
  "#3b82f6",
  "#14b8a6",
  "#f59e0b",
  "#8b5cf6",
  "#ef4444",
  "#06b6d4",
  "#ec4899",
  "#84cc16",
];

const EARTH_TEXTURES = {
  night: "//unpkg.com/three-globe/example/img/earth-night.jpg",
  day: "//unpkg.com/three-globe/example/img/earth-blue-marble.jpg",
} as const;

interface TripArc {
  tripId: string;
  tripTitle: string;
  startLat: number;
  startLng: number;
  endLat: number;
  endLng: number;
  color: string;
  altitude: number;
  distanceKm: number;
}

interface CountryFeature {
  type: string;
  properties: {
    ADMIN?: string;
    NAME?: string;
    [key: string]: unknown;
  };
  geometry: unknown;
}

function toRadians(value: number) {
  return (value * Math.PI) / 180;
}

function distanceKm(
  from: { latitude: number; longitude: number },
  to: { latitude: number; longitude: number },
) {
  const earthRadiusKm = 6371;
  const dLat = toRadians(to.latitude - from.latitude);
  const dLng = toRadians(to.longitude - from.longitude);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(from.latitude)) *
      Math.cos(toRadians(to.latitude)) *
      Math.sin(dLng / 2) ** 2;
  return earthRadiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function formatKm(value: number) {
  return `${new Intl.NumberFormat("en", {
    maximumFractionDigits: 0,
  }).format(value)} km`;
}

function normalizeCountry(value?: string) {
  return value?.trim().toLowerCase() ?? "";
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    switch (character) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      default:
        return "&#39;";
    }
  });
}

function buildTripArcs(locations: TransformedLocation[]): TripArc[] {
  const tripColorMap = new Map<string, string>();
  const arcs: TripArc[] = [];

  locations.forEach((location) => {
    if (!tripColorMap.has(location.tripId)) {
      tripColorMap.set(
        location.tripId,
        TRIP_COLORS[tripColorMap.size % TRIP_COLORS.length],
      );
    }
  });

  const byTrip = new Map<string, TransformedLocation[]>();
  locations.forEach((location) => {
    const group = byTrip.get(location.tripId) ?? [];
    group.push(location);
    byTrip.set(location.tripId, group);
  });

  byTrip.forEach((tripLocations, tripId) => {
    const sorted = [...tripLocations].sort((a, b) => a.order - b.order);
    const color = tripColorMap.get(tripId) ?? TRIP_COLORS[0];

    for (let index = 0; index < sorted.length - 1; index += 1) {
      const from = sorted[index];
      const to = sorted[index + 1];
      const distance = distanceKm(from, to);
      arcs.push({
        tripId,
        tripTitle: from.tripTitle,
        startLat: from.latitude,
        startLng: from.longitude,
        endLat: to.latitude,
        endLng: to.longitude,
        color,
        altitude: Math.min(0.55, 0.14 + distance / 22_000),
        distanceKm: distance,
      });
    }
  });

  return arcs;
}

function pointColor(
  location: TransformedLocation,
  tripColorMap: Map<string, string>,
  selectedId: string | null,
) {
  if (selectedId === location.id) return "#fb923c";
  return tripColorMap.get(location.tripId) ?? "#3b82f6";
}

function countryName(feature: CountryFeature) {
  return feature.properties.ADMIN ?? feature.properties.NAME ?? "Country";
}

function ViewToggle({
  active,
  onClick,
  icon: Icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: typeof Route;
  label: string;
}) {
  return (
    <button
      type='button'
      onClick={onClick}
      aria-pressed={active}
      title={label}
      className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-full border px-3 text-xs font-medium transition sm:justify-start ${
        active
          ? "border-blue-600 bg-blue-50 text-blue-700"
          : "border-gray-200 bg-white text-gray-600 hover:border-gray-300 hover:bg-gray-50"
      }`}
    >
      <Icon className='h-3.5 w-3.5' />
      <span>{label}</span>
    </button>
  );
}

function viewTargetFor(locations: TransformedLocation[]) {  if (locations.length === 0) {
    return { lat: 20, lng: 0, altitude: 2.2 };
  }

  const center = {
    latitude:
      locations.reduce((total, location) => total + location.latitude, 0) /
      locations.length,
    longitude:
      locations.reduce((total, location) => total + location.longitude, 0) /
      locations.length,
  };
  const widestSpan = Math.max(
    ...locations.map((location) => distanceKm(center, location)),
  );

  return {
    lat: center.latitude,
    lng: center.longitude,
    altitude: Math.min(2.5, Math.max(1.25, widestSpan / 7000 + 1.2)),
  };
}

export default function GlobeExplorer() {
  const globeRef = useRef<GlobeMethods | undefined>(undefined);
  const globeContainerRef = useRef<HTMLDivElement>(null);
  const playbackTimerRef = useRef<number | null>(null);
  const [globeSize, setGlobeSize] = useState({ width: 0, height: 0 });
  const [locations, setLocations] = useState<TransformedLocation[]>([]);
  const [countries, setCountries] = useState<CountryFeature[]>([]);
  const [isLoading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedTripId, setSelectedTripId] = useState<string>("all");
  const [selectedLocationId, setSelectedLocationId] = useState<string | null>(
    null,
  );
  const [autoRotate, setAutoRotate] = useState(false);
  const [showRoutes, setShowRoutes] = useState(true);
  const [showLabels, setShowLabels] = useState(false);
  const [showCountryHighlight, setShowCountryHighlight] = useState(true);
  const [theme, setTheme] = useState<"night" | "day">("day");
  const [isPlaying, setIsPlaying] = useState(false);
  const [showDestinations, setShowDestinations] = useState(false);
  const isWideGlobe = useMediaQuery("(min-width: 1280px)");

  const updateGlobeSize = useCallback(() => {
    if (globeContainerRef.current) {
      const { width, height } =
        globeContainerRef.current.getBoundingClientRect();
      setGlobeSize({ width, height });
    }
  }, []);

  useEffect(() => {
    const resizeObserver = new ResizeObserver(() => updateGlobeSize());
    const currentRef = globeContainerRef.current;
    if (currentRef) {
      resizeObserver.observe(currentRef);
      updateGlobeSize();
    }
    return () => resizeObserver.disconnect();
  }, [updateGlobeSize]);

  const loadLocations = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      setLocations(await api.getLocations());
    } catch (error) {
      setLoadError(
        error instanceof Error
          ? error.message
          : "Could not load your travel locations.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLocations();
  }, [loadLocations]);

  useEffect(() => {
    let cancelled = false;

    fetch(COUNTRY_GEOJSON_URL)
      .then((response) => {
        if (!response.ok) throw new Error("Country map unavailable");
        return response.json();
      })
      .then((data: { features?: CountryFeature[] }) => {
        if (!cancelled && Array.isArray(data.features)) {
          setCountries(data.features);
        }
      })
      .catch(() => {
        // The globe still works without the optional country overlay.
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setAutoRotate(false);
    }
  }, []);

  const tripOptions = useMemo(() => {
    const map = new Map<string, string>();
    locations.forEach((location) => {
      map.set(location.tripId, location.tripTitle);
    });
    return Array.from(map.entries())
      .map(([id, title]) => ({ id, title }))
      .sort((a, b) => a.title.localeCompare(b.title));
  }, [locations]);

  const tripColorMap = useMemo(() => {
    const map = new Map<string, string>();
    tripOptions.forEach((trip, index) => {
      map.set(trip.id, TRIP_COLORS[index % TRIP_COLORS.length]);
    });
    return map;
  }, [tripOptions]);

  const filteredLocations = useMemo(
    () =>
      selectedTripId === "all"
        ? locations
        : locations.filter((location) => location.tripId === selectedTripId),
    [locations, selectedTripId],
  );

  const viewTarget = useMemo(
    () => viewTargetFor(filteredLocations),
    [filteredLocations],
  );

  const allArcs = useMemo(() => buildTripArcs(locations), [locations]);
  const arcs = useMemo(
    () => buildTripArcs(filteredLocations),
    [filteredLocations],
  );

  const totalDistanceKm = useMemo(
    () => allArcs.reduce((total, arc) => total + arc.distanceKm, 0),
    [allArcs],
  );

  const visitedCountries = useMemo(
    () =>
      new Set(
        locations.map((location) => location.county).filter(Boolean) as string[],
      ),
    [locations],
  );

  const visitedCountryKeys = useMemo(
    () => Array.from(visitedCountries, normalizeCountry),
    [visitedCountries],
  );

  const isVisitedCountry = useCallback(
    (feature: CountryFeature) => {
      const candidates = [feature.properties.ADMIN, feature.properties.NAME]
        .map(normalizeCountry)
        .filter(Boolean);
      return candidates.some((candidate) =>
        visitedCountryKeys.some(
          (visited) =>
            candidate === visited ||
            candidate.includes(visited) ||
            visited.includes(candidate),
        ),
      );
    },
    [visitedCountryKeys],
  );

  const selectedLocation = useMemo(
    () => locations.find((location) => location.id === selectedLocationId) ?? null,
    [locations, selectedLocationId],
  );

  const stopPlayback = useCallback(() => {
    if (playbackTimerRef.current != null) {
      window.clearTimeout(playbackTimerRef.current);
      playbackTimerRef.current = null;
    }
    setIsPlaying(false);
  }, []);

  const flyToLocation = useCallback(
    (location: TransformedLocation) => {
      stopPlayback();
      setSelectedLocationId(location.id);
      globeRef.current?.pointOfView(
        { lat: location.latitude, lng: location.longitude, altitude: 1.6 },
        1000,
      );
    },
    [stopPlayback],
  );

  const resetView = useCallback(() => {
    stopPlayback();
    setSelectedLocationId(null);
    globeRef.current?.pointOfView(viewTarget, 1000);
  }, [stopPlayback, viewTarget]);

  const playJourney = useCallback(() => {
    stopPlayback();
    const stops = [...filteredLocations].sort(
      (a, b) =>
        a.tripTitle.localeCompare(b.tripTitle) || a.order - b.order,
    );
    if (stops.length === 0) return;

    setAutoRotate(false);
    setIsPlaying(true);

    let index = 0;
    const step = () => {
      const location = stops[index];
      setSelectedLocationId(location.id);
      globeRef.current?.pointOfView(
        { lat: location.latitude, lng: location.longitude, altitude: 1.45 },
        1200,
      );
      index += 1;
      if (index < stops.length) {
        playbackTimerRef.current = window.setTimeout(step, 1900);
      } else {
        playbackTimerRef.current = null;
        setIsPlaying(false);
      }
    };
    step();
  }, [filteredLocations, stopPlayback]);

  useEffect(() => {
    stopPlayback();
    setSelectedLocationId((current) =>
      current && filteredLocations.some((location) => location.id === current)
        ? current
        : null,
    );
  }, [filteredLocations, stopPlayback]);

  useEffect(() => {
    if (isLoading || filteredLocations.length === 0) return;
    globeRef.current?.pointOfView(viewTarget, 1000);
  }, [isLoading, viewTarget, filteredLocations.length]);

  useEffect(() => {
    const controls = globeRef.current?.controls();
    if (controls) {
      controls.autoRotate = autoRotate && !isPlaying;
      controls.autoRotateSpeed = 0.45;
    }
  }, [autoRotate, isPlaying, isLoading]);

  useEffect(() => () => stopPlayback(), [stopPlayback]);

  const groupedLocations = useMemo(() => {
    const groups = new Map<string, TransformedLocation[]>();
    filteredLocations.forEach((location) => {
      const group = groups.get(location.tripId) ?? [];
      group.push(location);
      groups.set(location.tripId, group);
    });
    return Array.from(groups.entries()).map(([tripId, tripLocations]) => ({
      tripId,
      tripTitle: tripLocations[0]?.tripTitle ?? "Trip",
      color: tripColorMap.get(tripId) ?? TRIP_COLORS[0],
      locations: [...tripLocations].sort((a, b) => a.order - b.order),
    })).sort((a, b) => a.tripTitle.localeCompare(b.tripTitle));
  }, [filteredLocations, tripColorMap]);

  const stats = [
    {
      label: "Trips",
      value: String(tripOptions.length),
      className: "text-blue-300",
    },
    {
      label: "Stops",
      value: String(locations.length),
      className: "text-emerald-300",
    },
    {
      label: "Countries",
      value: visitedCountries.size > 0 ? String(visitedCountries.size) : "—",
      className: "text-amber-300",
    },
    {
      label: "Distance",
      value: formatKm(totalDistanceKm),
      className: "text-violet-300",
    },
  ];

  const selectedTripTitle =
    selectedTripId === "all"
      ? "All trips"
      : (tripOptions.find((trip) => trip.id === selectedTripId)?.title ??
        "Trip");

  return (
    <main className='page-shell space-y-6 py-8 sm:space-y-8 sm:py-10'>
      <section className='relative overflow-hidden rounded-3xl border border-slate-800 bg-slate-950 p-5 text-white shadow-xl sm:p-7 lg:p-8'>
        <div className='pointer-events-none absolute -right-20 -top-28 h-64 w-64 rounded-full bg-blue-500/20 blur-3xl' />
        <div className='pointer-events-none absolute -bottom-28 left-1/3 h-56 w-56 rounded-full bg-emerald-500/15 blur-3xl' />

        <div className='relative flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between'>
          <div className='min-w-0'>
            <span className='inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-blue-200'>
              <Globe2 className='h-3.5 w-3.5' />
              3D journey map
            </span>
            <h1 className='mt-3 text-3xl font-bold tracking-tight sm:text-4xl'>
              Travel Globe
            </h1>
            <p className='mt-2 max-w-2xl text-sm leading-6 text-slate-300'>
              Every saved stop, route and country in one interactive view.
              Replay a trip, follow the arcs, or spin the globe to revisit where
              you have been.
            </p>
            <div className='mt-4 flex flex-wrap gap-2'>
              <Button
                asChild
                size='sm'
                className='gap-2 hover:opacity-90'
                style={{ backgroundColor: "#ffffff", color: "#0f172a" }}
              >
                <Link href='/trips/new'>
                  <Plus className='h-4 w-4' />
                  New trip
                </Link>
              </Button>
              <Button
                asChild
                size='sm'
                variant='outline'
                className='gap-2 border-white/20 bg-transparent text-white hover:bg-white/10 hover:text-white'
              >
                <Link href='/trips'>My trips</Link>
              </Button>
            </div>
          </div>

          <div className='grid grid-cols-2 gap-2 sm:grid-cols-4 xl:w-[520px]'>
            {stats.map((stat) => (
              <div
                key={stat.label}
                className='rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 backdrop-blur'
              >
                <p className='text-[10px] font-semibold uppercase tracking-wide text-slate-400'>
                  {stat.label}
                </p>
                <p className={`mt-0.5 text-lg font-bold ${stat.className}`}>
                  {stat.value}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className='grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_360px]'>
        <div className='min-w-0 space-y-4'>
          <div className='rounded-2xl border border-gray-200 bg-white p-2.5 shadow-sm'>
            <div className='flex flex-wrap items-center gap-2'>
              <Button
                type='button'
                size='sm'
                onClick={isPlaying ? stopPlayback : playJourney}
                disabled={filteredLocations.length === 0}
                className='gap-2'
              >
                {isPlaying ? (
                  <Pause className='h-4 w-4' />
                ) : (
                  <Play className='h-4 w-4' />
                )}
                {isPlaying ? "Stop replay" : "Replay journey"}
              </Button>
              <Button
                type='button'
                size='sm'
                variant={autoRotate ? "default" : "outline"}
                onClick={() => {
                  stopPlayback();
                  setAutoRotate((value) => !value);
                }}
                className='gap-2'
              >
                {autoRotate ? (
                  <Pause className='h-4 w-4' />
                ) : (
                  <Play className='h-4 w-4' />
                )}
                {autoRotate ? "Pause spin" : "Auto spin"}
              </Button>
              <Button
                type='button'
                size='sm'
                variant='outline'
                onClick={resetView}
                className='gap-2'
              >
                <RotateCcw className='h-4 w-4' />
                Reset view
              </Button>

              <div className='grid w-full grid-cols-2 gap-1.5 sm:ml-auto sm:flex sm:w-auto sm:flex-wrap sm:items-center'>
                <ViewToggle
                  active={showRoutes}
                  onClick={() => setShowRoutes((value) => !value)}
                  icon={Route}
                  label='Routes'
                />
                <ViewToggle
                  active={showLabels}
                  onClick={() => setShowLabels((value) => !value)}
                  icon={Tag}
                  label='Labels'
                />
                {visitedCountries.size > 0 && countries.length > 0 && (
                  <ViewToggle
                    active={showCountryHighlight}
                    onClick={() =>
                      setShowCountryHighlight((value) => !value)
                    }
                    icon={Globe2}
                    label='Countries'
                  />
                )}
                <ViewToggle
                  active={theme === "night"}
                  onClick={() =>
                    setTheme((value) =>
                      value === "night" ? "day" : "night",
                    )
                  }
                  icon={theme === "night" ? Moon : Sun}
                  label={theme === "night" ? "Night" : "Day"}
                />
              </div>
            </div>
          </div>

          <div
            ref={globeContainerRef}
            className='relative h-[360px] overflow-hidden rounded-3xl border border-slate-800 bg-slate-950 shadow-2xl ring-1 ring-white/5 sm:h-[500px] lg:h-[660px]'
          >
            {isLoading ? (
              <div className='flex h-full flex-col items-center justify-center gap-3'>
                <div className='h-12 w-12 animate-spin rounded-full border-b-2 border-blue-500' />
                <p className='text-sm text-slate-300'>Loading your globe…</p>
              </div>
            ) : loadError ? (
              <div className='flex h-full flex-col items-center justify-center gap-4 px-6 text-center'>
                <Compass className='h-12 w-12 text-slate-500' />
                <div>
                  <p className='font-medium text-white'>
                    Could not load your travel map
                  </p>
                  <p className='mt-1 max-w-md text-sm text-slate-400'>
                    {loadError}
                  </p>
                </div>
                <Button
                  type='button'
                  onClick={() => void loadLocations()}
                  className='bg-white text-slate-950 hover:bg-slate-100'
                >
                  <RefreshCw className='mr-2 h-4 w-4' />
                  Try again
                </Button>
              </div>
            ) : locations.length === 0 ? (
              <div className='flex h-full flex-col items-center justify-center gap-4 px-6 text-center'>
                <Globe2 className='h-12 w-12 text-slate-500' />
                <div>
                  <p className='font-medium text-white'>
                    No destinations on your globe yet
                  </p>
                  <p className='mt-1 max-w-md text-sm text-slate-400'>
                    Add locations to your trips and they will appear here as
                    interactive pins, routes, and highlighted countries.
                  </p>
                </div>
                <Button
                  asChild
                  className='bg-white text-slate-950 hover:bg-slate-100'
                >
                  <Link href='/trips/new'>Create your first trip</Link>
                </Button>
              </div>
            ) : (
              <>
                <div className='pointer-events-none absolute left-3 top-3 z-10 flex max-w-[calc(100%-1.5rem)] flex-wrap gap-2'>
                  <span className='max-w-[220px] truncate rounded-full border border-white/10 bg-black/45 px-3 py-1 text-[11px] font-medium text-white/85 backdrop-blur'>
                    {selectedTripTitle}
                  </span>
                  <span className='rounded-full border border-white/10 bg-black/45 px-3 py-1 text-[11px] text-white/70 backdrop-blur'>
                    {filteredLocations.length} stops
                  </span>
                </div>
                <Globe
                  ref={globeRef}
                  globeImageUrl={EARTH_TEXTURES[theme]}
                  bumpImageUrl='//unpkg.com/three-globe/example/img/earth-topology.png'
                  backgroundImageUrl='//unpkg.com/three-globe/example/img/night-sky.png'
                  backgroundColor='rgba(0,0,0,0)'
                  showAtmosphere
                  atmosphereColor='#60a5fa'
                  atmosphereAltitude={0.18}
                  width={globeSize.width}
                  height={globeSize.height}
                  polygonsData={
                    showCountryHighlight && visitedCountries.size > 0
                      ? countries
                      : []
                  }
                  polygonAltitude={(feature: object) =>
                    isVisitedCountry(feature as CountryFeature) ? 0.014 : 0.004
                  }
                  polygonCapColor={(feature: object) =>
                    isVisitedCountry(feature as CountryFeature)
                      ? "rgba(16,185,129,0.45)"
                      : "rgba(0,0,0,0)"
                  }
                  polygonSideColor={() => "rgba(0,0,0,0)"}
                  polygonStrokeColor={(feature: object) =>
                    isVisitedCountry(feature as CountryFeature)
                      ? "rgba(110,231,183,0.7)"
                      : "rgba(0,0,0,0)"
                  }
                  polygonLabel={(feature: object) => {
                    const country = feature as CountryFeature;
                    const name = escapeHtml(countryName(country));
                    const visited = isVisitedCountry(country);
                    return `<div style="padding:7px 10px;background:rgba(15,23,42,0.92);color:white;border-radius:9px;font-size:12px;">${name}${
                      visited
                        ? '<span style="color:#6ee7b7"> · visited</span>'
                        : ""
                    }</div>`;
                  }}
                  polygonsTransitionDuration={300}
                  pointsData={filteredLocations}
                  pointLat='latitude'
                  pointLng='longitude'
                  pointAltitude={0.12}
                  pointRadius={(point: object) => {
                    const location = point as TransformedLocation;
                    return selectedLocationId === location.id ? 1.05 : 0.72;
                  }}
                  pointColor={(point: object) =>
                    pointColor(
                      point as TransformedLocation,
                      tripColorMap,
                      selectedLocationId,
                    )
                  }
                  pointLabel={(point: object) => {
                    const location = point as TransformedLocation;
                    const tripTitle = escapeHtml(location.tripTitle);
                    const locationTitle = escapeHtml(location.locationTitle);
                    const country = location.county
                      ? `<br/><span style="color:#cbd5e1;font-size:11px;">${escapeHtml(location.county)}</span>`
                      : "";
                    return `<div style="padding:8px 10px;background:rgba(15,23,42,0.92);color:white;border-radius:10px;font-size:12px;max-width:220px;"><strong>${tripTitle}</strong><br/>${locationTitle}${country}</div>`;
                  }}
                  onPointClick={(point: object) =>
                    flyToLocation(point as TransformedLocation)
                  }
                  labelsData={showLabels ? filteredLocations : []}
                  labelLat='latitude'
                  labelLng='longitude'
                  labelText={(point: object) =>
                    (point as TransformedLocation).locationTitle
                  }
                  labelSize={0.5}
                  labelDotRadius={0.12}
                  labelColor={() => "#e2e8f0"}
                  labelAltitude={0.018}
                  labelResolution={2}
                  ringsData={selectedLocation ? [selectedLocation] : []}
                  ringLat='latitude'
                  ringLng='longitude'
                  ringColor={() => "rgba(251,146,60,0.9)"}
                  ringMaxRadius={3}
                  ringPropagationSpeed={1.2}
                  ringRepeatPeriod={900}
                  ringAltitude={0.015}
                  arcsData={showRoutes ? arcs : []}
                  arcStartLat='startLat'
                  arcStartLng='startLng'
                  arcEndLat='endLat'
                  arcEndLng='endLng'
                  arcColor='color'
                  arcAltitude='altitude'
                  arcStroke={0.8}
                  arcDashLength={0.4}
                  arcDashGap={0.2}
                  arcDashAnimateTime={2500}
                  onGlobeReady={() => {
                    const controls = globeRef.current?.controls();
                    if (controls) {
                      controls.autoRotate = autoRotate;
                      controls.autoRotateSpeed = 0.45;
                    }
                    globeRef.current?.pointOfView(viewTarget, 0);
                  }}
                />
                <div className='pointer-events-none absolute bottom-3 left-3 rounded-full bg-black/45 px-3 py-1 text-[11px] text-white/75 backdrop-blur-sm'>
                  Drag to rotate · scroll to zoom · click a pin
                </div>
              </>
            )}
          </div>
        </div>

        <aside className='space-y-4'>
          {selectedLocation && (
            <div className='rounded-xl border border-orange-200 bg-orange-50 p-5 shadow-sm'>
              <p className='flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-orange-700'>
                <MapPin className='h-3.5 w-3.5' />
                Selected destination
              </p>
              <p className='mt-1.5 text-lg font-semibold text-gray-900'>
                {selectedLocation.locationTitle}
              </p>
              <p className='mt-0.5 text-sm text-gray-600'>
                {selectedLocation.tripTitle}
                {selectedLocation.county ? ` · ${selectedLocation.county}` : ""}
              </p>
              <Button asChild size='sm' className='mt-3 w-full'>
                <Link href={`/trips/${selectedLocation.tripId}`}>
                  Open trip →
                </Link>
              </Button>
            </div>
          )}

          <div className='rounded-xl border border-gray-200 bg-white p-4 shadow-sm'>
            <label
              htmlFor='trip-filter'
              className='mb-2 flex items-center gap-1.5 text-sm font-medium text-gray-700'
            >
              <Route className='h-4 w-4 text-gray-400' />
              Filter by trip
            </label>
            <select
              id='trip-filter'
              value={selectedTripId}
              onChange={(event) => setSelectedTripId(event.target.value)}
              className='field'
            >
              <option value='all'>All trips</option>
              {tripOptions.map((trip) => (
                <option key={trip.id} value={trip.id}>
                  {trip.title}
                </option>
              ))}
            </select>
            <div className='mt-2 flex items-center justify-between gap-2'>
              <p className='text-xs text-gray-500'>
                {selectedTripId === "all"
                  ? "Showing every saved trip."
                  : `Showing ${filteredLocations.length} stops from this trip.`}
              </p>
              {selectedTripId !== "all" && (
                <button
                  type='button'
                  onClick={() => setSelectedTripId("all")}
                  className='shrink-0 text-xs font-medium text-blue-600 hover:underline'
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          <div className='rounded-xl border border-gray-200 bg-white p-5 shadow-sm'>
            <div className='flex items-start justify-between gap-2'>
              <div>
                <h2 className='text-base font-semibold text-gray-900'>
                  Destinations
                </h2>
                <p className='mt-0.5 text-xs text-gray-500'>
                  Click a stop to fly there.
                </p>
              </div>
              <div className='flex items-center gap-2'>
                <span className='rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-500'>
                  {filteredLocations.length}
                </span>
                <button
                  type='button'
                  onClick={() => setShowDestinations((value) => !value)}
                  aria-expanded={isWideGlobe || showDestinations}
                  className='inline-flex items-center gap-1 rounded-full border border-gray-200 px-2.5 py-1 text-xs font-medium text-gray-600 xl:hidden'
                >
                  {showDestinations ? "Hide" : "Show"}
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition ${showDestinations ? "rotate-180" : ""}`}
                  />
                </button>
              </div>
            </div>

            {(isWideGlobe || showDestinations) && (
              <div className='mt-4'>
                {groupedLocations.length === 0 ? (
                  <div className='space-y-2'>
                    <p className='text-sm text-gray-500'>
                      No destinations for this filter.
                    </p>
                    <button
                      type='button'
                      onClick={() => setSelectedTripId("all")}
                      className='text-sm font-medium text-blue-600 hover:underline'
                    >
                      Show all trips
                    </button>
                  </div>
                ) : (
                  <div className='max-h-[480px] space-y-4 overflow-y-auto pr-1'>
                    {groupedLocations.map((group) => (
                      <div key={group.tripId}>
                        <div className='mb-2 flex items-center gap-2'>
                          <span
                            className='h-2.5 w-2.5 rounded-full'
                            style={{ backgroundColor: group.color }}
                          />
                          <p className='min-w-0 flex-1 truncate text-sm font-semibold text-gray-800'>
                            {group.tripTitle}
                          </p>
                          <Link
                            href={`/trips/${group.tripId}`}
                            className='shrink-0 text-xs text-blue-600 hover:underline'
                          >
                            Open
                          </Link>
                        </div>
                        <ul className='space-y-2'>
                          {group.locations.map((location) => {
                            const isSelected = selectedLocationId === location.id;

                            return (
                              <li key={location.id}>
                                <button
                                  type='button'
                                  onClick={() => flyToLocation(location)}
                                  aria-current={isSelected ? "true" : undefined}
                                  className={`flex w-full items-start gap-2.5 rounded-lg border px-3 py-2.5 text-left transition ${
                                    isSelected
                                      ? "border-orange-300 bg-orange-50"
                                      : "border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50"
                                  }`}
                                >
                                  <span
                                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold ${
                                      isSelected
                                        ? "bg-orange-200 text-orange-800"
                                        : "bg-gray-100 text-gray-600"
                                    }`}
                                  >
                                    {location.order + 1}
                                  </span>
                                  <span className='min-w-0 flex-1'>
                                    <span className='block truncate text-sm font-medium text-gray-900'>
                                      {location.locationTitle}
                                    </span>
                                    {location.county && (
                                      <span className='mt-0.5 block truncate text-xs text-gray-500'>
                                        {location.county}
                                      </span>
                                    )}
                                  </span>
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {visitedCountries.size > 0 && (
            <div className='rounded-xl border border-gray-200 bg-white p-5 shadow-sm'>
              <div className='mb-3 flex items-center justify-between gap-2'>
                <h2 className='text-base font-semibold text-gray-900'>
                  Countries visited
                </h2>
                <span className='rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-500'>
                  {visitedCountries.size}
                </span>
              </div>
              <div className='flex flex-wrap gap-2'>
                {Array.from(visitedCountries)
                  .sort()
                  .map((country) => (
                    <span
                      key={country}
                      className='rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs text-emerald-800'
                    >
                      {country}
                    </span>
                  ))}
              </div>
            </div>
          )}
        </aside>
      </div>
    </main>
  );
}

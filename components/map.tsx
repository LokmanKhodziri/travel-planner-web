"use client";

import { useEffect, useMemo, useRef } from "react";
import type { Map as MapLibreMap, Marker } from "maplibre-gl";
import type { ApiLocation } from "@/types/api";

interface MapProps {
  itineraries: (Pick<
    ApiLocation,
    "id" | "latitude" | "longitude" | "locationTitle"
  > & { order?: number })[];
}

const MAP_STYLE_LIGHT = "https://tiles.openfreemap.org/styles/liberty";
const MAP_STYLE_DARK = "https://tiles.openfreemap.org/styles/dark";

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

export default function Map({ itineraries }: MapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markersRef = useRef<Marker[]>([]);

  const signature = useMemo(
    () =>
      itineraries
        .map(
          (location) =>
            `${location.id}:${location.latitude}:${location.longitude}:${location.locationTitle}`,
        )
        .join("|"),
    [itineraries],
  );

  useEffect(() => {
    if (!containerRef.current || itineraries.length === 0) return;

    let cancelled = false;

    (async () => {
      const maplibregl = await import("maplibre-gl");
      if (cancelled || !containerRef.current) return;

      maplibregl.setWorkerUrl("/maplibre-gl-worker.mjs");

      mapRef.current?.remove();
      markersRef.current = [];

      const map = new maplibregl.Map({
        container: containerRef.current,
        style: document.documentElement.classList.contains("dark")
          ? MAP_STYLE_DARK
          : MAP_STYLE_LIGHT,
        center: [itineraries[0].longitude, itineraries[0].latitude],
        zoom: 8,
        attributionControl: { compact: true },
      });
      mapRef.current = map;

      map.addControl(
        new maplibregl.NavigationControl({ visualizePitch: true }),
        "top-right",
      );

      const bounds = new maplibregl.LngLatBounds();
      markersRef.current = itineraries.map((location, index) => {
        const marker = new maplibregl.Marker({ color: "#2563eb" })
          .setLngLat([location.longitude, location.latitude])
          .setPopup(
            new maplibregl.Popup({ offset: 18, closeButton: false }).setHTML(
              `<div style="font-size:12px;line-height:1.4;"><strong>${index + 1}. ${escapeHtml(
                location.locationTitle,
              )}</strong></div>`,
            ),
          )
          .addTo(map);

        bounds.extend([location.longitude, location.latitude]);
        return marker;
      });

      map.on("load", () => {
        map.resize();

        const routeCoordinates = [...itineraries]
          .sort((left, right) => (left.order ?? 0) - (right.order ?? 0))
          .map((location) => [location.longitude, location.latitude]);

        if (routeCoordinates.length > 1) {
          map.addSource("trip-route", {
            type: "geojson",
            data: {
              type: "Feature",
              properties: {},
              geometry: {
                type: "LineString",
                coordinates: routeCoordinates,
              },
            },
          });
          map.addLayer({
            id: "trip-route-line",
            type: "line",
            source: "trip-route",
            layout: {
              "line-cap": "round",
              "line-join": "round",
            },
            paint: {
              "line-color": "#2563eb",
              "line-width": 3,
              "line-opacity": 0.75,
              "line-dasharray": [2, 2],
            },
          });
        }

        if (itineraries.length > 1) {
          map.fitBounds(bounds, { padding: 64, maxZoom: 13, duration: 0 });
        } else {
          map.setCenter([itineraries[0].longitude, itineraries[0].latitude]);
          map.setZoom(13);
        }
      });
    })();

    return () => {
      cancelled = true;
      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current = [];
      mapRef.current?.remove();
      mapRef.current = null;
    };
    // The signature captures the map-relevant location data.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  if (itineraries.length === 0) {
    return (
      <div className='flex h-full items-center justify-center rounded-lg bg-gray-50 text-gray-500'>
        Add a location to see it on the map.
      </div>
    );
  }

  return <div ref={containerRef} className='h-full w-full rounded-lg' />;
}

import assert from "node:assert/strict";
import { test } from "node:test";
import {
  boundsFromLocations,
  estimateRegion,
  formatBytes,
  latToTileY,
  lonToTileX,
  planRegionTiles,
} from "./offline-map";

test("tile coordinates follow the Web Mercator grid", () => {
  assert.equal(lonToTileX(0, 1), 1);
  assert.equal(latToTileY(0, 1), 1);
  assert.equal(lonToTileX(-180, 2), 0);
  assert.equal(lonToTileX(180, 2), 4);
});

test("bounds pad a single location into a usable box", () => {
  const bounds = boundsFromLocations([{ latitude: 35.68, longitude: 139.76 }], 0.06);
  assert.ok(bounds);
  assert.ok(bounds!.west < 139.76);
  assert.ok(bounds!.east > 139.76);
  assert.ok(bounds!.south < 35.68);
  assert.ok(bounds!.north > 35.68);
});

test("bounds cover every location with padding", () => {
  const bounds = boundsFromLocations(
    [
      { latitude: 35.68, longitude: 139.76 },
      { latitude: 34.69, longitude: 135.5 },
    ],
    0.05,
  );
  assert.ok(bounds);
  assert.ok(bounds!.west < 135.5);
  assert.ok(bounds!.east > 139.76);
  assert.ok(bounds!.south < 34.69);
  assert.ok(bounds!.north > 35.68);
});

test("plans tiles from low zooms up to the cap", () => {
  const bounds = { west: 139.6, east: 139.8, south: 35.6, north: 35.8 };
  const plan = planRegionTiles(bounds, { minZoom: 10, maxZoom: 14, cap: 400 });

  assert.ok(plan.keys.length > 0);
  assert.ok(plan.keys.length <= 400);
  assert.equal(plan.minZoom, 10);
  assert.ok(plan.maxZoom >= 11);
  assert.ok(plan.keys.every((key) => /^\d+\/\d+\/\d+$/.test(key)));
});

test("stops adding zoom levels once the cap would be exceeded", () => {
  const bounds = { west: 139.6, east: 139.8, south: 35.6, north: 35.8 };
  const plan = planRegionTiles(bounds, { minZoom: 10, maxZoom: 14, cap: 5 });

  assert.ok(plan.keys.length <= 5);
  assert.ok(plan.maxZoom <= 11);
});

test("estimates a region without touching the network", () => {
  const estimate = estimateRegion([
    { latitude: 35.68, longitude: 139.76 },
    { latitude: 35.5, longitude: 139.5 },
  ]);

  assert.ok(estimate);
  assert.ok(estimate!.tileCount > 0);
  assert.ok(estimate!.bytes > 0);
  assert.ok(estimate!.maxZoom >= 10);
});

test("formats cache sizes", () => {
  assert.equal(formatBytes(0), "0 MB");
  assert.equal(formatBytes(900 * 1024), "900 KB");
  assert.equal(formatBytes(2.5 * 1024 * 1024), "2.5 MB");
});

/**
 * Offline map regions.
 *
 * The app uses OpenFreeMap vector tiles. A "region" is the set of tiles that
 * covers the trip's saved locations at progressively higher zooms, capped so a
 * download stays small. Tiles and their style dependencies are written to a
 * stable cache name that the service worker serves cache-first.
 */

export interface MapBounds {
  west: number;
  south: number;
  east: number;
  north: number;
}

export interface MapRegionMeta {
  tripId: string;
  label: string;
  bounds: MapBounds;
  minZoom: number;
  maxZoom: number;
  tileCount: number;
  bytes: number;
  createdAt: string;
  urls: string[];
  dependencies: string[];
}

export interface TilePlan {
  keys: string[];
  minZoom: number;
  maxZoom: number;
}

export const MAP_CACHE_NAME = "musafir-map-tiles-v1";
export const MAP_MIN_ZOOM = 8;
export const MAP_MAX_ZOOM = 14;
export const MAP_TILE_CAP = 400;
const REGION_STORAGE_KEY = "musafir-offline-map-regions";
const STYLE_URLS = [
  "https://tiles.openfreemap.org/styles/liberty",
  "https://tiles.openfreemap.org/styles/dark",
];
const GLYPH_RANGES = [
  "0-255",
  "256-511",
  "512-767",
  "768-1023",
  "1024-1279",
  "1280-1535",
  "1536-1791",
  "1792-2047",
];
const TILE_SIZE_ESTIMATE = 350_000;

interface TileTemplateInfo {
  templateUrl: string;
  dependencies: string[];
  rasterTemplates: string[];
}

export function formatBytes(bytes: number) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 MB";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  if (bytes < 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}

export function boundsFromLocations(
  locations: { latitude: number; longitude: number }[],
  paddingDegrees = 0.06,
): MapBounds | null {
  if (locations.length === 0) return null;

  let west = Infinity;
  let south = Infinity;
  let east = -Infinity;
  let north = -Infinity;

  for (const location of locations) {
    if (!Number.isFinite(location.latitude) || !Number.isFinite(location.longitude)) {
      continue;
    }
    west = Math.min(west, location.longitude);
    east = Math.max(east, location.longitude);
    south = Math.min(south, location.latitude);
    north = Math.max(north, location.latitude);
  }

  if (!Number.isFinite(west)) return null;

  // A single pin still needs a small area around it. Apply the padding once.
  if (east - west < paddingDegrees * 2) {
    const center = (east + west) / 2;
    west = center - paddingDegrees;
    east = center + paddingDegrees;
  } else {
    west -= paddingDegrees;
    east += paddingDegrees;
  }
  if (north - south < paddingDegrees * 2) {
    const center = (north + south) / 2;
    south = center - paddingDegrees;
    north = center + paddingDegrees;
  } else {
    south -= paddingDegrees;
    north += paddingDegrees;
  }

  return {
    west: Math.max(-180, west),
    east: Math.min(180, east),
    south: Math.max(-85, south),
    north: Math.min(85, north),
  };
}

export function lonToTileX(longitude: number, zoom: number) {
  return ((longitude + 180) / 360) * 2 ** zoom;
}

export function latToTileY(latitude: number, zoom: number) {
  const radians = (latitude * Math.PI) / 180;
  return (
    ((1 -
      Math.log(Math.tan(radians) + 1 / Math.cos(radians)) / Math.PI) /
      2) *
    2 ** zoom
  );
}

/**
 * Tile keys for a bounds, from `minZoom` up. Higher zooms are added only when
 * the whole level fits under `cap`, so a download never balloons.
 */
export function planRegionTiles(
  bounds: MapBounds,
  options: { minZoom?: number; maxZoom?: number; cap?: number } = {},
): TilePlan {
  const minZoom = options.minZoom ?? MAP_MIN_ZOOM;
  const maxZoom = options.maxZoom ?? MAP_MAX_ZOOM;
  const cap = Math.max(1, options.cap ?? MAP_TILE_CAP);
  const keys: string[] = [];
  let addedMaxZoom = minZoom;

  for (let zoom = minZoom; zoom <= maxZoom; zoom += 1) {
    const limit = 2 ** zoom;
    const x0 = Math.max(0, Math.floor(lonToTileX(bounds.west, zoom)));
    const x1 = Math.min(limit - 1, Math.floor(lonToTileX(bounds.east, zoom)));
    const y0 = Math.max(0, Math.floor(latToTileY(bounds.north, zoom)));
    const y1 = Math.min(limit - 1, Math.floor(latToTileY(bounds.south, zoom)));
    const count = Math.max(0, x1 - x0 + 1) * Math.max(0, y1 - y0 + 1);

    if (keys.length + count > cap) break;

    for (let x = x0; x <= x1; x += 1) {
      for (let y = y0; y <= y1; y += 1) {
        keys.push(`${zoom}/${x}/${y}`);
      }
    }
    addedMaxZoom = zoom;
  }

  // Never return an empty plan for a valid bounds.
  if (keys.length === 0) {
    const zoom = minZoom;
    const limit = 2 ** zoom;
    const x = Math.min(
      limit - 1,
      Math.max(0, Math.floor(lonToTileX((bounds.west + bounds.east) / 2, zoom))),
    );
    const y = Math.min(
      limit - 1,
      Math.max(0, Math.floor(latToTileY((bounds.north + bounds.south) / 2, zoom))),
    );
    keys.push(`${zoom}/${x}/${y}`);
  }

  return { keys, minZoom, maxZoom: addedMaxZoom };
}

export function estimateRegion(locations: { latitude: number; longitude: number }[]) {
  const bounds = boundsFromLocations(locations);
  if (!bounds) return null;

  const plan = planRegionTiles(bounds);
  return {
    bounds,
    tileCount: plan.keys.length,
    maxZoom: plan.maxZoom,
    bytes: plan.keys.length * TILE_SIZE_ESTIMATE,
  };
}

async function fetchJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal });
  if (!response.ok) {
    throw new Error(`Could not load ${url} (${response.status})`);
  }
  return (await response.json()) as T;
}

async function resolveStyle(
  styleUrl: string,
  signal?: AbortSignal,
): Promise<{
  templateUrl: string | null;
  dependencies: string[];
  rasterTemplates: string[];
}> {
  const styleResponse = await fetch(styleUrl, { signal });
  if (!styleResponse.ok) {
    throw new Error(`Could not load the map style (${styleResponse.status})`);
  }
  const style = (await styleResponse.clone().json()) as {
    sources?: Record<
      string,
      { type?: string; url?: string; tiles?: string[] }
    >;
    glyphs?: string;
    sprite?: string;
    layers?: Array<{ layout?: Record<string, unknown> }>;
  };

  const dependencies = new Set<string>([styleUrl]);
  const rasterTemplates: string[] = [];
  let templateUrl: string | null = null;

  for (const source of Object.values(style.sources ?? {})) {
    if (source.type === "raster") {
      if (source.tiles?.[0]) rasterTemplates.push(source.tiles[0]);
      continue;
    }
    if (source.type !== "vector") continue;
    if (source.url) {
      dependencies.add(source.url);
      const tileJson = await fetchJson<{ tiles?: string[] }>(source.url, signal);
      if (!templateUrl && tileJson.tiles?.[0]) {
        templateUrl = tileJson.tiles[0];
      }
    } else if (!templateUrl && source.tiles?.[0]) {
      templateUrl = source.tiles[0];
    }
  }

  if (style.sprite) {
    for (const suffix of [".json", ".png", "@2x.json", "@2x.png"]) {
      dependencies.add(`${style.sprite}${suffix}`);
    }
  }

  if (style.glyphs) {
    const fontStacks = new Set<string>();
    for (const layer of style.layers ?? []) {
      const fonts = layer.layout?.["text-font"];
      if (Array.isArray(fonts) && fonts.length > 0) {
        fontStacks.add(fonts.join(","));
      }
    }
    for (const stack of fontStacks) {
      for (const range of GLYPH_RANGES) {
        dependencies.add(
          style.glyphs
            .replace("{fontstack}", encodeURIComponent(stack))
            .replace("{range}", range),
        );
      }
    }
  }

  return { templateUrl, dependencies: [...dependencies], rasterTemplates };
}

async function resolveMapDependencies(
  signal?: AbortSignal,
): Promise<TileTemplateInfo> {
  const styles = await Promise.all(
    STYLE_URLS.map((url) => resolveStyle(url, signal)),
  );
  const templateUrl =
    styles.find((style) => style.templateUrl)?.templateUrl ?? null;
  if (!templateUrl) {
    throw new Error("The map style does not expose a tile source.");
  }

  return {
    templateUrl,
    dependencies: [...new Set(styles.flatMap((style) => style.dependencies))],
    rasterTemplates: [
      ...new Set(styles.flatMap((style) => style.rasterTemplates)),
    ],
  };
}

function readRegions(): MapRegionMeta[] {
  try {
    const raw = window.localStorage.getItem(REGION_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as MapRegionMeta[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeRegions(regions: MapRegionMeta[]) {
  try {
    window.localStorage.setItem(REGION_STORAGE_KEY, JSON.stringify(regions));
  } catch {
    // Private mode or a full quota: the cache still works for this session.
  }
}

export function getMapRegion(tripId: string): MapRegionMeta | null {
  if (typeof window === "undefined") return null;
  return readRegions().find((region) => region.tripId === tripId) ?? null;
}

export function listMapRegions(): MapRegionMeta[] {
  if (typeof window === "undefined") return [];
  return readRegions();
}

export async function removeMapRegion(tripId: string) {
  if (typeof window === "undefined") return;
  const regions = readRegions();
  const region = regions.find((item) => item.tripId === tripId);
  if (!region) return;

  if ("caches" in window) {
    const cache = await caches.open(MAP_CACHE_NAME);
    // Styles, sprites and glyphs are shared by every downloaded region, so
    // only the tiles are removed here.
    await Promise.all(
      region.urls.map((url) => cache.delete(url).catch(() => false)),
    );
  }

  writeRegions(regions.filter((item) => item.tripId !== tripId));
}

export async function downloadMapRegion(options: {
  tripId: string;
  label: string;
  locations: { latitude: number; longitude: number }[];
  signal?: AbortSignal;
  onProgress?: (progress: { done: number; total: number; bytes: number }) => void;
  cap?: number;
}): Promise<MapRegionMeta> {
  if (typeof window === "undefined" || !("caches" in window)) {
    throw new Error("This browser cannot store the map offline.");
  }

  const bounds = boundsFromLocations(options.locations);
  if (!bounds) {
    throw new Error("Add a location first so the map knows where to look.");
  }

  const plan = planRegionTiles(bounds, { cap: options.cap });
  const { templateUrl, dependencies, rasterTemplates } =
    await resolveMapDependencies(options.signal);
  const cache = await caches.open(MAP_CACHE_NAME);

  // Replace an older download for this trip before writing a new one.
  await removeMapRegion(options.tripId);

  const vectorUrls = plan.keys.map((key) => {
    const [z, x, y] = key.split("/");
    return templateUrl
      .replace("{z}", z)
      .replace("{x}", x)
      .replace("{y}", y);
  });

  // The style keeps a raster base layer for the first few zooms.
  const rasterPlan = planRegionTiles(bounds, { minZoom: 0, maxZoom: 6, cap: 50 });
  const rasterUrls = rasterTemplates.flatMap((template) =>
    rasterPlan.keys.map((key) => {
      const [z, x, y] = key.split("/");
      return template.replace("{z}", z).replace("{x}", x).replace("{y}", y);
    }),
  );

  const urls = [...new Set([...vectorUrls, ...rasterUrls])];

  // Styles, sprites and glyphs are small but required to draw anything.
  await Promise.allSettled(
    dependencies.map(async (url) => {
      const response = await fetch(url, { signal: options.signal });
      if (response.ok) await cache.put(url, response);
    }),
  );

  let next = 0;
  let done = 0;
  let bytes = 0;

  async function worker() {
    while (true) {
      const index = next;
      next += 1;
      if (index >= urls.length) return;
      if (options.signal?.aborted) {
        throw new DOMException("Download cancelled", "AbortError");
      }

      const url = urls[index];
      const response = await fetch(url, { signal: options.signal });
      if (!response.ok) {
        throw new Error(`A map tile failed to download (${response.status}).`);
      }
      const buffer = await response.clone().arrayBuffer();
      bytes += buffer.byteLength;
      await cache.put(url, response);
      done += 1;
      options.onProgress?.({ done, total: urls.length, bytes });
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(4, urls.length) }, () => worker()),
  );

  const meta: MapRegionMeta = {
    tripId: options.tripId,
    label: options.label,
    bounds,
    minZoom: plan.minZoom,
    maxZoom: plan.maxZoom,
    tileCount: urls.length,
    bytes,
    createdAt: new Date().toISOString(),
    urls,
    dependencies,
  };

  writeRegions([...readRegions().filter((item) => item.tripId !== options.tripId), meta]);
  return meta;
}

export async function getStorageEstimate() {
  if (typeof navigator === "undefined" || !navigator.storage?.estimate) {
    return null;
  }
  try {
    const estimate = await navigator.storage.estimate();
    return {
      usage: estimate.usage ?? 0,
      quota: estimate.quota ?? 0,
    };
  } catch {
    return null;
  }
}

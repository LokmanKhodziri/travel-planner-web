/** True when a trip image is a Google Static Maps URL (includes API key). */
export function isGoogleStaticMapUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  try {
    const host = new URL(url).hostname;
    return (
      host === "maps.googleapis.com" &&
      url.includes("/maps/api/staticmap")
    );
  } catch {
    return url.includes("maps.googleapis.com/maps/api/staticmap");
  }
}

/** Server-proxied map covers should skip Next Image optimisation. */
export function isUnoptimizedTripImage(
  url: string | null | undefined,
): boolean {
  return isGoogleStaticMapUrl(url) || Boolean(url?.includes("/api/trip-cover"));
}

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export function buildTripCoverUrl(latitude: number, longitude: number) {
  const base = API_URL.replace(/\/$/, "");
  return `${base}/api/trip-cover?latitude=${latitude}&longitude=${longitude}`;
}

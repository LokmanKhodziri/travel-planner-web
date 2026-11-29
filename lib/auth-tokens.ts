export const ACCESS_COOKIE = "jwt";
export const REFRESH_COOKIE = "refresh";
export const ACCESS_MAX_AGE = 60 * 30;
export const REFRESH_MAX_AGE = 60 * 60 * 24 * 7;

export function isJwtExpired(token: string, skewMs = 30_000): boolean {
  try {
    const payloadPart = token.split(".")[1];
    if (!payloadPart) return true;
    const payload = JSON.parse(
      atob(payloadPart.replace(/-/g, "+").replace(/_/g, "/")),
    ) as { exp?: number };
    if (typeof payload.exp !== "number") return true;
    return payload.exp * 1000 < Date.now() + skewMs;
  } catch {
    return true;
  }
}

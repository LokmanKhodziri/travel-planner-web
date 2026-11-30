/**
 * Analytics URLs must never contain share tokens or email/reset tokens.
 * Query strings and hashes are dropped for every path.
 */
export function redactAnalyticsPath(pathname: string) {
  if (pathname.startsWith("/shared/")) return "/shared/[redacted]";
  return pathname || "/";
}

export function redactAnalyticsUrl(value: string) {
  try {
    const isAbsolute = /^https?:\/\//i.test(value);
    const url = new URL(value, "http://analytics.local");
    const path = redactAnalyticsPath(url.pathname);
    return isAbsolute ? `${url.origin}${path}` : path;
  } catch {
    return value.split("?")[0]?.split("#")[0] || "/";
  }
}

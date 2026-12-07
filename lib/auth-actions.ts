"use client";

import { trackEvent } from "@/lib/analytics";
import { clearOfflinePacks } from "@/lib/offline-pack";
import { clearOfflineQueue } from "@/lib/offline-mutations";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

interface EmailAuthResponse {
  token: string;
  refreshToken: string;
  emailVerificationSent?: boolean;
  devVerificationUrl?: string;
}

export function getLoginUrl(provider: "google" | "facebook"): string {
  return `${API_URL}/auth/${provider}`;
}

async function emailAuth(
  path: "/auth/login" | "/auth/signup",
  body: { email: string; password: string; name?: string },
) {
  const response = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(body),
  });

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.error ?? "Authentication failed");
  }

  // Tokens are set as HttpOnly cookies by the API. Nothing is stored in
  // JavaScript-readable cookies or localStorage.
  return data as EmailAuthResponse;
}

export async function signInWithEmail(email: string, password: string) {
  await emailAuth("/auth/login", { email, password });
  trackEvent("login_completed");
  // Full reload is intentional so the server session and redirects refresh.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.href = "/dashboard";
}

export async function signUpWithEmail(name: string, email: string, password: string) {
  await emailAuth("/auth/signup", { name, email, password });
  trackEvent("signup_completed");
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.href = "/dashboard";
}

export function loginWithGoogle() {
  window.location.href = getLoginUrl("google");
}

export function loginWithFacebook() {
  window.location.href = getLoginUrl("facebook");
}

/**
 * Remove pages cached for offline reloads. Called on logout and account
 * deletion so a shared device does not keep a previous traveller's trip shell.
 */
export function clearOfflinePages() {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
    return;
  }
  const message = { type: "clear-navigation-cache" };
  navigator.serviceWorker.controller?.postMessage(message);
  navigator.serviceWorker.ready
    .then((registration) => registration.active?.postMessage(message))
    .catch(() => undefined);
}

/**
 * Remove every private trace this browser kept for offline use: cached pages,
 * saved trip packs, pending writes and downloaded map tiles. Called on logout
 * and account deletion so another person on the device cannot reopen them.
 */
export function clearPrivateOfflineData() {
  clearOfflinePages();
  clearOfflinePacks();
  clearOfflineQueue();

  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
    return;
  }
  const message = { type: "clear-map-cache" };
  navigator.serviceWorker.controller?.postMessage(message);
  navigator.serviceWorker.ready
    .then((registration) => registration.active?.postMessage(message))
    .catch(() => undefined);
}

export async function logout() {
  await Promise.allSettled([
    fetch(`${API_URL}/auth/logout`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: "{}",
    }),
    fetch("/api/auth/logout", { method: "POST" }),
  ]);
  clearPrivateOfflineData();
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.href = "/";
}

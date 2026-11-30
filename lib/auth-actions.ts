"use client";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

interface EmailAuthResponse {
  token: string;
  refreshToken: string;
  emailVerificationSent?: boolean;
  devVerificationUrl?: string;
}

export function getLoginUrl(provider: "google" | "github"): string {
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
  window.location.href = "/dashboard";
}

export async function signUpWithEmail(name: string, email: string, password: string) {
  await emailAuth("/auth/signup", { name, email, password });
  window.location.href = "/dashboard";
}

export function loginWithGoogle() {
  window.location.href = getLoginUrl("google");
}

export function loginWithGitHub() {
  window.location.href = getLoginUrl("github");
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
  clearOfflinePages();
  window.location.href = "/";
}

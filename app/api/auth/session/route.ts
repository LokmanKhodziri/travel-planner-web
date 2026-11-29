import { NextResponse } from "next/server";
import {
  ACCESS_COOKIE,
  ACCESS_MAX_AGE,
  REFRESH_COOKIE,
  REFRESH_MAX_AGE,
} from "@/lib/auth-tokens";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const SECURE = process.env.NODE_ENV === "production";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as
    | { token?: string; refreshToken?: string }
    | null;

  if (!body?.token) {
    return NextResponse.json({ error: "Missing token" }, { status: 400 });
  }

  // Only accept a token the API recognises. This route exists as a fallback
  // for OAuth callbacks that still deliver tokens in the URL hash.
  const verified = await fetch(`${API_URL}/api/auth/me`, {
    headers: { Authorization: `Bearer ${body.token}` },
    cache: "no-store",
  }).catch(() => null);

  if (!verified?.ok) {
    return NextResponse.json({ error: "Invalid token" }, { status: 401 });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(ACCESS_COOKIE, body.token, {
    httpOnly: true,
    sameSite: "lax",
    secure: SECURE,
    path: "/",
    maxAge: ACCESS_MAX_AGE,
  });
  if (body.refreshToken) {
    response.cookies.set(REFRESH_COOKIE, body.refreshToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: SECURE,
      path: "/",
      maxAge: REFRESH_MAX_AGE,
    });
  }
  return response;
}

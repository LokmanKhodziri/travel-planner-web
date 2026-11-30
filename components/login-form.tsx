"use client";

import {
  loginWithFacebook,
  loginWithGoogle,
  signInWithEmail,
  signUpWithEmail,
} from "@/lib/auth-actions";
import { Button } from "./ui/button";
import { api } from "@/lib/api";
import { useHydrated } from "@/lib/use-hydrated";
import { useEffect, useState } from "react";
import Link from "next/link";

const GoogleIcon = () => (
  <svg className="h-5 w-5" viewBox="0 0 24 24">
    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
  </svg>
);

const FacebookIcon = () => (
  <svg className='h-5 w-5' viewBox='0 0 24 24' aria-hidden='true'>
    <path
      fill='#1877F2'
      d='M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5 3.66 9.15 8.44 9.94v-7.03H7.9v-2.9h2.54V9.85c0-2.5 1.49-3.89 3.77-3.89 1.09 0 2.23.2 2.23.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56v1.88h2.78l-.44 2.9h-2.34V22c4.78-.79 8.45-4.94 8.45-9.94Z'
    />
  </svg>
);

export default function LoginForm({
  initialError,
}: {
  initialError?: string;
}) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [isPending, setIsPending] = useState(false);
  const hydrated = useHydrated();
  const [error, setError] = useState<string | null>(initialError ?? null);
  const [providers, setProviders] = useState<{
    google: boolean;
    facebook: boolean;
  } | null>(null);

  useEffect(() => {
    api
      .getOAuthProviders()
      .then(setProviders)
      .catch(() => setProviders({ google: false, facebook: false }));
  }, []);

  async function handleEmailAuth(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setIsPending(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    const name = formData.get("name")?.toString() ?? "";
    const email = formData.get("email")?.toString() ?? "";
    const password = formData.get("password")?.toString() ?? "";

    try {
      if (mode === "signup") {
        await signUpWithEmail(name, email, password);
      } else {
        await signInWithEmail(email, password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setIsPending(false);
    }
  }

  return (
    <div className="space-y-4">
      <form onSubmit={handleEmailAuth} method='post' className="space-y-3">
        {mode === "signup" && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
            <input
              type="text"
              name="name"
              placeholder="Your name"
              className="field"
            />
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
          <input
            type="email"
            name="email"
            required
            placeholder="you@example.com"
            className="field"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
          <input
            type="password"
            name="password"
            required
            minLength={8}
            placeholder="Minimum 8 characters"
            className="field"
          />
        </div>

        {mode === "signin" && (
          <div className="text-right">
            <Link
              href="/forgot-password"
              className="text-sm text-blue-600 hover:underline"
            >
              Forgot password?
            </Link>
          </div>
        )}

        {error && <p className="text-sm text-red-600">{error}</p>}

        <Button type="submit" disabled={isPending || !hydrated} className="w-full">
          {isPending ? "Please wait..." : mode === "signup" ? "Sign Up with Email" : "Sign In with Email"}
        </Button>
      </form>

      <button
        type="button"
        onClick={() => {
          setError(null);
          setMode(mode === "signin" ? "signup" : "signin");
        }}
        className="w-full text-sm text-blue-600 hover:underline"
      >
        {mode === "signin"
          ? "New here? Create an email account"
          : "Already have an account? Sign in"}
      </button>

      <div className="flex items-center gap-3">
        <div className="h-px flex-1 bg-gray-200" />
        <span className="text-xs text-gray-500">or</span>
        <div className="h-px flex-1 bg-gray-200" />
      </div>

      {providers === null ? (
        <div className="h-10 animate-pulse rounded-full bg-secondary" />
      ) : providers.google || providers.facebook ? (
        <>
          {providers.google && (
            <Button
              variant="outline"
              onClick={() => loginWithGoogle()}
              className="w-full flex items-center gap-2"
            >
              <GoogleIcon />
              Sign In with Google
            </Button>
          )}
          {providers.facebook && (
            <Button
              variant="outline"
              onClick={() => loginWithFacebook()}
              className="w-full flex items-center gap-2"
            >
              <FacebookIcon />
              Sign In with Facebook
            </Button>
          )}
        </>
      ) : (
        <p className="text-center text-xs text-muted-foreground">
          Social sign-in is not configured. Use email above.
        </p>
      )}
    </div>
  );
}

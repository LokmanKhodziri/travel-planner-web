"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

function readCallbackTokens(searchParams: URLSearchParams) {
  const hashParams = new URLSearchParams(
    typeof window !== "undefined" ? window.location.hash.replace(/^#/, "") : "",
  );
  return {
    token: hashParams.get("token") ?? searchParams.get("token"),
    refresh: hashParams.get("refresh") ?? searchParams.get("refresh"),
  };
}

export default function AuthCallbackPage() {
  const searchParams = useSearchParams();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const { token, refresh } = readCallbackTokens(searchParams);

    async function finish() {
      if (token) {
        // Legacy OAuth callbacks may still put tokens in the URL hash. Exchange
        // them for HttpOnly cookies, then remove them from the address bar.
        const response = await fetch("/api/auth/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token, refreshToken: refresh }),
        }).catch(() => null);

        if (!response?.ok) {
          setError("Could not finish signing in. Please try again.");
          return;
        }
      }

      window.location.replace("/dashboard");
    }

    void finish();
  }, [searchParams]);

  if (error) {
    return (
      <div className='flex min-h-[50vh] flex-col items-center justify-center gap-4'>
        <p className='text-red-600'>{error}</p>
        <a href='/login' className='text-blue-600 underline'>
          Back to login
        </a>
      </div>
    );
  }

  return (
    <div className='flex min-h-[50vh] flex-col items-center justify-center gap-3'>
      <div className='h-12 w-12 animate-spin rounded-full border-2 border-gray-200 border-b-gray-900' />
      <p className='text-sm text-gray-500'>Finishing sign-in…</p>
    </div>
  );
}

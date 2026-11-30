"use client";

import { useEffect } from "react";
import * as Sentry from "@sentry/nextjs";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { AlertTriangle, RefreshCw } from "lucide-react";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
    console.error(JSON.stringify({
      level: "error",
      scope: "web",
      message: error.message,
      digest: error.digest,
    }));
  }, [error]);

  return (
    <main className='relative overflow-hidden'>
      <div className='paper-grain pointer-events-none absolute inset-0' />
      <div className='page-shell relative flex min-h-[70vh] flex-col items-center justify-center py-16 text-center'>
        <span className='arch-sm flex h-16 w-14 items-center justify-center border border-border bg-secondary text-amber-700'>
          <AlertTriangle className='h-6 w-6' />
        </span>
        <p className='eyebrow mt-5 text-amber-700'>A detour</p>
        <h1 className='mt-2 font-display text-3xl font-semibold tracking-tight text-foreground sm:text-4xl'>
          Something went wrong
        </h1>
        <p className='mt-2 max-w-md text-sm leading-6 text-muted-foreground sm:text-base'>
          The page could not finish loading. Try again — if it keeps happening,
          include the reference below when reporting it.
        </p>
        {error.digest && (
          <p className='mt-3 rounded-full border border-border bg-card px-3 py-1 font-mono text-xs text-muted-foreground'>
            Reference: {error.digest}
          </p>
        )}
        <div className='mt-6 flex flex-col gap-2 sm:flex-row'>
          <Button type='button' onClick={reset} className='gap-2'>
            <RefreshCw className='h-4 w-4' />
            Try again
          </Button>
          <Button asChild variant='outline'>
            <Link href='/'>Go home</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}

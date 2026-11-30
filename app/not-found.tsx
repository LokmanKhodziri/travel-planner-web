import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Compass } from "lucide-react";

export default function NotFoundPage() {
  return (
    <main className='relative overflow-hidden'>
      <div className='paper-grain pointer-events-none absolute inset-0' />
      <div className='page-shell relative flex min-h-[70vh] flex-col items-center justify-center py-16 text-center'>
        <span className='arch-sm flex h-16 w-14 items-center justify-center border border-border bg-primary/10 text-primary'>
          <Compass className='h-6 w-6' />
        </span>
        <p className='eyebrow mt-5'>404 · Off the map</p>
        <h1 className='mt-2 font-display text-3xl font-semibold tracking-tight text-foreground sm:text-4xl'>
          This page is off the map
        </h1>
        <p className='mt-2 max-w-md text-sm leading-6 text-muted-foreground sm:text-base'>
          The page may have moved, or the link may be incomplete.
        </p>
        <div className='mt-6 flex flex-col gap-2 sm:flex-row'>
          <Button asChild>
            <Link href='/'>Go home</Link>
          </Button>
          <Button asChild variant='outline'>
            <Link href='/dashboard'>Open dashboard</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Compass } from "lucide-react";

export default function NotFoundPage() {
  return (
    <main className='page-shell flex min-h-[70vh] flex-col items-center justify-center py-16 text-center'>
      <span className='flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-700'>
        <Compass className='h-6 w-6' />
      </span>
      <p className='mt-5 text-xs font-semibold uppercase tracking-[0.16em] text-blue-700'>
        404
      </p>
      <h1 className='mt-1 text-2xl font-bold text-gray-900 sm:text-3xl'>
        This page is off the map
      </h1>
      <p className='mt-2 max-w-md text-sm leading-6 text-gray-600 sm:text-base'>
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
    </main>
  );
}

import { cn } from "@/lib/utils";

function Bar({ className }: { className?: string }) {
  return <div className={cn("rounded bg-gray-200/80", className)} />;
}

function HeaderSkeleton() {
  return (
    <div className='space-y-3'>
      <Bar className='h-3 w-24' />
      <Bar className='h-9 w-56 max-w-full' />
      <Bar className='h-4 w-80 max-w-full' />
    </div>
  );
}

export function ListPageSkeleton({ cards = 6 }: { cards?: number }) {
  return (
    <div
      className='page-shell animate-pulse space-y-8 py-10'
      role='status'
      aria-label='Loading page'
    >
      <span className='sr-only'>Loading…</span>
      <HeaderSkeleton />
      <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
        {Array.from({ length: cards }).map((_, index) => (
          <div
            key={index}
            className='overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm'
          >
            <Bar className='h-40 w-full rounded-none' />
            <div className='space-y-3 p-5'>
              <Bar className='h-5 w-2/3' />
              <Bar className='h-3 w-full' />
              <Bar className='h-3 w-4/5' />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div
      className='page-shell animate-pulse space-y-8 py-10'
      role='status'
      aria-label='Loading dashboard'
    >
      <span className='sr-only'>Loading…</span>
      <HeaderSkeleton />
      <div className='rounded-2xl border border-blue-100 bg-blue-50/40 p-6'>
        <div className='grid gap-6 lg:grid-cols-[1.2fr_1fr]'>
          <div className='space-y-4'>
            <Bar className='h-6 w-48' />
            <Bar className='h-9 w-3/4' />
            <Bar className='h-4 w-full' />
            <Bar className='h-4 w-5/6' />
            <div className='grid grid-cols-3 gap-3 pt-2'>
              {[1, 2, 3].map((item) => (
                <Bar key={item} className='h-24' />
              ))}
            </div>
          </div>
          <Bar className='h-56 w-full' />
        </div>
      </div>
      <div className='grid grid-cols-3 gap-4'>
        {[1, 2, 3].map((item) => (
          <Bar key={item} className='h-28' />
        ))}
      </div>
      <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
        {[1, 2, 3].map((item) => (
          <Bar key={item} className='h-64' />
        ))}
      </div>
    </div>
  );
}

export function TripPageSkeleton() {
  return (
    <div
      className='page-shell-wide animate-pulse space-y-6 py-6 sm:py-8'
      role='status'
      aria-label='Loading trip'
    >
      <span className='sr-only'>Loading…</span>
      <Bar className='h-56 w-full rounded-2xl sm:h-72' />
      <Bar className='h-32 w-full rounded-2xl' />
      <Bar className='h-12 w-full rounded-xl' />
      <div className='grid gap-4 lg:grid-cols-[1.4fr_1fr]'>
        <Bar className='h-96 w-full rounded-2xl' />
        <Bar className='h-96 w-full rounded-2xl' />
      </div>
    </div>
  );
}

export function GlobePageSkeleton() {
  return (
    <div
      className='page-shell animate-pulse space-y-8 py-10'
      role='status'
      aria-label='Loading globe'
    >
      <span className='sr-only'>Loading…</span>
      <HeaderSkeleton />
      <div className='grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]'>
        <div className='space-y-4'>
          <Bar className='h-9 w-full max-w-xl' />
          <Bar className='h-[380px] w-full rounded-2xl sm:h-[480px] lg:h-[640px]' />
        </div>
        <div className='space-y-4'>
          <Bar className='h-40 w-full rounded-2xl' />
          <Bar className='h-28 w-full rounded-2xl' />
          <Bar className='h-80 w-full rounded-2xl' />
        </div>
      </div>
    </div>
  );
}

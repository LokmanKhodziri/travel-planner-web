import Link from "next/link";
import { redirect } from "next/navigation";
import { Compass, UsersRound } from "lucide-react";
import SharedPlanCard from "@/components/shared-plan-card";
import { fetchApiServer, getSession } from "@/lib/auth";
import type { ApiFeedTrip } from "@/types/api";

export const metadata = {
  title: "Following feed | Musafir-Go",
  description: "Plans shared by travelers you follow.",
};

export default async function FeedPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  let trips: ApiFeedTrip[] = [];
  try {
    trips = await fetchApiServer<ApiFeedTrip[]>("/api/feed/following");
  } catch {
    trips = [];
  }

  return (
    <main className='page-shell min-w-0 space-y-6 py-8 sm:py-10'>
      <section className='relative overflow-hidden rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-7'>
        <div className='pointer-events-none absolute -right-20 -top-24 h-56 w-56 rounded-full bg-primary/10 blur-3xl' />
        <div className='relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between'>
          <div>
            <p className='inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-primary'>
              <Compass className='h-3.5 w-3.5' />
              Travel circle
            </p>
            <h1 className='mt-1.5 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl'>
              Following feed
            </h1>
            <p className='mt-2 max-w-2xl text-sm leading-6 text-muted-foreground'>
              Read-only plans shared by travelers you follow. Owners choose
              which trips appear here, and expenses and budgets stay private.
            </p>
          </div>
          <Link
            href='/people'
            className='inline-flex shrink-0 items-center gap-2 rounded-full border border-border bg-background px-4 py-2 text-sm font-semibold text-foreground transition hover:bg-secondary'
          >
            <UsersRound className='h-4 w-4' />
            Find travelers
          </Link>
        </div>
      </section>

      {trips.length === 0 ? (
        <div className='rounded-2xl border border-dashed border-border bg-card/60 p-5'>
          <p className='text-sm font-semibold text-foreground'>
            No shared plans yet
          </p>
          <p className='mt-1 text-sm leading-6 text-muted-foreground'>
            Follow travelers to see the plans they choose to share. Following
            never gives edit access, and private trips stay private.
          </p>
          <Link
            href='/people'
            className='mt-3 inline-flex text-xs font-semibold text-primary hover:underline'
          >
            Find travelers →
          </Link>
        </div>
      ) : (
        <section className='space-y-3'>
          <p className='text-xs text-muted-foreground'>
            {trips.length} shared plan{trips.length === 1 ? "" : "s"} · newest
            first
          </p>
          <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-3'>
            {trips.map((trip) => (
              <SharedPlanCard
                key={trip.id}
                href={`/u/${trip.user.username}/trips/${trip.id}`}
                plan={trip}
                owner={trip.user}
              />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}

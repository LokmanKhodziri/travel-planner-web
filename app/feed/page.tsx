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

type FeedScope = "all" | "friends";
type FeedWhen = "all" | "upcoming" | "past";

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function FilterPill({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`inline-flex items-center rounded-full px-3 py-1.5 text-xs font-semibold transition ${
        active
          ? "bg-primary text-primary-foreground"
          : "border border-border bg-background text-muted-foreground hover:bg-secondary hover:text-foreground"
      }`}
    >
      {children}
    </Link>
  );
}

function emptyCopy(scope: FeedScope, when: FeedWhen) {
  if (when === "upcoming") {
    return {
      title: "No upcoming shared plans",
      body: "Check the past plans tab or follow more travelers to see what they are planning next.",
    };
  }
  if (when === "past") {
    return {
      title: "No past shared plans",
      body: "Shared plans appear here after their end date. Try the upcoming tab.",
    };
  }
  if (scope === "friends") {
    return {
      title: "No friends' plans yet",
      body: "Friends are travelers you follow who follow you back. Share your profile and plan together.",
    };
  }
  return {
    title: "No shared plans yet",
    body: "Follow travelers to see the plans they choose to share. Following never gives edit access, and private trips stay private.",
  };
}

export default async function FeedPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");

  const params = await searchParams;
  const scope: FeedScope =
    first(params.scope) === "friends" ? "friends" : "all";
  const whenValue = first(params.when);
  const when: FeedWhen =
    whenValue === "upcoming"
      ? "upcoming"
      : whenValue === "past"
        ? "past"
        : "all";

  const query = new URLSearchParams();
  if (scope === "friends") query.set("scope", "friends");
  if (when !== "all") query.set("when", when);
  const queryString = query.toString();

  let trips: ApiFeedTrip[] = [];
  try {
    trips = await fetchApiServer<ApiFeedTrip[]>(
      `/api/feed/following${queryString ? `?${queryString}` : ""}`,
    );
  } catch {
    trips = [];
  }

  function href(nextScope: FeedScope, nextWhen: FeedWhen) {
    const next = new URLSearchParams();
    if (nextScope === "friends") next.set("scope", "friends");
    if (nextWhen !== "all") next.set("when", nextWhen);
    const value = next.toString();
    return `/feed${value ? `?${value}` : ""}`;
  }

  const empty = emptyCopy(scope, when);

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

      <div className='flex flex-wrap items-center gap-2'>
        <span className='mr-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground'>
          Show
        </span>
        <FilterPill href={href("all", when)} active={scope === "all"}>
          All plans
        </FilterPill>
        <FilterPill href={href("friends", when)} active={scope === "friends"}>
          Friends only
        </FilterPill>
        <span className='mx-1 hidden h-4 w-px bg-border sm:block' />
        <span className='mr-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground'>
          When
        </span>
        <FilterPill href={href(scope, "all")} active={when === "all"}>
          Any time
        </FilterPill>
        <FilterPill href={href(scope, "upcoming")} active={when === "upcoming"}>
          Upcoming
        </FilterPill>
        <FilterPill href={href(scope, "past")} active={when === "past"}>
          Past
        </FilterPill>
      </div>

      {trips.length === 0 ? (
        <div className='rounded-2xl border border-dashed border-border bg-card/60 p-5'>
          <p className='text-sm font-semibold text-foreground'>{empty.title}</p>
          <p className='mt-1 text-sm leading-6 text-muted-foreground'>
            {empty.body}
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
            {trips.length} shared plan{trips.length === 1 ? "" : "s"}
            {scope === "friends" ? " from friends" : ""}
            {when === "upcoming" ? " · upcoming" : ""}
            {when === "past" ? " · past" : ""} · newest first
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

import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  MapPin,
  PencilLine,
  ShieldCheck,
  UserPlus,
  UsersRound,
} from "lucide-react";
import CopyProfileLink from "@/components/copy-profile-link";
import FollowButton from "@/components/follow-button";
import ProfileSafetyActions from "@/components/profile-safety-actions";
import { fetchApiServer, getSession } from "@/lib/auth";
import { formatDateOnly } from "@/lib/trip-dates";
import { formatDate } from "@/lib/utils";
import type { ApiFollowerTripsResponse, ApiUserProfile } from "@/types/api";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

async function fetchPublicProfile(username: string) {
  try {
    const response = await fetch(
      `${API_URL}/api/users/${encodeURIComponent(username)}`,
      { cache: "no-store" },
    );
    if (!response.ok) return null;
    return (await response.json()) as ApiUserProfile;
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const profile = await fetchPublicProfile(username);
  if (!profile) {
    return { title: "Traveler not found | Musafir-Go" };
  }

  const name = profile.name ?? `@${profile.username}`;
  const title = `${name} (@${profile.username}) | Musafir-Go`;
  const description = `Follow ${name} on Musafir-Go — prayer-aware itineraries, Halal discoveries and travel plans.`;

  return {
    title,
    description,
    alternates: { canonical: `/u/${profile.username}` },
    openGraph: {
      type: "profile",
      title,
      description,
      url: `/u/${profile.username}`,
      images: [
        {
          url: "/og.png",
          width: 1024,
          height: 500,
          alt: "Musafir-Go — prayer-aware travel planning",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/og.png"],
    },
  };
}

export default async function PublicProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const [viewer, profile] = await Promise.all([
    getSession(),
    (async () => {
      try {
        return await fetchApiServer<ApiUserProfile>(
          `/api/users/${encodeURIComponent(username)}`,
        );
      } catch {
        return null;
      }
    })(),
  ]);

  if (!profile) notFound();

  let followerTrips: ApiFollowerTripsResponse | null = null;
  if (viewer) {
    try {
      followerTrips = await fetchApiServer<ApiFollowerTripsResponse>(
        `/api/users/${encodeURIComponent(profile.username)}/trips`,
      );
    } catch {
      followerTrips = null;
    }
  }

  const displayName = profile.name ?? `@${profile.username}`;

  return (
    <main className='page-shell min-w-0 space-y-6 py-8 sm:py-10'>
      <Link
        href={viewer ? "/people" : "/"}
        className='inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition hover:text-foreground'
      >
        <ArrowLeft className='h-4 w-4' />
        {viewer ? "Back to travelers" : "Back to Musafir-Go"}
      </Link>

      <section className='relative overflow-hidden rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-7 lg:p-8'>
        <div className='pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-primary/10 blur-3xl' />
        <div className='pointer-events-none absolute -bottom-24 -left-16 h-56 w-56 rounded-full bg-amber-400/10 blur-3xl' />

        <div className='relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between'>
          <div className='flex flex-col items-center gap-5 text-center sm:flex-row sm:items-start sm:text-left'>
            {profile.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={profile.image}
                alt={displayName}
                className='h-24 w-24 shrink-0 rounded-full object-cover shadow-lg ring-4 ring-background sm:h-28 sm:w-28'
              />
            ) : (
              <span className='flex h-24 w-24 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-emerald-500 text-3xl font-bold text-white shadow-lg ring-4 ring-background sm:h-28 sm:w-28'>
                {displayName.replace(/^@/, "").slice(0, 2).toUpperCase()}
              </span>
            )}

            <div className='min-w-0'>
              <div className='flex flex-wrap items-center justify-center gap-2 sm:justify-start'>
                <h1 className='break-words font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl'>
                  {displayName}
                </h1>
                {profile.isMutual && (
                  <span className='inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700'>
                    <UsersRound className='h-3.5 w-3.5' />
                    Friends
                  </span>
                )}
              </div>
              <p className='mt-1 text-sm font-medium text-primary'>
                @{profile.username}
              </p>

              <div className='mt-3 flex flex-wrap justify-center gap-2 text-xs text-muted-foreground sm:justify-start'>
                {profile.homeCity && (
                  <span className='inline-flex items-center gap-1.5 rounded-full bg-secondary px-2.5 py-1'>
                    <MapPin className='h-3.5 w-3.5' />
                    {profile.homeCity}
                  </span>
                )}
                <span className='inline-flex items-center gap-1.5 rounded-full bg-secondary px-2.5 py-1'>
                  <CalendarDays className='h-3.5 w-3.5' />
                  Joined {formatDate(new Date(profile.createAt))}
                </span>
              </div>

              <div className='mt-4 flex items-center justify-center gap-5 text-sm sm:justify-start'>
                <Link
                  href={`/u/${profile.username}/followers`}
                  className='transition hover:text-primary'
                >
                  <span className='font-semibold text-foreground'>
                    {profile.counts.followers}
                  </span>{" "}
                  <span className='text-muted-foreground'>followers</span>
                </Link>
                <Link
                  href={`/u/${profile.username}/following`}
                  className='transition hover:text-primary'
                >
                  <span className='font-semibold text-foreground'>
                    {profile.counts.following}
                  </span>{" "}
                  <span className='text-muted-foreground'>following</span>
                </Link>
              </div>
            </div>
          </div>

          <div className='flex flex-col items-stretch gap-2 sm:items-end'>
            {profile.isSelf ? (
              <Link
                href='/profile'
                className='inline-flex items-center justify-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90'
              >
                <PencilLine className='h-4 w-4' />
                Edit my profile
              </Link>
            ) : viewer ? (
              <FollowButton
                username={profile.username}
                initialFollowing={profile.isFollowing}
              />
            ) : (
              <Link
                href='/login'
                className='inline-flex items-center justify-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90'
              >
                <UserPlus className='h-4 w-4' />
                Sign in to follow
              </Link>
            )}
            <CopyProfileLink username={profile.username} />
            {viewer && !profile.isSelf && (
              <ProfileSafetyActions
                username={profile.username}
                name={displayName}
              />
            )}
          </div>
        </div>

        {profile.isSelf && (
          <p className='relative mt-5 rounded-xl border border-border bg-secondary/60 px-3 py-2 text-xs leading-5 text-muted-foreground'>
            This is your public profile. It shows your name, username, photo and
            home city. Your email address and trips stay private.
          </p>
        )}
        {!profile.isSelf && profile.followsYou && !profile.isFollowing && (
          <p className='relative mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800'>
            @{profile.username} follows you. Follow back to become friends.
          </p>
        )}
      </section>

      <section className='grid gap-4 md:grid-cols-2'>
        <div className='editorial-card p-5'>
          <div className='flex items-start gap-3'>
            <span className='flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary'>
              <UsersRound className='h-5 w-5' />
            </span>
            <div>
              <h2 className='font-display text-lg font-semibold text-foreground'>
                Travel circle
              </h2>
              <p className='mt-1 text-sm leading-6 text-muted-foreground'>
                {profile.counts.followers} followers ·{" "}
                {profile.counts.following} following. Mutual follows are shown
                as friends in your traveler list.
              </p>
              <div className='mt-3 flex flex-wrap gap-2'>
                <Link
                  href={`/u/${profile.username}/followers`}
                  className='rounded-full border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground transition hover:bg-secondary'
                >
                  Followers
                </Link>
                <Link
                  href={`/u/${profile.username}/following`}
                  className='rounded-full border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground transition hover:bg-secondary'
                >
                  Following
                </Link>
              </div>
            </div>
          </div>
        </div>

        <div className='editorial-card p-5'>
          <div className='flex items-start gap-3'>
            <span className='flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700'>
              <ShieldCheck className='h-5 w-5' />
            </span>
            <div>
              <h2 className='font-display text-lg font-semibold text-foreground'>
                Following is not access
              </h2>
              <p className='mt-1 text-sm leading-6 text-muted-foreground'>
                A follow never shares a trip. Owners still invite viewers and
                editors from inside each itinerary, so private plans stay
                private.
              </p>
              {viewer && !profile.isSelf && (
                <Link
                  href='/people'
                  className='mt-3 inline-flex text-xs font-semibold text-primary hover:underline'
                >
                  Find more travelers →
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      {viewer && followerTrips && (
        <section className='space-y-3'>
          <div className='flex flex-wrap items-end justify-between gap-2'>
            <div>
              <h2 className='font-display text-xl font-semibold text-foreground'>
                Plans shared with followers
              </h2>
              <p className='mt-1 text-sm text-muted-foreground'>
                Read-only itineraries this traveler chose to share with people
                who follow them.
              </p>
            </div>
            {profile.isSelf && (
              <Link
                href='/trips'
                className='text-xs font-semibold text-primary hover:underline'
              >
                Choose what to share →
              </Link>
            )}
          </div>

          {!followerTrips.canView ? (
            <div className='rounded-2xl border border-dashed border-border bg-card/60 p-5'>
              <p className='text-sm font-semibold text-foreground'>
                Follow @{profile.username} to see shared plans
              </p>
              <p className='mt-1 text-sm leading-6 text-muted-foreground'>
                Following is free and does not give edit access. This traveler
                can still keep any trip private.
              </p>
            </div>
          ) : followerTrips.trips.length === 0 ? (
            <div className='rounded-2xl border border-dashed border-border bg-card/60 p-5'>
              <p className='text-sm font-semibold text-foreground'>
                {profile.isSelf
                  ? "You have not shared any plans with followers yet"
                  : "No plans shared with followers yet"}
              </p>
              <p className='mt-1 text-sm leading-6 text-muted-foreground'>
                {profile.isSelf
                  ? "Open a trip, choose Share, and turn on “Share with followers”."
                  : "Check back later, or follow this traveler to be ready when a plan is shared."}
              </p>
            </div>
          ) : (
            <div className='grid gap-4 sm:grid-cols-2'>
              {followerTrips.trips.map((trip) => (
                <Link
                  key={trip.id}
                  href={`/u/${profile.username}/trips/${trip.id}`}
                  className='group overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition hover:border-primary/40 hover:shadow-md'
                >
                  {trip.imageUrl ? (
                    <div
                      className='h-32 w-full bg-cover bg-center'
                      style={{ backgroundImage: `url("${trip.imageUrl}")` }}
                      role='presentation'
                    />
                  ) : (
                    <div className='h-20 w-full bg-gradient-to-br from-primary/20 to-saffron/20' />
                  )}
                  <div className='p-4'>
                    <h3 className='font-display text-lg font-semibold text-foreground group-hover:text-primary'>
                      {trip.title}
                    </h3>
                    <p className='mt-1 text-xs text-muted-foreground'>
                      {trip.isDraft
                        ? "Draft plan · dates not set"
                        : `${formatDateOnly(trip.startDate)} – ${formatDateOnly(
                            trip.endDate,
                          )}`}
                    </p>
                    <p className='mt-2 text-xs text-muted-foreground'>
                      {trip._count.locations} places ·{" "}
                      {trip._count.activities} activities
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      )}
    </main>
  );
}

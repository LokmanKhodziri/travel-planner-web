import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import TravelerCard from "@/components/traveler-card";
import { fetchApiServer, getSession } from "@/lib/auth";
import type { ApiPublicUser } from "@/types/api";

export const metadata = {
  title: "Following | Musafir-Go",
};

export default async function FollowingPage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const viewer = await getSession();

  let people: ApiPublicUser[] | null = null;
  try {
    people = await fetchApiServer<ApiPublicUser[]>(
      `/api/users/${encodeURIComponent(username)}/following`,
    );
  } catch {
    people = null;
  }

  if (!people) notFound();

  return (
    <main className='page-shell min-w-0 space-y-6 py-8 sm:py-10'>
      <Link
        href={`/u/${username}`}
        className='inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition hover:text-foreground'
      >
        <ArrowLeft className='h-4 w-4' />
        Back to @{username}
      </Link>

      <header className='rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-7'>
        <p className='text-[11px] font-semibold uppercase tracking-[0.18em] text-primary'>
          Travel circle
        </p>
        <h1 className='mt-1.5 font-display text-3xl font-bold tracking-tight text-foreground'>
          @{username} · following
        </h1>
        <p className='mt-2 text-sm leading-6 text-muted-foreground'>
          Travelers this person follows.
        </p>
        <nav className='mt-4 flex gap-2' aria-label='Travel circle views'>
          <Link
            href={`/u/${username}/followers`}
            className='rounded-full px-3.5 py-2 text-sm font-medium text-muted-foreground transition hover:bg-secondary hover:text-foreground'
          >
            Followers
          </Link>
          <span className='rounded-full bg-primary px-3.5 py-2 text-sm font-medium text-primary-foreground'>
            Following
          </span>
        </nav>
      </header>

      {people.length === 0 ? (
        <p className='rounded-2xl border border-dashed border-border bg-card/60 p-5 text-sm text-muted-foreground'>
          Not following anyone yet.
        </p>
      ) : (
        <div className='grid gap-3'>
          {people.map((person) => (
            <TravelerCard
              key={person.id}
              user={person}
              viewerUsername={viewer?.username ?? null}
            />
          ))}
        </div>
      )}
    </main>
  );
}

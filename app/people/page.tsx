import { redirect } from "next/navigation";
import { Compass, Share2 } from "lucide-react";
import Link from "next/link";
import PeopleDirectory from "@/components/people-directory";
import { fetchApiServer, getSession } from "@/lib/auth";
import type { ApiUser } from "@/types/api";

export const metadata = {
  title: "Travelers | Musafir-Go",
  description:
    "Find travelers by username, follow their journeys and plan together.",
};

export default async function PeoplePage() {
  const session = await getSession();
  if (!session) redirect("/login");

  let user: ApiUser = session;
  try {
    user = await fetchApiServer<ApiUser>("/api/auth/me");
  } catch {
    user = session;
  }

  return (
    <main className='page-shell min-w-0 space-y-6 py-8 sm:py-10'>
      <section className='relative overflow-hidden rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-7'>
        <div className='pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-primary/10 blur-3xl' />
        <div className='relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between'>
          <div>
            <p className='inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-primary'>
              <Compass className='h-3.5 w-3.5' />
              Travel circle
            </p>
            <h1 className='mt-1.5 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl'>
              Travelers
            </h1>
            <p className='mt-2 max-w-2xl text-sm leading-6 text-muted-foreground'>
              Follow travelers you meet on the road. When you follow each
              other, they show up as friends. Follows never grant access to
              your trips — trip members are still invited separately.
            </p>
            {user.discoverable === false && (
              <p className='mt-3 inline-flex flex-wrap items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-900'>
                You are hidden from traveler search.
                <Link href='/profile' className='underline'>
                  Turn discovery on
                </Link>
              </p>
            )}
          </div>
          {user.username && (
            <Link
              href={`/u/${user.username}`}
              className='inline-flex shrink-0 items-center gap-2 rounded-full border border-border bg-background px-4 py-2 text-sm font-semibold text-foreground transition hover:bg-secondary'
            >
              <Share2 className='h-4 w-4' />
              My public profile
            </Link>
          )}
        </div>
      </section>

      <PeopleDirectory viewerUsername={user.username ?? null} />
    </main>
  );
}

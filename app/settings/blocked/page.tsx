import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ShieldOff } from "lucide-react";
import BlockedTravelersList from "@/components/blocked-travelers-list";
import { getSession } from "@/lib/auth";

export const metadata = {
  title: "Blocked travelers | Musafir-Go",
};

export default async function BlockedTravelersPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  return (
    <main className='page-shell min-w-0 space-y-6 py-8 sm:py-10'>
      <Link
        href='/profile'
        className='inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition hover:text-foreground'
      >
        <ArrowLeft className='h-4 w-4' />
        Back to profile
      </Link>

      <section className='relative overflow-hidden rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-7'>
        <div className='pointer-events-none absolute -right-20 -top-24 h-56 w-56 rounded-full bg-primary/10 blur-3xl' />
        <div className='relative'>
          <p className='inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-primary'>
            <ShieldOff className='h-3.5 w-3.5' />
            Safety
          </p>
          <h1 className='mt-1.5 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl'>
            Blocked travelers
          </h1>
          <p className='mt-2 max-w-2xl text-sm leading-6 text-muted-foreground'>
            Blocking hides both profiles from search, follows and
            notifications. Existing trips are not changed. Unblocking lets you
            find and follow each other again.
          </p>
        </div>
      </section>

      <BlockedTravelersList />
    </main>
  );
}

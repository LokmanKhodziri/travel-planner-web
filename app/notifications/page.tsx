import Link from "next/link";
import { redirect } from "next/navigation";
import { Bell, Settings2 } from "lucide-react";
import NotificationsList from "@/components/notifications-list";
import { getSession } from "@/lib/auth";

export const metadata = {
  title: "Notifications | Musafir-Go",
  description: "New followers and travel circle activity.",
};

export default async function NotificationsPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  return (
    <main className='page-shell min-w-0 space-y-6 py-8 sm:py-10'>
      <section className='relative overflow-hidden rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-7'>
        <div className='pointer-events-none absolute -right-20 -top-24 h-56 w-56 rounded-full bg-primary/10 blur-3xl' />
        <div className='relative'>
          <p className='inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-primary'>
            <Bell className='h-3.5 w-3.5' />
            Travel circle
          </p>
          <h1 className='mt-1.5 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl'>
            Notifications
          </h1>
          <p className='mt-2 max-w-2xl text-sm leading-6 text-muted-foreground'>
            New followers, trip invites, comments and plans shared by travelers
            you follow, with a quick way to follow back or open the trip.
            Notifications never expose your email or private trip details.
          </p>
          <Link
            href='/profile#notifications'
            className='mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline'
          >
            <Settings2 className='h-3.5 w-3.5' />
            Notification settings
          </Link>
        </div>
      </section>

      <NotificationsList />
    </main>
  );
}

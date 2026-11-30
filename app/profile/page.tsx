import ChangePasswordForm from "@/components/change-password-form";
import CopyProfileLink from "@/components/copy-profile-link";
import DeleteAccountCard from "@/components/delete-account-card";
import ExportDataCard from "@/components/export-data-card";
import ProfileAvatar from "@/components/profile-avatar";
import ProfileForm from "@/components/profile-form";
import FeedbackButton from "@/components/feedback-button";
import { Button } from "@/components/ui/button";
import { fetchApiServer, getSession } from "@/lib/auth";
import { formatTimezoneLabel } from "@/lib/timezones";
import { formatDate } from "@/lib/utils";
import type { ApiUser } from "@/types/api";
import {
  BadgeCheck,
  CalendarDays,
  ChevronRight,
  Clock3,
  Download,
  Globe2,
  LayoutDashboard,
  ListChecks,
  LockKeyhole,
  MapPin,
  Plane,
  Shield,
  ShieldAlert,
  MessageSquarePlus,
  Sparkles,
  UserRound,
  UsersRound,
} from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

function SectionHeading({
  icon: Icon,
  title,
  description,
}: {
  icon: typeof UserRound;
  title: string;
  description: string;
}) {
  return (
    <div className='flex items-start gap-3 border-b border-border p-4 sm:p-5'>
      <span className='flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary'>
        <Icon className='h-4 w-4' />
      </span>
      <div className='min-w-0'>
        <h2 className='font-display text-lg font-semibold text-foreground'>{title}</h2>
        <p className='mt-0.5 text-xs leading-5 text-muted-foreground'>{description}</p>
      </div>
    </div>
  );
}

export default async function ProfilePage() {
  const session = await getSession();
  if (!session) redirect("/login");

  let user: ApiUser = session;

  try {
    user = await fetchApiServer<ApiUser>("/api/auth/me");
  } catch {
    user = session;
  }

  const stats = user.stats ?? {
    trips: 0,
    activities: 0,
    locations: 0,
    upcomingTrips: 0,
  };
  const displayName = user.name ?? "Musafir-Go traveler";
  const emailVerified =
    Boolean(user.emailVerified) || user.hasPassword === false;

  const statCards = [
    {
      label: "Trips",
      value: stats.trips,
      hint: `${stats.upcomingTrips} upcoming`,
      icon: CalendarDays,
      tone: "bg-blue-50 text-blue-700",
    },
    {
      label: "Upcoming",
      value: stats.upcomingTrips,
      hint: "On the horizon",
      icon: Plane,
      tone: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Activities",
      value: stats.activities,
      hint: "Planned stops",
      icon: ListChecks,
      tone: "bg-amber-50 text-amber-700",
    },
    {
      label: "Places",
      value: stats.locations,
      hint: "Saved locations",
      icon: MapPin,
      tone: "bg-violet-50 text-violet-700",
    },
  ];

  const shortcuts = [
    {
      href: "/dashboard",
      label: "Today’s dashboard",
      description: "Current trip, next plans and quick actions",
      icon: LayoutDashboard,
    },
    {
      href: "/trips",
      label: "My trips",
      description: "Browse and manage every itinerary",
      icon: CalendarDays,
    },
    {
      href: "/globe",
      label: "Travel globe",
      description: "Replay journeys on a 3D map",
      icon: Globe2,
    },
    {
      href: "/people",
      label: "Travelers",
      description: "Find and follow other travelers",
      icon: UsersRound,
    },
    {
      href: "/offline.html",
      label: "Saved plans",
      description: "Open the offline plan viewer",
      icon: Download,
    },
  ];

  return (
    <main className='page-shell min-w-0 space-y-6 py-8 sm:space-y-8 sm:py-10'>
      <section className='profile-hero relative overflow-hidden rounded-3xl border border-blue-100 p-5 shadow-sm sm:p-7 lg:p-8'>
        <div className='pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-blue-400/10 blur-3xl' />
        <div className='pointer-events-none absolute -bottom-24 -left-16 h-56 w-56 rounded-full bg-emerald-400/10 blur-3xl' />

        <div className='relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between'>
          <div className='flex flex-col items-center gap-5 text-center sm:flex-row sm:items-start sm:text-left'>
            <ProfileAvatar
              name={user.name}
              email={user.email}
              image={user.image}
            />

            <div className='min-w-0'>
              <p className='inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-blue-700'>
                <Sparkles className='h-3.5 w-3.5' />
                Your account
              </p>
              <h1 className='mt-1.5 break-words text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl'>
                {displayName}
              </h1>
              {user.username && (
                <p className='mt-1 text-sm font-semibold text-blue-700'>
                  @{user.username}
                </p>
              )}
              <p className='mt-1 break-all text-sm text-gray-600'>
                {user.email}
              </p>

              <div className='mt-3 flex flex-wrap justify-center gap-2 sm:justify-start'>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
                    user.role === "ADMIN"
                      ? "bg-amber-100 text-amber-800"
                      : "bg-gray-100 text-gray-700"
                  }`}
                >
                  <Shield className='h-3.5 w-3.5' />
                  {user.role === "ADMIN" ? "Admin" : "Traveler"}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
                    emailVerified
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {emailVerified ? (
                    <BadgeCheck className='h-3.5 w-3.5' />
                  ) : (
                    <ShieldAlert className='h-3.5 w-3.5' />
                  )}
                  {emailVerified ? "Email verified" : "Email not verified"}
                </span>
                {user.homeCity && (
                  <span className='inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-700'>
                    <MapPin className='h-3.5 w-3.5' />
                    {user.homeCity}
                  </span>
                )}
                {user.timezone && (
                  <span className='inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-700'>
                    <Clock3 className='h-3.5 w-3.5' />
                    {formatTimezoneLabel(user.timezone)}
                  </span>
                )}
              </div>

              {user.createAt && (
                <p className='mt-3 text-xs text-gray-500'>
                  Member since {formatDate(new Date(user.createAt))}
                </p>
              )}
            </div>
          </div>

          <div className='flex flex-col gap-2 sm:flex-row lg:flex-col xl:flex-row'>
            <Button asChild className='gap-2'>
              <Link href='/trips'>
                <CalendarDays className='h-4 w-4' />
                My trips
              </Link>
            </Button>
            <Button asChild variant='outline' className='gap-2 bg-white/80'>
              <Link href='/globe'>
                <Globe2 className='h-4 w-4' />
                Open globe
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <section className='grid grid-cols-2 gap-3 sm:grid-cols-4'>
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className='rounded-2xl border border-gray-200 bg-white p-4 shadow-sm'
            >
              <div className='flex items-center justify-between gap-2'>
                <p className='text-[11px] font-semibold uppercase tracking-wide text-gray-500'>
                  {stat.label}
                </p>
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-lg ${stat.tone}`}
                >
                  <Icon className='h-4 w-4' />
                </span>
              </div>
              <p className='mt-2 text-2xl font-bold text-gray-900'>
                {stat.value}
              </p>
              <p className='mt-0.5 text-xs text-gray-500'>{stat.hint}</p>
            </div>
          );
        })}
      </section>

      <div className='grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px] xl:items-start'>
        <div className='space-y-6'>
          <section className='overflow-hidden editorial-card overflow-hidden'>
            <SectionHeading
              icon={UserRound}
              title='Account details'
              description='Your name, home base, timezone and prayer calculation.'
            />
            <div className='p-4 sm:p-6'>
              <ProfileForm user={user} />
            </div>
          </section>

          <section className='overflow-hidden editorial-card overflow-hidden'>
            <SectionHeading
              icon={LockKeyhole}
              title='Security'
              description='Change your password and sign out other devices.'
            />
            <div className='p-4 sm:p-6'>
              {user.hasPassword ? (
                <ChangePasswordForm />
              ) : (
                <div className='rounded-xl border border-gray-200 bg-gray-50 p-4'>
                  <p className='text-sm font-medium text-gray-900'>
                    Social sign-in
                  </p>
                  <p className='mt-1 text-sm leading-6 text-gray-600'>
                    This account uses Google or Facebook sign-in, so there is no
                    password to change here.
                  </p>
                </div>
              )}
            </div>
          </section>
        </div>

        <aside className='space-y-6'>
          {user.username && (
            <section className='overflow-hidden editorial-card'>
              <SectionHeading
                icon={UsersRound}
                title='Public profile'
                description='How other travelers find and follow you.'
              />
              <div className='space-y-3 p-4 sm:p-5'>
                <Link
                  href={`/u/${user.username}`}
                  className='flex items-center gap-3 rounded-xl border border-border bg-background px-3 py-2.5 transition hover:bg-secondary'
                >
                  <span className='flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary'>
                    <UsersRound className='h-4 w-4' />
                  </span>
                  <span className='min-w-0 flex-1'>
                    <span className='block text-sm font-semibold text-foreground'>
                      @{user.username}
                    </span>
                    <span className='block text-xs text-muted-foreground'>
                      View your public profile
                    </span>
                  </span>
                  <ChevronRight className='h-4 w-4 text-muted-foreground' />
                </Link>
                <CopyProfileLink
                  username={user.username}
                  className='w-full justify-center'
                />
                <Link
                  href='/settings/blocked'
                  className='inline-flex text-xs font-semibold text-primary hover:underline'
                >
                  Manage blocked travelers →
                </Link>
                <p className='text-xs leading-5 text-muted-foreground'>
                  {user.discoverable === false
                    ? "You are hidden from traveler search. Your profile link still works, and you can turn discovery back on in Edit profile."
                    : "You are listed in the Travelers directory. Turn discovery off in Edit profile to stay out of search."}
                </p>
                <p className='text-xs leading-5 text-muted-foreground'>
                  Your email and trips stay private. Following never grants
                  access to a trip.
                </p>
              </div>
            </section>
          )}

          <section className='overflow-hidden editorial-card overflow-hidden'>
            <SectionHeading
              icon={Globe2}
              title='Explore'
              description='Jump back into planning.'
            />
            <div className='divide-y divide-border'>
              {shortcuts.map((shortcut) => {
                const Icon = shortcut.icon;
                return (
                  <Link
                    key={shortcut.href}
                    href={shortcut.href}
                    className='group flex items-center gap-3 px-4 py-3.5 transition hover:bg-secondary sm:px-5'
                  >
                    <span className='flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary'>
                      <Icon className='h-4 w-4' />
                    </span>
                    <span className='min-w-0 flex-1'>
                      <span className='block text-sm font-medium text-foreground'>
                        {shortcut.label}
                      </span>
                      <span className='mt-0.5 block text-xs leading-5 text-muted-foreground'>
                        {shortcut.description}
                      </span>
                    </span>
                    <ChevronRight className='h-4 w-4 shrink-0 text-muted-foreground transition group-hover:text-foreground' />
                  </Link>
                );
              })}
            </div>
          </section>

          <section className='editorial-card p-5'>
            <div className='flex items-start gap-3'>
              <span className='flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-saffron-soft text-amber-800'>
                <MessageSquarePlus className='h-5 w-5' />
              </span>
              <div>
                <p className='font-display text-lg font-semibold text-foreground'>
                  Beta feedback
                </p>
                <p className='mt-1 text-sm leading-6 text-muted-foreground'>
                  Tell us what felt confusing, slow or missing. Your note goes
                  straight to the maintainer with the page you were on.
                </p>
                <FeedbackButton className='mt-3' />
              </div>
            </div>
          </section>

          <ExportDataCard />

          <DeleteAccountCard
            email={user.email}
            hasPassword={Boolean(user.hasPassword)}
          />
        </aside>
      </div>
    </main>
  );
}

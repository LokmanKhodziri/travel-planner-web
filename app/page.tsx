import Link from "next/link";
import Image from "next/image";
import { getSession } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import {
  ArrowRight,
  CalendarDays,
  Check,
  Clock,
  Compass,
  Globe2,
  MapPin,
  Moon,
  Route,
  ShieldCheck,
  Smartphone,
  Sparkles,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";

const features = [
  {
    icon: CalendarDays,
    title: "Day-by-day planner",
    description:
      "Build each day with timed activities, travel gaps and drag-to-reorder stops — without losing the rest of the trip.",
    accent: "bg-blue-100 text-blue-700",
  },
  {
    icon: Moon,
    title: "Prayer-aware timeline",
    description:
      "See daily prayer times beside the plan, find a surau or masjid nearby, and make space for salah.",
    accent: "bg-emerald-100 text-emerald-700",
  },
  {
    icon: UtensilsCrossed,
    title: "Halal food nearby",
    description:
      "Search Halal-tagged places, mosques and local food around your stop, with distance and map links.",
    accent: "bg-teal-100 text-teal-700",
  },
  {
    icon: Route,
    title: "Travel times",
    description:
      "Estimate driving, walking and transit time between stops so the day is realistic before you leave.",
    accent: "bg-amber-100 text-amber-700",
  },
  {
    icon: Wallet,
    title: "Multi-currency budget",
    description:
      "Log spending in any currency and convert each expense using the historical rate from its own date.",
    accent: "bg-violet-100 text-violet-700",
  },
  {
    icon: Globe2,
    title: "3D travel globe",
    description:
      "Replay past and upcoming journeys on a globe, with visited countries, routes and trip distance.",
    accent: "bg-sky-100 text-sky-700",
  },
];

const reasons = [
  {
    icon: Moon,
    title: "Plan around salah, not around an app",
    description:
      "Prayer times sit on the same timeline as your activities. When the next prayer is close, nearby mosques move to the front.",
  },
  {
    icon: Compass,
    title: "Know what is near the next stop",
    description:
      "Nearby works from today's itinerary first — then from your current GPS location, then from the whole trip area.",
  },
  {
    icon: Smartphone,
    title: "Built for the phone in your hand",
    description:
      "Today's plan, next prayer, nearby Halal food and the budget are designed to be readable in one hand while walking.",
  },
];

const steps = [
  {
    step: "01",
    title: "Create the trip",
    description:
      "Set dates and your first destination. We build the day tabs and a cover from the place you are visiting.",
  },
  {
    step: "02",
    title: "Plan the days",
    description:
      "Add activities, drag saved places onto the timeline, and use recommendations around your stops.",
  },
  {
    step: "03",
    title: "Use it while travelling",
    description:
      "Open today's plan for the next stop, next prayer, nearby Halal food, travel time and spend.",
  },
];

const destinations = [
  {
    name: "Tokyo",
    country: "Japan",
    image:
      "https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=700&q=75",
  },
  {
    name: "Istanbul",
    country: "Türkiye",
    image:
      "https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?auto=format&fit=crop&w=700&q=75",
  },
  {
    name: "Makkah",
    country: "Saudi Arabia",
    image:
      "https://images.unsplash.com/photo-1591604129939-f1efa4d9f7fa?auto=format&fit=crop&w=700&q=75",
  },
  {
    name: "Bali",
    country: "Indonesia",
    image:
      "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=700&q=75",
  },
  {
    name: "Seoul",
    country: "South Korea",
    image:
      "https://images.unsplash.com/photo-1517154421773-0529f29ea451?auto=format&fit=crop&w=700&q=75",
  },
  {
    name: "Bangkok",
    country: "Thailand",
    image:
      "https://images.unsplash.com/photo-1508009603885-50cf7c579365?auto=format&fit=crop&w=700&q=75",
  },
];

export default async function LandingPage() {
  const session = await getSession();
  const isLoggedIn = !!session;
  const primaryHref = isLoggedIn ? "/dashboard" : "/login";
  const primaryLabel = isLoggedIn ? "Open Dashboard" : "Start Planning Free";
  const secondaryHref = isLoggedIn ? "/globe" : "/login";
  const secondaryLabel = isLoggedIn ? "Explore Globe" : "Sign In";

  return (
    <main className='bg-white'>
      <section className='relative overflow-hidden border-b border-gray-100'>
        <div className='pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(59,130,246,0.14),_transparent_42%),radial-gradient(circle_at_bottom_left,_rgba(16,185,129,0.14),_transparent_38%)]' />
        <div className='page-shell relative grid gap-10 py-12 sm:py-16 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-16 lg:py-24'>
          <div>
            <div className='mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white/80 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-emerald-800 shadow-sm'>
              <Moon className='h-3.5 w-3.5' />
              Muslim-friendly travel planning
            </div>
            <h1 className='max-w-2xl text-4xl font-bold tracking-tight text-gray-900 sm:text-5xl lg:text-6xl'>
              Plan the trip.
              <br />
              Keep the prayer.
              <br />
              <span className='bg-gradient-to-r from-blue-600 to-emerald-600 bg-clip-text text-transparent'>
                Find the halal food.
              </span>
            </h1>
            <p className='mt-5 max-w-xl text-base leading-7 text-gray-600 sm:text-lg'>
              Musafir-Go brings your itinerary, prayer times, nearby mosques and
              Halal places, travel estimates and trip budget into one calm
              planner — designed for the way you actually travel.
            </p>

            <div className='mt-7 flex flex-col gap-3 sm:flex-row'>
              <Button
                asChild
                size='lg'
                className='h-12 rounded-xl bg-blue-600 px-6 text-base hover:bg-blue-700'
              >
                <Link href={primaryHref}>
                  {primaryLabel}
                  <ArrowRight className='h-4 w-4' />
                </Link>
              </Button>
              <Button
                asChild
                variant='outline'
                size='lg'
                className='h-12 rounded-xl px-6 text-base'
              >
                <Link href={secondaryHref}>{secondaryLabel}</Link>
              </Button>
            </div>

            <div className='mt-7 grid max-w-xl grid-cols-2 gap-x-4 gap-y-2 text-sm text-gray-600 sm:grid-cols-2'>
              {[
                "Prayer-aware timeline",
                "Halal & mosque search",
                "Historical FX expenses",
                "Works on mobile",
              ].map((item) => (
                <span key={item} className='flex items-center gap-2'>
                  <span className='flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700'>
                    <Check className='h-3 w-3' />
                  </span>
                  {item}
                </span>
              ))}
            </div>
          </div>

          <div className='relative mx-auto w-full max-w-md lg:max-w-none'>
            <div className='absolute -inset-5 rounded-[2.5rem] bg-gradient-to-br from-blue-200/60 via-white to-emerald-200/60 blur-2xl' />
            <div className='relative rounded-[2rem] border border-white bg-white p-4 shadow-2xl shadow-blue-100/70 sm:p-5'>
              <div className='flex items-start justify-between gap-3'>
                <div>
                  <p className='text-xs font-medium uppercase tracking-wide text-blue-600'>
                    Today · Day 4 of 5
                  </p>
                  <p className='mt-1 text-lg font-bold text-gray-900'>
                    Kuala Lumpur &amp; Langkawi
                  </p>
                </div>
                <span className='rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-semibold text-emerald-800'>
                  Live plan
                </span>
              </div>

              <div className='mt-4 rounded-2xl bg-slate-950 p-4 text-white'>
                <p className='text-[11px] uppercase tracking-wide text-slate-400'>
                  Next stop
                </p>
                <p className='mt-1 text-lg font-semibold'>
                  Island hopping &amp; snorkelling
                </p>
                <p className='mt-1 flex items-center gap-1.5 text-sm text-slate-300'>
                  <Clock className='h-3.5 w-3.5' />
                  09:00 · Pantai Cenang
                </p>
                <div className='mt-4 grid grid-cols-2 gap-2'>
                  <div className='rounded-xl bg-white/10 p-3'>
                    <Moon className='h-4 w-4 text-emerald-300' />
                    <p className='mt-2 text-xs text-slate-300'>Next prayer</p>
                    <p className='font-semibold'>Fajr 06:01</p>
                  </div>
                  <div className='rounded-xl bg-white/10 p-3'>
                    <UtensilsCrossed className='h-4 w-4 text-teal-300' />
                    <p className='mt-2 text-xs text-slate-300'>Halal lunch</p>
                    <p className='font-semibold'>800 m away</p>
                  </div>
                </div>
              </div>

              <div className='mt-3 grid grid-cols-2 gap-3'>
                <div className='rounded-xl border border-gray-200 bg-gray-50 p-3'>
                  <MapPin className='h-4 w-4 text-blue-600' />
                  <p className='mt-2 text-xs text-gray-500'>Nearest mosque</p>
                  <p className='font-semibold text-gray-900'>1.2 km</p>
                </div>
                <div className='rounded-xl border border-emerald-200 bg-emerald-50 p-3'>
                  <Wallet className='h-4 w-4 text-emerald-700' />
                  <p className='mt-2 text-xs text-emerald-700'>Trip budget</p>
                  <p className='font-semibold text-emerald-900'>RM 510 left</p>
                </div>
              </div>

              <div className='mt-3 flex items-center justify-between rounded-xl bg-blue-50 px-3 py-2.5 text-xs text-blue-800'>
                <span>Prayer in 32 min</span>
                <span className='font-semibold'>Mosque shown first</span>
              </div>
            </div>

            <div className='absolute -bottom-5 -left-3 hidden rounded-2xl border border-gray-200 bg-white px-4 py-3 shadow-lg sm:block'>
              <p className='text-[11px] text-gray-500'>Travel globe</p>
              <p className='font-bold text-gray-900'>9 countries · 3,694 km</p>
            </div>
          </div>
        </div>
      </section>

      <section className='border-b border-gray-100 py-14 sm:py-20'>
        <div className='page-shell'>
          <div className='mx-auto max-w-2xl text-center'>
            <p className='text-sm font-semibold uppercase tracking-[0.18em] text-blue-700'>
              Not just another itinerary
            </p>
            <h2 className='mt-3 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl'>
              Built around the way the day actually goes
            </h2>
            <p className='mt-3 text-gray-600'>
              A generic checklist cannot help when the next prayer is close and
              lunch is two streets away. Musafir-Go starts from the day you are
              in.
            </p>
          </div>

          <div className='mt-10 grid gap-4 md:grid-cols-3'>
            {reasons.map((reason) => (
              <article
                key={reason.title}
                className='rounded-2xl border border-gray-200 bg-white p-6 shadow-sm'
              >
                <div className='flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 text-blue-700'>
                  <reason.icon className='h-5 w-5' />
                </div>
                <h3 className='mt-4 text-lg font-semibold text-gray-900'>
                  {reason.title}
                </h3>
                <p className='mt-2 text-sm leading-6 text-gray-600'>
                  {reason.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className='border-b border-gray-100 bg-gray-50 py-14 sm:py-20'>
        <div className='page-shell'>
          <div className='grid gap-3 sm:flex sm:items-end sm:justify-between'>
            <div>
              <p className='text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700'>
                One trip, every tool
              </p>
              <h2 className='mt-3 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl'>
                From first idea to the last day
              </h2>
            </div>
            <p className='max-w-md text-sm text-gray-600'>
              Plan, pray, eat, move and spend without jumping between five
              different apps.
            </p>
          </div>

          <div className='mt-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-3'>
            {features.map((feature) => (
              <article
                key={feature.title}
                className='rounded-2xl border border-white bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md'
              >
                <div
                  className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl ${feature.accent}`}
                >
                  <feature.icon className='h-5 w-5' />
                </div>
                <h3 className='mt-4 text-lg font-semibold text-gray-900'>
                  {feature.title}
                </h3>
                <p className='mt-2 text-sm leading-6 text-gray-600'>
                  {feature.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className='border-b border-gray-100 py-14 sm:py-20'>
        <div className='page-shell'>
          <div className='flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between'>
            <div>
              <p className='text-sm font-semibold uppercase tracking-[0.18em] text-blue-700'>
                Destination inspiration
              </p>
              <h2 className='mt-3 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl'>
                Start with somewhere you have been dreaming about
              </h2>
            </div>
            <p className='max-w-md text-sm text-gray-600'>
              Cities, islands, pilgrimage routes and food streets — build a plan
              around the places that pull you.
            </p>
          </div>

          <div className='mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6'>
            {destinations.map((destination) => (
              <div
                key={destination.name}
                className='group overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm'
              >
                <div className='relative aspect-[4/5] overflow-hidden'>
                  <Image
                    src={destination.image}
                    alt={`${destination.name}, ${destination.country}`}
                    fill
                    sizes='(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 16vw'
                    className='object-cover transition duration-500 group-hover:scale-105'
                  />
                  <div className='absolute inset-0 bg-gradient-to-t from-black/65 via-black/5 to-transparent' />
                  <div className='absolute inset-x-0 bottom-0 p-3 text-white'>
                    <p className='text-sm font-semibold'>{destination.name}</p>
                    <p className='text-[11px] text-white/75'>
                      {destination.country}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className='border-b border-emerald-100 bg-emerald-50/60 py-14 sm:py-20'>
        <div className='page-shell grid gap-8 lg:grid-cols-[1fr_1fr] lg:items-center'>
          <div>
            <p className='text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700'>
              For the day itself
            </p>
            <h2 className='mt-3 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl'>
              A phone view that answers the next question
            </h2>
            <p className='mt-4 text-gray-600'>
              While planning, open the map or globe. While travelling, open
              today&apos;s plan: where you are going next, when to pray, what is
              nearby, and how much is left.
            </p>
            <div className='mt-6 space-y-3'>
              {[
                "Current and next stop, sorted by time",
                "Next prayer and nearest mosque",
                "Halal food within walking or short-ride distance",
                "Spend vs budget, even in mixed currencies",
              ].map((item) => (
                <p key={item} className='flex items-start gap-2 text-sm text-gray-700'>
                  <ShieldCheck className='mt-0.5 h-4 w-4 shrink-0 text-emerald-700' />
                  {item}
                </p>
              ))}
            </div>
          </div>
          <div className='rounded-3xl border border-emerald-200 bg-white p-5 shadow-lg sm:p-7'>
            <div className='flex items-center justify-between'>
              <div>
                <p className='text-xs font-semibold uppercase tracking-wide text-emerald-700'>
                  Today
                </p>
                <p className='mt-1 text-lg font-bold text-gray-900'>
                  Day 4 of 5 · Langkawi
                </p>
              </div>
              <span className='rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800'>
                On trip
              </span>
            </div>
            <div className='mt-5 space-y-3'>
              <div className='flex items-center justify-between rounded-xl border border-gray-200 bg-gray-50 p-3'>
                <span className='flex items-center gap-2 text-sm font-medium text-gray-800'>
                  <Clock className='h-4 w-4 text-blue-600' />
                  09:00 · Island hopping
                </span>
                <span className='text-xs text-gray-500'>Next</span>
              </div>
              <div className='flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 p-3'>
                <span className='flex items-center gap-2 text-sm font-medium text-emerald-900'>
                  <Moon className='h-4 w-4' />
                  Fajr at 06:01
                </span>
                <span className='text-xs text-emerald-700'>Tomorrow</span>
              </div>
              <div className='flex items-center justify-between rounded-xl border border-teal-200 bg-teal-50 p-3'>
                <span className='flex items-center gap-2 text-sm font-medium text-teal-900'>
                  <UtensilsCrossed className='h-4 w-4' />
                  Halal lunch nearby
                </span>
                <span className='text-xs text-teal-700'>800 m</span>
              </div>
              <div className='flex items-center justify-between rounded-xl border border-violet-200 bg-violet-50 p-3'>
                <span className='flex items-center gap-2 text-sm font-medium text-violet-900'>
                  <Wallet className='h-4 w-4' />
                  Budget left
                </span>
                <span className='text-xs text-violet-700'>RM 510</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className='py-14 sm:py-20'>
        <div className='page-shell'>
          <div className='mx-auto max-w-2xl text-center'>
            <p className='text-sm font-semibold uppercase tracking-[0.18em] text-blue-700'>
              How it works
            </p>
            <h2 className='mt-3 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl'>
              A simple flow from idea to travel day
            </h2>
          </div>
          <div className='mt-10 grid gap-4 md:grid-cols-3'>
            {steps.map((item) => (
              <article
                key={item.step}
                className='rounded-2xl border border-gray-200 bg-white p-6 shadow-sm'
              >
                <span className='inline-flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 text-sm font-bold text-white'>
                  {item.step}
                </span>
                <h3 className='mt-4 text-lg font-semibold text-gray-900'>
                  {item.title}
                </h3>
                <p className='mt-2 text-sm leading-6 text-gray-600'>
                  {item.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className='pb-16 sm:pb-24'>
        <div className='page-shell'>
          <div className='overflow-hidden rounded-3xl bg-gradient-to-br from-blue-600 via-blue-600 to-emerald-600 px-6 py-12 text-center text-white shadow-xl sm:px-12 sm:py-16'>
            <Sparkles className='mx-auto h-8 w-8 text-blue-100' />
            <h2 className='mt-4 text-3xl font-bold tracking-tight sm:text-4xl'>
              Your next trip can feel calmer
            </h2>
            <p className='mx-auto mt-3 max-w-2xl text-blue-50'>
              Build the itinerary, keep prayer and Halal food nearby, and know
              what you are spending — all in one place.
            </p>
            <div className='mt-7 flex flex-col justify-center gap-3 sm:flex-row'>
              <Button
                asChild
                size='lg'
                className='h-12 rounded-xl bg-white px-6 text-base text-blue-700 hover:bg-blue-50'
              >
                <Link href={primaryHref}>
                  {primaryLabel}
                  <ArrowRight className='h-4 w-4' />
                </Link>
              </Button>
              {!isLoggedIn && (
                <Button
                  asChild
                  variant='outline'
                  size='lg'
                  className='h-12 rounded-xl border-white/40 bg-transparent px-6 text-base text-white hover:bg-white/10 hover:text-white'
                >
                  <Link href='/login'>Create Account</Link>
                </Button>
              )}
            </div>
          </div>
        </div>
      </section>

      <footer className='border-t border-gray-100 py-8'>
        <div className='page-shell flex flex-col items-center justify-between gap-3 text-sm text-gray-500 sm:flex-row'>
          <p>Musafir-Go — plan smarter, travel better.</p>
          <div className='flex items-center gap-4'>
            <Link href='/privacy' className='hover:text-gray-900'>
              Privacy
            </Link>
            <Link href='/terms' className='hover:text-gray-900'>
              Terms
            </Link>
            <Link href='/globe' className='hover:text-gray-900'>
              Globe
            </Link>
            <Link href={isLoggedIn ? "/trips" : "/login"} className='hover:text-gray-900'>
              {isLoggedIn ? "My Trips" : "Sign in"}
            </Link>
            <span className='inline-flex items-center gap-1 text-emerald-700'>
              <Moon className='h-3.5 w-3.5' />
              Muslim-friendly
            </span>
          </div>
        </div>
      </footer>
    </main>
  );
}

import Link from "next/link";
import Image from "next/image";
import { getSession } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import {
  ArrowRight,
  CalendarDays,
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
    span: "sm:col-span-2",
    tone: "bg-primary/10 text-primary",
  },
  {
    icon: Moon,
    title: "Prayer-aware timeline",
    description:
      "Prayer times sit on the same timeline as your activities, and nearby mosques move to the front when salah is close.",
    span: "",
    tone: "bg-saffron-soft text-amber-800",
  },
  {
    icon: UtensilsCrossed,
    title: "Halal food nearby",
    description:
      "Find Halal-tagged places and local food around your next stop, with distance and one-tap map links.",
    span: "",
    tone: "bg-teal-100 text-teal-700",
  },
  {
    icon: Route,
    title: "Realistic travel times",
    description:
      "Estimate driving, walking and transit time between stops so the day holds together before you leave.",
    span: "",
    tone: "bg-secondary text-foreground",
  },
  {
    icon: Wallet,
    title: "Honest trip budget",
    description:
      "Log spending in any currency and convert each expense using the historical rate from its own date.",
    span: "sm:col-span-2",
    tone: "bg-primary/10 text-primary",
  },
  {
    icon: Globe2,
    title: "A travel globe",
    description:
      "Replay past and upcoming journeys on a globe, with visited countries, routes and distance.",
    span: "",
    tone: "bg-secondary text-foreground",
  },
];

const reasons = [
  {
    number: "01",
    icon: Moon,
    title: "Plan around salah, not around an app",
    description:
      "The next prayer is part of the day, not a tab you have to remember. When it is close, nearby mosques come first.",
  },
  {
    number: "02",
    icon: Compass,
    title: "Know what is near the next stop",
    description:
      "Nearby works from today's itinerary first, then your current location, then the whole trip area.",
  },
  {
    number: "03",
    icon: Smartphone,
    title: "Built for the phone in your hand",
    description:
      "Today's plan, next prayer, Halal food and budget are designed to be read in one hand while walking.",
  },
];

const destinations = [
  {
    name: "Istanbul",
    country: "Türkiye",
    note: "Bosphorus mornings",
    image:
      "https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?auto=format&fit=crop&w=700&q=75",
  },
  {
    name: "Makkah",
    country: "Saudi Arabia",
    note: "The journey of a lifetime",
    image:
      "https://images.unsplash.com/photo-1591604129939-f1efa4d9f7fa?auto=format&fit=crop&w=700&q=75",
  },
  {
    name: "Tokyo",
    country: "Japan",
    note: "Quiet temples, loud streets",
    image:
      "https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=700&q=75",
  },
  {
    name: "Bali",
    country: "Indonesia",
    note: "Rice terraces and reef",
    image:
      "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=700&q=75",
  },
  {
    name: "Seoul",
    country: "South Korea",
    note: "Markets after dark",
    image:
      "https://images.unsplash.com/photo-1517154421773-0529f29ea451?auto=format&fit=crop&w=700&q=75",
  },
  {
    name: "Bangkok",
    country: "Thailand",
    note: "Rivers, rooftops, street food",
    image:
      "https://images.unsplash.com/photo-1508009603885-50cf7c579365?auto=format&fit=crop&w=700&q=75",
  },
];

const heroTimeline = [
  {
    time: "09:00",
    title: "Island hopping & snorkelling",
    detail: "Pantai Cenang · 3 hrs",
    icon: Compass,
    prayer: false,
  },
  {
    time: "12:30",
    title: "Halal lunch nearby",
    detail: "800 m · walking",
    icon: UtensilsCrossed,
    prayer: false,
  },
  {
    time: "13:15",
    title: "Dhuhr at Masjid Al-Hana",
    detail: "1.2 km · prayer room",
    icon: Moon,
    prayer: true,
  },
  {
    time: "16:00",
    title: "Cable car & sky bridge",
    detail: "Oriental Village · 2 hrs",
    icon: MapPin,
    prayer: false,
  },
];

export default async function LandingPage() {
  const session = await getSession();
  const isLoggedIn = !!session;
  const primaryHref = isLoggedIn ? "/dashboard" : "/login";
  const primaryLabel = isLoggedIn ? "Open dashboard" : "Start planning free";
  const secondaryHref = isLoggedIn ? "/globe" : "#how-it-works";
  const secondaryLabel = isLoggedIn ? "Explore the globe" : "See how it works";

  return (
    <main className='bg-background'>
      {/* Hero */}
      <section className='relative overflow-hidden border-b border-border'>
        <div className='paper-grain pointer-events-none absolute inset-0' />
        <div className='pointer-events-none absolute -right-40 top-10 h-96 w-96 rounded-full border border-primary/10' />
        <div className='pointer-events-none absolute -right-24 top-24 h-72 w-72 rounded-full border border-saffron/20' />

        <div className='page-shell relative grid gap-14 py-14 lg:grid-cols-[1.02fr_0.98fr] lg:items-center lg:gap-16 lg:py-24'>
          <div>
            <div className='mb-6 inline-flex items-center gap-2.5 rounded-full border border-border bg-card/80 px-3.5 py-1.5 shadow-sm'>
              <Moon className='h-3.5 w-3.5 text-primary' />
              <span className='text-[11px] font-bold uppercase tracking-[0.2em] text-foreground/70'>
                Muslim-friendly travel planning
              </span>
            </div>

            <h1 className='font-display text-[2.75rem] font-semibold leading-[1.02] tracking-tight text-foreground sm:text-6xl lg:text-[4.25rem]'>
              Plan the journey.
              <br />
              <span className='italic text-primary'>Keep the prayer.</span>
              <br />
              Find the halal table.
            </h1>

            <p className='mt-6 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg'>
              Musafir-Go puts your itinerary, prayer times, nearby mosques and
              Halal places, travel estimates and trip budget on one calm
              timeline — designed for the way you actually travel.
            </p>

            <div className='mt-8 flex flex-col gap-3 sm:flex-row'>
              <Button
                asChild
                size='lg'
                className='h-12 px-7 text-base shadow-md shadow-primary/20'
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
                className='h-12 border-border bg-transparent px-7 text-base'
              >
                <Link href={secondaryHref}>{secondaryLabel}</Link>
              </Button>
            </div>

            <div className='mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground'>
              {[
                "Prayer-aware timeline",
                "Halal & mosque search",
                "Historical FX budgets",
                "Works offline",
              ].map((item, index) => (
                <span key={item} className='flex items-center gap-2'>
                  {index > 0 && (
                    <span className='hidden h-1 w-1 rounded-full bg-saffron sm:block' />
                  )}
                  {item}
                </span>
              ))}
            </div>
          </div>

          {/* Signature day view */}
          <div className='relative mx-auto w-full max-w-md lg:max-w-none'>
            <div className='absolute -inset-6 rounded-[3rem] bg-gradient-to-br from-saffron/20 via-transparent to-primary/20 blur-2xl' />

            <div className='relative mx-auto w-full sm:w-[86%]'>
              <div className='arch relative h-64 overflow-hidden border border-border shadow-2xl shadow-primary/15 sm:h-[31rem]'>
                <Image
                  src='https://images.unsplash.com/photo-1591604129939-f1efa4d9f7fa?auto=format&fit=crop&w=900&q=80'
                  alt='A mosque courtyard at golden hour'
                  fill
                  sizes='(max-width: 1024px) 85vw, 420px'
                  priority
                  className='object-cover'
                />
                <div className='absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/10 to-transparent' />
              </div>

              <div className='absolute right-2 top-4 rounded-full border border-border bg-card/95 px-3.5 py-2 text-xs font-semibold text-foreground shadow-lg backdrop-blur sm:-right-5 sm:top-6'>
                <span className='mr-1.5 inline-block h-2 w-2 animate-pulse rounded-full bg-primary' />
                Next prayer · Fajr 06:01
              </div>

              <div className='editorial-card relative z-10 mt-4 w-full p-4 sm:absolute sm:-bottom-12 sm:-left-6 sm:mt-0 sm:w-[92%] sm:p-5'>
                <div className='flex items-center justify-between'>
                  <div>
                    <p className='text-[10px] font-bold uppercase tracking-[0.18em] text-primary'>
                      Today · Day 4 of 5
                    </p>
                    <p className='mt-0.5 font-display text-lg font-semibold text-foreground'>
                      Langkawi
                    </p>
                  </div>
                  <span className='rounded-full bg-primary/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-primary'>
                    On trip
                  </span>
                </div>

                <ol className='relative mt-3 space-y-2 border-l border-dashed border-border pl-4'>
                  {heroTimeline.map((item) => (
                    <li
                      key={item.time}
                      className={`relative rounded-xl px-2.5 py-1.5 ${
                        item.prayer ? "bg-primary/10" : ""
                      }`}
                    >
                      <span
                        className={`absolute -left-[1.42rem] top-2.5 h-2 w-2 rounded-full ring-2 ring-card ${
                          item.prayer ? "bg-primary" : "bg-saffron"
                        }`}
                      />
                      <div className='flex items-center gap-2.5'>
                        <item.icon
                          className={`h-3.5 w-3.5 shrink-0 ${
                            item.prayer ? "text-primary" : "text-muted-foreground"
                          }`}
                        />
                        <div className='min-w-0 flex-1'>
                          <p className='truncate text-xs font-semibold text-foreground'>
                            {item.title}
                          </p>
                          <p className='truncate text-[10px] text-muted-foreground'>
                            {item.detail}
                          </p>
                        </div>
                        <span className='text-[10px] font-semibold tabular-nums text-muted-foreground'>
                          {item.time}
                        </span>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* The difference */}
      <section className='border-b border-border py-16 sm:py-24'>
        <div className='page-shell grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-start lg:gap-16'>
          <div className='lg:sticky lg:top-28'>
            <div className='mb-3 flex items-center gap-3'>
              <span className='h-px w-8 bg-saffron' />
              <span className='eyebrow'>The difference</span>
            </div>
            <h2 className='max-w-md font-display text-3xl font-semibold leading-tight tracking-tight text-foreground sm:text-4xl lg:text-5xl'>
              Most planners stop at the itinerary. Your day does not.
            </h2>
            <p className='mt-4 max-w-md leading-7 text-muted-foreground'>
              A generic checklist cannot help when the next prayer is close and
              lunch is two streets away. Musafir-Go starts from the day you are
              actually in.
            </p>
          </div>

          <div className='space-y-3'>
            {reasons.map((reason) => (
              <article
                key={reason.number}
                className='editorial-card group flex gap-4 p-5 transition hover:-translate-y-0.5 hover:border-primary/30 sm:gap-5 sm:p-6'
              >
                <span className='font-display text-2xl font-semibold text-primary/60'>
                  {reason.number}
                </span>
                <div>
                  <div className='flex items-center gap-2'>
                    <reason.icon className='h-4 w-4 text-primary' />
                    <h3 className='font-display text-xl font-semibold text-foreground'>
                      {reason.title}
                    </h3>
                  </div>
                  <p className='mt-2 text-sm leading-6 text-muted-foreground'>
                    {reason.description}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Features bento */}
      <section className='border-b border-border bg-paper-strong/50 py-16 sm:py-24'>
        <div className='page-shell'>
          <div className='flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between'>
            <div>
              <div className='mb-3 flex items-center gap-3'>
                <span className='h-px w-8 bg-saffron' />
                <span className='eyebrow'>One trip, every tool</span>
              </div>
              <h2 className='max-w-xl font-display text-3xl font-semibold tracking-tight text-foreground sm:text-4xl'>
                From first idea to the last day
              </h2>
            </div>
            <p className='max-w-sm text-sm leading-6 text-muted-foreground'>
              Plan, pray, eat, move and spend without jumping between five
              different apps.
            </p>
          </div>

          <div className='mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
            {features.map((feature) => (
              <article
                key={feature.title}
                className={`editorial-card group p-6 transition hover:-translate-y-0.5 hover:border-primary/30 ${feature.span}`}
              >
                <div
                  className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl ${feature.tone}`}
                >
                  <feature.icon className='h-5 w-5' />
                </div>
                <h3 className='mt-4 font-display text-xl font-semibold text-foreground'>
                  {feature.title}
                </h3>
                <p className='mt-2 text-sm leading-6 text-muted-foreground'>
                  {feature.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Destinations */}
      <section className='border-b border-border py-16 sm:py-24'>
        <div className='page-shell'>
          <div className='flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between'>
            <div>
              <div className='mb-3 flex items-center gap-3'>
                <span className='h-px w-8 bg-saffron' />
                <span className='eyebrow'>Destination inspiration</span>
              </div>
              <h2 className='max-w-xl font-display text-3xl font-semibold tracking-tight text-foreground sm:text-4xl'>
                Start with somewhere you have been dreaming about
              </h2>
            </div>
            <p className='max-w-sm text-sm leading-6 text-muted-foreground'>
              Cities, islands, pilgrimage routes and food streets — build a plan
              around the places that pull you.
            </p>
          </div>

          <div className='mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6'>
            {destinations.map((destination) => (
              <Link
                key={destination.name}
                href={primaryHref}
                className='group block'
              >
                <div className='arch-sm relative aspect-[3/4] overflow-hidden border border-border bg-secondary'>
                  <Image
                    src={destination.image}
                    alt={`${destination.name}, ${destination.country}`}
                    fill
                    sizes='(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 16vw'
                    className='object-cover transition duration-700 group-hover:scale-105'
                  />
                  <div className='absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/10 to-transparent' />
                  <div className='absolute inset-x-0 bottom-0 p-3 text-white'>
                    <p className='font-display text-lg font-semibold leading-tight'>
                      {destination.name}
                    </p>
                    <p className='mt-0.5 text-[10px] uppercase tracking-wider text-white/70'>
                      {destination.country}
                    </p>
                    <p className='mt-1.5 hidden text-[11px] leading-snug text-white/80 sm:block'>
                      {destination.note}
                    </p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Day in hand */}
      <section className='border-b border-border bg-emerald-deep py-16 text-[#f7f1e6] sm:py-24'>
        <div className='page-shell grid gap-12 lg:grid-cols-2 lg:items-center lg:gap-16'>
          <div>
            <div className='mb-3 flex items-center gap-3'>
              <span className='h-px w-8 bg-saffron' />
              <span className='text-[0.7rem] font-bold uppercase tracking-[0.2em] text-[#f2cd85]'>
                For the day itself
              </span>
            </div>
            <h2 className='max-w-lg font-display text-3xl font-semibold leading-tight tracking-tight text-[#f7f1e6] sm:text-4xl lg:text-5xl'>
              A phone view that answers the next question
            </h2>
            <p className='mt-4 max-w-lg leading-7 text-[#d9e5dd]/85'>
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
                <p
                  key={item}
                  className='flex items-start gap-2.5 text-sm text-[#e8efe9]'
                >
                  <ShieldCheck className='mt-0.5 h-4 w-4 shrink-0 text-saffron' />
                  {item}
                </p>
              ))}
            </div>
          </div>

          <div className='mx-auto w-full max-w-sm'>
            <div className='rounded-[2.25rem] border border-white/15 bg-ink/30 p-2.5 shadow-2xl backdrop-blur'>
              <div className='rounded-[1.8rem] bg-background p-4 text-foreground'>
                <div className='flex items-center justify-between'>
                  <div>
                    <p className='text-[10px] font-bold uppercase tracking-[0.18em] text-primary'>
                      Today
                    </p>
                    <p className='mt-0.5 font-display text-lg font-semibold'>
                      Day 4 of 5 · Langkawi
                    </p>
                  </div>
                  <span className='rounded-full bg-primary/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-primary'>
                    On trip
                  </span>
                </div>

                <div className='mt-4 space-y-2.5'>
                  <div className='flex items-center justify-between rounded-xl border border-border bg-card p-3'>
                    <span className='flex items-center gap-2 text-sm font-medium'>
                      <Clock className='h-4 w-4 text-primary' />
                      09:00 · Island hopping
                    </span>
                    <span className='text-[10px] font-semibold uppercase tracking-wide text-muted-foreground'>
                      Next
                    </span>
                  </div>
                  <div className='flex items-center justify-between rounded-xl border border-primary/20 bg-primary/10 p-3'>
                    <span className='flex items-center gap-2 text-sm font-medium text-primary'>
                      <Moon className='h-4 w-4' />
                      Fajr at 06:01
                    </span>
                    <span className='text-[10px] font-semibold uppercase tracking-wide text-primary'>
                      Tomorrow
                    </span>
                  </div>
                  <div className='flex items-center justify-between rounded-xl border border-border bg-card p-3'>
                    <span className='flex items-center gap-2 text-sm font-medium'>
                      <UtensilsCrossed className='h-4 w-4 text-teal-600' />
                      Halal lunch nearby
                    </span>
                    <span className='text-[10px] font-semibold uppercase tracking-wide text-muted-foreground'>
                      800 m
                    </span>
                  </div>
                  <div className='flex items-center justify-between rounded-xl border border-saffron/30 bg-saffron-soft p-3'>
                    <span className='flex items-center gap-2 text-sm font-medium text-amber-900'>
                      <Wallet className='h-4 w-4' />
                      Budget left
                    </span>
                    <span className='text-[10px] font-semibold uppercase tracking-wide text-amber-900'>
                      RM 510
                    </span>
                  </div>
                </div>

                <div className='mt-4 rounded-xl border border-dashed border-border p-3 text-xs text-muted-foreground'>
                  Next stop is a 12-minute walk. You have time for Dhuhr before
                  the cable car.
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id='how-it-works' className='py-16 sm:py-24'>
        <div className='page-shell'>
          <div className='mx-auto max-w-2xl text-center'>
            <div className='mb-3 flex items-center justify-center gap-3'>
              <span className='h-px w-8 bg-saffron' />
              <span className='eyebrow'>How it works</span>
              <span className='h-px w-8 bg-saffron' />
            </div>
            <h2 className='font-display text-3xl font-semibold tracking-tight text-foreground sm:text-4xl'>
              A simple flow from idea to travel day
            </h2>
          </div>

          <div className='mt-10 grid gap-4 md:grid-cols-3'>
            {[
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
                title: "Travel with it",
                description:
                  "Open today's plan for the next stop, next prayer, nearby Halal food, travel time and spend.",
              },
            ].map((item) => (
              <article key={item.step} className='editorial-card p-6'>
                <span className='inline-flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 font-display text-sm font-semibold text-primary'>
                  {item.step}
                </span>
                <h3 className='mt-4 font-display text-xl font-semibold text-foreground'>
                  {item.title}
                </h3>
                <p className='mt-2 text-sm leading-6 text-muted-foreground'>
                  {item.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className='pb-16 sm:pb-24'>
        <div className='page-shell'>
          <div className='pattern-lattice relative overflow-hidden rounded-[2rem] bg-emerald-deep px-6 py-14 text-center text-[#f7f1e6] shadow-2xl shadow-primary/20 sm:px-12 sm:py-20'>
            <div className='pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full border border-white/10' />
            <div className='pointer-events-none absolute -bottom-20 -right-10 h-64 w-64 rounded-full border border-saffron/20' />
            <Sparkles className='mx-auto h-7 w-7 text-saffron' />
            <h2 className='mx-auto mt-4 max-w-2xl font-display text-3xl font-semibold tracking-tight sm:text-4xl lg:text-5xl'>
              Your next trip can feel calmer
            </h2>
            <p className='mx-auto mt-3 max-w-xl text-[#d9e5dd]/85'>
              Build the itinerary, keep prayer and Halal food nearby, and know
              what you are spending — all in one place.
            </p>
            <div className='mt-8 flex flex-col justify-center gap-3 sm:flex-row'>
              <Button
                asChild
                size='lg'
                className='h-12 bg-[#f7f1e6] px-7 text-base text-[#0a3d30] hover:bg-[#efe6d5]'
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
                  className='h-12 border-white/30 bg-transparent px-7 text-base text-[#f7f1e6] hover:bg-white/10 hover:text-[#f7f1e6]'
                >
                  <Link href='/login'>Create account</Link>
                </Button>
              )}
            </div>
          </div>
        </div>
      </section>

      <footer className='border-t border-border py-10'>
        <div className='page-shell flex flex-col items-center justify-between gap-4 text-sm text-muted-foreground sm:flex-row'>
          <div className='flex items-center gap-2.5'>
            <Moon className='h-4 w-4 text-primary' />
            <p>
              <span className='font-display text-base font-semibold text-foreground'>
                Musafir<span className='text-saffron'>·</span>Go
              </span>{" "}
              — travel with intention.
            </p>
          </div>
          <div className='flex flex-wrap items-center justify-center gap-x-5 gap-y-2'>
            <Link href='/privacy' className='transition hover:text-foreground'>
              Privacy
            </Link>
            <Link href='/terms' className='transition hover:text-foreground'>
              Terms
            </Link>
            <Link
              href='/account-deletion'
              className='transition hover:text-foreground'
            >
              Delete account
            </Link>
            <Link href='/globe' className='transition hover:text-foreground'>
              Globe
            </Link>
            <Link
              href={isLoggedIn ? "/trips" : "/login"}
              className='transition hover:text-foreground'
            >
              {isLoggedIn ? "My trips" : "Sign in"}
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}

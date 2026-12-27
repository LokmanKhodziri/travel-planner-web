import DeleteTripButton from "@/components/delete-trip-button";
import TripCoverCredit from "@/components/trip-cover-credit";
import type { ApiTrip } from "@/types/api";
import {
  formatDateOnly,
  getTotalTripDays,
  getTripDayNumber,
} from "@/lib/trip-dates";
import { plannerDateKey } from "@/lib/planner-dates";
import { isUnoptimizedTripImage } from "@/lib/trip-image";
import {
  ArrowRight,
  CalendarClock,
  CalendarIcon,
  MapPin,
  Sparkles,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";

interface TripListCardProps {
  trip: ApiTrip;
  variant?: "default" | "active" | "past";
}

export default function TripListCard({
  trip,
  variant = "default",
}: TripListCardProps) {
  const today = new Date();
  const todayKey = plannerDateKey(today, trip.timeZone ?? "UTC");
  const dayNumber = getTripDayNumber(
    trip.startDate,
    new Date(`${todayKey}T12:00:00`),
  );
  const totalDays = getTotalTripDays(trip.startDate, trip.endDate);
  const isActive = variant === "active";
  const isDraft = trip.isDraft === true;

  return (
    <div className='group relative h-full'>
      <Link href={`/trips/${trip.id}`} className='block h-full'>
        <article
          className={`editorial-card flex h-full flex-col overflow-hidden p-0 transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-lg ${
            variant === "past" ? "opacity-90" : ""
          } ${isActive ? "border-primary/40" : ""}`}
        >
          <div className='relative h-48 w-full overflow-hidden'>
            {trip.imageUrl ? (
              <Image
                src={trip.imageUrl}
                alt={trip.title}
                fill
                sizes='(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw'
                unoptimized={isUnoptimizedTripImage(trip.imageUrl)}
                className='object-cover transition duration-700 group-hover:scale-105'
              />
            ) : (
              <div className='flex h-full items-center justify-center bg-secondary'>
                <MapPin className='h-7 w-7 text-muted-foreground/60' />
              </div>
            )}
            <div className='absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/20 to-transparent' />

            {isActive && (
              <span className='absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-saffron px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-[#17241f] shadow-sm'>
                <Sparkles className='h-3 w-3' />
                Active now
              </span>
            )}
            {isDraft && !isActive && (
              <span className='absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-primary/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-primary-foreground shadow-sm'>
                <CalendarClock className='h-3 w-3' />
                Draft plan
              </span>
            )}

            <div className='absolute inset-x-0 bottom-0 p-4 pr-14 text-white'>
              <p className='text-[10px] font-semibold uppercase tracking-[0.16em] text-white/70'>
                {isActive
                  ? `Day ${dayNumber} of ${totalDays}`
                  : isDraft
                    ? "Draft journey"
                    : "Saved journey"}
              </p>
              <h3 className='mt-1 line-clamp-2 font-display text-xl font-semibold leading-tight'>
                {trip.title}
              </h3>
            </div>
            <TripCoverCredit credit={trip.imageCredit} />
          </div>

          <div className='flex flex-1 flex-col p-5'>
            <p className='line-clamp-2 flex-grow text-sm leading-6 text-muted-foreground'>
              {trip.description || "No description yet."}
            </p>
            <div className='mt-5 flex items-center justify-between gap-3 border-t border-border pt-4'>
              <span className='flex items-center gap-1.5 text-xs font-medium text-muted-foreground'>
                <CalendarIcon className='h-3.5 w-3.5 shrink-0 text-primary' />
                {isDraft ? (
                  "Dates not set"
                ) : (
                  <>
                    {formatDateOnly(trip.startDate, {
                      day: "numeric",
                      month: "short",
                    })}{" "}
                    –{" "}
                    {formatDateOnly(trip.endDate, {
                      day: "numeric",
                      month: "short",
                    })}
                  </>
                )}
              </span>
              <span className='inline-flex items-center gap-1 text-xs font-semibold text-primary'>
                Open trip
                <ArrowRight className='h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5' />
              </span>
            </div>
          </div>
        </article>
      </Link>
      <DeleteTripButton
        tripId={trip.id}
        tripTitle={trip.title}
        variant='icon'
        className='absolute right-3 top-3 z-10'
      />
      <div className='pointer-events-none absolute bottom-0 left-0 h-1 w-0 rounded-full bg-saffron transition-all duration-500 group-hover:w-full' />
    </div>
  );
}

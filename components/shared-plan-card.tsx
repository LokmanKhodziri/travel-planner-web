import Link from "next/link";
import { CalendarDays, MapPin, Route } from "lucide-react";
import { formatDate } from "@/lib/utils";

interface SharedPlanCardProps {
  href: string;
  plan: {
    id: string;
    title: string;
    imageUrl: string | null;
    startDate: string;
    endDate: string;
    isDraft: boolean;
    destinationCity?: string | null;
    _count: { locations: number; activities: number };
  };
  owner?: {
    username: string | null;
    name: string | null;
    image: string | null;
  } | null;
}

function initials(name: string | null, username: string | null) {
  const source = name?.trim() || username || "?";
  return source
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export default function SharedPlanCard({
  href,
  plan,
  owner,
}: SharedPlanCardProps) {
  return (
    <Link
      href={href}
      className='group flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition hover:border-primary/40 hover:shadow-md'
    >
      {plan.imageUrl ? (
        <div
          className='h-36 w-full bg-cover bg-center'
          style={{ backgroundImage: `url("${plan.imageUrl}")` }}
          role='presentation'
        />
      ) : (
        <div className='h-24 w-full bg-gradient-to-br from-primary/20 to-saffron/20' />
      )}

      <div className='flex flex-1 flex-col p-4'>
        {owner && (
          <div className='mb-2 flex items-center gap-2'>
            {owner.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={owner.image}
                alt=''
                className='h-7 w-7 rounded-full object-cover'
              />
            ) : (
              <span className='flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-emerald-500 text-[10px] font-bold text-white'>
                {initials(owner.name, owner.username)}
              </span>
            )}
            <span className='min-w-0 truncate text-xs font-medium text-muted-foreground'>
              {owner.name ?? (owner.username ? `@${owner.username}` : "Traveler")}
            </span>
          </div>
        )}

        <h3 className='font-display text-lg font-semibold text-foreground group-hover:text-primary'>
          {plan.title}
        </h3>
        <p className='mt-1 flex items-center gap-1.5 text-xs text-muted-foreground'>
          <CalendarDays className='h-3.5 w-3.5 shrink-0' />
          {plan.isDraft
            ? "Draft plan · dates not set"
            : `${formatDate(new Date(plan.startDate))} – ${formatDate(
                new Date(plan.endDate),
              )}`}
        </p>
        {plan.destinationCity && (
          <p className='mt-1 flex items-center gap-1.5 text-xs text-muted-foreground'>
            <MapPin className='h-3.5 w-3.5 shrink-0' />
            {plan.destinationCity}
          </p>
        )}
        <p className='mt-auto flex items-center gap-1.5 pt-3 text-xs text-muted-foreground'>
          <Route className='h-3.5 w-3.5 shrink-0' />
          {plan._count.locations} places · {plan._count.activities} activities
        </p>
      </div>
    </Link>
  );
}

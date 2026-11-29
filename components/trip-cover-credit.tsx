import { cn } from "@/lib/utils";

export default function TripCoverCredit({
  credit,
  url,
  className,
}: {
  credit?: string | null;
  url?: string | null;
  className?: string;
}) {
  if (!credit) return null;

  const classes = cn(
    "absolute bottom-2 right-2 max-w-[70%] truncate rounded bg-black/55 px-1.5 py-0.5 text-[10px] font-medium text-white/90 backdrop-blur-sm",
    className,
  );

  if (url) {
    return (
      <a
        href={url}
        target='_blank'
        rel='noreferrer'
        onClick={(event) => event.stopPropagation()}
        className={cn(classes, "hover:bg-black/70")}
        title={credit}
      >
        {credit}
      </a>
    );
  }

  return (
    <span className={classes} title={credit}>
      {credit}
    </span>
  );
}

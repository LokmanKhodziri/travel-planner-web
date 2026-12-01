import Link from "next/link";
import { MapPin, UsersRound } from "lucide-react";
import FollowButton from "@/components/follow-button";
import type { ApiPublicUser } from "@/types/api";

function initials(name: string | null, username: string) {
  const source = name?.trim() || username;
  return source
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export default function TravelerCard({
  user,
  viewerUsername,
  onFollowChange,
  hint,
  onRemoveFollower,
}: {
  user: ApiPublicUser;
  viewerUsername?: string | null;
  onFollowChange?: (user: ApiPublicUser, following: boolean) => void;
  hint?: string;
  onRemoveFollower?: (user: ApiPublicUser) => void;
}) {
  const isSelf = viewerUsername === user.username;
  const mutual = user.isFollowing && user.followsYou;

  return (
    <div className='flex items-center gap-3 rounded-2xl border border-border bg-card p-3 shadow-sm transition hover:border-primary/30 sm:p-4'>
      <Link
        href={`/u/${user.username}`}
        className='flex min-w-0 flex-1 items-center gap-3'
      >
        {user.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={user.image}
            alt=''
            className='h-11 w-11 shrink-0 rounded-full object-cover ring-2 ring-white'
          />
        ) : (
          <span className='flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-emerald-500 text-sm font-bold text-white'>
            {initials(user.name, user.username)}
          </span>
        )}
        <span className='min-w-0'>
          <span className='flex flex-wrap items-center gap-2'>
            <span className='truncate text-sm font-semibold text-foreground'>
              {user.name ?? `@${user.username}`}
            </span>
            {mutual && (
              <span className='inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-700'>
                <UsersRound className='h-3 w-3' />
                Friends
              </span>
            )}
          </span>
          <span className='block truncate text-xs text-muted-foreground'>
            @{user.username}
            {user.homeCity ? (
              <span className='inline-flex items-center gap-1'>
                <span aria-hidden>·</span>
                <MapPin className='h-3 w-3' />
                {user.homeCity}
              </span>
            ) : null}
          </span>
          {hint && (
            <span className='mt-0.5 block text-[11px] font-medium text-primary/80'>
              {hint}
            </span>
          )}
        </span>
      </Link>

      {!isSelf && viewerUsername && (
        <div className='flex shrink-0 flex-col items-end gap-1'>
          <FollowButton
            username={user.username}
            initialFollowing={user.isFollowing}
            onChange={(following) => onFollowChange?.(user, following)}
          />
          {onRemoveFollower && (
            <button
              type='button'
              onClick={() => onRemoveFollower(user)}
              className='rounded-lg px-2 py-0.5 text-[11px] font-medium text-muted-foreground hover:bg-secondary hover:text-red-600'
            >
              Remove
            </button>
          )}
        </div>
      )}
      {isSelf && (
        <span className='rounded-full bg-secondary px-3 py-1 text-xs font-medium text-muted-foreground'>
          You
        </span>
      )}
    </div>
  );
}

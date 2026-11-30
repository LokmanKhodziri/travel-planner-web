"use client";

import { useState } from "react";
import { UserCheck, UserPlus } from "lucide-react";
import { api } from "@/lib/api";
import { trackEvent } from "@/lib/analytics";

interface FollowButtonProps {
  username: string;
  initialFollowing: boolean;
  onChange?: (following: boolean, followers?: number) => void;
  className?: string;
}

export default function FollowButton({
  username,
  initialFollowing,
  onChange,
  className = "",
}: FollowButtonProps) {
  const [following, setFollowing] = useState(initialFollowing);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggle() {
    if (busy) return;
    setBusy(true);
    setError(null);
    const next = !following;
    try {
      const result = next
        ? await api.followUser(username)
        : await api.unfollowUser(username);
      setFollowing(result.following);
      if (next) trackEvent("traveler_followed");
      onChange?.(result.following, result.followers);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not update follow");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className='flex flex-col items-end gap-1'>
      <button
        type='button'
        onClick={() => void toggle()}
        disabled={busy}
        aria-pressed={following}
        aria-label={
          following ? `Unfollow @${username}` : `Follow @${username}`
        }
        className={`inline-flex h-9 items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold transition disabled:opacity-60 ${
          following
            ? "border border-border bg-card text-foreground hover:bg-secondary"
            : "bg-primary text-primary-foreground hover:bg-primary/90"
        } ${className}`}
      >
        {following ? (
          <UserCheck className='h-4 w-4' />
        ) : (
          <UserPlus className='h-4 w-4' />
        )}
        {busy ? "Saving…" : following ? "Following" : "Follow"}
      </button>
      {error && (
        <p className='max-w-40 text-right text-[11px] text-red-600' role='alert'>
          {error}
        </p>
      )}
    </div>
  );
}

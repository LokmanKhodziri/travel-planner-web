"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, ShieldOff } from "lucide-react";
import { api } from "@/lib/api";
import type { ApiBlockedUser } from "@/types/api";

function initials(name: string | null, username: string) {
  const source = name?.trim() || username;
  return source
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export default function BlockedTravelersList() {
  const [people, setPeople] = useState<ApiBlockedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setPeople(await api.getBlockedUsers());
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not load blocked travelers",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleUnblock(person: ApiBlockedUser) {
    setBusy(person.id);
    setError(null);
    setMessage(null);
    try {
      await api.unblockUser(person.username);
      setPeople((previous) => previous.filter((item) => item.id !== person.id));
      setMessage(
        `@${person.username} is unblocked. You can find and follow each other again.`,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not unblock traveler");
    } finally {
      setBusy(null);
    }
  }

  if (loading) {
    return (
      <div className='flex items-center gap-2 rounded-2xl border border-border bg-card p-5 text-sm text-muted-foreground'>
        <Loader2 className='h-4 w-4 animate-spin' />
        Loading blocked travelers…
      </div>
    );
  }

  return (
    <div className='space-y-4'>
      {error && (
        <p role='alert' className='rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700'>
          {error}
        </p>
      )}
      {message && (
        <p className='rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800'>
          {message}
        </p>
      )}

      {people.length === 0 ? (
        <div className='rounded-2xl border border-dashed border-border bg-card/60 p-5'>
          <p className='flex items-center gap-2 text-sm font-semibold text-foreground'>
            <ShieldOff className='h-4 w-4 text-muted-foreground' />
            No blocked travelers
          </p>
          <p className='mt-1 text-sm leading-6 text-muted-foreground'>
            Blocking hides both profiles from search, follows and
            notifications. You can unblock someone here at any time.
          </p>
          <Link
            href='/people'
            className='mt-3 inline-flex text-xs font-semibold text-primary hover:underline'
          >
            Find travelers →
          </Link>
        </div>
      ) : (
        <ul className='space-y-3'>
          {people.map((person) => (
            <li
              key={person.id}
              className='flex items-center gap-3 rounded-2xl border border-border bg-card p-3 shadow-sm sm:p-4'
            >
              <Link
                href={`/u/${person.username}`}
                className='flex min-w-0 flex-1 items-center gap-3'
              >
                {person.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={person.image}
                    alt=''
                    className='h-11 w-11 shrink-0 rounded-full object-cover'
                  />
                ) : (
                  <span className='flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-bold text-muted-foreground'>
                    {initials(person.name, person.username)}
                  </span>
                )}
                <span className='min-w-0'>
                  <span className='block truncate text-sm font-semibold text-foreground'>
                    {person.name ?? `@${person.username}`}
                  </span>
                  <span className='block truncate text-xs text-muted-foreground'>
                    @{person.username} · blocked{" "}
                    {new Date(person.blockedAt).toLocaleDateString("en-GB")}
                  </span>
                </span>
              </Link>
              <button
                type='button'
                onClick={() => void handleUnblock(person)}
                disabled={busy === person.id}
                className='shrink-0 rounded-full border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground transition hover:bg-secondary disabled:opacity-60'
              >
                {busy === person.id ? "Unblocking…" : "Unblock"}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

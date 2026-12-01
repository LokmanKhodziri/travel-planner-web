"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Loader2,
  Search,
  UserPlus,
  UsersRound,
} from "lucide-react";
import { api } from "@/lib/api";
import TravelerCard from "@/components/traveler-card";
import type { ApiPublicUser, ApiSuggestedUser } from "@/types/api";

type Tab = "find" | "following" | "followers";

export default function PeopleDirectory({
  viewerUsername,
}: {
  viewerUsername: string | null;
}) {
  const [tab, setTab] = useState<Tab>("find");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ApiPublicUser[]>([]);
  const [following, setFollowing] = useState<ApiPublicUser[]>([]);
  const [followers, setFollowers] = useState<ApiPublicUser[]>([]);
  const [suggestions, setSuggestions] = useState<ApiSuggestedUser[]>([]);
  const [loadingLists, setLoadingLists] = useState(true);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadLists = useCallback(async () => {
    if (!viewerUsername) {
      setLoadingLists(false);
      return;
    }
    setLoadingLists(true);
    try {
      const [followingList, followerList] = await Promise.all([
        api.getUserFollowing(viewerUsername),
        api.getUserFollowers(viewerUsername),
      ]);
      setFollowing(followingList);
      setFollowers(followerList);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not load your travelers",
      );
    } finally {
      setLoadingLists(false);
    }
  }, [viewerUsername]);

  useEffect(() => {
    void loadLists();
  }, [loadLists]);

  useEffect(() => {
    if (!viewerUsername) return;
    let cancelled = false;
    api
      .getUserSuggestions()
      .then((people) => {
        if (!cancelled) setSuggestions(people);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [viewerUsername]);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setSearching(false);
      return;
    }

    let cancelled = false;
    setSearching(true);
    const timer = window.setTimeout(async () => {
      try {
        const users = await api.searchUsers(trimmed);
        if (!cancelled) {
          setResults(users);
          setError(null);
        }
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "Search failed");
        }
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query]);

  const friends = useMemo(
    () => following.filter((person) => person.followsYou),
    [following],
  );

  async function handleRemoveFollower(person: ApiPublicUser) {
    if (
      !window.confirm(
        `Remove @${person.username} from your followers? They can follow you again later.`,
      )
    ) {
      return;
    }
    setError(null);
    setNotice(null);
    try {
      await api.removeFollower(person.username);
      setFollowers((list) => list.filter((item) => item.id !== person.id));
      setNotice(`@${person.username} is no longer following you.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not remove follower");
    }
  }

  function handleFollowChange(user: ApiPublicUser, isFollowing: boolean) {
    const update = (list: ApiPublicUser[]) =>
      list.map((item) =>
        item.id === user.id ? { ...item, isFollowing } : item,
      );
    setResults(update);
    setFollowing((list) =>
      isFollowing
        ? [...list.filter((item) => item.id !== user.id), user]
        : list.filter((item) => item.id !== user.id),
    );
    setFollowers(update);
    if (isFollowing) {
      setSuggestions((list) => list.filter((item) => item.id !== user.id));
    }
  }

  const tabClass = (value: Tab) =>
    `inline-flex shrink-0 items-center gap-2 rounded-full px-3.5 py-2 text-sm font-medium transition ${
      tab === value
        ? "bg-primary text-primary-foreground"
        : "text-muted-foreground hover:bg-secondary hover:text-foreground"
    }`;

  return (
    <div className='space-y-5'>
      <div className='-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'>
        <button type='button' className={tabClass("find")} onClick={() => setTab("find")}>
          <Search className='h-4 w-4' />
          Find travelers
        </button>
        <button
          type='button'
          className={tabClass("following")}
          onClick={() => setTab("following")}
        >
          <UserPlus className='h-4 w-4' />
          Following
          <span className='rounded-full bg-black/10 px-1.5 text-xs'>
            {following.length}
          </span>
        </button>
        <button
          type='button'
          className={tabClass("followers")}
          onClick={() => setTab("followers")}
        >
          <UsersRound className='h-4 w-4' />
          Followers
          <span className='rounded-full bg-black/10 px-1.5 text-xs'>
            {followers.length}
          </span>
        </button>
      </div>

      {error && (
        <p
          role='alert'
          className='rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700'
        >
          {error}
        </p>
      )}
      {notice && (
        <p className='rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800'>
          {notice}
        </p>
      )}

      {tab === "find" && (
        <section className='space-y-4'>
          <div className='relative'>
            <Search className='pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground' />
            <input
              type='search'
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder='Search by username or name'
              aria-label='Search travelers'
              className='field pl-10'
            />
            {searching && (
              <Loader2 className='absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground' />
            )}
          </div>

          {query.trim().length < 2 && suggestions.length > 0 && (
            <section className='space-y-3'>
              <div>
                <h2 className='font-display text-lg font-semibold text-foreground'>
                  Suggested for you
                </h2>
                <p className='mt-0.5 text-xs text-muted-foreground'>
                  People followed by travelers you already follow.
                </p>
              </div>
              <div className='grid gap-3'>
                {suggestions.map((person) => (
                  <TravelerCard
                    key={person.id}
                    user={person}
                    viewerUsername={viewerUsername}
                    onFollowChange={handleFollowChange}
                    hint={`${person.mutualCount} mutual connection${
                      person.mutualCount === 1 ? "" : "s"
                    }`}
                  />
                ))}
              </div>
            </section>
          )}

          {query.trim().length < 2 ? (
            <div className='rounded-2xl border border-dashed border-border bg-card/60 p-5 text-sm leading-6 text-muted-foreground'>
              <p className='font-medium text-foreground'>
                Find people by their @username
              </p>
              <p className='mt-1'>
                Type at least two characters. Usernames are public; email
                addresses are never shown.
              </p>
              {viewerUsername && (
                <p className='mt-3'>
                  Your profile:{" "}
                  <Link
                    href={`/u/${viewerUsername}`}
                    className='font-semibold text-primary hover:underline'
                  >
                    @{viewerUsername}
                  </Link>
                </p>
              )}
            </div>
          ) : results.length === 0 && !searching ? (
            <p className='rounded-2xl border border-border bg-card p-5 text-sm text-muted-foreground'>
              No travelers found for “{query.trim()}”.
            </p>
          ) : (
            <div className='grid gap-3'>
              {results.map((person) => (
                <TravelerCard
                  key={person.id}
                  user={person}
                  viewerUsername={viewerUsername}
                  onFollowChange={handleFollowChange}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {tab === "following" && (
        <section className='space-y-3'>
          {friends.length > 0 && (
            <p className='rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800'>
              {friends.length} mutual {friends.length === 1 ? "friend" : "friends"} —
              you follow each other.
            </p>
          )}
          {loadingLists ? (
            <p className='text-sm text-muted-foreground'>Loading…</p>
          ) : following.length === 0 ? (
            <EmptyState
              title='You are not following anyone yet'
              body='Find a traveler by username and tap Follow. Mutual follows show up as friends.'
            />
          ) : (
            <div className='grid gap-3'>
              {following.map((person) => (
                <TravelerCard
                  key={person.id}
                  user={{ ...person, isFollowing: true }}
                  viewerUsername={viewerUsername}
                  onFollowChange={handleFollowChange}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {tab === "followers" && (
        <section className='space-y-3'>
          {loadingLists ? (
            <p className='text-sm text-muted-foreground'>Loading…</p>
          ) : followers.length === 0 ? (
            <EmptyState
              title='No followers yet'
              body='Share your profile link so other travelers can follow your plans.'
            />
          ) : (
            <div className='grid gap-3'>
              {followers.map((person) => (
                <TravelerCard
                  key={person.id}
                  user={person}
                  viewerUsername={viewerUsername}
                  onFollowChange={handleFollowChange}
                  onRemoveFollower={handleRemoveFollower}
                />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className='rounded-2xl border border-dashed border-border bg-card/60 p-5'>
      <p className='text-sm font-semibold text-foreground'>{title}</p>
      <p className='mt-1 text-sm leading-6 text-muted-foreground'>{body}</p>
    </div>
  );
}

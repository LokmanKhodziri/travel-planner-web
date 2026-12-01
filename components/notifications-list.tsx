"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CheckCheck, Loader2, UserPlus } from "lucide-react";
import { api } from "@/lib/api";
import type { ApiNotification } from "@/types/api";

function initials(name: string | null, username: string) {
  const source = name?.trim() || username;
  return source
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function formatTripRange(startDate: string, endDate: string, isDraft: boolean) {
  if (isDraft) return "Draft plan · dates not set";
  const format = (value: string) =>
    new Date(value).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  return `${format(startDate)} – ${format(endDate)}`;
}

function timeAgo(value: string) {
  const seconds = Math.max(
    1,
    Math.floor((Date.now() - new Date(value).getTime()) / 1000),
  );
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(value).toLocaleDateString("en-GB");
}

export default function NotificationsList() {
  const [items, setItems] = useState<ApiNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [marking, setMarking] = useState(false);
  const [filter, setFilter] = useState<"all" | "unread">("all");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await api.getNotifications();
      setItems(result.notifications);
      setUnreadCount(result.unreadCount);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not load notifications",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleMarkAll() {
    setMarking(true);
    try {
      const result = await api.markNotificationsRead();
      setUnreadCount(result.unreadCount);
      const now = new Date().toISOString();
      setItems((previous) =>
        previous.map((item) => ({ ...item, readAt: item.readAt ?? now })),
      );
      window.dispatchEvent(new Event("notifications-read"));
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not mark notifications as read",
      );
    } finally {
      setMarking(false);
    }
  }

  async function handleMarkRead(item: ApiNotification) {
    if (item.readAt) return;
    setBusyId(item.id);
    setError(null);
    try {
      const result = await api.markNotificationsRead([item.id]);
      setUnreadCount(result.unreadCount);
      setItems((previous) =>
        previous.map((entry) =>
          entry.id === item.id
            ? { ...entry, readAt: new Date().toISOString() }
            : entry,
        ),
      );
      window.dispatchEvent(new Event("notifications-read"));
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not mark notification as read",
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleFollowBack(item: ApiNotification) {
    if (!item.actor) return;
    setBusyId(item.id);
    setError(null);
    try {
      await api.followUser(item.actor.username);
      setItems((previous) =>
        previous.map((entry) =>
          entry.id === item.id ? { ...entry, isFollowing: true } : entry,
        ),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not follow back");
    } finally {
      setBusyId(null);
    }
  }

  if (loading) {
    return (
      <div className='flex items-center gap-2 rounded-2xl border border-border bg-card p-5 text-sm text-muted-foreground'>
        <Loader2 className='h-4 w-4 animate-spin' />
        Loading notifications…
      </div>
    );
  }

  const visible =
    filter === "unread" ? items.filter((item) => !item.readAt) : items;

  return (
    <div className='space-y-4'>
      {error && (
        <p
          role='alert'
          className='rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700'
        >
          {error}
        </p>
      )}

      <div className='flex flex-wrap items-center justify-between gap-3'>
        <div className='flex gap-2'>
          <button
            type='button'
            onClick={() => setFilter("all")}
            className={`inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-semibold transition ${
              filter === "all"
                ? "bg-primary text-primary-foreground"
                : "border border-border bg-card text-muted-foreground hover:bg-secondary hover:text-foreground"
            }`}
          >
            All
            <span className='rounded-full bg-black/10 px-1.5 text-xs'>
              {items.length}
            </span>
          </button>
          <button
            type='button'
            onClick={() => setFilter("unread")}
            className={`inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-semibold transition ${
              filter === "unread"
                ? "bg-primary text-primary-foreground"
                : "border border-border bg-card text-muted-foreground hover:bg-secondary hover:text-foreground"
            }`}
          >
            Unread
            <span className='rounded-full bg-black/10 px-1.5 text-xs'>
              {unreadCount}
            </span>
          </button>
        </div>
        {unreadCount > 0 && (
          <button
            type='button'
            onClick={() => void handleMarkAll()}
            disabled={marking}
            className='inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-2 text-sm font-semibold text-foreground transition hover:bg-secondary disabled:opacity-60'
          >
            <CheckCheck className='h-4 w-4' />
            {marking ? "Marking…" : "Mark all as read"}
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className='rounded-2xl border border-dashed border-border bg-card/60 p-5'>
          <p className='text-sm font-semibold text-foreground'>
            Nothing here yet
          </p>
          <p className='mt-1 text-sm leading-6 text-muted-foreground'>
            New followers, trip invites, comments and plans shared by travelers
            you follow show up here. You can follow people back to become
            friends.
          </p>
          <Link
            href='/people'
            className='mt-3 inline-flex text-xs font-semibold text-primary hover:underline'
          >
            Find travelers →
          </Link>
        </div>
      ) : visible.length === 0 && filter === "unread" ? (
        <div className='rounded-2xl border border-dashed border-border bg-card/60 p-5'>
          <p className='text-sm font-semibold text-foreground'>
            No unread notifications
          </p>
          <p className='mt-1 text-sm leading-6 text-muted-foreground'>
            You are all caught up.
          </p>
          <button
            type='button'
            onClick={() => setFilter("all")}
            className='mt-3 inline-flex text-xs font-semibold text-primary hover:underline'
          >
            View all notifications →
          </button>
        </div>
      ) : (
        <ul className='space-y-3'>
          {visible.map((item) => {
            const actor = item.actor;
            const isUnread = !item.readAt;
            const tripContext =
              item.type === "FOLLOW" ? null : item.trip;
            return (
              <li
                key={item.id}
                className={`flex items-start gap-3 rounded-2xl border p-3 shadow-sm transition sm:p-4 ${
                  isUnread
                    ? "border-primary/30 bg-primary/5"
                    : "border-border bg-card"
                }`}
              >
                {actor ? (
                  <Link
                    href={`/u/${actor.username}`}
                    className='shrink-0'
                    aria-label={`Open @${actor.username}`}
                  >
                    {actor.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={actor.image}
                        alt=''
                        className='h-11 w-11 rounded-full object-cover ring-2 ring-background'
                      />
                    ) : (
                      <span className='flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-emerald-500 text-sm font-bold text-white'>
                        {initials(actor.name, actor.username)}
                      </span>
                    )}
                  </Link>
                ) : (
                  <span className='flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-bold text-muted-foreground'>
                    ?
                  </span>
                )}

                <div className='min-w-0 flex-1'>
                  <p className='text-sm leading-6 text-foreground'>
                    {actor ? (
                      <>
                        <Link
                          href={`/u/${actor.username}`}
                          className='font-semibold hover:text-primary hover:underline'
                        >
                          {actor.name ?? `@${actor.username}`}
                        </Link>{" "}
                        <span className='text-muted-foreground'>
                          {tripContext ? (
                            <>
                              {item.type === "TRIP_ADDED"
                                ? "added you to "
                                : item.type === "TRIP_COMMENT"
                                  ? "commented on "
                                  : item.type === "TRIP_ROLE_CHANGED"
                                    ? "changed your role on "
                                    : item.type === "TRIP_REMOVED"
                                      ? "removed you from "
                                      : "shared a plan with followers: "}
                              <span className='font-medium text-foreground'>
                                {tripContext.title}
                              </span>
                              .
                            </>
                          ) : (
                            "started following you."
                          )}
                        </span>
                      </>
                    ) : (
                      <span className='text-muted-foreground'>
                        {tripContext
                          ? `A traveler ${
                              item.type === "TRIP_ADDED"
                                ? "added you to"
                                : item.type === "TRIP_COMMENT"
                                  ? "commented on"
                                  : item.type === "TRIP_ROLE_CHANGED"
                                    ? "changed your role on"
                                    : item.type === "TRIP_REMOVED"
                                      ? "removed you from"
                                      : "shared the plan"
                            } “${tripContext.title}”.`
                          : "A traveler started following you."}
                      </span>
                    )}
                  </p>
                  {tripContext && (
                    <p className='mt-0.5 text-xs text-muted-foreground'>
                      {formatTripRange(
                        tripContext.startDate,
                        tripContext.endDate,
                        tripContext.isDraft,
                      )}
                    </p>
                  )}
                  <p className='mt-0.5 text-xs text-muted-foreground'>
                    {timeAgo(item.createAt)}
                    {isUnread && (
                      <>
                        <span className='ml-2 rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary'>
                          New
                        </span>
                        <button
                          type='button'
                          onClick={() => void handleMarkRead(item)}
                          disabled={busyId === item.id}
                          className='ml-2 text-[10px] font-semibold text-muted-foreground hover:text-primary disabled:opacity-60'
                        >
                          Mark read
                        </button>
                      </>
                    )}
                  </p>
                </div>

                {actor && (
                  <div className='shrink-0'>
                    {item.type === "TRIP_REMOVED" ? (
                      <span className='rounded-full bg-secondary px-3 py-1 text-xs font-medium text-muted-foreground'>
                        Access removed
                      </span>
                    ) : tripContext ? (
                      <Link
                        href={
                          item.type === "TRIP_ADDED" ||
                          item.type === "TRIP_COMMENT" ||
                          item.type === "TRIP_ROLE_CHANGED"
                            ? `/trips/${tripContext.id}`
                            : `/u/${actor.username}/trips/${tripContext.id}`
                        }
                        className='inline-flex rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground transition hover:bg-primary/90'
                      >
                        {item.type === "TRIP_ADDED" ||
                        item.type === "TRIP_COMMENT" ||
                        item.type === "TRIP_ROLE_CHANGED"
                          ? "Open trip"
                          : "View plan"}
                      </Link>
                    ) : item.isFollowing ? (
                      <span className='rounded-full bg-secondary px-3 py-1 text-xs font-medium text-muted-foreground'>
                        Following
                      </span>
                    ) : (
                      <button
                        type='button'
                        onClick={() => void handleFollowBack(item)}
                        disabled={busyId === item.id}
                        aria-label={`Follow back @${actor.username}`}
                        className='inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-60'
                      >
                        <UserPlus className='h-3.5 w-3.5' />
                        {busyId === item.id ? "…" : "Follow back"}
                      </button>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

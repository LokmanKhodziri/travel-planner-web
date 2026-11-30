"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { trackEvent } from "@/lib/analytics";
import type { GuestSuggestion, SharedTrip } from "@/types/api";
import { Button } from "@/components/ui/button";
import {
  CheckCircle2,
  Loader2,
  MessageSquarePlus,
  Send,
  UserRound,
  X,
} from "lucide-react";

interface SharedSuggestionsProps {
  token: string;
  activities: SharedTrip["activities"];
  context: { id: string; title: string } | null;
}

const NAME_KEY = "musafir-guest-name";

function localDateKey(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatWhen(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function initials(name: string) {
  return name.trim().slice(0, 1).toUpperCase() || "?";
}

export default function SharedSuggestions({
  token,
  activities,
  context,
}: SharedSuggestionsProps) {
  const [suggestions, setSuggestions] = useState<GuestSuggestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [body, setBody] = useState("");
  const [activityId, setActivityId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const dayKeys = useMemo(
    () =>
      Array.from(
        new Set(activities.map((activity) => localDateKey(activity.startTime))),
      ).sort(),
    [activities],
  );

  const dayNumber = (activity: SharedTrip["activities"][number]) => {
    const index = dayKeys.indexOf(localDateKey(activity.startTime));
    return index >= 0 ? index + 1 : 1;
  };

  useEffect(() => {
    try {
      setName(window.localStorage.getItem(NAME_KEY) ?? "");
    } catch {
      // Ignore private-mode storage errors.
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .getSharedSuggestions(token)
      .then((result) => {
        if (!cancelled) setSuggestions(result);
      })
      .catch((error) => {
        if (!cancelled) {
          setLoadError(
            error instanceof Error
              ? error.message
              : "Could not load suggestions",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  useEffect(() => {
    if (context) setActivityId(context.id);
  }, [context]);

  const selectedActivity = activities.find(
    (activity) => activity.id === activityId,
  );

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setFormError(null);
    setSubmitted(false);

    if (!name.trim()) {
      setFormError("Please add your name so the owner knows who suggested it.");
      return;
    }
    if (body.trim().length < 3) {
      setFormError("Please write a slightly longer suggestion.");
      return;
    }

    setSubmitting(true);
    try {
      const created = await api.createSharedSuggestion(token, {
        authorName: name.trim(),
        body: body.trim(),
        activityId: selectedActivity?.id ?? null,
        dayKey: selectedActivity
          ? localDateKey(selectedActivity.startTime)
          : null,
      });
      setSuggestions((previous) => [created, ...previous]);
      trackEvent("guest_suggestion_created");
      setBody("");
      setActivityId("");
      setSubmitted(true);
      try {
        window.localStorage.setItem(NAME_KEY, name.trim());
      } catch {
        // Ignore.
      }
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "Could not send your suggestion",
      );
    } finally {
      setSubmitting(false);
    }
  }

  const openCount = suggestions.filter(
    (suggestion) => suggestion.status === "OPEN",
  ).length;

  return (
    <section
      id='guest-suggestions'
      className='rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-7'
    >
      <div className='flex flex-wrap items-start justify-between gap-3'>
        <div>
          <h2 className='flex items-center gap-2 text-xl font-bold text-gray-900'>
            <MessageSquarePlus className='h-5 w-5 text-blue-600' />
            Suggestions
          </h2>
          <p className='mt-1 text-sm text-gray-500'>
            Leave an idea or correction for the trip owner. You cannot edit the
            itinerary directly.
          </p>
        </div>
        <span className='rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-600'>
          {openCount} open
        </span>
      </div>

      {loadError ? (
        <p className='mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700'>
          {loadError}
        </p>
      ) : loading ? (
        <p className='mt-4 flex items-center gap-2 text-sm text-gray-500'>
          <Loader2 className='h-4 w-4 animate-spin' />
          Loading suggestions…
        </p>
      ) : suggestions.length === 0 ? (
        <p className='mt-4 rounded-xl border border-dashed border-gray-300 bg-gray-50 p-4 text-sm text-gray-500'>
          No suggestions yet. Be the first to share an idea with the owner.
        </p>
      ) : (
        <ul className='mt-4 space-y-3'>
          {suggestions.map((suggestion) => (
            <li
              key={suggestion.id}
              className='rounded-xl border border-gray-200 bg-gray-50 p-3 sm:p-4'
            >
              <div className='flex items-start gap-3'>
                <span className='flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700'>
                  {initials(suggestion.authorName)}
                </span>
                <div className='min-w-0 flex-1'>
                  <div className='flex flex-wrap items-center gap-x-2 gap-y-1'>
                    <p className='font-semibold text-gray-900'>
                      {suggestion.authorName}
                    </p>
                    <span className='text-xs text-gray-500'>
                      {formatWhen(suggestion.createAt)}
                    </span>
                    {suggestion.status === "RESOLVED" && (
                      <span className='inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-700'>
                        <CheckCircle2 className='h-3 w-3' />
                        Resolved
                      </span>
                    )}
                  </div>
                  {suggestion.activityTitle && (
                    <p className='mt-1 text-xs text-blue-700'>
                      About: {suggestion.activityTitle}
                    </p>
                  )}
                  <p className='mt-1.5 whitespace-pre-wrap break-words text-sm leading-6 text-gray-700'>
                    {suggestion.body}
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <form
        onSubmit={handleSubmit}
        className='mt-5 space-y-3 rounded-xl border border-blue-100 bg-blue-50/50 p-4'
      >
        <div className='flex items-center gap-2'>
          <UserRound className='h-4 w-4 text-blue-700' />
          <h3 className='text-sm font-semibold text-gray-900'>
            Leave a suggestion
          </h3>
        </div>

        <div className='grid gap-3 sm:grid-cols-2'>
          <label className='block space-y-1 text-sm'>
            <span className='font-medium text-gray-700'>Your name</span>
            <input
              type='text'
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setSubmitted(false);
              }}
              maxLength={60}
              placeholder='e.g. Aisyah'
              className='field'
              required
            />
          </label>

          <label className='block space-y-1 text-sm'>
            <span className='font-medium text-gray-700'>
              About <span className='font-normal text-gray-400'>(optional)</span>
            </span>
            <select
              value={activityId}
              onChange={(event) => {
                setActivityId(event.target.value);
                setSubmitted(false);
              }}
              className='field'
            >
              <option value=''>The whole trip</option>
              {activities.map((activity) => (
                <option key={activity.id} value={activity.id}>
                  Day {dayNumber(activity)} · {activity.title}
                </option>
              ))}
            </select>
          </label>
        </div>

        {selectedActivity && (
          <span className='inline-flex max-w-full items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-xs font-medium text-blue-700 ring-1 ring-blue-200'>
            <span className='truncate'>About: {selectedActivity.title}</span>
            <button
              type='button'
              onClick={() => {
                setActivityId("");
                setSubmitted(false);
              }}
              className='rounded-full p-0.5 hover:bg-blue-50'
              aria-label='Remove activity context'
            >
              <X className='h-3 w-3' />
            </button>
          </span>
        )}

        <label className='block space-y-1 text-sm'>
          <span className='font-medium text-gray-700'>Your suggestion</span>
          <textarea
            value={body}
            onChange={(event) => {
              setBody(event.target.value);
              setSubmitted(false);
            }}
            maxLength={1000}
            rows={3}
            placeholder='e.g. Swap the 2pm museum for the Islamic Arts Museum, it closes later.'
            className='field resize-y'
            required
          />
          <span className='block text-right text-[11px] text-gray-500'>
            {body.length}/1000
          </span>
        </label>

        {formError && (
          <p role='alert' className='text-sm text-red-600'>
            {formError}
          </p>
        )}
        {submitted && (
          <p
            role='status'
            className='flex items-center gap-1.5 rounded-lg bg-emerald-50 p-2.5 text-sm text-emerald-700'
          >
            <CheckCircle2 className='h-4 w-4 shrink-0' />
            Sent. The trip owner will see your suggestion.
          </p>
        )}

        <div className='flex flex-wrap items-center justify-between gap-2'>
          <p className='text-[11px] text-gray-500'>
            Your name and note are visible to the trip owner. Do not share
            private information.
          </p>
          <Button
            type='submit'
            disabled={submitting}
            className='gap-1.5'
            size='sm'
          >
            {submitting ? (
              <Loader2 className='h-4 w-4 animate-spin' />
            ) : (
              <Send className='h-4 w-4' />
            )}
            {submitting ? "Sending…" : "Send suggestion"}
          </Button>
        </div>
      </form>
    </section>
  );
}

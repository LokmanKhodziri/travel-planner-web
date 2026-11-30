"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { trackEvent } from "@/lib/analytics";
import type { GuestSuggestion, TripVisibility } from "@/types/api";
import { Button } from "./ui/button";
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Link2,
  MessageSquarePlus,
  RotateCcw,
  Share2,
  Trash2,
  UsersRound,
  X,
} from "lucide-react";

interface ShareTripButtonProps {
  tripId: string;
  tripTitle: string;
  visibility?: TripVisibility;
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

function sortSuggestions(list: GuestSuggestion[]) {
  return [...list].sort((left, right) => {
    if (left.status !== right.status) return left.status === "OPEN" ? -1 : 1;
    return new Date(right.createAt).getTime() - new Date(left.createAt).getTime();
  });
}

export default function ShareTripButton({
  tripId,
  tripTitle,
  visibility: initialVisibility = "PRIVATE",
}: ShareTripButtonProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [shareUrl, setShareUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [visibility, setVisibility] =
    useState<TripVisibility>(initialVisibility);
  const [savingVisibility, setSavingVisibility] = useState(false);

  const [suggestions, setSuggestions] = useState<GuestSuggestion[]>([]);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);
  const [suggestionsError, setSuggestionsError] = useState<string | null>(null);
  const [busySuggestionId, setBusySuggestionId] = useState<string | null>(null);

  const loadSuggestions = useCallback(
    async (showSpinner = false) => {
      if (showSpinner) setSuggestionsLoading(true);
      setSuggestionsError(null);
      try {
        const result = await api.getTripSuggestions(tripId);
        setSuggestions(sortSuggestions(result));
      } catch (e) {
        setSuggestionsError(
          e instanceof Error ? e.message : "Could not load suggestions",
        );
      } finally {
        if (showSpinner) setSuggestionsLoading(false);
      }
    },
    [tripId],
  );

  useEffect(() => {
    void loadSuggestions();
  }, [loadSuggestions]);

  useEffect(() => {
    setShareUrl(token ? `${window.location.origin}/shared/${token}` : "");
  }, [token]);

  const openCount = suggestions.filter(
    (suggestion) => suggestion.status === "OPEN",
  ).length;

  async function openShare() {
    setOpen(true);
    setLoading(true);
    setError(null);
    void loadSuggestions(true);
    try {
      const result = await api.getTripShare(tripId);
      setToken(result.token);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load sharing");
    } finally {
      setLoading(false);
    }
  }

  async function enableShare() {
    setLoading(true);
    setError(null);
    try {
      const result = await api.enableTripShare(tripId);
      trackEvent("share_link_created");
      setToken(result.token);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not create a share link");
    } finally {
      setLoading(false);
    }
  }

  async function disableShare() {
    if (!window.confirm("Stop sharing this trip? The link will stop working.")) {
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await api.disableTripShare(tripId);
      setToken(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not stop sharing");
    } finally {
      setLoading(false);
    }
  }

  async function copyLink() {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("Could not copy automatically. Select the link and copy it.");
    }
  }

  async function toggleFollowerSharing() {
    const next: TripVisibility =
      visibility === "FOLLOWERS" ? "PRIVATE" : "FOLLOWERS";
    setSavingVisibility(true);
    setError(null);
    try {
      const result = await api.setTripVisibility(tripId, next);
      setVisibility(result.visibility);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not update follower sharing",
      );
    } finally {
      setSavingVisibility(false);
    }
  }

  async function toggleSuggestion(suggestion: GuestSuggestion) {
    const nextStatus =
      suggestion.status === "OPEN" ? "RESOLVED" : "OPEN";
    setBusySuggestionId(suggestion.id);
    setSuggestionsError(null);
    try {
      const updated = await api.updateTripSuggestion(
        tripId,
        suggestion.id,
        nextStatus,
      );
      setSuggestions((previous) =>
        sortSuggestions(
          previous.map((item) =>
            item.id === updated.id ? updated : item,
          ),
        ),
      );
    } catch (e) {
      setSuggestionsError(
        e instanceof Error ? e.message : "Could not update the suggestion",
      );
    } finally {
      setBusySuggestionId(null);
    }
  }

  async function removeSuggestion(suggestion: GuestSuggestion) {
    if (
      !window.confirm(
        `Delete the suggestion from ${suggestion.authorName}? This cannot be undone.`,
      )
    ) {
      return;
    }
    setBusySuggestionId(suggestion.id);
    setSuggestionsError(null);
    try {
      await api.deleteTripSuggestion(tripId, suggestion.id);
      setSuggestions((previous) =>
        previous.filter((item) => item.id !== suggestion.id),
      );
    } catch (e) {
      setSuggestionsError(
        e instanceof Error ? e.message : "Could not delete the suggestion",
      );
    } finally {
      setBusySuggestionId(null);
    }
  }

  return (
    <>
      <Button
        type='button'
        variant='outline'
        onClick={openShare}
        className='relative w-10 px-0 sm:w-auto sm:px-4'
        aria-label={
          openCount > 0
            ? `Share ${tripTitle}, ${openCount} open suggestions`
            : `Share ${tripTitle}`
        }
      >
        <Share2 className='h-4 w-4' />
        <span className='hidden sm:inline'>Share</span>
        {openCount > 0 && (
          <span className='absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold leading-none text-white'>
            {openCount > 9 ? "9+" : openCount}
          </span>
        )}
      </Button>

      {open && (
        <div
          className='fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4'
          role='dialog'
          aria-modal='true'
          aria-labelledby='share-trip-title'
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <div className='max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-gray-200 bg-white p-5 shadow-2xl sm:p-6'>
            <div className='flex items-start justify-between gap-3'>
              <div>
                <p className='text-xs font-semibold uppercase tracking-[0.16em] text-blue-700'>
                  Share trip
                </p>
                <h2
                  id='share-trip-title'
                  className='mt-1 text-xl font-bold text-gray-900'
                >
                  {tripTitle}
                </h2>
              </div>
              <button
                type='button'
                onClick={() => setOpen(false)}
                className='rounded-lg p-2 text-gray-500 hover:bg-gray-100'
                aria-label='Close share dialog'
              >
                <X className='h-4 w-4' />
              </button>
            </div>

            <p className='mt-3 text-sm leading-6 text-gray-600'>
              Anyone with this link can <strong>view</strong> the itinerary and
              leave suggestions. They cannot edit, delete or add anything
              directly. Guests do not need an account.
            </p>

            {error && (
              <p className='mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700'>
                {error}
              </p>
            )}

            {loading ? (
              <div className='mt-5 flex items-center gap-2 text-sm text-gray-500'>
                <span className='h-4 w-4 animate-spin rounded-full border-2 border-blue-500 border-t-transparent' />
                Preparing share link…
              </div>
            ) : token ? (
              <div className='mt-5 space-y-3'>
                <label className='field-label' htmlFor='share-url'>
                  View-only link
                </label>
                <div className='flex gap-2'>
                  <input
                    id='share-url'
                    readOnly
                    value={shareUrl}
                    onFocus={(event) => event.currentTarget.select()}
                    className='field min-w-0 flex-1 text-sm'
                  />
                  <Button
                    type='button'
                    size='sm'
                    onClick={() => void copyLink()}
                    className='shrink-0 gap-1.5'
                  >
                    {copied ? (
                      <Check className='h-4 w-4' />
                    ) : (
                      <Copy className='h-4 w-4' />
                    )}
                    {copied ? "Copied" : "Copy"}
                  </Button>
                </div>

                <div className='flex flex-wrap gap-2'>
                  <Button asChild size='sm' variant='outline' className='gap-1.5'>
                    <a href={shareUrl} target='_blank' rel='noreferrer'>
                      <ExternalLink className='h-4 w-4' />
                      Preview as guest
                    </a>
                  </Button>
                  <Button
                    type='button'
                    size='sm'
                    variant='ghost'
                    onClick={() => void disableShare()}
                    className='text-red-600 hover:bg-red-50 hover:text-red-700'
                  >
                    Stop sharing
                  </Button>
                </div>

                <p className='text-xs text-gray-500'>
                  Share it on WhatsApp or anywhere else. Revoking stops the link
                  immediately.
                </p>
              </div>
            ) : (
              <div className='mt-5'>
                <Button
                  type='button'
                  onClick={() => void enableShare()}
                  className='w-full gap-2'
                >
                  <Link2 className='h-4 w-4' />
                  Create view-only link
                </Button>
                <p className='mt-2 text-xs text-gray-500'>
                  You can stop sharing at any time.
                </p>
              </div>
            )}

            <div className='mt-6 border-t border-gray-200 pt-4'>
              <div className='flex items-start justify-between gap-3'>
                <div>
                  <h3 className='flex items-center gap-2 text-sm font-semibold text-gray-900'>
                    <UsersRound className='h-4 w-4 text-blue-600' />
                    Share with followers
                  </h3>
                  <p className='mt-1 text-xs leading-5 text-gray-600'>
                    Followers can open a read-only itinerary from your public
                    profile. They cannot edit or see expenses and budgets.
                  </p>
                </div>
                <button
                  type='button'
                  role='switch'
                  aria-checked={visibility === "FOLLOWERS"}
                  aria-label='Share this trip with followers'
                  disabled={savingVisibility}
                  onClick={() => void toggleFollowerSharing()}
                  className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition disabled:opacity-60 ${
                    visibility === "FOLLOWERS" ? "bg-primary" : "bg-gray-300"
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 rounded-full bg-white shadow transition ${
                      visibility === "FOLLOWERS"
                        ? "translate-x-6"
                        : "translate-x-1"
                    }`}
                  />
                </button>
              </div>
              <p className='mt-2 text-[11px] text-gray-500'>
                {visibility === "FOLLOWERS"
                  ? "On · followers can see this plan."
                  : "Off · only trip members and people with the link can see it."}
              </p>
            </div>

            <div className='mt-6 border-t border-gray-200 pt-4'>
              <div className='flex items-center justify-between gap-2'>
                <h3 className='flex items-center gap-2 text-sm font-semibold text-gray-900'>
                  <MessageSquarePlus className='h-4 w-4 text-blue-600' />
                  Guest suggestions
                </h3>
                {openCount > 0 && (
                  <span className='rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800'>
                    {openCount} open
                  </span>
                )}
              </div>

              {suggestionsError && (
                <p className='mt-2 rounded-lg bg-red-50 p-2.5 text-xs text-red-700'>
                  {suggestionsError}
                </p>
              )}

              {suggestionsLoading ? (
                <p className='mt-3 flex items-center gap-2 text-xs text-gray-500'>
                  <span className='h-3.5 w-3.5 animate-spin rounded-full border-2 border-blue-500 border-t-transparent' />
                  Loading suggestions…
                </p>
              ) : suggestions.length === 0 ? (
                <p className='mt-3 rounded-lg border border-dashed border-gray-300 bg-gray-50 p-3 text-xs text-gray-500'>
                  No suggestions yet. Share the link and guests can leave ideas
                  without creating an account.
                </p>
              ) : (
                <ul className='mt-3 max-h-72 space-y-2 overflow-y-auto pr-1'>
                  {suggestions.map((suggestion) => {
                    const busy = busySuggestionId === suggestion.id;
                    return (
                      <li
                        key={suggestion.id}
                        className='rounded-lg border border-gray-200 bg-gray-50 p-3'
                      >
                        <div className='flex items-start justify-between gap-2'>
                          <div className='min-w-0'>
                            <p className='text-sm font-semibold text-gray-900'>
                              {suggestion.authorName}
                            </p>
                            <p className='text-[11px] text-gray-500'>
                              {formatWhen(suggestion.createAt)}
                              {suggestion.activityTitle
                                ? ` · ${suggestion.activityTitle}`
                                : ""}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              suggestion.status === "RESOLVED"
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-blue-100 text-blue-700"
                            }`}
                          >
                            {suggestion.status === "RESOLVED"
                              ? "Resolved"
                              : "Open"}
                          </span>
                        </div>
                        <p className='mt-1.5 whitespace-pre-wrap break-words text-sm leading-6 text-gray-700'>
                          {suggestion.body}
                        </p>
                        <div className='mt-2 flex flex-wrap gap-1.5'>
                          <Button
                            type='button'
                            size='sm'
                            variant='outline'
                            disabled={busy}
                            onClick={() => void toggleSuggestion(suggestion)}
                            className='gap-1'
                          >
                            {suggestion.status === "OPEN" ? (
                              <>
                                <CheckCircle2 className='h-3.5 w-3.5' />
                                Resolve
                              </>
                            ) : (
                              <>
                                <RotateCcw className='h-3.5 w-3.5' />
                                Reopen
                              </>
                            )}
                          </Button>
                          <Button
                            type='button'
                            size='sm'
                            variant='ghost'
                            disabled={busy}
                            onClick={() => void removeSuggestion(suggestion)}
                            className='gap-1 text-red-600 hover:bg-red-50 hover:text-red-700'
                          >
                            <Trash2 className='h-3.5 w-3.5' />
                            Delete
                          </Button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

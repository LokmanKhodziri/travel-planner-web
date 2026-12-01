"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  Check,
  Loader2,
  MapPin,
  Sparkles,
  Wand2,
  X,
} from "lucide-react";
import { api } from "@/lib/api";
import { trackEvent } from "@/lib/analytics";
import type { AiStatus, AiTripDraft } from "@/types/api";

export default function AiTripPlanner() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<AiStatus | null>(null);
  const [prompt, setPrompt] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [draft, setDraft] = useState<AiTripDraft | null>(null);
  const [generating, setGenerating] = useState(false);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || status) return;
    api
      .getAiStatus()
      .then(setStatus)
      .catch(() => setStatus({ configured: false, model: "" }));
  }, [open, status]);

  function reset() {
    setDraft(null);
    setError(null);
  }

  async function generate() {
    if (prompt.trim().length < 10) {
      setError("Describe the trip in a little more detail.");
      return;
    }
    if (Boolean(startDate) !== Boolean(endDate)) {
      setError("Choose both dates, or leave both empty.");
      return;
    }
    setGenerating(true);
    setError(null);
    setDraft(null);
    try {
      const result = await api.generateAiTripDraft({
        prompt: prompt.trim(),
        startDate: startDate || null,
        endDate: endDate || null,
      });
      setDraft(result.draft);
      trackEvent("ai_trip_drafted");
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not generate an itinerary",
      );
    } finally {
      setGenerating(false);
    }
  }

  async function apply() {
    if (!draft) return;
    setApplying(true);
    setError(null);
    try {
      const trip = await api.applyAiTripDraft(draft);
      setOpen(false);
      router.push(`/trips/${trip.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not create the trip");
    } finally {
      setApplying(false);
    }
  }

  return (
    <>
      <button
        type='button'
        onClick={() => {
          setOpen(true);
          reset();
        }}
        className='inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-primary/25 bg-primary/10 px-4 py-3 text-sm font-semibold text-primary transition hover:bg-primary/15 sm:w-auto'
      >
        <Sparkles className='h-4 w-4' />
        Plan with AI
      </button>

      {open && (
        <div
          className='fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-4'
          role='dialog'
          aria-modal='true'
          aria-labelledby='ai-trip-planner-title'
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <div className='max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-border bg-card p-5 shadow-2xl sm:p-6'>
            <div className='flex items-start justify-between gap-3'>
              <div>
                <p className='inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary'>
                  <Wand2 className='h-3.5 w-3.5' />
                  AI planner
                </p>
                <h2
                  id='ai-trip-planner-title'
                  className='mt-1 font-display text-2xl font-semibold text-foreground'
                >
                  Plan a trip with AI
                </h2>
                <p className='mt-1 text-sm leading-6 text-muted-foreground'>
                  Describe the vibe, pace, food and places you want. Nothing is
                  saved until you approve the draft.
                </p>
              </div>
              <button
                type='button'
                onClick={() => setOpen(false)}
                className='rounded-lg p-2 text-muted-foreground hover:bg-secondary'
                aria-label='Close AI planner'
              >
                <X className='h-4 w-4' />
              </button>
            </div>

            {status && !status.configured && (
              <div className='mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm leading-6 text-amber-900'>
                AI planning is not configured on this environment yet. Add an
                AI provider key (for example
                <code className='mx-1 rounded bg-white/70 px-1.5 py-0.5 text-xs'>
                  GROQ_API_KEY
                </code>
                ) to the API environment and redeploy.
              </div>
            )}

            <div className='mt-4 space-y-3'>
              <label className='block space-y-1 text-sm'>
                <span className='font-medium text-foreground'>
                  What kind of trip?
                </span>
                <textarea
                  value={prompt}
                  onChange={(event) => setPrompt(event.target.value)}
                  rows={4}
                  maxLength={2000}
                  className='field min-h-28 resize-y'
                  placeholder='e.g. 5 days in Istanbul in April for two people. Halal food, history, mosques, a hammam, and not too rushed.'
                />
              </label>
              <div className='grid gap-3 sm:grid-cols-2'>
                <label className='block space-y-1 text-sm'>
                  <span className='font-medium text-foreground'>
                    Start date <span className='text-muted-foreground'>(optional)</span>
                  </span>
                  <input
                    type='date'
                    value={startDate}
                    onChange={(event) => setStartDate(event.target.value)}
                    className='field'
                  />
                </label>
                <label className='block space-y-1 text-sm'>
                  <span className='font-medium text-foreground'>
                    End date <span className='text-muted-foreground'>(optional)</span>
                  </span>
                  <input
                    type='date'
                    value={endDate}
                    onChange={(event) => setEndDate(event.target.value)}
                    className='field'
                  />
                </label>
              </div>
            </div>

            {error && (
              <p className='mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700' role='alert'>
                {error}
              </p>
            )}

            <div className='mt-4 flex flex-wrap gap-2'>
              <button
                type='button'
                onClick={() => void generate()}
                disabled={generating || status?.configured === false}
                className='inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-60'
              >
                {generating ? (
                  <Loader2 className='h-4 w-4 animate-spin' />
                ) : (
                  <Sparkles className='h-4 w-4' />
                )}
                {generating ? "Planning…" : draft ? "Regenerate" : "Generate plan"}
              </button>
              {draft && (
                <button
                  type='button'
                  onClick={() => void apply()}
                  disabled={applying}
                  className='inline-flex items-center gap-2 rounded-full border border-primary bg-card px-4 py-2.5 text-sm font-semibold text-primary transition hover:bg-primary/5 disabled:opacity-60'
                >
                  {applying ? (
                    <Loader2 className='h-4 w-4 animate-spin' />
                  ) : (
                    <Check className='h-4 w-4' />
                  )}
                  {applying ? "Creating…" : "Create this trip"}
                </button>
              )}
            </div>

            {draft && (
              <section className='mt-5 space-y-4 border-t border-border pt-4'>
                <div>
                  <h3 className='font-display text-xl font-semibold text-foreground'>
                    {draft.title}
                  </h3>
                  <p className='mt-1 flex flex-wrap items-center gap-3 text-xs text-muted-foreground'>
                    <span className='inline-flex items-center gap-1'>
                      <CalendarDays className='h-3.5 w-3.5' />
                      {draft.startDate} – {draft.endDate}
                    </span>
                    {draft.destinationCity && (
                      <span className='inline-flex items-center gap-1'>
                        <MapPin className='h-3.5 w-3.5' />
                        {draft.destinationCity}
                      </span>
                    )}
                    <span>{draft.currency}</span>
                  </p>
                  <p className='mt-2 whitespace-pre-wrap text-sm leading-6 text-foreground/80'>
                    {draft.description}
                  </p>
                </div>

                {draft.dateSuggestions.length > 0 && (
                  <div className='rounded-xl border border-border bg-background/60 p-3'>
                    <p className='text-xs font-semibold uppercase tracking-wide text-muted-foreground'>
                      Date ideas
                    </p>
                    <ul className='mt-2 space-y-1.5 text-sm text-foreground/80'>
                      {draft.dateSuggestions.map((suggestion) => (
                        <li key={`${suggestion.startDate}-${suggestion.endDate}`}>
                          <span className='font-medium'>
                            {suggestion.startDate} – {suggestion.endDate}
                          </span>{" "}
                          · {suggestion.reason}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className='space-y-3'>
                  {draft.days.map((day) => (
                    <article
                      key={day.date}
                      className='rounded-xl border border-border bg-background/60 p-3'
                    >
                      <h4 className='text-sm font-semibold text-foreground'>
                        {new Date(`${day.date}T00:00:00Z`).toLocaleDateString(
                          "en-GB",
                          {
                            weekday: "short",
                            day: "numeric",
                            month: "short",
                          },
                        )}
                      </h4>
                      <ul className='mt-2 space-y-2'>
                        {day.activities.map((activity, index) => (
                          <li
                            key={`${day.date}-${index}-${activity.title}`}
                            className='flex gap-2 text-sm'
                          >
                            <span className='w-24 shrink-0 font-mono text-xs text-muted-foreground'>
                              {activity.startTime}–{activity.endTime}
                            </span>
                            <span className='min-w-0'>
                              <span className='font-medium text-foreground'>
                                {activity.title}
                              </span>
                              {activity.address && (
                                <span className='block text-xs text-muted-foreground'>
                                  {activity.address}
                                </span>
                              )}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </article>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      )}
    </>
  );
}

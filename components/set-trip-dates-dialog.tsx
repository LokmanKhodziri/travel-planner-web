"use client";

import { useEffect, useState } from "react";
import { CalendarClock, LoaderCircle, X } from "lucide-react";
import { api } from "@/lib/api";
import { Button } from "./ui/button";

interface SetTripDatesDialogProps {
  open: boolean;
  tripId: string;
  isDraft?: boolean;
  onClose: () => void;
}

export default function SetTripDatesDialog({
  open,
  tripId,
  isDraft = true,
  onClose,
}: SetTripDatesDialogProps) {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setStartDate("");
    setEndDate("");
    setError(null);
    setSaving(false);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !saving) onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, saving, onClose]);

  if (!open) return null;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!startDate || !endDate) {
      setError("Choose both dates.");
      return;
    }
    if (endDate < startDate) {
      setError("The end date cannot be before the start date.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await api.setTripDates(tripId, { startDate, endDate });
      // A full reload makes sure the planner and expense dates reflect the
      // shifted plan immediately.
      window.location.reload();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not set the trip dates.",
      );
      setSaving(false);
    }
  }

  return (
    <div className='fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4'>
      <div
        className='max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-border bg-card p-5 shadow-2xl sm:p-6'
        role='dialog'
        aria-modal='true'
        aria-labelledby='set-dates-title'
      >
        <div className='flex items-start justify-between gap-3'>
          <div>
            <p className='eyebrow'>{isDraft ? "Draft plan" : "Update plan"}</p>
            <h2
              id='set-dates-title'
              className='mt-1 font-display text-2xl font-semibold tracking-tight text-foreground'
            >
              {isDraft ? "Set the trip dates" : "Change the trip dates"}
            </h2>
          </div>
          <button
            type='button'
            onClick={onClose}
            disabled={saving}
            aria-label='Close set dates dialog'
            className='rounded-full border border-border p-2 text-muted-foreground transition hover:bg-secondary hover:text-foreground disabled:opacity-50'
          >
            <X className='h-4 w-4' />
          </button>
        </div>

        <p className='mt-3 text-sm leading-6 text-muted-foreground'>
          {isDraft
            ? "When you know the dates, your Day 1 plan moves to the new start. Every activity and expense date shifts with it, so nothing is lost."
            : "The whole plan moves to the new window. Activities and expense dates keep their day and time, so nothing is lost."}
        </p>

        <form className='mt-5 space-y-4' onSubmit={handleSubmit}>
          <div className='grid gap-4 sm:grid-cols-2'>
            <div>
              <label htmlFor='trip-start-date' className='field-label mb-1.5'>
                Start date
              </label>
              <input
                id='trip-start-date'
                type='date'
                value={startDate}
                onChange={(event) => {
                  setStartDate(event.target.value);
                  setError(null);
                  if (!endDate || endDate < event.target.value) {
                    setEndDate(event.target.value);
                  }
                }}
                required
                className='field'
              />
            </div>
            <div>
              <label htmlFor='trip-end-date' className='field-label mb-1.5'>
                End date
              </label>
              <input
                id='trip-end-date'
                type='date'
                value={endDate}
                min={startDate || undefined}
                onChange={(event) => setEndDate(event.target.value)}
                required
                className='field'
              />
            </div>
          </div>

          <div className='flex items-start gap-2 rounded-xl border border-saffron/30 bg-saffron-soft/60 p-3 text-xs leading-5 text-amber-900'>
            <CalendarClock className='mt-0.5 h-4 w-4 shrink-0' />
            <span>
              Your activities keep their times and shift to the new dates. If
              the new trip is shorter, extra activities stay available in the
              planner.
            </span>
          </div>

          {error && (
            <p className='rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive'>
              {error}
            </p>
          )}

          <div className='flex flex-wrap justify-end gap-2'>
            <Button
              type='button'
              variant='ghost'
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button type='submit' disabled={saving} className='gap-2'>
              {saving && <LoaderCircle className='h-4 w-4 animate-spin' />}
              {saving ? "Setting dates…" : "Set dates"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

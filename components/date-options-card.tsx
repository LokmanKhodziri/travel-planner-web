"use client";

import { useState } from "react";
import {
  CalendarRange,
  LoaderCircle,
  Plus,
  Trash2,
} from "lucide-react";
import { api } from "@/lib/api";
import { CURRENCY_OPTIONS } from "@/lib/expense-categories";
import type { TripDateOption } from "@/types/api";
import { Button } from "./ui/button";

interface DateOptionsCardProps {
  tripId: string;
  options: TripDateOption[];
  canEdit: boolean;
  isDraft: boolean;
  defaultCurrency: string;
}

function formatRange(option: TripDateOption) {
  const format = (value: string) =>
    new Date(`${value.slice(0, 10)}T12:00:00Z`).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    });
  return `${format(option.startDate)} – ${format(option.endDate)}`;
}

export default function DateOptionsCard({
  tripId,
  options,
  canEdit,
  isDraft,
  defaultCurrency,
}: DateOptionsCardProps) {
  const [items, setItems] = useState(options);
  const [adding, setAdding] = useState(false);
  const [label, setLabel] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [fare, setFare] = useState("");
  const [currency, setCurrency] = useState(defaultCurrency);
  const [airline, setAirline] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [usingId, setUsingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function resetForm() {
    setLabel("");
    setStartDate("");
    setEndDate("");
    setFare("");
    setCurrency(defaultCurrency);
    setAirline("");
    setNote("");
    setError(null);
    setAdding(false);
  }

  async function handleAdd(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!label.trim() || !startDate || !endDate) {
      setError("Add a label and both dates.");
      return;
    }
    if (endDate < startDate) {
      setError("The end date cannot be before the start date.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const option = await api.createDateOption(tripId, {
        label: label.trim(),
        startDate,
        endDate,
        targetFare: fare.trim() ? Number(fare) : null,
        currency: fare.trim() ? currency : null,
        airline: airline.trim() || null,
        note: note.trim() || null,
      });
      setItems((current) =>
        [...current, option].sort((left, right) =>
          left.startDate.localeCompare(right.startDate),
        ),
      );
      resetForm();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save the date option.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleUse(option: TripDateOption) {
    setUsingId(option.id);
    setError(null);
    try {
      await api.setTripDates(tripId, {
        startDate: option.startDate.slice(0, 10),
        endDate: option.endDate.slice(0, 10),
      });
      window.location.reload();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not apply those dates.",
      );
      setUsingId(null);
    }
  }

  async function handleRemove(option: TripDateOption) {
    setDeletingId(option.id);
    setError(null);
    try {
      await api.deleteDateOption(tripId, option.id);
      setItems((current) => current.filter((item) => item.id !== option.id));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not remove the option.",
      );
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className='editorial-card p-5'>
      <div className='flex items-start justify-between gap-3'>
        <div>
          <p className='eyebrow'>Date options</p>
          <h3 className='mt-1 font-display text-xl font-semibold text-foreground'>
            Windows worth watching
          </h3>
          <p className='mt-1 text-sm leading-6 text-muted-foreground'>
            Keep the ranges you are considering. Apply one when the fare is
            right.
          </p>
        </div>
        {canEdit && isDraft && !adding && (
          <Button
            type='button'
            size='sm'
            variant='outline'
            onClick={() => setAdding(true)}
            className='shrink-0 gap-1.5'
            aria-label='Add a date option'
          >
            <Plus className='h-3.5 w-3.5' />
            Add
          </Button>
        )}
      </div>

      {adding && (
        <form
          onSubmit={handleAdd}
          className='mt-4 space-y-3 rounded-xl border border-border bg-background/50 p-3'
        >
          <div>
            <label htmlFor='date-option-label' className='field-label mb-1'>
              Label
            </label>
            <input
              id='date-option-label'
              value={label}
              onChange={(event) => setLabel(event.target.value)}
              placeholder='e.g. March school holidays'
              maxLength={120}
              className='field'
              required
            />
          </div>
          <div className='grid grid-cols-2 gap-2'>
            <div>
              <label htmlFor='date-option-start' className='field-label mb-1'>
                Start
              </label>
              <input
                id='date-option-start'
                type='date'
                value={startDate}
                onChange={(event) => {
                  setStartDate(event.target.value);
                  if (!endDate || endDate < event.target.value) {
                    setEndDate(event.target.value);
                  }
                }}
                className='field'
                required
              />
            </div>
            <div>
              <label htmlFor='date-option-end' className='field-label mb-1'>
                End
              </label>
              <input
                id='date-option-end'
                type='date'
                value={endDate}
                min={startDate || undefined}
                onChange={(event) => setEndDate(event.target.value)}
                className='field'
                required
              />
            </div>
          </div>
          <div className='rounded-xl border border-saffron/30 bg-saffron-soft/40 p-3'>
            <p className='text-[10px] font-semibold uppercase tracking-[0.12em] text-amber-900'>
              Price watch (optional)
            </p>
            <div className='mt-2 grid grid-cols-[1fr_auto] gap-2'>
              <input
                id='date-option-fare'
                type='number'
                min='0'
                step='0.01'
                value={fare}
                onChange={(event) => setFare(event.target.value)}
                placeholder='Target fare'
                className='field'
              />
              <select
                id='date-option-currency'
                value={currency}
                onChange={(event) => setCurrency(event.target.value)}
                className='field w-24'
                aria-label='Fare currency'
              >
                {CURRENCY_OPTIONS.map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </select>
            </div>
            <input
              id='date-option-airline'
              value={airline}
              onChange={(event) => setAirline(event.target.value)}
              placeholder='Airline or route (e.g. AirAsia KUL–KIX)'
              maxLength={120}
              className='field mt-2'
            />
            <input
              id='date-option-note'
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder='Note (optional)'
              maxLength={500}
              className='field mt-2'
            />
          </div>
          <div className='flex justify-end gap-2'>
            <Button
              type='button'
              variant='ghost'
              size='sm'
              onClick={resetForm}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button type='submit' size='sm' disabled={saving} className='gap-1.5'>
              {saving && <LoaderCircle className='h-3.5 w-3.5 animate-spin' />}
              {saving ? "Saving…" : "Save option"}
            </Button>
          </div>
        </form>
      )}

      {items.length === 0 ? (
        <p className='mt-4 rounded-xl border border-dashed border-border p-3 text-xs leading-5 text-muted-foreground'>
          No date options yet. Add the windows you are watching and apply one
          later.
        </p>
      ) : (
        <ul className='mt-4 space-y-2'>
          {items.map((option) => (
            <li
              key={option.id}
              className='rounded-xl border border-border bg-background/50 p-3'
            >
              <div className='flex items-start justify-between gap-2'>
                <div className='min-w-0'>
                  <p className='truncate text-sm font-semibold text-foreground'>
                    {option.label}
                  </p>
                  <p className='mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground'>
                    <CalendarRange className='h-3.5 w-3.5 shrink-0 text-primary' />
                    {formatRange(option)}
                  </p>
                  {option.targetFare != null && (
                    <span className='mt-1.5 inline-flex rounded-full bg-saffron-soft px-2 py-0.5 text-[10px] font-semibold text-amber-900'>
                      {option.currency ?? defaultCurrency}{" "}
                      {Number(option.targetFare).toLocaleString(undefined, {
                        maximumFractionDigits: 2,
                      })}{" "}
                      target
                    </span>
                  )}
                  {option.airline && (
                    <p className='mt-1 text-xs text-muted-foreground'>
                      {option.airline}
                    </p>
                  )}
                  {option.note && (
                    <p className='mt-1 text-xs leading-5 text-muted-foreground'>
                      {option.note}
                    </p>
                  )}
                </div>
                {canEdit && (
                  <div className='flex shrink-0 items-center gap-1'>
                    <Button
                      type='button'
                      size='sm'
                      className='h-7 px-2 text-[11px]'
                      onClick={() => void handleUse(option)}
                      disabled={usingId === option.id || deletingId === option.id}
                    >
                      {usingId === option.id ? (
                        <LoaderCircle className='h-3 w-3 animate-spin' />
                      ) : (
                        "Use"
                      )}
                    </Button>
                    <Button
                      type='button'
                      variant='ghost'
                      size='icon'
                      className='h-7 w-7 text-muted-foreground hover:bg-destructive/10 hover:text-destructive'
                      onClick={() => void handleRemove(option)}
                      disabled={usingId === option.id || deletingId === option.id}
                      aria-label={`Remove ${option.label}`}
                    >
                      <Trash2 className='h-3.5 w-3.5' />
                    </Button>
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {error && (
        <p className='mt-3 rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive'>
          {error}
        </p>
      )}
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import {
  Hotel,
  LoaderCircle,
  MapPin,
  Plane,
  TrainFront,
  X,
} from "lucide-react";
import { api } from "@/lib/api";
import { trackEvent } from "@/lib/analytics";
import { Button } from "./ui/button";
import type { BookingKind, BookingPreviewItem } from "@/types/api";

interface BookingImportDialogProps {
  open: boolean;
  tripId: string;
  onClose: () => void;
  onImported: (result: { imported: number; skipped: number }) => void;
}

const KIND_META: Record<
  BookingKind,
  { label: string; icon: typeof Plane; tone: string }
> = {
  flight: {
    label: "Flight",
    icon: Plane,
    tone: "bg-primary/10 text-primary",
  },
  hotel: {
    label: "Hotel",
    icon: Hotel,
    tone: "bg-saffron-soft text-amber-800",
  },
  train: {
    label: "Train",
    icon: TrainFront,
    tone: "bg-teal-100 text-teal-700",
  },
  activity: {
    label: "Stop",
    icon: MapPin,
    tone: "bg-secondary text-muted-foreground",
  },
};

const SAMPLE = `Flight MH 123 Kuala Lumpur (KUL) → Tokyo (HND)
10 Dec 2026, 09:00 - 12:30

Namba Oriental Hotel
Check-in: 12 Dec 2026, 15:00
Check-out: 14 Dec 2026, 11:00`;

function formatDateTime(value: string) {
  return new Date(value).toLocaleString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export default function BookingImportDialog({
  open,
  tripId,
  onClose,
  onImported,
}: BookingImportDialogProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState("");
  const [step, setStep] = useState<"input" | "preview">("input");
  const [items, setItems] = useState<BookingPreviewItem[]>([]);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [skippedOutside, setSkippedOutside] = useState(0);
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setText("");
    setStep("input");
    setItems([]);
    setSelected(new Set());
    setSkippedOutside(0);
    setError(null);
    setLoading(false);
    setImporting(false);
    window.setTimeout(() => textareaRef.current?.focus(), 50);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !loading && !importing) onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, loading, importing, onClose]);

  if (!open) return null;

  async function handlePreview() {
    const trimmed = text.trim();
    if (trimmed.length < 10) {
      setError("Paste a booking confirmation first.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const result = await api.previewBookingImport(
        tripId,
        trimmed,
        new Date().getTimezoneOffset(),
      );
      setItems(result.items);
      setSelected(new Set(result.items.map((_, index) => index)));
      setSkippedOutside(result.skippedOutside);
      setStep("preview");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not read that booking.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleImport() {
    const chosen = items
      .map((_, index) => index)
      .filter((index) => selected.has(index));
    if (chosen.length === 0) {
      setError("Choose at least one stop to add.");
      return;
    }

    setImporting(true);
    setError(null);
    try {
      const result = await api.importBooking(
        tripId,
        text.trim(),
        chosen,
        new Date().getTimezoneOffset(),
      );
      trackEvent("booking_imported", {
        stops: result.imported,
        skipped: result.skipped,
      });
      onImported(result);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not import the booking.",
      );
    } finally {
      setImporting(false);
    }
  }

  function toggle(index: number) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  }

  const chosenCount = selected.size;

  return (
    <div className='fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4'>
      <div
        className='max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-border bg-card p-5 shadow-2xl sm:p-6'
        role='dialog'
        aria-modal='true'
        aria-labelledby='booking-import-title'
      >
        <div className='flex items-start justify-between gap-3'>
          <div>
            <p className='eyebrow'>
              {step === "input" ? "Bookings" : "Review"}
            </p>
            <h2
              id='booking-import-title'
              className='mt-1 font-display text-2xl font-semibold tracking-tight text-foreground'
            >
              {step === "input" ? "Import a booking" : "Add these stops?"}
            </h2>
          </div>
          <button
            type='button'
            onClick={onClose}
            disabled={loading || importing}
            aria-label='Close booking import'
            className='rounded-full border border-border p-2 text-muted-foreground transition hover:bg-secondary hover:text-foreground disabled:opacity-50'
          >
            <X className='h-4 w-4' />
          </button>
        </div>

        {step === "input" ? (
          <div className='mt-5 space-y-4'>
            <p className='text-sm leading-6 text-muted-foreground'>
              Paste a flight, hotel or train confirmation. We look for the date
              and time on each line, keep the title around it, and show you the
              stops before anything is added.
            </p>
            <div>
              <label
                htmlFor='booking-text'
                className='field-label mb-1.5 block'
              >
                Booking confirmation
              </label>
              <textarea
                id='booking-text'
                ref={textareaRef}
                value={text}
                onChange={(event) => setText(event.target.value)}
                rows={9}
                placeholder={SAMPLE}
                className='field min-h-44 resize-y font-mono text-[13px] leading-6'
              />
              <p className='field-hint'>
                Dates like <span className='font-medium'>10 Dec 2026</span>,{" "}
                <span className='font-medium'>2026-12-10</span> or{" "}
                <span className='font-medium'>Dec 10, 2026</span>. Times like{" "}
                <span className='font-medium'>09:00</span> or{" "}
                <span className='font-medium'>7:30 PM</span>.
              </p>
            </div>

            {error && (
              <p className='rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive'>
                {error}
              </p>
            )}

            <div className='flex flex-wrap justify-end gap-2'>
              <Button type='button' variant='ghost' onClick={onClose}>
                Cancel
              </Button>
              <Button
                type='button'
                onClick={() => void handlePreview()}
                disabled={loading}
                className='gap-2'
              >
                {loading && <LoaderCircle className='h-4 w-4 animate-spin' />}
                {loading ? "Reading…" : "Find stops"}
              </Button>
            </div>
          </div>
        ) : (
          <div className='mt-5 space-y-4'>
            <p className='text-sm leading-6 text-muted-foreground'>
              Found {items.length} dated stop{items.length === 1 ? "" : "s"}.
              Uncheck anything that is not part of the plan.
              {skippedOutside > 0
                ? ` ${skippedOutside} outside the trip dates ${
                    skippedOutside === 1 ? "was" : "were"
                  } left out.`
                : ""}
            </p>

            <ul className='space-y-2'>
              {items.map((item, index) => {
                const meta = KIND_META[item.kind];
                const Icon = meta.icon;
                const checked = selected.has(index);

                return (
                  <li key={`${item.title}-${item.start}`}>
                    <label
                      className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition ${
                        checked
                          ? "border-primary/30 bg-primary/5"
                          : "border-border bg-card hover:bg-secondary"
                      }`}
                    >
                      <input
                        type='checkbox'
                        checked={checked}
                        onChange={() => toggle(index)}
                        className='mt-1 h-4 w-4 shrink-0 accent-primary'
                      />
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${meta.tone}`}
                      >
                        <Icon className='h-4 w-4' />
                      </span>
                      <span className='min-w-0 flex-1'>
                        <span className='flex flex-wrap items-center gap-x-2 gap-y-1'>
                          <span className='font-display text-base font-semibold text-foreground'>
                            {item.title}
                          </span>
                          <span className='rounded-full border border-border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground'>
                            {meta.label}
                          </span>
                        </span>
                        <span className='mt-0.5 block text-xs font-medium text-primary'>
                          {formatDateTime(item.start)}
                        </span>
                        {item.address && (
                          <span className='mt-0.5 block truncate text-xs text-muted-foreground'>
                            {item.address}
                          </span>
                        )}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>

            {error && (
              <p className='rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive'>
                {error}
              </p>
            )}

            <div className='flex flex-wrap items-center justify-between gap-2'>
              <Button
                type='button'
                variant='ghost'
                onClick={() => {
                  setStep("input");
                  setError(null);
                }}
                disabled={importing}
              >
                Back
              </Button>
              <Button
                type='button'
                onClick={() => void handleImport()}
                disabled={importing || chosenCount === 0}
                className='gap-2'
              >
                {importing && (
                  <LoaderCircle className='h-4 w-4 animate-spin' />
                )}
                {importing
                  ? "Adding…"
                  : `Add ${chosenCount} stop${chosenCount === 1 ? "" : "s"}`}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

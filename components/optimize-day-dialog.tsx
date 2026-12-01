"use client";

import { useEffect, useState } from "react";
import { Clock, Loader2, Route, X } from "lucide-react";
import { api } from "@/lib/api";
import { Button } from "./ui/button";
import type {
  ApiActivity,
  OptimizedDayResponse,
  TravelMode,
} from "@/types/api";

function timeOnly(value: string, timeZone?: string | null) {
  return new Date(value).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: timeZone || undefined,
  });
}

function minutesLabel(seconds: number) {
  const minutes = Math.max(0, Math.round(seconds / 60));
  return `${minutes} min`;
}

export default function OptimizeDayDialog({
  tripId,
  date,
  activities,
  mode,
  timeZone,
  onClose,
  onApplied,
}: {
  tripId: string;
  date: string;
  activities: ApiActivity[];
  mode: TravelMode;
  timeZone?: string | null;
  onClose: () => void;
  onApplied: () => void;
}) {
  const [startId, setStartId] = useState("");
  const [endId, setEndId] = useState("");
  const [proposal, setProposal] = useState<OptimizedDayResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function runOptimize(start = startId, end = endId) {
    setLoading(true);
    setError(null);
    try {
      const result = await api.optimizeActivityDay(tripId, {
        date,
        mode,
        startActivityId: start || undefined,
        endActivityId: end || undefined,
      });
      setProposal(result);
      if (!start) setStartId(result.startActivityId);
      if (!end) setEndId(result.endActivityId);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not optimize this day",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void runOptimize("", "");
    // Run once when the dialog opens for this trip/day.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tripId, date, mode]);

  async function apply() {
    if (!proposal) return;
    setApplying(true);
    setError(null);
    try {
      await api.applyOptimizedDay(tripId, {
        date,
        activities: proposal.activities.map((activity) => ({
          id: activity.id,
          startTime: activity.startTime,
          endTime: activity.endTime,
          order: activity.order,
        })),
      });
      onApplied();
      onClose();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not apply the route",
      );
    } finally {
      setApplying(false);
    }
  }

  const segmentByFrom = new Map(
    (proposal?.segments ?? []).map((segment) => [
      segment.fromActivityId,
      segment,
    ]),
  );
  const savedMinutes = Math.round((proposal?.savedSeconds ?? 0) / 60);

  return (
    <div
      className='fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-4'
      role='dialog'
      aria-modal='true'
      aria-labelledby='optimize-day-title'
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className='max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-border bg-card p-5 shadow-2xl sm:p-6'>
        <div className='flex items-start justify-between gap-3'>
          <div>
            <p className='inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary'>
              <Route className='h-3.5 w-3.5' />
              Route optimizer
            </p>
            <h2
              id='optimize-day-title'
              className='mt-1 font-display text-2xl font-semibold text-foreground'
            >
              Optimize this day
            </h2>
            <p className='mt-1 text-sm leading-6 text-muted-foreground'>
              Reorder {activities.length} stops to cut travel time. Review the
              new times before applying.
            </p>
          </div>
          <button
            type='button'
            onClick={onClose}
            className='rounded-lg p-2 text-muted-foreground hover:bg-secondary'
            aria-label='Close route optimizer'
          >
            <X className='h-4 w-4' />
          </button>
        </div>

        <div className='mt-4 grid gap-3 sm:grid-cols-2'>
          <label className='block space-y-1 text-sm'>
            <span className='font-medium text-foreground'>Start from</span>
            <select
              value={startId}
              onChange={(event) => setStartId(event.target.value)}
              className='field'
            >
              <option value=''>Auto (current first stop)</option>
              {activities.map((activity) => (
                <option key={activity.id} value={activity.id}>
                  {activity.title}
                </option>
              ))}
            </select>
          </label>
          <label className='block space-y-1 text-sm'>
            <span className='font-medium text-foreground'>End at</span>
            <select
              value={endId}
              onChange={(event) => setEndId(event.target.value)}
              className='field'
            >
              <option value=''>Auto (current last stop)</option>
              {activities.map((activity) => (
                <option key={activity.id} value={activity.id}>
                  {activity.title}
                </option>
              ))}
            </select>
          </label>
        </div>

        <Button
          type='button'
          variant='outline'
          size='sm'
          className='mt-3 gap-2'
          disabled={loading}
          onClick={() => void runOptimize()}
        >
          {loading ? (
            <Loader2 className='h-4 w-4 animate-spin' />
          ) : (
            <Route className='h-4 w-4' />
          )}
          {loading ? "Finding the best order…" : "Recalculate"}
        </Button>

        {error && (
          <p
            className='mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700'
            role='alert'
          >
            {error}
          </p>
        )}

        {proposal && !loading && (
          <div className='mt-4 space-y-3'>
            <div className='flex flex-wrap items-center gap-2 rounded-xl border border-primary/20 bg-primary/5 p-3 text-sm'>
              <Clock className='h-4 w-4 text-primary' />
              {savedMinutes > 0 ? (
                <span className='font-medium text-foreground'>
                  Saves about {savedMinutes} min of travel
                </span>
              ) : (
                <span className='font-medium text-foreground'>
                  This day is already efficient
                </span>
              )}
              <span className='text-xs text-muted-foreground'>
                {minutesLabel(proposal.currentTravelSeconds)} →{" "}
                {minutesLabel(proposal.optimizedTravelSeconds)}
              </span>
            </div>

            <ol className='space-y-2'>
              {proposal.activities.map((activity, index) => {
                const segment = segmentByFrom.get(activity.id);
                return (
                  <li
                    key={activity.id}
                    className='rounded-xl border border-border bg-background/60 p-3'
                  >
                    <div className='flex items-start justify-between gap-3'>
                      <div className='min-w-0'>
                        <p className='font-mono text-xs text-muted-foreground'>
                          {timeOnly(activity.startTime, timeZone)}–
                          {timeOnly(activity.endTime, timeZone)}
                        </p>
                        <p className='mt-0.5 font-medium text-foreground'>
                          {activity.title}
                        </p>
                      </div>
                      <span className='shrink-0 text-xs text-muted-foreground'>
                        Stop {index + 1}
                      </span>
                    </div>
                    {segment && (
                      <p className='mt-1 text-xs text-muted-foreground'>
                        ↓ {segment.durationText} · {segment.distanceText}
                      </p>
                    )}
                  </li>
                );
              })}
            </ol>

            <div className='flex flex-wrap justify-end gap-2 border-t border-border pt-4'>
              <Button type='button' variant='outline' onClick={onClose}>
                Keep current order
              </Button>
              <Button
                type='button'
                onClick={() => void apply()}
                disabled={applying}
                className='gap-2'
              >
                {applying ? (
                  <Loader2 className='h-4 w-4 animate-spin' />
                ) : (
                  <Route className='h-4 w-4' />
                )}
                {applying ? "Applying…" : "Apply optimized route"}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

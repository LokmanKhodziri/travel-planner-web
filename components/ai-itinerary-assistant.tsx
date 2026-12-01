"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Loader2,
  Sparkles,
  Wand2,
  X,
} from "lucide-react";
import { api } from "@/lib/api";
import { trackEvent } from "@/lib/analytics";
import type {
  AiItineraryRevision,
  AiRevisionOperation,
  AiStatus,
} from "@/types/api";

function operationLabel(
  operation: AiRevisionOperation,
  titles: Map<string, string>,
) {
  if (operation.type === "add_activity") {
    return `Add ${operation.date} ${operation.startTime}–${operation.endTime} · ${operation.title}`;
  }
  if (operation.type === "delete_activity") {
    return `Remove ${titles.get(operation.activityId) ?? "an activity"}`;
  }
  const title = titles.get(operation.activityId) ?? "an activity";
  const changes = [
    operation.title ? `rename to "${operation.title}"` : "",
    operation.startTime || operation.endTime
      ? `time ${operation.startTime ?? "…"}–${operation.endTime ?? "…"}`
      : "",
    operation.address !== undefined ? "update address" : "",
    operation.description !== undefined ? "update description" : "",
  ].filter(Boolean);
  return `Edit ${title}${changes.length ? ` · ${changes.join(", ")}` : ""}`;
}

export default function AiItineraryAssistant({
  tripId,
  tripTitle,
  activities,
}: {
  tripId: string;
  tripTitle: string;
  activities: { id: string; title: string }[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<AiStatus | null>(null);
  const [instruction, setInstruction] = useState("");
  const [revision, setRevision] = useState<AiItineraryRevision | null>(null);
  const [variant, setVariant] = useState(0);
  const [generating, setGenerating] = useState(false);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const titles = new Map(activities.map((activity) => [activity.id, activity.title]));

  useEffect(() => {
    if (!open || status) return;
    api
      .getAiStatus()
      .then(setStatus)
      .catch(() => setStatus({ configured: false, model: "" }));
  }, [open, status]);

  async function generate(variantOverride = variant) {
    if (instruction.trim().length < 5) {
      setError("Describe the change you want.");
      return;
    }
    setGenerating(true);
    setError(null);
    setRevision(null);
    try {
      const result = await api.generateAiItineraryRevision(
        tripId,
        instruction.trim(),
        variantOverride,
      );
      setRevision(result.revision);
      trackEvent("ai_itinerary_revised");
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not generate changes",
      );
    } finally {
      setGenerating(false);
    }
  }

  async function apply() {
    if (!revision) return;
    setApplying(true);
    setError(null);
    try {
      await api.applyAiItineraryRevision(tripId, revision.operations, {
        instruction: instruction.trim(),
        summary: revision.summary,
        memoryNotes: revision.memoryNotes,
      });
      setOpen(false);
      setInstruction("");
      setRevision(null);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not apply changes");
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
          setError(null);
          setRevision(null);
          setVariant(0);
        }}
        className='inline-flex h-10 w-10 items-center justify-center gap-2 rounded-full border border-primary/30 bg-primary/5 text-sm font-semibold text-primary transition hover:bg-primary/10 sm:w-auto sm:px-4'
        aria-label={`AI edit: ${tripTitle}`}
      >
        <Wand2 className='h-4 w-4' />
        <span className='hidden sm:inline'>AI edit</span>
      </button>

      {open && (
        <div
          className='fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-4'
          role='dialog'
          aria-modal='true'
          aria-labelledby='ai-itinerary-title'
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <div className='max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-border bg-card p-5 shadow-2xl sm:p-6'>
            <div className='flex items-start justify-between gap-3'>
              <div>
                <p className='inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary'>
                  <Sparkles className='h-3.5 w-3.5' />
                  AI itinerary
                </p>
                <h2
                  id='ai-itinerary-title'
                  className='mt-1 font-display text-2xl font-semibold text-foreground'
                >
                  Adjust this trip
                </h2>
                <p className='mt-1 text-sm leading-6 text-muted-foreground'>
                  Ask for a change, review the proposed edits, then apply. Nothing
                  changes until you approve.
                </p>
              </div>
              <button
                type='button'
                onClick={() => setOpen(false)}
                className='rounded-lg p-2 text-muted-foreground hover:bg-secondary'
                aria-label='Close AI itinerary assistant'
              >
                <X className='h-4 w-4' />
              </button>
            </div>

            {status && !status.configured && (
              <div className='mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm leading-6 text-amber-900'>
                AI editing is not configured on this environment yet. Add an
                AI provider key (for example
                <code className='mx-1 rounded bg-white/70 px-1.5 py-0.5 text-xs'>
                  GROQ_API_KEY
                </code>
                ) to the API environment and redeploy.
              </div>
            )}

            <label className='mt-4 block space-y-1 text-sm'>
              <span className='font-medium text-foreground'>
                What should change?
              </span>
              <textarea
                value={instruction}
                onChange={(event) => setInstruction(event.target.value)}
                rows={3}
                maxLength={1200}
                className='field min-h-24 resize-y'
                placeholder='e.g. Make day 2 lighter, move the museum to the afternoon, and add a halal dinner near the hotel.'
              />
            </label>

            {error && (
              <p className='mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700' role='alert'>
                {error}
              </p>
            )}

            <div className='mt-4 flex flex-wrap gap-2'>
              <button
                type='button'
                onClick={() => {
                  if (revision) {
                    const next = variant + 1;
                    setVariant(next);
                    void generate(next);
                  } else {
                    void generate();
                  }
                }}
                disabled={generating || status?.configured === false}
                className='inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-60'
              >
                {generating ? (
                  <Loader2 className='h-4 w-4 animate-spin' />
                ) : (
                  <Wand2 className='h-4 w-4' />
                )}
                {generating ? "Thinking…" : revision ? "Regenerate" : "Propose changes"}
              </button>
              {revision && (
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
                  {applying ? "Applying…" : "Apply changes"}
                </button>
              )}
            </div>

            {revision && (
              <div className='mt-4 space-y-3 border-t border-border pt-4'>
                <p className='text-sm leading-6 text-foreground/80'>
                  {revision.summary}
                </p>
                {revision.memoryNotes && revision.memoryNotes.length > 0 && (
                  <div className='rounded-xl border border-primary/20 bg-primary/5 p-3'>
                    <p className='text-xs font-semibold uppercase tracking-wide text-primary'>
                      Remembered for next time
                    </p>
                    <ul className='mt-1 list-disc space-y-0.5 pl-4 text-xs text-foreground/80'>
                      {revision.memoryNotes.map((note) => (
                        <li key={note}>{note}</li>
                      ))}
                    </ul>
                  </div>
                )}
                <ul className='space-y-2'>
                  {revision.operations.map((operation, index) => (
                    <li
                      key={`${operation.type}-${index}`}
                      className='rounded-xl border border-border bg-background/60 p-3 text-sm text-foreground/90'
                    >
                      {operationLabel(operation, titles)}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

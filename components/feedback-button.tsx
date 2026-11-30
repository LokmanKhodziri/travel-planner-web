"use client";

import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  LoaderCircle,
  MessageSquarePlus,
  X,
} from "lucide-react";
import { api } from "@/lib/api";
import { trackEvent } from "@/lib/analytics";
import { Button } from "./ui/button";

type FeedbackButtonVariant = "icon" | "menu" | "default";

interface FeedbackButtonProps {
  variant?: FeedbackButtonVariant;
  className?: string;
  label?: string;
}

export default function FeedbackButton({
  variant = "default",
  className,
  label = "Send feedback",
}: FeedbackButtonProps) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!open) return;
    setMessage("");
    setSent(false);
    setError(null);
    setSubmitting(false);
    window.setTimeout(() => textareaRef.current?.focus(), 50);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !submitting) setOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, submitting]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (message.trim().length < 10) {
      setError("Tell us a little more (at least 10 characters).");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await api.sendFeedback({
        message: message.trim(),
        page:
          typeof window !== "undefined"
            ? `${window.location.pathname}${window.location.search}`
            : undefined,
      });
      trackEvent("feedback_sent", {
        length: message.trim().length,
      });
      setSent(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not send your feedback.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      {variant === "icon" ? (
        <button
          type='button'
          onClick={() => setOpen(true)}
          aria-label='Send feedback'
          className={
            className ??
            "inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-foreground transition hover:bg-secondary"
          }
        >
          <MessageSquarePlus className='h-4 w-4' />
        </button>
      ) : variant === "menu" ? (
        <button
          type='button'
          onClick={() => setOpen(true)}
          className={
            className ??
            "flex w-full items-center gap-2 rounded-xl px-4 py-3 text-left text-sm text-foreground transition hover:bg-secondary"
          }
        >
          <MessageSquarePlus className='h-4 w-4 text-primary' />
          {label}
        </button>
      ) : (
        <Button
          type='button'
          variant='outline'
          onClick={() => setOpen(true)}
          className={`gap-2 ${className ?? ""}`}
        >
          <MessageSquarePlus className='h-4 w-4' />
          {label}
        </Button>
      )}

      {open && (
        <div className='fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4'>
          <div
            className='max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-card p-5 shadow-2xl sm:p-6'
            role='dialog'
            aria-modal='true'
            aria-labelledby='feedback-title'
          >
            <div className='flex items-start justify-between gap-3'>
              <div>
                <p className='eyebrow'>Beta feedback</p>
                <h2
                  id='feedback-title'
                  className='mt-1 font-display text-2xl font-semibold tracking-tight text-foreground'
                >
                  Tell us what to improve
                </h2>
              </div>
              <button
                type='button'
                onClick={() => setOpen(false)}
                disabled={submitting}
                aria-label='Close feedback dialog'
                className='rounded-full border border-border p-2 text-muted-foreground transition hover:bg-secondary hover:text-foreground disabled:opacity-50'
              >
                <X className='h-4 w-4' />
              </button>
            </div>

            {sent ? (
              <div className='mt-6 flex flex-col items-center rounded-xl border border-primary/20 bg-primary/5 px-5 py-8 text-center'>
                <CheckCircle2 className='h-8 w-8 text-primary' />
                <p className='mt-3 font-display text-xl font-semibold text-foreground'>
                  Thank you
                </p>
                <p className='mt-1 max-w-sm text-sm leading-6 text-muted-foreground'>
                  Your note is with the maintainer. It genuinely helps shape the
                  next round of work.
                </p>
                <Button
                  type='button'
                  onClick={() => setOpen(false)}
                  className='mt-5'
                >
                  Close
                </Button>
              </div>
            ) : (
              <form className='mt-5 space-y-4' onSubmit={handleSubmit}>
                <p className='text-sm leading-6 text-muted-foreground'>
                  What felt confusing, slow or missing? The page you are on is
                  included so the note has context.
                </p>
                <div>
                  <label htmlFor='feedback-message' className='field-label mb-1.5'>
                    Your feedback
                  </label>
                  <textarea
                    id='feedback-message'
                    ref={textareaRef}
                    value={message}
                    onChange={(event) => {
                      setMessage(event.target.value);
                      setError(null);
                    }}
                    rows={6}
                    maxLength={4000}
                    placeholder='e.g. The planner was clear, but I could not find how to add a note to a stop.'
                    className='field min-h-32 resize-y'
                  />
                  <div className='mt-1 flex items-center justify-between gap-2 text-[11px] text-muted-foreground'>
                    <span>Sent to the Musafir-Go maintainer.</span>
                    <span>{message.length}/4000</span>
                  </div>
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
                    onClick={() => setOpen(false)}
                    disabled={submitting}
                  >
                    Cancel
                  </Button>
                  <Button
                    type='submit'
                    disabled={submitting || message.trim().length < 10}
                    className='gap-2'
                  >
                    {submitting && (
                      <LoaderCircle className='h-4 w-4 animate-spin' />
                    )}
                    {submitting ? "Sending…" : "Send feedback"}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}

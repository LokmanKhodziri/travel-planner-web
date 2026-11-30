"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Ban, Flag, Loader2, X } from "lucide-react";
import { api } from "@/lib/api";
import type { ReportReason } from "@/types/api";

const REASONS: { value: ReportReason; label: string }[] = [
  { value: "SPAM", label: "Spam or fake account" },
  { value: "HARASSMENT", label: "Harassment or abuse" },
  { value: "IMPERSONATION", label: "Impersonation" },
  { value: "OTHER", label: "Something else" },
];

export default function ProfileSafetyActions({
  username,
  name,
}: {
  username: string;
  name: string;
}) {
  const router = useRouter();
  const [blocking, setBlocking] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason | "">("");
  const [details, setDetails] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleBlock() {
    if (
      !window.confirm(
        `Block @${username}? You will no longer see each other in search, follows or notifications.`,
      )
    ) {
      return;
    }
    setBlocking(true);
    setError(null);
    try {
      await api.blockUser(username);
      router.push("/people");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not block traveler");
      setBlocking(false);
    }
  }

  async function handleReport(event: React.FormEvent) {
    event.preventDefault();
    if (!reason) return;
    setSending(true);
    setError(null);
    try {
      await api.reportUser(username, {
        reason,
        details: details.trim() || null,
      });
      setSent(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not send report");
    } finally {
      setSending(false);
    }
  }

  function closeReport() {
    setReportOpen(false);
    setSent(false);
    setReason("");
    setDetails("");
    setError(null);
  }

  return (
    <>
      <div className='flex flex-wrap items-center justify-end gap-2'>
        <button
          type='button'
          onClick={() => void handleBlock()}
          disabled={blocking}
          className='inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-2 text-xs font-semibold text-muted-foreground transition hover:border-red-300 hover:text-red-600 disabled:opacity-60'
        >
          {blocking ? (
            <Loader2 className='h-3.5 w-3.5 animate-spin' />
          ) : (
            <Ban className='h-3.5 w-3.5' />
          )}
          Block
        </button>
        <button
          type='button'
          onClick={() => setReportOpen(true)}
          className='inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-2 text-xs font-semibold text-muted-foreground transition hover:border-amber-300 hover:text-amber-700'
        >
          <Flag className='h-3.5 w-3.5' />
          Report
        </button>
      </div>

      {error && !reportOpen && (
        <p className='mt-2 text-right text-[11px] text-red-600' role='alert'>
          {error}
        </p>
      )}

      {reportOpen && (
        <div
          className='fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4'
          role='dialog'
          aria-modal='true'
          aria-labelledby='report-traveler-title'
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeReport();
          }}
        >
          <div className='w-full max-w-md rounded-2xl border border-border bg-card p-5 shadow-2xl sm:p-6'>
            <div className='flex items-start justify-between gap-3'>
              <div>
                <p className='text-[11px] font-semibold uppercase tracking-[0.16em] text-primary'>
                  Safety
                </p>
                <h2
                  id='report-traveler-title'
                  className='mt-1 font-display text-xl font-semibold text-foreground'
                >
                  Report {name}
                </h2>
              </div>
              <button
                type='button'
                onClick={closeReport}
                className='rounded-lg p-2 text-muted-foreground hover:bg-secondary'
                aria-label='Close report dialog'
              >
                <X className='h-4 w-4' />
              </button>
            </div>

            {sent ? (
              <div className='mt-4 space-y-4'>
                <p className='rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800'>
                  Report sent. The maintainer will review it. You can also block
                  this traveler if you do not want further contact.
                </p>
                <button
                  type='button'
                  onClick={closeReport}
                  className='w-full rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90'
                >
                  Close
                </button>
              </div>
            ) : (
              <form onSubmit={handleReport} className='mt-4 space-y-4'>
                <p className='text-sm leading-6 text-muted-foreground'>
                  Reports are private. The person you report will not be told.
                </p>
                <label className='block space-y-1 text-sm'>
                  <span className='font-medium text-foreground'>Reason</span>
                  <select
                    required
                    value={reason}
                    onChange={(event) =>
                      setReason(event.target.value as ReportReason | "")
                    }
                    className='field'
                  >
                    <option value=''>Choose a reason</option>
                    {REASONS.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className='block space-y-1 text-sm'>
                  <span className='font-medium text-foreground'>
                    Details <span className='text-muted-foreground'>(optional)</span>
                  </span>
                  <textarea
                    value={details}
                    onChange={(event) => setDetails(event.target.value)}
                    maxLength={1000}
                    rows={4}
                    className='field min-h-24 resize-y'
                    placeholder='What happened? Do not include passwords or private trip details.'
                  />
                </label>

                {error && (
                  <p className='rounded-lg bg-red-50 p-3 text-sm text-red-700' role='alert'>
                    {error}
                  </p>
                )}

                <button
                  type='submit'
                  disabled={sending || !reason}
                  className='inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-60'
                >
                  {sending && <Loader2 className='h-4 w-4 animate-spin' />}
                  {sending ? "Sending…" : "Send report"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}

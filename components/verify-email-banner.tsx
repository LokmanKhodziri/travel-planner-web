"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { api } from "@/lib/api";
import { Button } from "./ui/button";
import { MailWarning, X } from "lucide-react";

export default function VerifyEmailBanner({ email }: { email: string }) {
  const pathname = usePathname();
  const storageKey = `musafir-verify-dismissed:${email}`;
  const [dismissed, setDismissed] = useState(true);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [devUrl, setDevUrl] = useState<string | null>(null);
  const [deliveryConfigured, setDeliveryConfigured] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      setDismissed(window.localStorage.getItem(storageKey) === "1");
    } catch {
      setDismissed(false);
    }
  }, [storageKey]);

  const isAuthPage =
    pathname?.startsWith("/verify-email") ||
    pathname?.startsWith("/forgot-password") ||
    pathname?.startsWith("/reset-password") ||
    pathname?.startsWith("/login") ||
    pathname?.startsWith("/auth/");

  if (dismissed || isAuthPage) return null;

  function dismiss() {
    setDismissed(true);
    try {
      window.localStorage.setItem(storageKey, "1");
    } catch {
      // Ignore private-mode storage errors.
    }
  }

  async function resend() {
    setSending(true);
    setError(null);
    setSent(false);
    setDevUrl(null);
    try {
      const result = await api.resendVerification();
      if (result.alreadyVerified) {
        setDismissed(true);
        return;
      }
      if (result.sent === false) {
        setDeliveryConfigured(result.deliveryConfigured !== false);
        setError(
          result.deliveryConfigured === false
            ? "Email delivery is not configured on this server. Contact support@musafirgo.app."
            : "We could not send the email. Try again, or contact support@musafirgo.app.",
        );
        return;
      }
      setSent(true);
      setDeliveryConfigured(result.deliveryConfigured !== false);
      if (result.devVerificationUrl) setDevUrl(result.devVerificationUrl);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not resend the email",
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <div className='page-shell pt-4'>
      <div className='flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3 shadow-sm sm:flex-row sm:items-start sm:justify-between sm:p-4'>
        <div className='flex min-w-0 items-start gap-3'>
          <MailWarning className='mt-0.5 h-5 w-5 shrink-0 text-amber-700' />
          <div className='min-w-0'>
            <p className='text-sm font-semibold text-amber-900'>
              Verify your email address
            </p>
            <p className='mt-0.5 break-words text-xs leading-5 text-amber-800 sm:text-sm'>
              We sent a link to <strong>{email}</strong>. Verifying it protects
              your trips and lets you recover your account.
            </p>
            {sent && (
              <p className='mt-2 text-xs text-amber-900'>
                {deliveryConfigured
                  ? "A new verification email is on its way."
                  : "Email delivery is not configured on this server. Check the API logs for the link."}
                {devUrl && (
                  <>
                    {" "}
                    <a
                      href={devUrl}
                      className='font-semibold underline'
                    >
                      Open development link
                    </a>
                  </>
                )}
              </p>
            )}
            {error && (
              <p className='mt-2 text-xs text-red-700'>{error}</p>
            )}
          </div>
        </div>
        <div className='flex shrink-0 items-center gap-2 sm:pl-4'>
          <Button
            type='button'
            size='sm'
            variant='outline'
            onClick={() => void resend()}
            disabled={sending}
          >
            {sending ? "Sending…" : "Resend email"}
          </Button>
          <button
            type='button'
            onClick={dismiss}
            className='rounded p-1.5 text-amber-700 hover:bg-amber-100'
            aria-label='Dismiss email verification reminder'
          >
            <X className='h-4 w-4' />
          </button>
        </div>
      </div>
    </div>
  );
}

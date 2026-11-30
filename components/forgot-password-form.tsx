"use client";

import { useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { useHydrated } from "@/lib/use-hydrated";
import { Button } from "./ui/button";
import { CheckCircle2 } from "lucide-react";

export default function ForgotPasswordForm() {
  const hydrated = useHydrated();
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [devUrl, setDevUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    setMessage(null);
    setDevUrl(null);

    try {
      const result = await api.forgotPassword(email.trim());
      setMessage(
        "If an account exists for that email, a password reset link is on its way. Check your inbox and spam folder.",
      );
      if (result.devResetUrl) setDevUrl(result.devResetUrl);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not request a reset link",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} method='post' className='space-y-4'>
      <p className='text-sm leading-6 text-gray-600'>
        Enter the email address you use for Musafir-Go. We will send a link to
        choose a new password.
      </p>

      <label className='block space-y-1 text-sm'>
        <span className='font-medium text-gray-700'>Email</span>
        <input
          type='email'
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
          autoComplete='email'
          placeholder='you@example.com'
          className='field'
        />
      </label>

      {error && (
        <p role='alert' className='text-sm text-red-600'>
          {error}
        </p>
      )}
      {message && (
        <div
          role='status'
          className='rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800'
        >
          <p className='flex items-start gap-2'>
            <CheckCircle2 className='mt-0.5 h-4 w-4 shrink-0' />
            {message}
          </p>
          {devUrl && (
            <p className='mt-2 break-all text-xs text-emerald-900'>
              Development link:{" "}
              <a href={devUrl} className='font-medium underline'>
                open reset page
              </a>
            </p>
          )}
        </div>
      )}

      <Button type='submit' disabled={submitting || !hydrated} className='w-full'>
        {submitting ? "Sending…" : "Send reset link"}
      </Button>

      <p className='text-center text-sm text-gray-500'>
        <Link href='/login' className='text-blue-600 hover:underline'>
          Back to sign in
        </Link>
      </p>
    </form>
  );
}

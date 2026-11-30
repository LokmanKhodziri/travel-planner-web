"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { useHydrated } from "@/lib/use-hydrated";
import { Button } from "./ui/button";
import { CheckCircle2 } from "lucide-react";

export default function ResetPasswordForm() {
  const hydrated = useHydrated();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      await api.resetPassword(token, password);
      setDone(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not reset your password",
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (!token) {
    return (
      <div className='space-y-4 text-center'>
        <p className='text-sm text-red-600'>
          This reset link is incomplete. Request a new one.
        </p>
        <Button asChild className='w-full'>
          <Link href='/forgot-password'>Request a new link</Link>
        </Button>
      </div>
    );
  }

  if (done) {
    return (
      <div className='space-y-4 text-center'>
        <CheckCircle2 className='mx-auto h-10 w-10 text-emerald-600' />
        <p className='text-sm leading-6 text-gray-600'>
          Your password has been updated. All other devices have been signed
          out.
        </p>
        <Button asChild className='w-full'>
          <Link href='/login'>Sign in with your new password</Link>
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} method='post' className='space-y-4'>
      <p className='text-sm leading-6 text-gray-600'>
        Choose a new password for your account. Resetting it signs out every
        other device.
      </p>

      <label className='block space-y-1 text-sm'>
        <span className='font-medium text-gray-700'>New password</span>
        <input
          type='password'
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
          minLength={8}
          autoComplete='new-password'
          placeholder='At least 8 characters'
          className='field'
        />
      </label>

      <label className='block space-y-1 text-sm'>
        <span className='font-medium text-gray-700'>Confirm new password</span>
        <input
          type='password'
          value={confirm}
          onChange={(event) => setConfirm(event.target.value)}
          required
          minLength={8}
          autoComplete='new-password'
          placeholder='Repeat the password'
          className='field'
        />
      </label>

      {error && (
        <p role='alert' className='text-sm text-red-600'>
          {error}
        </p>
      )}

      <Button type='submit' disabled={submitting || !hydrated} className='w-full'>
        {submitting ? "Updating…" : "Set new password"}
      </Button>
    </form>
  );
}

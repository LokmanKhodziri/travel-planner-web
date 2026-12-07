"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { useHydrated } from "@/lib/use-hydrated";
import { clearPrivateOfflineData } from "@/lib/auth-actions";
import { Button } from "./ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { AlertTriangle } from "lucide-react";

export default function DeleteAccountCard({
  email,
  hasPassword,
}: {
  email: string;
  hasPassword: boolean;
}) {
  const [open, setOpen] = useState(false);
  const hydrated = useHydrated();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDelete(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await api.deleteAccount({
        confirm,
        ...(hasPassword ? { password } : {}),
      });
      clearPrivateOfflineData();
      window.location.replace("/?account=deleted");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not delete your account",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className='border-destructive/30'>
      <CardHeader>
        <CardTitle className='flex items-center gap-2 text-destructive'>
          <AlertTriangle className='h-4 w-4' />
          Danger zone
        </CardTitle>
      </CardHeader>
      <CardContent className='space-y-3'>
        <p className='text-sm leading-6 text-gray-600'>
          Delete <strong>{email}</strong> and every trip, expense, suggestion
          and share link attached to it. This cannot be undone.
        </p>

        {!open ? (
          <Button
            type='button'
            variant='destructive'
            onClick={() => setOpen(true)}
          >
            Delete my account
          </Button>
        ) : (
          <form onSubmit={handleDelete} method='post' className='space-y-3'>
            {hasPassword && (
              <label className='block space-y-1 text-sm'>
                <span className='font-medium text-gray-700'>
                  Confirm your password
                </span>
                <input
                  type='password'
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  autoComplete='current-password'
                  className='field'
                />
              </label>
            )}

            <label className='block space-y-1 text-sm'>
              <span className='font-medium text-gray-700'>
                Type <span className='font-mono font-bold'>DELETE</span> to
                confirm
              </span>
              <input
                type='text'
                value={confirm}
                onChange={(event) => setConfirm(event.target.value)}
                required
                autoComplete='off'
                placeholder='DELETE'
                className='field'
              />
            </label>

            {error && (
              <p role='alert' className='text-sm text-red-600'>
                {error}
              </p>
            )}

            <div className='flex flex-wrap gap-2'>
              <Button
                type='submit'
                variant='destructive'
                disabled={submitting || confirm !== "DELETE" || !hydrated}
              >
                {submitting ? "Deleting…" : "Permanently delete account"}
              </Button>
              <Button
                type='button'
                variant='outline'
                disabled={submitting}
                onClick={() => {
                  setOpen(false);
                  setPassword("");
                  setConfirm("");
                  setError(null);
                }}
              >
                Cancel
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}

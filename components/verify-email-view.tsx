"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { CheckCircle2, MailWarning } from "lucide-react";

type State = "loading" | "success" | "error";

export default function VerifyEmailView() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [state, setState] = useState<State>("loading");
  const [email, setEmail] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      setError("This verification link is incomplete.");
      setState("error");
      return;
    }

    let cancelled = false;
    api
      .verifyEmail(token)
      .then((result) => {
        if (cancelled) return;
        setEmail(result.email);
        setState("success");
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err instanceof Error ? err.message : "Could not verify your email",
        );
        setState("error");
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  if (state === "loading") {
    return (
      <div className='flex flex-col items-center gap-3 py-6 text-center'>
        <div className='h-10 w-10 animate-spin rounded-full border-2 border-gray-200 border-b-blue-600' />
        <p className='text-sm text-gray-500'>Verifying your email…</p>
      </div>
    );
  }

  if (state === "success") {
    return (
      <div className='space-y-4 text-center'>
        <CheckCircle2 className='mx-auto h-10 w-10 text-emerald-600' />
        <p className='text-sm leading-6 text-gray-600'>
          {email ? `${email} is verified.` : "Your email is verified."} You can
          now keep using Musafir-Go.
        </p>
        <Button asChild className='w-full'>
          <Link href='/dashboard'>Go to dashboard</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className='space-y-4 text-center'>
      <MailWarning className='mx-auto h-10 w-10 text-amber-500' />
      <p className='text-sm leading-6 text-red-600'>{error}</p>
      <p className='text-sm leading-6 text-gray-600'>
        Sign in and request a new verification email from the banner on your
        dashboard.
      </p>
      <Button asChild className='w-full'>
        <Link href='/login'>Back to sign in</Link>
      </Button>
    </div>
  );
}

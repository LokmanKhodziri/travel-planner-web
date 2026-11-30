"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

export default function CopyProfileLink({
  username,
  className = "",
}: {
  username: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    const url =
      typeof window === "undefined"
        ? `/u/${username}`
        : `${window.location.origin}/u/${username}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type='button'
      onClick={() => void copy()}
      className={`inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-semibold text-foreground transition hover:bg-secondary ${className}`}
    >
      {copied ? (
        <Check className='h-4 w-4 text-emerald-600' />
      ) : (
        <Copy className='h-4 w-4' />
      )}
      {copied ? "Link copied" : "Copy invite link"}
    </button>
  );
}

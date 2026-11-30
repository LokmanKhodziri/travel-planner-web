"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, RotateCcw } from "lucide-react";
import { api } from "@/lib/api";

export default function AdminReportActions({
  reportId,
  status,
}: {
  reportId: string;
  status: "OPEN" | "RESOLVED";
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const resolved = status === "RESOLVED";

  async function toggle() {
    setBusy(true);
    setError(null);
    try {
      await api.updateAdminReport(reportId, resolved ? "OPEN" : "RESOLVED");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not update report");
      setBusy(false);
    }
  }

  return (
    <div className='flex flex-col items-end gap-1'>
      <button
        type='button'
        onClick={() => void toggle()}
        disabled={busy}
        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition disabled:opacity-60 ${
          resolved
            ? "border-border bg-background text-foreground hover:bg-secondary"
            : "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
        }`}
      >
        {resolved ? (
          <RotateCcw className='h-3.5 w-3.5' />
        ) : (
          <Check className='h-3.5 w-3.5' />
        )}
        {busy ? "Saving…" : resolved ? "Reopen" : "Resolve"}
      </button>
      {error && (
        <p className='text-right text-[11px] text-red-600' role='alert'>
          {error}
        </p>
      )}
    </div>
  );
}

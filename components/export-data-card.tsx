"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { Button } from "./ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { CheckCircle2, Download, Loader2 } from "lucide-react";

export default function ExportDataCard() {
  const [downloading, setDownloading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleDownload() {
    setDownloading(true);
    setError(null);
    setMessage(null);
    try {
      const data = await api.exportAccountData();
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `musafir-go-export-${new Date()
        .toISOString()
        .slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMessage("Your data export has been downloaded.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not export your data",
      );
    } finally {
      setDownloading(false);
    }
  }

  return (
    <Card className='border-gray-200'>
      <CardHeader>
        <CardTitle className='flex items-center gap-2'>
          <Download className='h-4 w-4 text-blue-600' />
          Your data
        </CardTitle>
      </CardHeader>
      <CardContent className='space-y-3'>
        <p className='text-sm leading-6 text-gray-600'>
          Download a JSON copy of your account, trips, expenses, suggestions,
          follows, comments, notifications, safety records and community trust
          votes.
        </p>
        <Button
          type='button'
          variant='outline'
          onClick={() => void handleDownload()}
          disabled={downloading}
          className='w-full gap-2 sm:w-auto'
        >
          {downloading ? (
            <Loader2 className='h-4 w-4 animate-spin' />
          ) : (
            <Download className='h-4 w-4' />
          )}
          {downloading ? "Preparing…" : "Download my data"}
        </Button>
        {message && (
          <p className='flex items-center gap-1.5 text-xs text-emerald-700'>
            <CheckCircle2 className='h-3.5 w-3.5' />
            {message}
          </p>
        )}
        {error && <p className='text-xs text-red-600'>{error}</p>}
      </CardContent>
    </Card>
  );
}

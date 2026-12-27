/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, ImagePlus, Loader2, ScanLine } from "lucide-react";
import { api } from "@/lib/api";
import { trackEvent } from "@/lib/analytics";
import { compressImage } from "@/lib/image-compress";
import { Button } from "@/components/ui/button";
import HalalResultCard from "@/components/halal-result-card";
import type { HalalLabelScanResult } from "@/types/api";

export default function HalalLabelScanner() {
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [result, setResult] = useState<HalalLabelScanResult | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  async function handleFile(file: File) {
    if (!file.type.startsWith("image/")) {
      setError("Choose a photo of the ingredient label.");
      return;
    }

    setPreviewUrl(URL.createObjectURL(file));
    setResult(null);
    setError(null);
    setScanning(true);

    try {
      const image = await compressImage(file, 1600, 0.8, "ingredient label");
      const { result: scanned } = await api.scanHalalLabel(image);
      setResult(scanned);
      trackEvent("halal_label_scanned", {
        verdict: scanned.verdict,
        quality: scanned.textQuality,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not read that label. Please try again.",
      );
    } finally {
      setScanning(false);
      if (cameraInputRef.current) cameraInputRef.current.value = "";
      if (uploadInputRef.current) uploadInputRef.current.value = "";
    }
  }

  return (
    <section className='rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6'>
      <div className='flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between'>
        <div className='flex min-w-0 items-start gap-3'>
          <span className='flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary'>
            <ScanLine className='h-5 w-5' />
          </span>
          <div className='min-w-0'>
            <h2 className='font-display text-xl font-semibold tracking-tight text-foreground sm:text-2xl'>
              Scan a label
            </h2>
            <p className='mt-1 max-w-2xl text-sm leading-6 text-muted-foreground'>
              Photograph the ingredients panel on packaged food. We screen the
              label text for pork, alcohol and additives whose animal or plant
              source needs checking.
            </p>
          </div>
        </div>

        <div className='flex shrink-0 flex-wrap items-center gap-2 sm:justify-end'>
          <Button
            type='button'
            size='sm'
            className='gap-2'
            disabled={scanning}
            onClick={() => cameraInputRef.current?.click()}
          >
            {scanning ? (
              <Loader2 className='h-4 w-4 animate-spin' />
            ) : (
              <Camera className='h-4 w-4' />
            )}
            {scanning ? "Reading label…" : "Scan label"}
          </Button>
          <Button
            type='button'
            size='sm'
            variant='outline'
            className='gap-2'
            disabled={scanning}
            onClick={() => uploadInputRef.current?.click()}
          >
            <ImagePlus className='h-4 w-4' />
            Upload
          </Button>
          <input
            ref={cameraInputRef}
            type='file'
            accept='image/*'
            capture='environment'
            className='hidden'
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void handleFile(file);
            }}
          />
          <input
            ref={uploadInputRef}
            type='file'
            accept='image/*'
            className='hidden'
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void handleFile(file);
            }}
          />
        </div>
      </div>

      <div className='mt-3 space-y-1 text-xs leading-5 text-muted-foreground'>
        <p>
          Best with a flat, well-lit photo of the full ingredients list,
          including E/INS numbers. The photo is sent to the AI provider to read
          the label and is not stored in your trip.
        </p>
        <p>
          Screening aid only — not a fatwa or halal certification. Recipes and
          suppliers change, so confirm with the manufacturer or a recognised
          halal authority when in doubt.
        </p>
      </div>

      {!previewUrl && error && (
        <p
          role='alert'
          className='mt-4 rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive'
        >
          {error}
        </p>
      )}

      {previewUrl && (
        <div className='mt-4 grid gap-3 sm:grid-cols-[9.5rem_minmax(0,1fr)] sm:items-start'>
          <img
            src={previewUrl}
            alt='Ingredient label preview'
            className='h-40 w-full rounded-xl border border-border bg-background object-cover sm:h-36'
          />
          <div className='min-w-0 space-y-3'>
            {scanning && (
              <p
                role='status'
                className='flex items-center gap-2 rounded-xl border border-border bg-background/60 p-3 text-sm text-muted-foreground'
              >
                <Loader2 className='h-4 w-4 animate-spin' />
                Reading the ingredient label…
              </p>
            )}

            {!scanning && error && (
              <p
                role='alert'
                className='rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive'
              >
                {error}
              </p>
            )}

            {result && (
              <HalalResultCard
                verdict={result.verdict}
                eyebrow={result.productName}
                flags={result.flags}
                ingredientsText={result.ingredientsText}
                ingredientsTextEnglish={result.ingredientsTextEnglish}
                textQuality={result.textQuality}
                logo={{
                  detected: result.halalLogo.detected,
                  detectedTitle: "Halal logo detected.",
                  detectedDetail: result.halalLogo.detail,
                  missingText:
                    "No halal certification logo was recognised in this photo.",
                }}
                announce
              />
            )}
          </div>
        </div>
      )}
    </section>
  );
}

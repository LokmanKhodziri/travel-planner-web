/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ImagePlus,
  Loader2,
  ScanLine,
  ShieldAlert,
} from "lucide-react";
import { api } from "@/lib/api";
import { trackEvent } from "@/lib/analytics";
import { compressImage } from "@/lib/image-compress";
import { Button } from "@/components/ui/button";
import type { HalalLabelScanResult, HalalVerdict } from "@/types/api";

const VERDICT_CONTENT: Record<
  HalalVerdict,
  {
    title: string;
    message: string;
    panel: string;
    accent: string;
    Icon: typeof ShieldAlert;
  }
> = {
  contains_haram: {
    title: "Prohibited ingredients detected",
    message:
      "The label lists ingredients that are not halal. Avoid this product.",
    panel: "border-destructive/30 bg-destructive/10",
    accent: "text-destructive",
    Icon: ShieldAlert,
  },
  doubtful: {
    title: "Needs verification",
    message:
      "Some ingredients may be animal-derived or contain alcohol, and the label does not confirm the source. Check with the brand or a recognised halal certifier.",
    panel: "border-saffron/40 bg-accent/60",
    accent: "text-accent-foreground",
    Icon: AlertTriangle,
  },
  no_haram_found: {
    title: "No prohibited ingredients detected",
    message:
      "The screened text does not list pork, alcohol or the source-dependent ingredients we flag. This is not a halal certification.",
    panel: "border-primary/30 bg-primary/5",
    accent: "text-primary",
    Icon: CheckCircle2,
  },
};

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
              Halal label scanner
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

            {result && <ResultPanel result={result} />}
          </div>
        </div>
      )}
    </section>
  );
}

function ResultPanel({ result }: { result: HalalLabelScanResult }) {
  const content = VERDICT_CONTENT[result.verdict];
  const Icon = content.Icon;

  return (
    <div
      role='status'
      aria-live='polite'
      className={`rounded-xl border p-3 sm:p-4 ${content.panel}`}
    >
      <div className='flex items-start gap-2.5'>
        <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${content.accent}`} />
        <div className='min-w-0'>
          {result.productName && (
            <p className='break-words text-[11px] font-semibold uppercase tracking-wide text-muted-foreground'>
              {result.productName}
            </p>
          )}
          <h3 className={`font-semibold ${content.accent}`}>{content.title}</h3>
          <p className='mt-1 text-sm leading-6 text-foreground/85'>
            {content.message}
          </p>
        </div>
      </div>

      {result.textQuality === "partial" && (
        <p className='mt-3 rounded-lg bg-accent/70 px-2.5 py-1.5 text-xs leading-5 text-accent-foreground'>
          Some parts of the label were hard to read. Check the extracted text
          and the full packaging.
        </p>
      )}

      {result.flags.length > 0 && (
        <ul className='mt-3 space-y-2'>
          {result.flags.map((flag) => (
            <li
              key={`${flag.category}-${flag.id}`}
              className='rounded-lg border border-border bg-background/75 p-2.5'
            >
              <div className='flex flex-wrap items-center gap-1.5'>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    flag.category === "haram"
                      ? "bg-destructive/15 text-destructive"
                      : "bg-accent text-accent-foreground"
                  }`}
                >
                  {flag.category === "haram" ? "Avoid" : "Verify"}
                </span>
                <span className='break-words text-sm font-semibold text-foreground'>
                  {flag.term}
                </span>
              </div>
              <p className='mt-1 text-xs leading-5 text-muted-foreground'>
                {flag.reason}
              </p>
            </li>
          ))}
        </ul>
      )}

      {result.halalLogo.detected ? (
        <p className='mt-3 rounded-lg border border-primary/25 bg-primary/5 p-2.5 text-xs leading-5 text-foreground'>
          <strong>Halal logo detected.</strong> Check that the certifying body
          is recognised where you are and that the logo belongs to this product.
          {result.halalLogo.detail
            ? ` Marking seen: ${result.halalLogo.detail}.`
            : ""}
        </p>
      ) : (
        <p className='mt-3 text-xs leading-5 text-muted-foreground'>
          No halal certification logo was recognised in this photo.
        </p>
      )}

      <details className='mt-3 rounded-lg border border-border bg-background/70 p-2.5'>
        <summary className='cursor-pointer text-xs font-medium text-foreground'>
          Show what the scanner read
        </summary>
        <div className='mt-2 space-y-2'>
          <p className='whitespace-pre-wrap break-words text-xs leading-5 text-muted-foreground'>
            {result.ingredientsText || "No label text was extracted."}
          </p>
          {result.ingredientsTextEnglish && (
            <>
              <p className='text-[11px] font-semibold uppercase tracking-wide text-muted-foreground'>
                English reading
              </p>
              <p className='whitespace-pre-wrap break-words text-xs leading-5 text-muted-foreground'>
                {result.ingredientsTextEnglish}
              </p>
            </>
          )}
        </div>
      </details>
    </div>
  );
}

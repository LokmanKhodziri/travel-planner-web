"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, Sparkles } from "lucide-react";
import { api } from "@/lib/api";
import { trackEvent } from "@/lib/analytics";
import { Button } from "./ui/button";

interface SampleTripButtonProps {
  variant?: "default" | "outline";
  className?: string;
}

export default function SampleTripButton({
  variant = "outline",
  className,
}: SampleTripButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    setLoading(true);
    setError(null);
    try {
      const trip = await api.createDemoTrip();
      trackEvent("sample_trip_opened");
      router.push(`/trips/${trip.id}`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not create the sample trip.",
      );
      setLoading(false);
    }
  }

  return (
    <div className={className}>
      <Button
        type='button'
        variant={variant}
        onClick={() => void handleClick()}
        disabled={loading}
        className='w-full gap-2 sm:w-auto'
      >
        {loading ? (
          <LoaderCircle className='h-4 w-4 animate-spin' />
        ) : (
          <Sparkles className='h-4 w-4' />
        )}
        {loading ? "Building your sample…" : "Explore a sample trip"}
      </Button>
      {error && (
        <p role='alert' className='mt-2 text-xs text-destructive'>
          {error}
        </p>
      )}
    </div>
  );
}

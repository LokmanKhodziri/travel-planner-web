"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "./ui/button";
import { api } from "@/lib/api";
import { useRouter } from "next/navigation";
import type { PlaceSuggestion } from "@/types/api";
import { ArrowLeft, LoaderCircle, Plus } from "lucide-react";

export default function NewLocationClient({ tripId }: { tripId: string }) {
  const router = useRouter();
  const [address, setAddress] = useState("");
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const [suggestionError, setSuggestionError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const debounceRef = useRef<number | null>(null);

  useEffect(() => {
    if (!address.trim() || address.trim().length < 2) {
      setSuggestions([]);
      setSuggestionError(null);
      return;
    }

    setIsLoadingSuggestions(true);
    setSuggestionError(null);

    if (debounceRef.current) {
      window.clearTimeout(debounceRef.current);
    }

    debounceRef.current = window.setTimeout(async () => {
      try {
        const results = await api.searchPlaces(address.trim());
        setSuggestions(results);
      } catch (error) {
        console.error(error);
        setSuggestionError("Unable to load suggestions");
      } finally {
        setIsLoadingSuggestions(false);
      }
    }, 300);

    return () => {
      if (debounceRef.current) {
        window.clearTimeout(debounceRef.current);
      }
    };
  }, [address]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmedAddress = address.trim();
    if (!trimmedAddress) return;
    setIsPending(true);
    setError(null);
    try {
      await api.addLocation(tripId, trimmedAddress);
      router.push(`/trips/${tripId}`);
    } catch (err) {
      console.error(err);
      setError(
        err instanceof Error ? err.message : "Could not add that location.",
      );
    } finally {
      setIsPending(false);
    }
  }

  function handleSelectSuggestion(description: string) {
    setAddress(description);
    setSuggestions([]);
    inputRef.current?.focus();
  }

  function handleBack() {
    if (window.history.length > 2) {
      router.back();
    } else {
      router.push(`/trips/${tripId}`);
    }
  }

  return (
    <main className='relative min-h-[calc(100vh-8rem)] overflow-hidden bg-background'>
      <div className='paper-grain pointer-events-none absolute inset-0' />
      <div className='page-shell relative py-10'>
        <div className='mx-auto w-full max-w-lg'>
          <Button
            type='button'
            variant='ghost'
            size='sm'
            onClick={handleBack}
            className='mb-4 gap-1.5 px-2 text-muted-foreground hover:text-foreground'
          >
            <ArrowLeft className='h-4 w-4' />
            Back to trip
          </Button>

          <div className='editorial-card p-6 sm:p-8'>
            <div className='mb-6'>
              <p className='eyebrow'>Add a stop</p>
              <h1 className='mt-1 font-display text-3xl font-semibold tracking-tight text-foreground'>
                Add a location
              </h1>
              <p className='mt-2 text-sm leading-6 text-muted-foreground'>
                Search for a place and save it to this trip. It becomes a stop
                for the planner, map and nearby search.
              </p>
            </div>

            <form className='space-y-5' onSubmit={handleSubmit}>
              <div className='relative'>
                <label
                  htmlFor='location-address'
                  className='field-label mb-2'
                >
                  Place or address
                </label>
                <input
                  id='location-address'
                  ref={inputRef}
                  type='text'
                  name='address'
                  value={address}
                  onChange={(e) => {
                    setAddress(e.target.value);
                    setError(null);
                  }}
                  onFocus={() => {
                    if (address.trim().length >= 2) {
                      setSuggestions(suggestions);
                    }
                  }}
                  onBlur={() =>
                    window.setTimeout(() => setSuggestions([]), 150)
                  }
                  required
                  autoFocus
                  className='field'
                  placeholder='e.g. Tokyo Tower, Japan'
                />
                {suggestions.length > 0 && (
                  <ul className='absolute z-20 mt-2 w-full overflow-hidden rounded-xl border border-border bg-card shadow-lg'>
                    {suggestions.map((suggestion) => (
                      <li
                        key={suggestion.id}
                        className='cursor-pointer px-4 py-3 text-sm text-foreground transition hover:bg-secondary'
                        onMouseDown={() =>
                          handleSelectSuggestion(suggestion.description)
                        }
                      >
                        {suggestion.description}
                      </li>
                    ))}
                  </ul>
                )}
                {isLoadingSuggestions && (
                  <div className='absolute right-4 top-11 flex items-center gap-1.5 text-xs text-muted-foreground'>
                    <LoaderCircle className='h-3 w-3 animate-spin' />
                    Searching…
                  </div>
                )}
                {suggestionError && (
                  <p className='mt-2 text-sm text-destructive'>
                    {suggestionError}
                  </p>
                )}
              </div>

              {error && (
                <p className='rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive'>
                  {error}
                </p>
              )}

              <Button
                type='submit'
                className='w-full gap-2'
                disabled={isPending}
              >
                {isPending ? (
                  <LoaderCircle className='h-4 w-4 animate-spin' />
                ) : (
                  <Plus className='h-4 w-4' />
                )}
                {isPending ? "Adding…" : "Add location"}
              </Button>
            </form>
          </div>
        </div>
      </div>
    </main>
  );
}

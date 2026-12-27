/* eslint-disable @next/next/no-img-element */
"use client";

import { useRef, useState } from "react";
import {
  ChevronDown,
  Loader2,
  Package,
  PackageSearch,
  Search,
} from "lucide-react";
import { api } from "@/lib/api";
import { trackEvent } from "@/lib/analytics";
import { Button } from "@/components/ui/button";
import HalalResultCard from "@/components/halal-result-card";
import type {
  HalalProductSearchItem,
  HalalProductSearchResponse,
} from "@/types/api";

const VERDICT_PILL: Record<
  HalalProductSearchItem["verdict"],
  { label: string; className: string }
> = {
  contains_haram: {
    label: "Avoid",
    className: "bg-destructive/15 text-destructive",
  },
  doubtful: {
    label: "Verify",
    className: "bg-accent text-accent-foreground",
  },
  no_haram_found: {
    label: "No flags found",
    className: "bg-primary/10 text-primary",
  },
  unknown: {
    label: "No ingredients data",
    className: "bg-secondary text-muted-foreground",
  },
};

export default function HalalProductSearch() {
  const requestRef = useRef(0);
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [response, setResponse] = useState<HalalProductSearchResponse | null>(
    null,
  );
  const [selectedCode, setSelectedCode] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (searching) return;

    const trimmed = query.trim().replace(/\s+/g, " ");
    if (trimmed.length < 2) {
      setError("Enter a brand, product name or barcode (at least 2 characters).");
      return;
    }
    if (/^\d+$/.test(trimmed) && (trimmed.length < 8 || trimmed.length > 14)) {
      setError(
        "A barcode is 8–14 digits. Enter a brand or product name to search.",
      );
      return;
    }

    const requestId = requestRef.current + 1;
    requestRef.current = requestId;
    setSearching(true);
    setError(null);
    setResponse(null);
    setSelectedCode(null);

    try {
      const result = await api.searchHalalProducts(trimmed);
      if (requestRef.current !== requestId) return;
      setResponse(result);
      trackEvent("halal_product_searched", {
        mode: result.mode,
        results: result.items.length,
      });
    } catch (err) {
      if (requestRef.current !== requestId) return;
      setError(
        err instanceof Error
          ? err.message
          : "Product search failed. Please try again.",
      );
    } finally {
      if (requestRef.current === requestId) setSearching(false);
    }
  }

  return (
    <section className='rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6'>
      <div className='flex min-w-0 items-start gap-3'>
        <span className='flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary'>
          <PackageSearch className='h-5 w-5' />
        </span>
        <div className='min-w-0'>
          <h2 className='font-display text-xl font-semibold tracking-tight text-foreground sm:text-2xl'>
            Search packaged food
          </h2>
          <p className='mt-1 max-w-2xl text-sm leading-6 text-muted-foreground'>
            Look up a brand, product name or barcode. We screen the ingredients
            listed on Open Food Facts with the same rules as the label scanner.
            The database is community-contributed, so check the packaging when
            unsure.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className='mt-4 space-y-2'>
        <label
          htmlFor='halal-product-query'
          className='block text-sm font-medium text-foreground'
        >
          Brand, product name or barcode
        </label>
        <div className='flex flex-col gap-2 sm:flex-row'>
          <input
            id='halal-product-query'
            type='search'
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            maxLength={100}
            autoComplete='off'
            enterKeyHint='search'
            aria-describedby='halal-product-hint'
            placeholder='e.g. Milo, Maggi, Julie’s or 8901058823844'
            className='field min-w-0 flex-1'
            disabled={searching}
          />
          <Button
            type='submit'
            className='gap-2 sm:w-auto'
            disabled={searching || query.trim().length < 2}
          >
            {searching ? (
              <Loader2 className='h-4 w-4 animate-spin' />
            ) : (
              <Search className='h-4 w-4' />
            )}
            {searching ? "Searching…" : "Search"}
          </Button>
        </div>
        <p
          id='halal-product-hint'
          className='text-xs leading-5 text-muted-foreground'
        >
          Search a brand or product name, or paste an 8–14 digit barcode.
          Results come from{" "}
          <a
            href='https://world.openfoodfacts.org/'
            target='_blank'
            rel='noreferrer'
            className='font-medium text-primary underline-offset-2 hover:underline'
          >
            Open Food Facts
          </a>{" "}
          (ODbL).
        </p>
      </form>

      {error && (
        <p
          role='alert'
          className='mt-4 rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive'
        >
          {error}
        </p>
      )}

      {response && (
        <div className='mt-5 space-y-3' aria-live='polite'>
          <div className='flex flex-wrap items-center justify-between gap-2'>
            <p className='text-sm font-medium text-foreground'>
              {response.items.length === 0
                ? `No products found for “${response.query}”`
                : `${response.count} product${response.count === 1 ? "" : "s"} found`}
            </p>
            {response.items.length > 0 && (
              <p className='text-xs text-muted-foreground'>
                Tap a product to see the screening
              </p>
            )}
          </div>

          {response.items.length === 0 ? (
            <p className='rounded-xl border border-border bg-background/60 p-3 text-sm leading-6 text-muted-foreground'>
              {response.mode === "barcode"
                ? "No product is listed for that barcode. Try a brand or product name, or scan the label instead."
                : "Try a brand name, fewer words, or scan the label instead."}
            </p>
          ) : (
            <>
              {response.count > response.items.length && (
                <p className='rounded-lg bg-accent/60 px-3 py-2 text-xs leading-5 text-accent-foreground'>
                  Showing the first {response.items.length}. Add a brand or more
                  words to narrow the search.
                </p>
              )}
              <ul className='space-y-2'>
                {response.items.map((item) => {
                  const isOpen = selectedCode === item.code;
                  const pill = VERDICT_PILL[item.verdict];
                  const detailId = `halal-product-${item.code}`;
                  return (
                    <li
                      key={item.code}
                      className='overflow-hidden rounded-xl border border-border bg-background/60'
                    >
                      <button
                        type='button'
                        onClick={() =>
                          setSelectedCode(isOpen ? null : item.code)
                        }
                        aria-expanded={isOpen}
                        aria-controls={detailId}
                        className='flex w-full items-start gap-3 p-3 text-left transition hover:bg-secondary/60'
                      >
                        {item.imageUrl ? (
                          <img
                            src={item.imageUrl}
                            alt=''
                            loading='lazy'
                            className='h-16 w-16 shrink-0 rounded-lg border border-border bg-background object-cover'
                          />
                        ) : (
                          <span className='flex h-16 w-16 shrink-0 items-center justify-center rounded-lg border border-border bg-secondary text-muted-foreground'>
                            <Package className='h-6 w-6' />
                          </span>
                        )}
                        <span className='min-w-0 flex-1'>
                          <span className='block break-words text-sm font-semibold text-foreground'>
                            {item.name}
                          </span>
                          {item.brand && (
                            <span className='mt-0.5 block break-words text-xs text-muted-foreground'>
                              {item.brand}
                            </span>
                          )}
                          <span className='mt-1.5 flex flex-wrap items-center gap-1.5'>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${pill.className}`}
                            >
                              {pill.label}
                            </span>
                            {item.halalLabels.length > 0 && (
                              <span className='rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary'>
                                Halal label listed
                              </span>
                            )}
                          </span>
                        </span>
                        <ChevronDown
                          className={`mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-transform ${
                            isOpen ? "rotate-180" : ""
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <div
                          id={detailId}
                          className='border-t border-border p-3'
                        >
                          <HalalResultCard
                            verdict={item.verdict}
                            eyebrow={item.name}
                            subtitle={[
                              item.brand,
                              `Barcode ${item.code}`,
                              item.countries.length > 0
                                ? item.countries.slice(0, 2).join(", ")
                                : null,
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                            flags={item.flags}
                            ingredientsText={item.ingredientsText}
                            ingredientsTextEnglish={item.ingredientsTextEnglish}
                            logo={{
                              detected: item.halalLabels.length > 0,
                              detectedTitle:
                                "Halal label listed on Open Food Facts.",
                              detectedDetail:
                                item.halalLabels.join(", ") || null,
                              missingText:
                                "No halal label is listed on Open Food Facts.",
                            }}
                            footer={
                              <>
                                Data from{" "}
                                <a
                                  href={`https://world.openfoodfacts.org/product/${encodeURIComponent(item.code)}`}
                                  target='_blank'
                                  rel='noreferrer'
                                  className='font-medium text-primary underline-offset-2 hover:underline'
                                >
                                  Open Food Facts
                                </a>{" "}
                                (ODbL). Product data is community-contributed
                                and may be incomplete or out of date.
                              </>
                            }
                          />
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>
      )}
    </section>
  );
}

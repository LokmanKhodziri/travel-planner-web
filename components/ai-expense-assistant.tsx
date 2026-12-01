"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Sparkles, Wallet, X } from "lucide-react";
import { api } from "@/lib/api";
import { trackEvent } from "@/lib/analytics";
import BudgetPlanDetails from "./budget-plan-details";
import type {
  AiBudgetPlan,
  AiBudgetTier,
  AiStatus,
  BudgetTier,
} from "@/types/api";

const STYLES: { value: BudgetTier; label: string }[] = [
  { value: "budget", label: "Budget" },
  { value: "comfort", label: "Comfort" },
  { value: "luxury", label: "Luxury" },
];

export default function AiExpenseAssistant({
  tripId,
  tripTitle,
  currency,
}: {
  tripId: string;
  tripTitle: string;
  currency: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<AiStatus | null>(null);
  const [style, setStyle] = useState<BudgetTier>("comfort");
  const [totalBudget, setTotalBudget] = useState("");
  const [budgetPeriod, setBudgetPeriod] = useState<"trip" | "day">("trip");
  const [travelers, setTravelers] = useState("");
  const [notes, setNotes] = useState("");
  const [tiers, setTiers] = useState<AiBudgetTier[]>([]);
  const [plan, setPlan] = useState<AiBudgetPlan | null>(null);
  const [generating, setGenerating] = useState(false);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (!status) {
      api
        .getAiStatus()
        .then(setStatus)
        .catch(() => setStatus({ configured: false, model: "" }));
    }
    if (tiers.length === 0) {
      api
        .getBudgetTiers()
        .then((result) => setTiers(result.tiers))
        .catch(() => setTiers([]));
    }
  }, [open, status, tiers.length]);

  function reset() {
    setPlan(null);
    setError(null);
  }

  async function generate() {
    setGenerating(true);
    setError(null);
    setPlan(null);
    try {
      const result = await api.suggestAiExpenses(tripId, {
        style,
        totalBudget: totalBudget ? Number(totalBudget) : undefined,
        budgetPeriod,
        travelers: travelers ? Number(travelers) : undefined,
        currency,
        notes: notes.trim() || undefined,
      });
      setPlan(result.suggestion);
      trackEvent("ai_expenses_suggested");
      requestAnimationFrame(() => {
        document
          .getElementById("ai-budget-plan")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not suggest a budget");
    } finally {
      setGenerating(false);
    }
  }

  async function apply() {
    if (!plan) return;
    setApplying(true);
    setError(null);
    try {
      await api.applyAiExpenses(tripId, plan.budget, plan.expenses);
      setOpen(false);
      setPlan(null);
      setNotes("");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not apply the budget");
    } finally {
      setApplying(false);
    }
  }

  return (
    <>
      <button
        type='button'
        onClick={() => {
          setOpen(true);
          reset();
        }}
        className='inline-flex h-10 w-10 items-center justify-center gap-2 rounded-full border border-primary/30 bg-primary/5 text-sm font-semibold text-primary transition hover:bg-primary/10 sm:w-auto sm:px-4'
        aria-label={`AI budget: ${tripTitle}`}
      >
        <Wallet className='h-4 w-4' />
        <span className='hidden sm:inline'>AI budget</span>
      </button>

      {open && (
        <div
          className='fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-4'
          role='dialog'
          aria-modal='true'
          aria-labelledby='ai-expense-title'
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <div className='max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-border bg-card p-5 shadow-2xl sm:p-6'>
            <div className='flex items-start justify-between gap-3'>
              <div>
                <p className='inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary'>
                  <Sparkles className='h-3.5 w-3.5' />
                  AI budget
                </p>
                <h2
                  id='ai-expense-title'
                  className='mt-1 font-display text-2xl font-semibold text-foreground'
                >
                  Plan the budget
                </h2>
                <p className='mt-1 text-sm leading-6 text-muted-foreground'>
                  Set a total cap and the AI will split it across the days.
                  Nothing is saved until you approve.
                </p>
              </div>
              <button
                type='button'
                onClick={() => setOpen(false)}
                className='rounded-lg p-2 text-muted-foreground hover:bg-secondary'
                aria-label='Close AI budget'
              >
                <X className='h-4 w-4' />
              </button>
            </div>

            {status && !status.configured && (
              <div className='mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm leading-6 text-amber-900'>
                AI planning is not configured on this environment yet. Add an
                AI provider key (for example
                <code className='mx-1 rounded bg-white/70 px-1.5 py-0.5 text-xs'>
                  GROQ_API_KEY
                </code>
                ) to the API environment and redeploy.
              </div>
            )}

            <div className='mt-4 grid gap-3 sm:grid-cols-2'>
              <label className='block space-y-1 text-sm'>
                <span className='font-medium text-foreground'>Tier</span>
                <select
                  value={style}
                  onChange={(event) =>
                    setStyle(event.target.value as BudgetTier)
                  }
                  className='field'
                  aria-label='Budget tier'
                >
                  {STYLES.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className='block space-y-1 text-sm'>
                <span className='font-medium text-foreground'>
                  Travelers{" "}
                  <span className='text-muted-foreground'>(optional)</span>
                </span>
                <input
                  type='number'
                  min='1'
                  max='50'
                  value={travelers}
                  onChange={(event) => setTravelers(event.target.value)}
                  className='field'
                  placeholder='2'
                />
              </label>
            </div>

            <div className='mt-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_10rem]'>
              <label className='block space-y-1 text-sm'>
                <span className='font-medium text-foreground'>
                  Total budget{" "}
                  <span className='text-muted-foreground'>(optional)</span>
                </span>
                <input
                  type='number'
                  min='1'
                  value={totalBudget}
                  onChange={(event) => setTotalBudget(event.target.value)}
                  className='field'
                  placeholder={`Amount in ${currency}`}
                  aria-label='Total budget'
                />
              </label>
              <label className='block space-y-1 text-sm'>
                <span className='font-medium text-foreground'>Period</span>
                <select
                  value={budgetPeriod}
                  onChange={(event) =>
                    setBudgetPeriod(event.target.value as "trip" | "day")
                  }
                  className='field'
                  aria-label='Budget period'
                >
                  <option value='trip'>Whole trip</option>
                  <option value='day'>Per day</option>
                </select>
              </label>
            </div>
            <p className='mt-1 text-xs text-muted-foreground'>
              {totalBudget
                ? budgetPeriod === "day"
                  ? `Per-day cap in ${currency}; the AI multiplies it by the trip days.`
                  : `Hard cap in ${currency}; the AI will not exceed it.`
                : `Leave empty to estimate a realistic ${currency} budget.`}
            </p>

            {tiers.length > 0 && (
              <details className='mt-3 rounded-xl border border-border bg-background/60 p-3 text-xs leading-5'>
                <summary className='cursor-pointer font-medium text-primary'>
                  What do Budget / Comfort / Luxury include?
                </summary>
                <div className='mt-2 space-y-2'>
                  {tiers.map((tier) => (
                    <div key={tier.id}>
                      <p className='font-semibold text-foreground'>
                        {tier.label}
                      </p>
                      <p className='text-muted-foreground'>
                        Transport: {tier.transport}
                      </p>
                      <p className='text-muted-foreground'>
                        Stays: {tier.accommodation}
                      </p>
                      <p className='text-muted-foreground'>
                        Food: {tier.food}
                      </p>
                      <p className='text-muted-foreground'>
                        Activities: {tier.activities}
                      </p>
                    </div>
                  ))}
                </div>
              </details>
            )}

            <label className='mt-3 block space-y-1 text-sm'>
              <span className='font-medium text-foreground'>
                Anything to keep in mind?{" "}
                <span className='text-muted-foreground'>(optional)</span>
              </span>
              <textarea
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                rows={2}
                maxLength={500}
                className='field min-h-16 resize-y'
                placeholder='e.g. halal food, public transport, one nice dinner'
              />
            </label>

            {error && (
              <p
                className='mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700'
                role='alert'
              >
                {error}
              </p>
            )}

            <div className='mt-4 flex flex-wrap gap-2'>
              <button
                type='button'
                onClick={() => void generate()}
                disabled={generating || status?.configured === false}
                className='inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-60'
              >
                {generating ? (
                  <Loader2 className='h-4 w-4 animate-spin' />
                ) : (
                  <Sparkles className='h-4 w-4' />
                )}
                {generating
                  ? "Allocating…"
                  : plan
                    ? "Regenerate"
                    : "Suggest budget"}
              </button>
              {plan && (
                <button
                  type='button'
                  onClick={() => void apply()}
                  disabled={applying}
                  className='inline-flex items-center gap-2 rounded-full border border-primary bg-card px-4 py-2.5 text-sm font-semibold text-primary transition hover:bg-primary/5 disabled:opacity-60'
                >
                  {applying ? (
                    <Loader2 className='h-4 w-4 animate-spin' />
                  ) : (
                    <Check className='h-4 w-4' />
                  )}
                  {applying ? "Applying…" : "Apply budget"}
                </button>
              )}
            </div>

            {plan && (
              <section
                id='ai-budget-plan'
                className='mt-5 space-y-3 border-t border-border pt-4'
              >
                <p className='text-sm leading-6 text-foreground/80'>
                  {plan.summary}
                </p>
                <BudgetPlanDetails plan={plan} currency={currency} />
                <p className='rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900'>
                  Applying replaces the trip budget and adds any expenses that
                  are not already listed.
                </p>
              </section>
            )}
          </div>
        </div>
      )}
    </>
  );
}

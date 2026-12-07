"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CalendarDays,
  Check,
  Loader2,
  MapPin,
  Sparkles,
  Wand2,
  X,
} from "lucide-react";
import { ApiError, api } from "@/lib/api";
import { trackEvent } from "@/lib/analytics";
import { expenseCategoryLabel } from "@/lib/expense-categories";
import BudgetPlanDetails from "./budget-plan-details";
import type {
  AiBudgetPlan,
  AiItineraryValidation,
  AiStatus,
  AiTripDraft,
  ExpenseCategory,
} from "@/types/api";

function money(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat("en-MY", {
      style: "currency",
      currency,
      maximumFractionDigits: amount < 100 ? 2 : 0,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(0)}`;
  }
}

type PrayerStyle = "" | "on_time" | "jamak" | "mixed";
type HalalFood = "" | "strict" | "prefer" | "none";
type TripPace = "" | "relaxed" | "balanced" | "packed";
type BudgetStyle = "" | "budget" | "comfort" | "luxury";

export default function AiTripPlanner() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<AiStatus | null>(null);
  const [step, setStep] = useState<"brief" | "draft">("brief");
  const [prompt, setPrompt] = useState("");
  const [context, setContext] = useState("");
  const [showContext, setShowContext] = useState(false);
  const [destination, setDestination] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [prayer, setPrayer] = useState<PrayerStyle>("");
  const [halal, setHalal] = useState<HalalFood>("");
  const [purpose, setPurpose] = useState("");
  const [pace, setPace] = useState<TripPace>("");
  const [budgetStyle, setBudgetStyle] = useState<BudgetStyle>("");
  const [travelers, setTravelers] = useState("");
  const [notes, setNotes] = useState("");
  const [draft, setDraft] = useState<AiTripDraft | null>(null);
  const [validation, setValidation] = useState<AiItineraryValidation | null>(
    null,
  );
  const [budgetPlan, setBudgetPlan] = useState<AiBudgetPlan | null>(null);
  const [budgetTotal, setBudgetTotal] = useState("");
  const [budgetPeriod, setBudgetPeriod] = useState<"trip" | "day">("trip");
  const [variant, setVariant] = useState(0);
  const [generating, setGenerating] = useState(false);
  const [estimatingBudget, setEstimatingBudget] = useState(false);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || status) return;
    api
      .getAiStatus()
      .then(setStatus)
      .catch(() => setStatus({ configured: false, model: "" }));
  }, [open, status]);

  useEffect(() => {
    if (!open) return;
    inferBrief();
    // Only fill empty fields as the prompt changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prompt, context, open]);

  function reset() {
    setStep("brief");
    setDraft(null);
    setBudgetPlan(null);
    setVariant(0);
    setError(null);
  }

  function inferBrief() {
    const text = `${prompt} ${context}`.toLowerCase();
    if (!prayer) {
      if (/jamak|qasar/.test(text)) setPrayer("jamak");
      else if (/pray|solat|salah|on time/.test(text)) setPrayer("on_time");
    }
    if (!halal) {
      if (/strict|halal only|no pork|no alcohol/.test(text)) setHalal("strict");
      else if (/halal/.test(text)) setHalal("prefer");
    }
    if (!pace) {
      if (/relax|slow|not too rushed/.test(text)) setPace("relaxed");
      else if (/packed|busy|fast/.test(text)) setPace("packed");
    }
    if (!budgetStyle) {
      if (/luxury|premium/.test(text)) setBudgetStyle("luxury");
      else if (/budget|cheap|backpack/.test(text)) setBudgetStyle("budget");
    }
    if (!travelers) {
      const match = text.match(
        /\b(\d+)\s*(?:people|persons|travellers|travelers|pax)\b/,
      );
      if (match) setTravelers(match[1]);
    }
    if (!destination) {
      const match = prompt.match(
        /\b(?:in|to|around|visit|explore)\s+([A-Z][A-Za-z'-]+(?:\s+[A-Z][A-Za-z'-]+){0,2})/,
      );
      if (match) setDestination(match[1].trim());
    }
  }

  function briefAnswers() {
    const answers: { id: string; answer: string }[] = [];
    if (prayer === "on_time") {
      answers.push({ id: "prayer", answer: "Pray on time" });
    } else if (prayer === "jamak") {
      answers.push({ id: "prayer", answer: "Jamak/qasar when travelling" });
    } else if (prayer === "mixed") {
      answers.push({ id: "prayer", answer: "Mix as needed" });
    }
    if (halal === "strict") {
      answers.push({ id: "halal", answer: "Strict halal" });
    } else if (halal === "prefer") {
      answers.push({ id: "halal", answer: "Halal preferred" });
    } else if (halal === "none") {
      answers.push({ id: "halal", answer: "No restriction" });
    }
    if (purpose.trim()) {
      answers.push({ id: "purpose", answer: purpose.trim() });
    }
    if (pace === "relaxed") answers.push({ id: "pace", answer: "Relaxed" });
    else if (pace === "balanced") answers.push({ id: "pace", answer: "Balanced" });
    else if (pace === "packed") answers.push({ id: "pace", answer: "Packed" });
    if (budgetStyle === "budget") {
      answers.push({ id: "budget", answer: "Budget" });
    } else if (budgetStyle === "comfort") {
      answers.push({ id: "budget", answer: "Comfort" });
    } else if (budgetStyle === "luxury") {
      answers.push({ id: "budget", answer: "Luxury" });
    }
    if (travelers.trim()) {
      answers.push({ id: "travelers", answer: travelers.trim() });
    }
    if (notes.trim()) {
      answers.push({ id: "notes", answer: notes.trim() });
    }
    return answers;
  }

  function tripBrief() {
    const brief = prompt.trim();
    if (brief.length >= 10) return brief;
    return context.trim()
      ? "Plan the itinerary pasted below. Keep its structure and fill in prayer, halal and travel gaps."
      : brief;
  }

  async function generate(variantOverride = variant) {
    const brief = tripBrief();
    if (brief.length < 10) {
      setError("Add a short trip brief, or paste a plan below.");
      return;
    }
    if (!destination.trim()) {
      setError(
        "Add a destination so we can verify places, prayer times and travel.",
      );
      return;
    }
    if (Boolean(startDate) !== Boolean(endDate)) {
      setError("Choose both dates, or leave both empty.");
      return;
    }
    setGenerating(true);
    setError(null);
    setDraft(null);
    setValidation(null);
    setBudgetPlan(null);
    try {
      const result = await api.generateAiTripDraft({
        prompt: brief,
        context: context.trim() || undefined,
        destination: destination.trim() || undefined,
        variant: variantOverride,
        answers: briefAnswers(),
        startDate: startDate || null,
        endDate: endDate || null,
        travelers: travelers ? Number(travelers) : undefined,
      });
      setDraft(result.draft);
      setValidation(result.validation);
      setStep("draft");
      trackEvent("ai_trip_drafted");
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not generate an itinerary",
      );
    } finally {
      setGenerating(false);
    }
  }

  async function estimateBudget() {
    if (!draft) return;
    setEstimatingBudget(true);
    setError(null);
    try {
      const result = await api.estimateAiDraftBudget(draft, {
        totalBudget: budgetTotal ? Number(budgetTotal) : undefined,
        budgetPeriod,
        style: budgetStyle || "comfort",
        travelers: travelers ? Number(travelers) : undefined,
        notes: notes.trim() || undefined,
      });
      setBudgetPlan(result.plan);
      setDraft((current) =>
        current
          ? {
              ...current,
              budget: result.plan.budget,
              expenses: result.plan.expenses,
            }
          : current,
      );
      trackEvent("ai_trip_budget_estimated");
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not estimate a budget",
      );
    } finally {
      setEstimatingBudget(false);
    }
  }

  async function apply() {
    if (!draft) return;
    if (validation && validation.errors.length > 0) {
      setError("Fix the highlighted itinerary issues before creating the trip.");
      return;
    }
    setApplying(true);
    setError(null);
    try {
      const trip = await api.applyAiTripDraft(
        draft,
        tripBrief(),
        context.trim() || undefined,
        briefAnswers(),
      );
      setOpen(false);
      router.push(`/trips/${trip.id}`);
    } catch (e) {
      if (e instanceof ApiError && e.status === 422) {
        const body = e.body as { validation?: AiItineraryValidation };
        if (body?.validation) setValidation(body.validation);
      }
      setError(e instanceof Error ? e.message : "Could not create the trip");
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
        className='inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-primary/25 bg-primary/10 px-4 py-3 text-sm font-semibold text-primary transition hover:bg-primary/15 sm:w-auto'
      >
        <Sparkles className='h-4 w-4' />
        Plan with AI
      </button>

      {open && (
        <div
          className='fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-4'
          role='dialog'
          aria-modal='true'
          aria-labelledby='ai-trip-planner-title'
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
        >
          <div className='max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-border bg-card p-5 shadow-2xl sm:p-6'>
            <div className='flex items-start justify-between gap-3'>
              <div>
                <p className='inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary'>
                  <Wand2 className='h-3.5 w-3.5' />
                  AI planner
                </p>
                <h2
                  id='ai-trip-planner-title'
                  className='mt-1 font-display text-2xl font-semibold text-foreground'
                >
                  {step === "brief"
                    ? "Plan a trip with AI"
                    : "Your draft itinerary"}
                </h2>
                <p className='mt-1 text-sm leading-6 text-muted-foreground'>
                  {step === "brief"
                    ? "Describe the trip and answer a few quick questions. One AI pass builds the plan; a budget is optional."
                    : "Review the plan, budget and prayer notes. Nothing is saved until you create the trip."}
                </p>
              </div>
              <button
                type='button'
                onClick={() => setOpen(false)}
                className='rounded-lg p-2 text-muted-foreground hover:bg-secondary'
                aria-label='Close AI planner'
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

            {step === "brief" && (
              <>
                <div className='mt-4 space-y-3'>
                  <label className='block space-y-1 text-sm'>
                    <span className='font-medium text-foreground'>
                      What kind of trip?
                    </span>
                    <textarea
                      value={prompt}
                      onChange={(event) => setPrompt(event.target.value)}
                      onBlur={inferBrief}
                      rows={4}
                      maxLength={4000}
                      className='field min-h-28 resize-y'
                      placeholder='e.g. 5 days in Istanbul in April for two people. Halal food, history, mosques, a hammam, and not too rushed.'
                    />
                  </label>
                  <div className='grid gap-3 sm:grid-cols-2'>
                    <label className='block space-y-1 text-sm'>
                      <span className='font-medium text-foreground'>
                        Destination
                      </span>
                      <input
                        type='text'
                        value={destination}
                        onChange={(event) => setDestination(event.target.value)}
                        required
                        aria-required='true'
                        className='field'
                        placeholder='e.g. Istanbul, Turkey'
                      />
                    </label>
                    <div className='grid grid-cols-2 gap-3'>
                      <label className='block space-y-1 text-sm'>
                        <span className='font-medium text-foreground'>
                          Start date
                        </span>
                        <input
                          type='date'
                          value={startDate}
                          onChange={(event) => setStartDate(event.target.value)}
                          className='field'
                        />
                      </label>
                      <label className='block space-y-1 text-sm'>
                        <span className='font-medium text-foreground'>
                          End date
                        </span>
                        <input
                          type='date'
                          value={endDate}
                          onChange={(event) => setEndDate(event.target.value)}
                          className='field'
                        />
                      </label>
                    </div>
                  </div>
                  <button
                    type='button'
                    onClick={() => setShowContext((value) => !value)}
                    className='text-xs font-medium text-primary underline-offset-2 hover:underline'
                  >
                    {showContext
                      ? "Hide pasted plan"
                      : "Already have a plan from another AI?"}
                  </button>
                  {showContext && (
                    <label className='block space-y-1 text-sm'>
                      <span className='font-medium text-foreground'>
                        Paste it here
                      </span>
                      <textarea
                        value={context}
                        onChange={(event) => setContext(event.target.value)}
                        onBlur={inferBrief}
                        rows={5}
                        maxLength={6000}
                        className='field min-h-28 resize-y'
                        placeholder='Paste an itinerary from ChatGPT, Gemini or anywhere else. We will keep its structure and add prayer stops and halal food where they are missing.'
                      />
                      <span className='text-xs text-muted-foreground'>
                        A pasted plan is enough — you do not need to fill the
                        brief above.
                      </span>
                    </label>
                  )}
                </div>

                <div className='mt-4 rounded-xl border border-border bg-background/60 p-3'>
                  <p className='text-xs font-semibold uppercase tracking-wide text-muted-foreground'>
                    Trip brief
                  </p>
                  <p className='mt-0.5 text-xs text-muted-foreground'>
                    Asked once, then used for prayer stops and halal meals. No
                    extra AI call.
                  </p>
                  <div className='mt-3 grid gap-3 sm:grid-cols-2'>
                    <label className='block space-y-1 text-sm'>
                      <span className='font-medium text-foreground'>
                        Prayer style
                      </span>
                      <select
                        value={prayer}
                        onChange={(event) =>
                          setPrayer(event.target.value as PrayerStyle)
                        }
                        className='field'
                        aria-label='Prayer style'
                      >
                        <option value=''>Not sure</option>
                        <option value='on_time'>Pray on time</option>
                        <option value='jamak'>Jamak/qasar when travelling</option>
                        <option value='mixed'>Mix as needed</option>
                      </select>
                    </label>
                    <label className='block space-y-1 text-sm'>
                      <span className='font-medium text-foreground'>
                        Halal food
                      </span>
                      <select
                        value={halal}
                        onChange={(event) =>
                          setHalal(event.target.value as HalalFood)
                        }
                        className='field'
                        aria-label='Halal food'
                      >
                        <option value=''>Not sure</option>
                        <option value='strict'>Strict halal</option>
                        <option value='prefer'>Halal preferred</option>
                        <option value='none'>No restriction</option>
                      </select>
                    </label>
                    <label className='block space-y-1 text-sm'>
                      <span className='font-medium text-foreground'>
                        Trip purpose
                      </span>
                      <input
                        type='text'
                        value={purpose}
                        onChange={(event) => setPurpose(event.target.value)}
                        className='field'
                        placeholder='Family holiday, Umrah, business…'
                      />
                    </label>
                    <label className='block space-y-1 text-sm'>
                      <span className='font-medium text-foreground'>Pace</span>
                      <select
                        value={pace}
                        onChange={(event) =>
                          setPace(event.target.value as TripPace)
                        }
                        className='field'
                        aria-label='Pace'
                      >
                        <option value=''>Not sure</option>
                        <option value='relaxed'>Relaxed</option>
                        <option value='balanced'>Balanced</option>
                        <option value='packed'>Packed</option>
                      </select>
                    </label>
                    <label className='block space-y-1 text-sm'>
                      <span className='font-medium text-foreground'>
                        Budget style
                      </span>
                      <select
                        value={budgetStyle}
                        onChange={(event) =>
                          setBudgetStyle(event.target.value as BudgetStyle)
                        }
                        className='field'
                        aria-label='Budget style'
                      >
                        <option value=''>Not sure</option>
                        <option value='budget'>Budget</option>
                        <option value='comfort'>Comfort</option>
                        <option value='luxury'>Luxury</option>
                      </select>
                    </label>
                    <label className='block space-y-1 text-sm'>
                      <span className='font-medium text-foreground'>
                        Travelers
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
                  <label className='mt-3 block space-y-1 text-sm'>
                    <span className='font-medium text-foreground'>
                      Anything else?{" "}
                      <span className='text-muted-foreground'>(optional)</span>
                    </span>
                    <textarea
                      value={notes}
                      onChange={(event) => setNotes(event.target.value)}
                      rows={2}
                      maxLength={500}
                      className='field min-h-16 resize-y'
                      placeholder='Mobility, children, allergies, a must-see place…'
                    />
                  </label>
                </div>

                {error && (
                  <p
                    className='mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700'
                    role='alert'
                  >
                    {error}
                  </p>
                )}

                <div className='sticky bottom-0 -mx-5 -mb-5 mt-4 border-t border-border bg-card px-5 py-3 sm:-mx-6 sm:-mb-6 sm:px-6'>
                  <div className='flex flex-wrap gap-2'>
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
                      {generating ? "Planning…" : "Generate plan"}
                    </button>
                  </div>
                  <p className='mt-1 text-xs text-muted-foreground'>
                    One AI pass builds the itinerary. You can add a budget
                    estimate afterwards only if you need it.
                  </p>
                </div>
              </>
            )}

            {step === "draft" && draft && (
              <>
                {error && (
                  <p
                    className='mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700'
                    role='alert'
                  >
                    {error}
                  </p>
                )}

                <section className='mt-4 space-y-4'>
                  <div>
                    <h3 className='font-display text-xl font-semibold text-foreground'>
                      {draft.title}
                    </h3>
                    <p className='mt-1 flex flex-wrap items-center gap-3 text-xs text-muted-foreground'>
                      <span className='inline-flex items-center gap-1'>
                        <CalendarDays className='h-3.5 w-3.5' />
                        {draft.startDate} – {draft.endDate}
                      </span>
                      {draft.destinationCity && (
                        <span className='inline-flex items-center gap-1'>
                          <MapPin className='h-3.5 w-3.5' />
                          {draft.destinationCity}
                        </span>
                      )}
                      {draft.timeZone && <span>{draft.timeZone}</span>}
                      <span>{draft.currency}</span>
                    </p>
                    <p className='mt-2 whitespace-pre-wrap text-sm leading-6 text-foreground/80'>
                      {draft.description}
                    </p>
                  </div>

                  {(draft.prayerNotes || draft.halalNotes) && (
                    <div className='space-y-2 rounded-xl border border-primary/20 bg-primary/5 p-3 text-sm leading-6 text-foreground/80'>
                      {draft.prayerNotes && (
                        <p>
                          <span className='font-semibold text-foreground'>
                            Prayer plan:
                          </span>{" "}
                          {draft.prayerNotes}
                        </p>
                      )}
                      {draft.halalNotes && (
                        <p>
                          <span className='font-semibold text-foreground'>
                            Halal food:
                          </span>{" "}
                          {draft.halalNotes}
                        </p>
                      )}
                    </div>
                  )}

                  {validation &&
                    (validation.errors.length > 0 ||
                      validation.warnings.length > 0) && (
                      <div
                        role='status'
                        className={`rounded-xl border p-3 text-sm ${
                          validation.errors.length > 0
                            ? "border-red-200 bg-red-50 text-red-900"
                            : "border-amber-200 bg-amber-50 text-amber-900"
                        }`}
                      >
                        <p className='flex flex-wrap items-center gap-2 font-semibold'>
                          <AlertTriangle className='h-4 w-4 shrink-0' />
                          {validation.errors.length > 0
                            ? `${validation.errors.length} issue${
                                validation.errors.length === 1 ? "" : "s"
                              } to fix`
                            : `${validation.warnings.length} check${
                                validation.warnings.length === 1 ? "" : "s"
                              } to review`}
                          <span className='ml-auto text-xs font-normal opacity-80'>
                            {validation.stats.verified}/
                            {validation.stats.activities} places verified
                          </span>
                        </p>
                        <ul className='mt-2 space-y-1'>
                          {[
                            ...validation.errors,
                            ...validation.warnings,
                          ]
                            .slice(0, 6)
                            .map((issue, index) => (
                              <li
                                key={`${issue.code}-${index}`}
                                className='text-xs leading-5'
                              >
                                <span className='font-semibold'>
                                  {issue.code
                                    .replaceAll("_", " ")
                                    .toLowerCase()}
                                  :
                                </span>{" "}
                                {issue.message}
                              </li>
                            ))}
                        </ul>
                        {validation.errors.length +
                          validation.warnings.length >
                          6 && (
                          <p className='mt-1 text-xs opacity-80'>
                            +
                            {validation.errors.length +
                              validation.warnings.length -
                              6}{" "}
                            more
                          </p>
                        )}
                      </div>
                    )}

                  {draft.dateSuggestions.length > 0 && (
                    <div className='rounded-xl border border-border bg-background/60 p-3'>
                      <p className='text-xs font-semibold uppercase tracking-wide text-muted-foreground'>
                        Date ideas
                      </p>
                      <ul className='mt-2 space-y-1.5 text-sm text-foreground/80'>
                        {draft.dateSuggestions.map((suggestion) => (
                          <li key={`${suggestion.startDate}-${suggestion.endDate}`}>
                            <span className='font-medium'>
                              {suggestion.startDate} – {suggestion.endDate}
                            </span>{" "}
                            · {suggestion.reason}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {draft.budget && !budgetPlan && (
                    <div className='rounded-xl border border-border bg-background/60 p-3'>
                      <div className='flex items-center justify-between gap-3'>
                        <p className='text-xs font-semibold uppercase tracking-wide text-muted-foreground'>
                          Estimated budget
                        </p>
                        <p className='font-semibold text-foreground'>
                          {money(draft.budget.totalAmount, draft.currency)}
                        </p>
                      </div>
                      {draft.budget.categoryBudgets && (
                        <div className='mt-2 flex flex-wrap gap-1.5'>
                          {Object.entries(draft.budget.categoryBudgets).map(
                            ([category, amount]) => (
                              <span
                                key={category}
                                className='rounded-full bg-secondary px-2 py-0.5 text-xs text-foreground/80'
                              >
                                {expenseCategoryLabel(
                                  category as ExpenseCategory,
                                )}{" "}
                                · {money(amount, draft.currency)}
                              </span>
                            ),
                          )}
                        </div>
                      )}
                      {draft.expenses && draft.expenses.length > 0 && (
                        <details className='mt-3 text-sm'>
                          <summary className='cursor-pointer text-xs font-medium text-primary'>
                            {draft.expenses.length} suggested expenses
                          </summary>
                          <ul className='mt-2 space-y-1.5'>
                            {draft.expenses
                              .slice(0, 12)
                              .map((expense, index) => (
                                <li
                                  key={`${expense.title}-${index}`}
                                  className='flex items-start justify-between gap-3'
                                >
                                  <span className='min-w-0'>
                                    <span className='block truncate font-medium text-foreground'>
                                      {expense.title}
                                    </span>
                                    <span className='text-xs text-muted-foreground'>
                                      {expenseCategoryLabel(expense.category)} ·{" "}
                                      {expense.date}
                                    </span>
                                  </span>
                                  <span className='shrink-0 font-mono text-xs text-foreground/80'>
                                    {money(expense.amount, draft.currency)}
                                  </span>
                                </li>
                              ))}
                          </ul>
                          {draft.expenses.length > 12 && (
                            <p className='mt-1 text-xs text-muted-foreground'>
                              +{draft.expenses.length - 12} more
                            </p>
                          )}
                        </details>
                      )}
                    </div>
                  )}

                  {!draft.budget && (
                    <div className='rounded-xl border border-dashed border-border bg-background/40 p-3'>
                      <p className='text-xs font-semibold uppercase tracking-wide text-muted-foreground'>
                        Budget &amp; expenses
                      </p>
                      <p className='mt-1 text-sm text-foreground/80'>
                        Not estimated yet. Add a cap and the AI will split it
                        across the days.
                      </p>
                      <div className='mt-2 grid gap-2 sm:grid-cols-[minmax(0,1fr)_9rem]'>
                        <input
                          type='number'
                          min='1'
                          value={budgetTotal}
                          onChange={(event) =>
                            setBudgetTotal(event.target.value)
                          }
                          className='field'
                          placeholder={`Total budget in ${draft.currency} (optional)`}
                          aria-label='Budget total'
                        />
                        <select
                          value={budgetPeriod}
                          onChange={(event) =>
                            setBudgetPeriod(
                              event.target.value as "trip" | "day",
                            )
                          }
                          className='field'
                          aria-label='Budget period'
                        >
                          <option value='trip'>Whole trip</option>
                          <option value='day'>Per day</option>
                        </select>
                      </div>
                      <button
                        type='button'
                        onClick={() => void estimateBudget()}
                        disabled={estimatingBudget}
                        className='mt-2 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/5 px-3 py-1.5 text-xs font-semibold text-primary transition hover:bg-primary/10 disabled:opacity-60'
                      >
                        {estimatingBudget ? (
                          <Loader2 className='h-3.5 w-3.5 animate-spin' />
                        ) : (
                          <Sparkles className='h-3.5 w-3.5' />
                        )}
                        {estimatingBudget ? "Estimating…" : "Estimate budget"}
                      </button>
                    </div>
                  )}

                  {budgetPlan && (
                    <BudgetPlanDetails
                      plan={budgetPlan}
                      currency={draft.currency}
                    />
                  )}

                  <div className='space-y-3'>
                    {draft.days.map((day) => (
                      <article
                        key={day.date}
                        className='rounded-xl border border-border bg-background/60 p-3'
                      >
                        <h4 className='text-sm font-semibold text-foreground'>
                          {new Date(`${day.date}T00:00:00Z`).toLocaleDateString(
                            "en-GB",
                            {
                              weekday: "short",
                              day: "numeric",
                              month: "short",
                              timeZone: "UTC",
                            },
                          )}
                        </h4>
                        <ul className='mt-2 space-y-2'>
                          {day.activities.map((activity, index) => (
                            <li
                              key={`${day.date}-${index}-${activity.title}`}
                              className='flex gap-2 text-sm'
                            >
                              <span className='w-24 shrink-0 font-mono text-xs text-muted-foreground'>
                                {activity.startTime}–{activity.endTime}
                              </span>
                              <span className='min-w-0'>
                                <span className='font-medium text-foreground'>
                                  {activity.title}
                                </span>
                                {activity.address && (
                                  <span className='block text-xs text-muted-foreground'>
                                    {activity.address}
                                  </span>
                                )}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </article>
                    ))}
                  </div>
                </section>

                <div className='mt-5 flex flex-wrap gap-2 border-t border-border pt-4'>
                  <button
                    type='button'
                    onClick={() => setStep("brief")}
                    className='inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2.5 text-sm font-semibold text-foreground/80 transition hover:bg-secondary'
                  >
                    <ArrowLeft className='h-4 w-4' />
                    Trip brief
                  </button>
                  <button
                    type='button'
                    onClick={() => {
                      const next = variant + 1;
                      setVariant(next);
                      void generate(next);
                    }}
                    disabled={generating}
                    className='inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2.5 text-sm font-semibold text-foreground/80 transition hover:bg-secondary disabled:opacity-60'
                  >
                    {generating ? (
                      <Loader2 className='h-4 w-4 animate-spin' />
                    ) : (
                      <Wand2 className='h-4 w-4' />
                    )}
                    {generating ? "Planning…" : "Regenerate"}
                  </button>
                  <button
                    type='button'
                    onClick={() => void apply()}
                    disabled={
                      applying ||
                      (validation != null && validation.errors.length > 0)
                    }
                    className='inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-60'
                  >
                    {applying ? (
                      <Loader2 className='h-4 w-4 animate-spin' />
                    ) : (
                      <Check className='h-4 w-4' />
                    )}
                    {applying
                      ? "Creating…"
                      : validation && validation.errors.length > 0
                        ? "Fix issues to continue"
                        : "Create this trip"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}

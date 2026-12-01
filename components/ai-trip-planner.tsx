"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  Loader2,
  MapPin,
  Sparkles,
  Users,
  Wand2,
  X,
} from "lucide-react";
import { api } from "@/lib/api";
import { trackEvent } from "@/lib/analytics";
import { expenseCategoryLabel } from "@/lib/expense-categories";
import type {
  AiClarifyQuestion,
  AiStatus,
  AiTripClarify,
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

function detectedChips(clarify: AiTripClarify) {
  const detected = clarify.detected;
  const chips: { icon: typeof MapPin; label: string }[] = [];
  if (detected.destination) {
    chips.push({ icon: MapPin, label: detected.destination });
  }
  if (detected.startDate && detected.endDate) {
    chips.push({
      icon: CalendarDays,
      label: `${detected.startDate} – ${detected.endDate}`,
    });
  }
  if (detected.travelers) {
    chips.push({ icon: Users, label: `${detected.travelers} travellers` });
  }
  if (detected.prayerStyle) {
    chips.push({
      icon: Sparkles,
      label:
        detected.prayerStyle === "on_time"
          ? "Pray on time"
          : detected.prayerStyle === "jamak"
            ? "Jamak/qasar"
            : "Prayer mix",
    });
  }
  if (detected.halalFood) {
    chips.push({
      icon: Sparkles,
      label:
        detected.halalFood === "strict"
          ? "Strict halal"
          : detected.halalFood === "none"
            ? "No food restriction"
            : "Halal preferred",
    });
  }
  return chips;
}

export default function AiTripPlanner() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<AiStatus | null>(null);
  const [step, setStep] = useState<"prompt" | "clarify" | "draft">("prompt");
  const [prompt, setPrompt] = useState("");
  const [context, setContext] = useState("");
  const [showContext, setShowContext] = useState(false);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [clarify, setClarify] = useState<AiTripClarify | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [draft, setDraft] = useState<AiTripDraft | null>(null);
  const [clarifying, setClarifying] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || status) return;
    api
      .getAiStatus()
      .then(setStatus)
      .catch(() => setStatus({ configured: false, model: "" }));
  }, [open, status]);

  function reset() {
    setStep("prompt");
    setClarify(null);
    setAnswers({});
    setDraft(null);
    setError(null);
  }

  function answerList() {
    return Object.entries(answers)
      .filter(([, value]) => value.trim())
      .map(([id, answer]) => ({ id, answer }));
  }

  function toggleMulti(id: string, option: string) {
    setAnswers((previous) => {
      const current = previous[id] ? previous[id].split(" | ") : [];
      const next = current.includes(option)
        ? current.filter((value) => value !== option)
        : [...current, option];
      return { ...previous, [id]: next.join(" | ") };
    });
  }

  function prefillAnswers(result: AiTripClarify) {
    const next: Record<string, string> = {};
    const detected = result.detected;
    for (const question of result.questions) {
      const id = question.id.toLowerCase();
      let value = "";
      if (/prayer|solat/.test(id) && detected.prayerStyle) {
        value =
          detected.prayerStyle === "on_time"
            ? "Pray on time"
            : detected.prayerStyle === "jamak"
              ? "Jamak/qasar when travelling"
              : "Mix as needed";
      } else if (/halal/.test(id) && detected.halalFood) {
        value =
          detected.halalFood === "strict"
            ? "Strict halal"
            : detected.halalFood === "none"
              ? "No restriction"
              : "Halal preferred";
      } else if (/purpose/.test(id) && detected.tripPurpose) {
        value = detected.tripPurpose;
      } else if (/traveler/.test(id) && detected.travelers) {
        value = String(detected.travelers);
      } else if (/pace/.test(id) && detected.pace) {
        value =
          detected.pace.charAt(0).toUpperCase() + detected.pace.slice(1);
      } else if (/budget/.test(id) && detected.budgetStyle) {
        value =
          detected.budgetStyle.charAt(0).toUpperCase() +
          detected.budgetStyle.slice(1);
      }
      if (value && (question.type === "text" || question.options.includes(value))) {
        next[question.id] = value;
      }
    }
    setAnswers(next);
  }

  async function clarifyTrip() {
    if (prompt.trim().length < 10) {
      setError("Describe the trip in a little more detail.");
      return;
    }
    if (Boolean(startDate) !== Boolean(endDate)) {
      setError("Choose both dates, or leave both empty.");
      return;
    }
    setClarifying(true);
    setError(null);
    try {
      const result = await api.clarifyAiTrip({
        prompt: prompt.trim(),
        context: context.trim() || undefined,
        startDate: startDate || null,
        endDate: endDate || null,
      });
      setClarify(result.clarify);
      if (!startDate && result.clarify.detected.startDate) {
        setStartDate(result.clarify.detected.startDate);
      }
      if (!endDate && result.clarify.detected.endDate) {
        setEndDate(result.clarify.detected.endDate);
      }
      prefillAnswers(result.clarify);
      setStep("clarify");
      trackEvent("ai_trip_clarified");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not read that request");
    } finally {
      setClarifying(false);
    }
  }

  async function generate() {
    if (prompt.trim().length < 10) {
      setError("Describe the trip in a little more detail.");
      return;
    }
    setGenerating(true);
    setError(null);
    setDraft(null);
    try {
      const result = await api.generateAiTripDraft({
        prompt: prompt.trim(),
        context: context.trim() || undefined,
        destination: clarify?.detected.destination ?? undefined,
        answers: answerList(),
        startDate: startDate || null,
        endDate: endDate || null,
      });
      setDraft(result.draft);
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

  async function apply() {
    if (!draft) return;
    setApplying(true);
    setError(null);
    try {
      const trip = await api.applyAiTripDraft(
        draft,
        prompt.trim(),
        context.trim() || undefined,
        answerList(),
      );
      setOpen(false);
      router.push(`/trips/${trip.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not create the trip");
    } finally {
      setApplying(false);
    }
  }

  function renderQuestion(question: AiClarifyQuestion) {
    const value = answers[question.id] ?? "";
    return (
      <div
        key={question.id}
        className='rounded-xl border border-border bg-background/60 p-3'
      >
        <p className='text-sm font-medium text-foreground'>
          {question.question}
          {question.required && (
            <span className='ml-1 text-primary' aria-hidden='true'>
              *
            </span>
          )}
        </p>
        {question.why && (
          <p className='mt-0.5 text-xs leading-5 text-muted-foreground'>
            {question.why}
          </p>
        )}
        {question.type === "single" && question.options.length > 0 && (
          <select
            value={value}
            onChange={(event) =>
              setAnswers((previous) => ({
                ...previous,
                [question.id]: event.target.value,
              }))
            }
            className='field mt-2'
            aria-label={question.question}
          >
            <option value=''>Choose an option…</option>
            {question.options.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        )}
        {question.type === "multi" && question.options.length > 0 && (
          <div className='mt-2 flex flex-wrap gap-2'>
            {question.options.map((option) => {
              const selected = value.split(" | ").includes(option);
              return (
                <button
                  key={option}
                  type='button'
                  onClick={() => toggleMulti(question.id, option)}
                  aria-pressed={selected}
                  className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                    selected
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border bg-card text-foreground/80 hover:bg-secondary"
                  }`}
                >
                  {option}
                </button>
              );
            })}
          </div>
        )}
        {question.type === "text" && (
          <textarea
            value={value}
            onChange={(event) =>
              setAnswers((previous) => ({
                ...previous,
                [question.id]: event.target.value,
              }))
            }
            rows={2}
            maxLength={600}
            className='field mt-2 min-h-16 resize-y'
            placeholder='Type anything helpful…'
            aria-label={question.question}
          />
        )}
      </div>
    );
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
                  {step === "prompt"
                    ? "Plan a trip with AI"
                    : step === "clarify"
                      ? "A few details first"
                      : "Your draft itinerary"}
                </h2>
                <p className='mt-1 text-sm leading-6 text-muted-foreground'>
                  {step === "prompt"
                    ? "Describe the vibe, pace, food and places you want. We will ask about prayer and halal food before planning."
                    : step === "clarify"
                      ? "Answer what you can, or generate now and edit later. Nothing is saved until you approve the draft."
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

            {step === "prompt" && (
              <>
                <div className='mt-4 space-y-3'>
                  <label className='block space-y-1 text-sm'>
                    <span className='font-medium text-foreground'>
                      What kind of trip?
                    </span>
                    <textarea
                      value={prompt}
                      onChange={(event) => setPrompt(event.target.value)}
                      rows={4}
                      maxLength={4000}
                      className='field min-h-28 resize-y'
                      placeholder='e.g. 5 days in Istanbul in April for two people. Halal food, history, mosques, a hammam, and not too rushed.'
                    />
                  </label>
                  <div className='grid gap-3 sm:grid-cols-2'>
                    <label className='block space-y-1 text-sm'>
                      <span className='font-medium text-foreground'>
                        Start date{" "}
                        <span className='text-muted-foreground'>(optional)</span>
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
                        End date{" "}
                        <span className='text-muted-foreground'>(optional)</span>
                      </span>
                      <input
                        type='date'
                        value={endDate}
                        onChange={(event) => setEndDate(event.target.value)}
                        className='field'
                      />
                    </label>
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
                        rows={5}
                        maxLength={6000}
                        className='field min-h-28 resize-y'
                        placeholder='Paste an itinerary from ChatGPT, Gemini or anywhere else. We will keep its structure and add prayer stops and halal food where they are missing.'
                      />
                    </label>
                  )}
                </div>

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
                    onClick={() => void clarifyTrip()}
                    disabled={clarifying || status?.configured === false}
                    className='inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-60'
                  >
                    {clarifying ? (
                      <Loader2 className='h-4 w-4 animate-spin' />
                    ) : (
                      <Sparkles className='h-4 w-4' />
                    )}
                    {clarifying ? "Reading…" : "Continue"}
                  </button>
                  <button
                    type='button'
                    onClick={() => void generate()}
                    disabled={generating || status?.configured === false}
                    className='inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2.5 text-sm font-semibold text-foreground/80 transition hover:bg-secondary disabled:opacity-60'
                  >
                    {generating ? (
                      <Loader2 className='h-4 w-4 animate-spin' />
                    ) : (
                      <Wand2 className='h-4 w-4' />
                    )}
                    {generating ? "Planning…" : "Skip and generate"}
                  </button>
                </div>
                <p className='mt-2 text-xs text-muted-foreground'>
                  We will ask about prayer style, halal food, pace and anything
                  missing before building the plan.
                </p>
              </>
            )}

            {step === "clarify" && clarify && (
              <>
                <div className='mt-4 space-y-3'>
                  <p className='rounded-xl border border-border bg-background/60 p-3 text-sm leading-6 text-foreground/80'>
                    {clarify.summary}
                  </p>
                  {(detectedChips(clarify).length > 0 ||
                    clarify.detected.hasExistingPlan) && (
                    <div className='flex flex-wrap gap-1.5'>
                      {detectedChips(clarify).map((chip) => {
                        const Icon = chip.icon;
                        return (
                          <span
                            key={chip.label}
                            className='inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-xs text-foreground/80'
                          >
                            <Icon className='h-3 w-3' />
                            {chip.label}
                          </span>
                        );
                      })}
                      {clarify.detected.hasExistingPlan && (
                        <span className='inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs text-primary'>
                          Using your pasted plan
                        </span>
                      )}
                    </div>
                  )}
                  {clarify.questions.map(renderQuestion)}
                  {clarify.questions.length === 0 && (
                    <p className='rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800'>
                      We have enough context to plan. Add anything else below if
                      you like.
                    </p>
                  )}
                </div>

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
                    onClick={() => setStep("prompt")}
                    className='inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2.5 text-sm font-semibold text-foreground/80 transition hover:bg-secondary'
                  >
                    <ArrowLeft className='h-4 w-4' />
                    Back
                  </button>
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

                  {draft.budget && (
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
                    onClick={() => setStep("clarify")}
                    className='inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2.5 text-sm font-semibold text-foreground/80 transition hover:bg-secondary'
                  >
                    <ArrowLeft className='h-4 w-4' />
                    Questions
                  </button>
                  <button
                    type='button'
                    onClick={() => void generate()}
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
                    disabled={applying}
                    className='inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-60'
                  >
                    {applying ? (
                      <Loader2 className='h-4 w-4 animate-spin' />
                    ) : (
                      <Check className='h-4 w-4' />
                    )}
                    {applying ? "Creating…" : "Create this trip"}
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

"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api } from "@/lib/api";
import { trackEvent } from "@/lib/analytics";
import {
  enqueueMutation,
  isNetworkError,
  newOfflineId,
  OFFLINE_ID_PREFIX,
} from "@/lib/offline-mutations";
import { saveExpenses } from "@/lib/offline-pack";
import { compressImage } from "@/lib/image-compress";
import { computeSettlement } from "@/lib/expense-settlement";
import { formatDateOnly } from "@/lib/trip-dates";
import type {
  AiBillScanResult,
  ApiExpense,
  ExchangeRate,
  ExpenseCategory,
} from "@/types/api";
import {
  buildPlannerDayOptions,
  formatActivityExpenseOption,
  getActivityExpenseDate,
  groupActivitiesByDay,
  type ExpenseLinkableActivity,
} from "@/lib/expense-activity";
import {
  CURRENCY_OPTIONS,
  EXPENSE_CATEGORY_OPTIONS,
  currencyLabel,
  expenseCategoryLabel,
  formatMoney,
  groupExpensesByCategory,
} from "@/lib/expense-categories";
import { Button } from "./ui/button";
import TripBudgetCard from "./trip-budget-card";
import {
  BedDouble,
  Bus,
  Camera,
  Coins,
  Loader2,
  MapPin,
  Receipt,
  ShoppingBag,
  Ticket,
  Trash2,
  Users,
  Utensils,
  X,
} from "lucide-react";

interface TripExpensesPanelProps {
  tripId: string;
  isDraft?: boolean;
  startDate: string;
  endDate: string;
  travelers?: string[];
  onTravelersChange?: (travelers: string[]) => void;
  preferredCurrency?: string | null;
  autoConvertCurrency?: boolean;
  tripCurrency?: string | null;
  activities?: ExpenseLinkableActivity[];
}

const CATEGORY_ICONS: Record<ExpenseCategory, typeof Bus> = {
  TRANSPORT: Bus,
  ACCOMMODATION: BedDouble,
  FOOD: Utensils,
  ACTIVITIES: Ticket,
  SHOPPING: ShoppingBag,
  OTHER: Receipt,
};

function formatExpenseDate(value: string) {
  return formatDateOnly(
    value,
    {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
    },
    "en-GB",
  );
}

export default function TripExpensesPanel({
  tripId,
  isDraft = false,
  startDate,
  endDate,
  travelers = [],
  onTravelersChange,
  preferredCurrency,
  autoConvertCurrency = false,
  tripCurrency,
  activities = [],
}: TripExpensesPanelProps) {
  const defaultDate = startDate.slice(0, 10);
  const [profileCurrency, setProfileCurrency] = useState(() => ({
    preferred: preferredCurrency ?? null,
    auto: autoConvertCurrency ?? false,
  }));
  const autoPreferred =
    profileCurrency.auto && profileCurrency.preferred
      ? profileCurrency.preferred
      : null;
  const [expenses, setExpenses] = useState<ApiExpense[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [offlineNotice, setOfflineNotice] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState(tripCurrency ?? "MYR");
  const [currencyTouched, setCurrencyTouched] = useState(false);
  const [category, setCategory] = useState<ExpenseCategory>("TRANSPORT");
  const [expenseDate, setExpenseDate] = useState(defaultDate);
  const [notes, setNotes] = useState("");
  const [activityId, setActivityId] = useState("");
  const billInputRef = useRef<HTMLInputElement>(null);
  const [scanning, setScanning] = useState(false);
  const [scanNotice, setScanNotice] = useState<string | null>(null);
  const [showBillText, setShowBillText] = useState(false);
  const [billText, setBillText] = useState("");
  const [parsingBill, setParsingBill] = useState(false);
  const [paidBy, setPaidBy] = useState("");
  const [splitBetween, setSplitBetween] = useState<string[]>([]);
  const [splitTouched, setSplitTouched] = useState(false);
  const [travelerName, setTravelerName] = useState("");
  const [travelerSaving, setTravelerSaving] = useState(false);
  const [travelerError, setTravelerError] = useState<string | null>(null);
  const [dateTouched, setDateTouched] = useState(false);
  const [budgetCurrency, setBudgetCurrency] = useState("MYR");
  const [displayCurrency, setDisplayCurrency] = useState(
    autoPreferred ?? "MYR",
  );
  const [displayCurrencyTouched, setDisplayCurrencyTouched] = useState(false);
  const [rates, setRates] = useState<Record<string, ExchangeRate>>({});
  const [ratesLoading, setRatesLoading] = useState(false);
  const [rateWarning, setRateWarning] = useState<string | null>(null);
  const [attemptedRateKeys, setAttemptedRateKeys] = useState<Set<string>>(
    () => new Set(),
  );

  useEffect(() => {
    if (!currencyTouched && tripCurrency) {
      setCurrency(tripCurrency);
    }
  }, [tripCurrency, currencyTouched]);

  useEffect(() => {
    let cancelled = false;
    api
      .getMe()
      .then((me) => {
        if (cancelled) return;
        setProfileCurrency({
          preferred: me.preferredCurrency ?? null,
          auto: me.autoConvertCurrency ?? false,
        });
      })
      .catch(() => {
        // Keep the server-provided preference if the refresh fails.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!displayCurrencyTouched && autoPreferred) {
      setDisplayCurrency(autoPreferred);
    }
  }, [autoPreferred, displayCurrencyTouched]);

  useEffect(() => {
    let cancelled = false;
    api
      .getTripBudget(tripId)
      .then((saved) => {
        if (cancelled || !saved) return;
        setBudgetCurrency(saved.currency);
        if (!currencyTouched) {
          setCurrency(tripCurrency ?? saved.currency);
        }
        if (!displayCurrencyTouched) {
          setDisplayCurrency(autoPreferred ?? saved.currency);
        }
      })
      .catch(() => {
        // A budget is optional; keep the default display currency.
      });
    return () => {
      cancelled = true;
    };
  }, [
    tripId,
    displayCurrencyTouched,
    autoPreferred,
    tripCurrency,
    currencyTouched,
  ]);

  const plannerDays = useMemo(
    () => buildPlannerDayOptions(startDate, endDate),
    [startDate, endDate],
  );
  const activityGroups = useMemo(
    () => groupActivitiesByDay(activities, plannerDays),
    [activities, plannerDays],
  );
  const selectedLinkedActivity = useMemo(
    () => activities.find((activity) => activity.id === activityId) ?? null,
    [activities, activityId],
  );

  const loadExpenses = useCallback(() => {
    setLoading(true);
    api
      .getExpenses(tripId)
      .then(setExpenses)
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Failed to load expenses"),
      )
      .finally(() => setLoading(false));
  }, [tripId]);

  useEffect(() => {
    loadExpenses();
  }, [loadExpenses]);

  useEffect(() => {
    const onSynced = () => loadExpenses();
    window.addEventListener("musafir:offline-synced", onSynced);
    return () => window.removeEventListener("musafir:offline-synced", onSynced);
  }, [loadExpenses]);

  useEffect(() => {
    if (loading) return;
    // Ignore expenses left over from a previous trip while the new list loads.
    if (expenses.some((expense) => expense.tripId !== tripId)) return;
    saveExpenses(tripId, expenses);
  }, [tripId, expenses, loading]);

  const targets = useMemo(
    () => Array.from(new Set([displayCurrency, budgetCurrency])),
    [displayCurrency, budgetCurrency],
  );

  const missingRatePairs = useMemo(() => {
    const pairs = new Map<string, { from: string; to: string; date: string }>();
    for (const target of targets) {
      for (const expense of expenses) {
        const date = expense.expenseDate.slice(0, 10);
        if (expense.currency === target) continue;
        const key = `${expense.currency}:${target}:${date}`;
        if (
          !rates[key] &&
          !attemptedRateKeys.has(key) &&
          !pairs.has(key)
        ) {
          pairs.set(key, { from: expense.currency, to: target, date });
        }
      }
    }
    return Array.from(pairs.entries());
  }, [expenses, targets, rates, attemptedRateKeys]);

  useEffect(() => {
    if (missingRatePairs.length === 0) {
      setRatesLoading(false);
      return;
    }

    let cancelled = false;
    setRatesLoading(true);

    Promise.allSettled(
      missingRatePairs.map(async ([key, pair]) => {
        const rate = await api.getExchangeRate(
          pair.from,
          pair.to,
          pair.date,
        );
        return [key, rate] as const;
      }),
    )
      .then((results) => {
        if (cancelled) return;
        const additions: Record<string, ExchangeRate> = {};
        let failed = 0;
        for (const result of results) {
          if (result.status === "fulfilled") {
            additions[result.value[0]] = result.value[1];
          } else {
            failed += 1;
          }
        }
        setRates((prev) => ({ ...prev, ...additions }));
        setAttemptedRateKeys((prev) => {
          const next = new Set(prev);
          for (const [key] of missingRatePairs) next.add(key);
          return next;
        });
        setRateWarning(
          failed > 0
            ? `${failed} historical exchange rate${failed === 1 ? "" : "s"} could not be loaded. Those expenses stay in their original currency.`
            : null,
        );
      })
      .finally(() => {
        if (!cancelled) setRatesLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [missingRatePairs]);

  const convertExpense = useCallback(
    (expense: ApiExpense, targetCurrency: string): ApiExpense => {
      if (expense.currency === targetCurrency) {
        return {
          ...expense,
          originalAmount: expense.amount,
          originalCurrency: expense.currency,
          conversionMissing: false,
        };
      }

      const date = expense.expenseDate.slice(0, 10);
      const rate = rates[`${expense.currency}:${targetCurrency}:${date}`];
      if (!rate) {
        return {
          ...expense,
          originalAmount: expense.amount,
          originalCurrency: expense.currency,
          conversionMissing: true,
        };
      }

      return {
        ...expense,
        originalAmount: expense.amount,
        originalCurrency: expense.currency,
        amount: Math.round(expense.amount * rate.rate * 100) / 100,
        currency: targetCurrency,
        exchangeRate: rate.rate,
        rateDate: rate.rateDate,
        conversionMissing: false,
      };
    },
    [rates],
  );

  const displayExpenses = useMemo(
    () => expenses.map((expense) => convertExpense(expense, displayCurrency)),
    [expenses, displayCurrency, convertExpense],
  );
  const budgetExpenses = useMemo(
    () => expenses.map((expense) => convertExpense(expense, budgetCurrency)),
    [expenses, budgetCurrency, convertExpense],
  );

  const convertedExpenses = useMemo(
    () =>
      displayExpenses.filter(
        (expense) =>
          !expense.conversionMissing && expense.currency === displayCurrency,
      ),
    [displayExpenses, displayCurrency],
  );
  const convertedTotal = convertedExpenses.reduce(
    (total, expense) => total + expense.amount,
    0,
  );
  const missingConversionCount =
    displayExpenses.length - convertedExpenses.length;
  const totalsByCategory = useMemo(
    () => groupExpensesByCategory(convertedExpenses),
    [convertedExpenses],
  );
  const originalTotals = useMemo(
    () =>
      expenses.reduce<Record<string, number>>((totals, expense) => {
        totals[expense.currency] = (totals[expense.currency] ?? 0) + expense.amount;
        return totals;
      }, {}),
    [expenses],
  );

  const settlement = useMemo(
    () => computeSettlement(convertedExpenses),
    [convertedExpenses],
  );

  useEffect(() => {
    setSplitBetween((previous) => {
      const next = previous.filter((name) => travelers.includes(name));
      return next.length === previous.length ? previous : next;
    });
  }, [travelers]);

  async function persistTravelers(next: string[]) {
    setTravelerSaving(true);
    setTravelerError(null);
    try {
      const saved = await api.updateTripTravelers(tripId, next);
      onTravelersChange?.(saved.travelers);
      return true;
    } catch (err) {
      setTravelerError(
        err instanceof Error ? err.message : "Failed to update travelers",
      );
      return false;
    } finally {
      setTravelerSaving(false);
    }
  }

  async function handleAddTraveler(event: React.FormEvent) {
    event.preventDefault();
    const name = travelerName.trim();
    if (!name) return;
    if (travelers.some((traveler) => traveler.toLowerCase() === name.toLowerCase())) {
      setTravelerError("That traveler is already on the list.");
      return;
    }
    const saved = await persistTravelers([...travelers, name]);
    if (saved) setTravelerName("");
  }

  async function handleRemoveTraveler(name: string) {
    await persistTravelers(travelers.filter((traveler) => traveler !== name));
  }

  function handleActivityLinkChange(nextActivityId: string) {
    setActivityId(nextActivityId);
    if (!nextActivityId) {
      setDateTouched(false);
      return;
    }

    const activity = activities.find((item) => item.id === nextActivityId);
    if (!activity) return;

    setExpenseDate(getActivityExpenseDate(activity));
    setDateTouched(false);
  }

  function resetExpenseForm() {
    setTitle("");
    setAmount("");
    setNotes("");
    setActivityId("");
    setPaidBy("");
    setSplitBetween([]);
    setSplitTouched(false);
    setDateTouched(false);
  }

  function applyScannedExpense(expense: AiBillScanResult) {
    setTitle(expense.title);
    setAmount(String(expense.amount));
    setCurrency(expense.currency);
    setCurrencyTouched(true);
    setCategory(expense.category);
    setExpenseDate(expense.date);
    setDateTouched(true);
    setNotes(expense.notes);
    setScanNotice(
      `Scanned ${expense.title}. Check the details and save the expense.`,
    );
    trackEvent("expense_bill_scanned");
  }

  async function handleBillScan(file: File) {
    setScanning(true);
    setError(null);
    setScanNotice(null);
    try {
      const image = await compressImage(file);
      const { expense } = await api.scanAiBill(tripId, image);
      applyScannedExpense(expense);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not read that bill",
      );
    } finally {
      setScanning(false);
      if (billInputRef.current) billInputRef.current.value = "";
    }
  }

  async function handleBillText() {
    if (billText.trim().length < 5) {
      setError("Paste the bill text first.");
      return;
    }
    setParsingBill(true);
    setError(null);
    setScanNotice(null);
    try {
      const { expense } = await api.parseAiBillText(tripId, billText.trim());
      applyScannedExpense(expense);
      setShowBillText(false);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not read that bill",
      );
    } finally {
      setParsingBill(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsedAmount = Number(amount);
    if (!title.trim() || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError("Enter a title and a valid amount.");
      return;
    }

    const chosenSplit = splitTouched ? splitBetween : travelers;
    if (paidBy && chosenSplit.length === 0) {
      setError("Select at least one traveler to split this expense with.");
      return;
    }

    setSubmitting(true);
    setError(null);

    const clientId = newOfflineId();
    const expenseDateIso = new Date(`${expenseDate}T12:00:00`).toISOString();
    const linkedActivityId =
      activityId && !activityId.startsWith(OFFLINE_ID_PREFIX)
        ? activityId
        : undefined;

    try {
      const created = await api.createExpense(tripId, {
        title: title.trim(),
        amount: parsedAmount,
        currency,
        category,
        expenseDate: expenseDateIso,
        notes: notes.trim() || undefined,
        activityId: linkedActivityId,
        paidBy: paidBy || undefined,
        splitBetween: chosenSplit,
        clientId,
      });
      setExpenses((prev) => [created, ...prev]);
      trackEvent("expense_created", { category, currency });
      resetExpenseForm();
      setOfflineNotice(null);
    } catch (err) {
      if (isNetworkError(err)) {
        const pending: ApiExpense = {
          id: clientId,
          tripId,
          title: title.trim(),
          amount: parsedAmount,
          currency,
          category,
          expenseDate: expenseDateIso,
          notes: notes.trim() || null,
          activityId: linkedActivityId ?? null,
          paidBy: paidBy || null,
          splitBetween: chosenSplit,
          clientId,
          createAt: new Date().toISOString(),
          updateAt: null,
        };
        setExpenses((prev) => [pending, ...prev]);
        enqueueMutation({
          kind: "expense.create",
          tripId,
          payload: {
            clientId,
            title: pending.title,
            amount: pending.amount,
            currency,
            category,
            expenseDate: expenseDateIso,
            notes: notes.trim() || undefined,
            activityId: linkedActivityId,
            paidBy: paidBy || null,
            splitBetween: chosenSplit,
          },
        });
        resetExpenseForm();
        setOfflineNotice(
          "Saved on this device. It will sync when you reconnect.",
        );
        return;
      }
      setError(err instanceof Error ? err.message : "Failed to add expense");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(expense: ApiExpense) {
    const confirmed = window.confirm(`Delete "${expense.title}"?`);
    if (!confirmed) return;

    try {
      await api.deleteExpense(tripId, expense.id);
      setExpenses((prev) => prev.filter((item) => item.id !== expense.id));
    } catch (err) {
      if (isNetworkError(err)) {
        setExpenses((prev) => prev.filter((item) => item.id !== expense.id));
        enqueueMutation({
          kind: "expense.delete",
          tripId,
          expenseId: expense.id,
        });
        setOfflineNotice(
          "Removed on this device. It will sync when you reconnect.",
        );
        return;
      }
      setError(err instanceof Error ? err.message : "Failed to delete expense");
    }
  }

  const linkedActivityTitle = (id: string | null) => {
    const activity = activities.find((item) => item.id === id);
    if (!activity) return null;
    return formatActivityExpenseOption(activity, plannerDays);
  };

  const selectedCategory = EXPENSE_CATEGORY_OPTIONS.find(
    (option) => option.value === category,
  );

  const fieldClass = "field";

  return (
    <div className='min-w-0 max-w-full space-y-5 overflow-x-hidden sm:space-y-6'>
      <div className='flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between'>
        <div>
          <h2 className='text-xl font-semibold text-gray-900'>Travel expenses</h2>
          <p className='mt-1 text-sm text-gray-500'>
            Set a trip budget, split by category if you like, then log what you
            actually spend.
          </p>
          {isDraft && (
            <p className='mt-3 rounded-xl border border-saffron/30 bg-saffron-soft/60 p-3 text-xs leading-5 text-amber-900'>
              Dates are not set. Expenses use the draft days and move with the
              plan when you set the dates.
            </p>
          )}
        </div>
        <label className='flex min-w-0 flex-wrap items-center gap-2 text-sm text-gray-600'>
          <span className='whitespace-nowrap font-medium'>Show in</span>
          <select
            value={displayCurrency}
            onChange={(event) => {
              setDisplayCurrencyTouched(true);
              setDisplayCurrency(event.target.value);
            }}
            className='rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-sm text-gray-900'
          >
            {CURRENCY_OPTIONS.map((code) => (
              <option key={code} value={code}>
                {code} · {currencyLabel(code)}
              </option>
            ))}
          </select>
        </label>
      </div>

      {autoPreferred &&
        displayCurrency === autoPreferred &&
        !displayCurrencyTouched && (
          <p className='text-xs text-gray-500'>
            Using your profile currency ({autoPreferred}). Change “Show in” to
            override for this trip.
          </p>
        )}

      <section className='rounded-xl border border-violet-200 bg-violet-50/60 p-4'>
        <div className='flex flex-wrap items-center justify-between gap-2'>
          <div className='flex items-center gap-2'>
            <Users className='h-4 w-4 text-violet-700' />
            <h3 className='text-sm font-semibold text-gray-900'>Travelers</h3>
          </div>
          <span className='text-xs text-gray-500'>
            {travelers.length} {travelers.length === 1 ? "person" : "people"}
          </span>
        </div>
        <p className='mt-1 text-xs leading-5 text-gray-600'>
          Add everyone sharing costs. Then set who paid and who splits each
          expense to see who owes whom.
        </p>

        {travelers.length > 0 && (
          <div className='mt-3 flex flex-wrap gap-2'>
            {travelers.map((name) => (
              <span
                key={name}
                className='inline-flex max-w-full items-center gap-1 rounded-full border border-violet-200 bg-white px-2.5 py-1 text-xs font-medium text-gray-700'
              >
                <span className='truncate'>{name}</span>
                <button
                  type='button'
                  onClick={() => void handleRemoveTraveler(name)}
                  disabled={travelerSaving}
                  className='rounded-full p-0.5 text-gray-400 hover:bg-gray-100 hover:text-red-600'
                  aria-label={`Remove ${name}`}
                >
                  <X className='h-3 w-3' />
                </button>
              </span>
            ))}
          </div>
        )}

        <form onSubmit={handleAddTraveler} className='mt-3 flex gap-2'>
          <input
            type='text'
            value={travelerName}
            onChange={(event) => setTravelerName(event.target.value)}
            maxLength={60}
            placeholder='Add a traveler by name'
            className='field min-w-0 flex-1'
            disabled={travelerSaving}
          />
          <Button
            type='submit'
            size='sm'
            disabled={travelerSaving || !travelerName.trim()}
          >
            {travelerSaving ? "Saving…" : "Add"}
          </Button>
        </form>
        {travelerError && (
          <p className='mt-2 text-xs text-red-600'>{travelerError}</p>
        )}
      </section>

      <TripBudgetCard
        tripId={tripId}
        defaultCurrency={tripCurrency}
        expenses={budgetExpenses}
        onBudgetChange={(budget) => {
          if (!budget?.currency) return;
          setBudgetCurrency(budget.currency);
          if (!displayCurrencyTouched) {
            setDisplayCurrency(autoPreferred ?? budget.currency);
          }
        }}
      />

      <div className='grid min-w-0 gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]'>
        <div className='rounded-xl border border-blue-200 bg-blue-50/60 p-4'>
          <div className='flex items-center gap-2 text-blue-700'>
            <Coins className='h-4 w-4' />
            <p className='text-xs font-semibold uppercase tracking-wide'>
              Total spent ({displayCurrency})
            </p>
          </div>
          <p className='mt-2 text-2xl font-bold text-gray-900'>
            {formatMoney(convertedTotal, displayCurrency)}
          </p>
          <p className='mt-1 text-xs text-gray-500'>
            {convertedExpenses.length} of {expenses.length} entries converted
          </p>
          <p className='mt-1 text-xs text-gray-500'>
            {ratesLoading
              ? "Loading historical exchange rates…"
              : "Each entry uses the rate published on its expense date."}
          </p>
        </div>

        <div className='rounded-xl border border-gray-200 bg-white p-4'>
          <p className='text-xs font-semibold uppercase tracking-wide text-gray-500'>
            Original currency totals
          </p>
          <div className='mt-2 flex flex-wrap gap-2'>
            {Object.entries(originalTotals).map(([code, total]) => (
              <span
                key={code}
                className='rounded-full border border-gray-200 bg-gray-50 px-2.5 py-1 text-xs font-medium text-gray-700'
              >
                {formatMoney(total, code)}
              </span>
            ))}
            {expenses.length === 0 && (
              <span className='text-sm text-gray-500'>No expenses yet.</span>
            )}
          </div>
        </div>
      </div>

      {settlement.counted > 0 && (
        <section className='rounded-xl border border-gray-200 bg-white p-4'>
          <div className='flex items-center gap-2'>
            <Users className='h-4 w-4 text-violet-700' />
            <h3 className='text-sm font-semibold text-gray-900'>
              Who owes whom
            </h3>
          </div>
          <p className='mt-1 text-xs text-gray-500'>
            Based on {settlement.counted}{" "}
            {settlement.counted === 1 ? "expense" : "expenses"} in{" "}
            {displayCurrency}.
          </p>
          {settlement.transfers.length === 0 ? (
            <p className='mt-3 text-sm font-medium text-emerald-700'>
              Everyone is settled up.
            </p>
          ) : (
            <ul className='mt-3 divide-y divide-gray-100'>
              {settlement.transfers.map((transfer, index) => (
                <li
                  key={`${transfer.from}-${transfer.to}-${index}`}
                  className='flex items-center justify-between gap-2 py-2 text-sm'
                >
                  <span className='min-w-0 break-words text-gray-700'>
                    <strong className='text-gray-900'>{transfer.from}</strong>{" "}
                    pays{" "}
                    <strong className='text-gray-900'>{transfer.to}</strong>
                  </span>
                  <span className='shrink-0 font-semibold text-gray-900'>
                    {formatMoney(transfer.amount, displayCurrency)}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {missingConversionCount > 0 && (
            <p className='mt-2 text-[11px] text-amber-700'>
              Unconverted expenses are excluded from this summary.
            </p>
          )}
        </section>
      )}

      {rateWarning && (
        <p className='rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800'>
          {rateWarning}
        </p>
      )}
      {missingConversionCount > 0 && !rateWarning && (
        <p className='rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800'>
          {missingConversionCount} expense
          {missingConversionCount === 1 ? "" : "s"} could not be converted to{" "}
          {displayCurrency} and remain in the original currency.
        </p>
      )}

      {expenses.length === 0 && !loading && (
        <div className='rounded-xl border border-dashed border-gray-300 bg-gray-50 p-4'>
          <p className='text-sm text-gray-500'>
            No expenses yet. Add your first travel cost below.
          </p>
        </div>
      )}

      {expenses.length > 0 && (
        <div className='rounded-xl border border-gray-200 bg-white p-4'>
          <h3 className='mb-3 text-sm font-semibold text-gray-900'>
            Breakdown by category ({displayCurrency})
          </h3>
          <div className='flex flex-wrap gap-2'>
            {EXPENSE_CATEGORY_OPTIONS.map((option) => {
              const total = totalsByCategory[option.value];
              if (!total) return null;
              const Icon = CATEGORY_ICONS[option.value];
              return (
                <span
                  key={option.value}
                  className='inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-gray-50 px-3 py-1 text-xs font-medium text-gray-700'
                >
                  <Icon className='h-3.5 w-3.5' />
                  {option.label}: {formatMoney(total, displayCurrency)}
                </span>
              );
            })}
          </div>
        </div>
      )}

      <div className='grid min-w-0 gap-5 xl:grid-cols-[minmax(0,28rem)_minmax(0,1fr)] xl:items-start xl:gap-6'>
      <form
        onSubmit={handleSubmit}
        className='min-w-0 space-y-4 rounded-xl border border-gray-200 bg-gray-50 p-3 sm:p-4 xl:sticky xl:top-4'
      >
        <div className='flex items-center justify-between gap-2'>
          <h3 className='font-semibold text-gray-900'>Add expense</h3>
          <button
            type='button'
            onClick={() => billInputRef.current?.click()}
            disabled={scanning}
            className='inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/5 px-3 py-1.5 text-xs font-semibold text-primary transition hover:bg-primary/10 disabled:opacity-60'
          >
            {scanning ? (
              <Loader2 className='h-3.5 w-3.5 animate-spin' />
            ) : (
              <Camera className='h-3.5 w-3.5' />
            )}
            {scanning ? "Reading…" : "Scan bill"}
          </button>
          <input
            ref={billInputRef}
            type='file'
            accept='image/*'
            capture='environment'
            className='hidden'
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void handleBillScan(file);
            }}
          />
        </div>
        <div className='flex flex-wrap items-center justify-between gap-2'>
          <p className='text-xs text-gray-500'>
            Take a photo of a receipt or bill. The image is sent to the AI
            provider to read it and is not stored.
          </p>
          <button
            type='button'
            onClick={() => setShowBillText((value) => !value)}
            className='text-xs font-medium text-primary underline-offset-2 hover:underline'
          >
            {showBillText ? "Hide bill text" : "Paste bill text"}
          </button>
        </div>
        {showBillText && (
          <div className='space-y-2 rounded-lg border border-gray-200 bg-white p-3'>
            <textarea
              value={billText}
              onChange={(event) => setBillText(event.target.value)}
              rows={4}
              maxLength={4000}
              placeholder='Paste the receipt text, for example: TOTAL MYR 46.50'
              className='field min-h-24 resize-y'
            />
            <button
              type='button'
              onClick={() => void handleBillText()}
              disabled={parsingBill || billText.trim().length < 5}
              className='inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-60'
            >
              {parsingBill ? (
                <Loader2 className='h-3.5 w-3.5 animate-spin' />
              ) : (
                <Receipt className='h-3.5 w-3.5' />
              )}
              {parsingBill ? "Reading…" : "Read text"}
            </button>
            <p className='text-xs text-gray-500'>
              Use this when the photo scanner is busy. Only the text is sent to
              the AI; the photo is not uploaded.
            </p>
          </div>
        )}
        {scanNotice && (
          <p className='rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800'>
            {scanNotice}
          </p>
        )}
        <div className='grid min-w-0 gap-3 sm:gap-4'>
          <label className='block min-w-0 space-y-1 text-sm'>
            <span className='font-medium text-gray-700'>Description</span>
            <input
              type='text'
              placeholder='e.g. Grab to KLCC'
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className={fieldClass}
            />
          </label>

          <div className='grid min-w-0 grid-cols-[minmax(0,1fr)_5.75rem] gap-3'>
            <label className='block min-w-0 space-y-1 text-sm'>
              <span className='font-medium text-gray-700'>Amount</span>
              <input
                type='number'
                min='0.01'
                step='0.01'
                placeholder='0.00'
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                inputMode='decimal'
                className={fieldClass}
              />
            </label>
            <label className='block min-w-0 space-y-1 text-sm'>
              <span className='font-medium text-gray-700'>Currency</span>
              <select
                value={currency}
                onChange={(e) => {
                  setCurrencyTouched(true);
                  setCurrency(e.target.value);
                }}
                className={fieldClass}
              >
                {CURRENCY_OPTIONS.map((code) => (
                  <option key={code} value={code}>
                    {code} · {currencyLabel(code)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className='block min-w-0 space-y-1 text-sm'>
            <span className='font-medium text-gray-700'>Category</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
              className={fieldClass}
            >
              {EXPENSE_CATEGORY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            {selectedCategory && (
              <p className='text-xs text-gray-500'>{selectedCategory.description}</p>
            )}
          </label>

          {activities.length > 0 && (
            <label className='block min-w-0 space-y-1 text-sm'>
              <span className='font-medium text-gray-700'>
                Link to activity <span className='font-normal text-gray-400'>(optional)</span>
              </span>
              <select
                value={activityId}
                onChange={(e) => handleActivityLinkChange(e.target.value)}
                className={fieldClass}
              >
                <option value=''>None</option>
                {activityGroups.map(({ day, activities: dayActivities }) => (
                  <optgroup
                    key={day.dateKey}
                    label={`${day.label} · ${day.shortDate}`}
                  >
                    {dayActivities.map((activity) => (
                      <option key={activity.id} value={activity.id}>
                        {formatActivityExpenseOption(activity, plannerDays)}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <p className='text-xs text-gray-500'>
                Picking an activity sets the expense date to that day. Duplicate
                places on different days appear as separate options.
              </p>
            </label>
          )}

          <label className='block min-w-0 space-y-1 text-sm'>
            <span className='font-medium text-gray-700'>Date</span>
            <input
              type='date'
              value={expenseDate}
              min={startDate.slice(0, 10)}
              max={endDate.slice(0, 10)}
              onChange={(e) => {
                setExpenseDate(e.target.value);
                setDateTouched(true);
              }}
              required
              className={fieldClass}
            />
            {selectedLinkedActivity && !dateTouched && (
              <p className='text-xs text-blue-600'>
                Matched to{" "}
                {formatActivityExpenseOption(selectedLinkedActivity, plannerDays)}
              </p>
            )}
          </label>

          {travelers.length > 0 && (
            <div className='space-y-3 rounded-lg border border-violet-200 bg-violet-50/50 p-3'>
              <p className='text-sm font-medium text-gray-800'>
                Split this expense
              </p>
              <label className='block space-y-1 text-sm'>
                <span className='text-gray-700'>Paid by</span>
                <select
                  value={paidBy}
                  onChange={(event) => setPaidBy(event.target.value)}
                  className={fieldClass}
                >
                  <option value=''>Not set</option>
                  {travelers.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>

              <div className='space-y-1'>
                <p className='text-sm text-gray-700'>Split between</p>
                <div className='flex flex-wrap gap-2'>
                  {travelers.map((name) => {
                    const checked = splitTouched
                      ? splitBetween.includes(name)
                      : true;
                    return (
                      <label
                        key={name}
                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
                          checked
                            ? "border-violet-300 bg-white text-gray-800"
                            : "border-gray-200 bg-gray-50 text-gray-500"
                        }`}
                      >
                        <input
                          type='checkbox'
                          checked={checked}
                          onChange={() => {
                            const base = splitTouched
                              ? splitBetween
                              : travelers;
                            const next = checked
                              ? base.filter((item) => item !== name)
                              : Array.from(new Set([...base, name]));
                            setSplitTouched(true);
                            setSplitBetween(next);
                          }}
                          className='h-3.5 w-3.5 accent-violet-600'
                        />
                        {name}
                      </label>
                    );
                  })}
                </div>
                <p className='text-[11px] text-gray-500'>
                  Divided equally between selected travelers.
                </p>
              </div>
            </div>
          )}

          <label className='block min-w-0 space-y-1 text-sm'>
            <span className='font-medium text-gray-700'>
              Notes <span className='font-normal text-gray-400'>(optional)</span>
            </span>
            <input
              type='text'
              placeholder='Add a short note'
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className={fieldClass}
            />
          </label>
        </div>
        {error && <p className='text-sm text-red-600'>{error}</p>}
        {offlineNotice && (
          <p className='text-sm text-blue-700' role='status'>
            {offlineNotice}
          </p>
        )}
        <Button type='submit' disabled={submitting} className='w-full sm:w-auto'>
          {submitting ? "Saving..." : "Add expense"}
        </Button>
      </form>

      {expenses.length > 0 && (
      <div className='editorial-card min-w-0 overflow-hidden'>
        <div className='border-b border-border px-4 py-3'>
          <h3 className='font-display text-lg font-semibold text-foreground'>All expenses</h3>
        </div>
        {loading ? (
          <p className='p-4 text-sm text-gray-500'>Loading expenses...</p>
        ) : (
          <ul className='divide-y divide-border'>
            {displayExpenses.map((expense) => {
              const Icon = CATEGORY_ICONS[expense.category];
              const activityTitle = linkedActivityTitle(expense.activityId);
              const isConverted =
                !expense.conversionMissing &&
                expense.currency === displayCurrency;
              const shownAmount = isConverted
                ? expense.amount
                : expense.originalAmount ?? expense.amount;
              const shownCurrency = isConverted
                ? displayCurrency
                : expense.originalCurrency ?? expense.currency;

              return (
                <li
                  key={expense.id}
                  className='flex flex-col gap-3 px-3 py-4 sm:flex-row sm:items-start sm:justify-between sm:px-4'
                >
                  <div className='min-w-0 flex-1'>
                    <div className='flex items-start gap-2'>
                      <span className='flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary'>
                        <Icon className='h-4 w-4' />
                      </span>
                      <div className='min-w-0'>
                        <p className='break-words font-display text-base font-semibold text-foreground'>
                          {expense.title}
                        </p>
                        <p className='text-xs text-muted-foreground'>
                          {expenseCategoryLabel(expense.category)} ·{" "}
                          {formatExpenseDate(expense.expenseDate)}
                        </p>
                        {(expense.paidBy ||
                          (expense.splitBetween?.length ?? 0) > 0) && (
                          <p className='mt-1 text-xs text-muted-foreground'>
                            {expense.paidBy
                              ? `Paid by ${expense.paidBy}`
                              : "Payer not set"}
                            {expense.splitBetween?.length
                              ? ` · split ${expense.splitBetween.length} ${
                                  expense.splitBetween.length === 1
                                    ? "way"
                                    : "ways"
                                }`
                              : ""}
                          </p>
                        )}
                      </div>
                    </div>
                    {expense.notes && (
                      <p className='mt-2 break-words pl-11 text-sm text-muted-foreground'>
                        {expense.notes}
                      </p>
                    )}
                    {activityTitle && (
                      <p className='mt-1 flex items-start gap-1 pl-11 text-xs font-medium text-primary'>
                        <MapPin className='mt-0.5 h-3 w-3 shrink-0' />
                        <span className='break-words'>Linked: {activityTitle}</span>
                      </p>
                    )}
                  </div>
                  <div className='flex items-center justify-between gap-3 border-t border-border pt-3 sm:shrink-0 sm:border-0 sm:pt-0'>
                    <div className='text-right'>
                      <p className='font-display text-xl font-semibold text-foreground'>
                        {formatMoney(shownAmount, shownCurrency)}
                      </p>
                      {isConverted &&
                        expense.originalCurrency &&
                        expense.originalCurrency !== displayCurrency && (
                          <p
                            className='text-[11px] text-gray-500'
                            title={
                              expense.rateDate
                                ? `Rate published ${expense.rateDate}`
                                : undefined
                            }
                          >
                            from{" "}
                            {formatMoney(
                              expense.originalAmount ?? shownAmount,
                              expense.originalCurrency,
                            )}
                            {expense.rateDate ? ` · ${expense.rateDate}` : ""}
                          </p>
                        )}
                      {expense.conversionMissing && (
                        <p className='text-[11px] text-amber-700'>
                          Not converted
                        </p>
                      )}
                    </div>
                    <Button
                      type='button'
                      variant='ghost'
                      size='sm'
                      onClick={() => handleDelete(expense)}
                      aria-label={`Delete ${expense.title}`}
                      className='text-muted-foreground hover:bg-destructive/10 hover:text-destructive'
                    >
                      <Trash2 className='h-4 w-4' />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      )}
      </div>
    </div>
  );
}

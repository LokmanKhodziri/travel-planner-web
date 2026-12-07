"use client";

import { AlertTriangle, CalendarDays, Lightbulb, Route } from "lucide-react";
import { expenseCategoryLabel } from "@/lib/expense-categories";
import { formatDateOnly } from "@/lib/trip-dates";
import type { AiBudgetPlan, ExpenseCategory } from "@/types/api";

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

function dayLabel(value: string) {
  return formatDateOnly(
    value,
    { weekday: "short", day: "numeric", month: "short" },
    "en-GB",
  );
}

export default function BudgetPlanDetails({
  plan,
  currency,
  showSummary = true,
  showExpenses = true,
  showAdvice = true,
}: {
  plan: AiBudgetPlan;
  currency: string;
  showSummary?: boolean;
  showExpenses?: boolean;
  showAdvice?: boolean;
}) {
  return (
    <div className='space-y-3'>
      {showSummary && (
        <div className='rounded-xl border border-border bg-background/60 p-3'>
          <div className='flex items-center justify-between gap-3'>
            <p className='text-xs font-semibold uppercase tracking-wide text-muted-foreground'>
              Estimated budget · {plan.tier}
            </p>
            <p className='font-semibold text-foreground'>
              {money(plan.totalBudget, currency)}
            </p>
          </div>
          <p className='mt-1 text-xs leading-5 text-muted-foreground'>
            {plan.tierNotes}
          </p>
          {plan.budget.categoryBudgets && (
            <div className='mt-2 flex flex-wrap gap-1.5'>
              {Object.entries(plan.budget.categoryBudgets).map(
                ([category, amount]) => (
                  <span
                    key={category}
                    className='rounded-full bg-secondary px-2 py-0.5 text-xs text-foreground/80'
                  >
                    {expenseCategoryLabel(category as ExpenseCategory)} ·{" "}
                    {money(amount, currency)}
                  </span>
                ),
              )}
            </div>
          )}
        </div>
      )}

      {plan.dayAllocations.length > 0 && (
        <div className='rounded-xl border border-border bg-background/60 p-3'>
          <p className='inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground'>
            <CalendarDays className='h-3.5 w-3.5' />
            Day allocation
          </p>
          <ul className='mt-2 space-y-2'>
            {plan.dayAllocations.map((day) => (
              <li
                key={day.date}
                className='flex items-start justify-between gap-3'
              >
                <div className='min-w-0'>
                  <p className='text-sm font-medium text-foreground'>
                    {dayLabel(day.date)}
                  </p>
                  <p className='text-xs text-muted-foreground'>{day.focus}</p>
                  <p className='inline-flex items-center gap-1 text-xs text-muted-foreground'>
                    <Route className='h-3 w-3' />
                    {day.transport}
                  </p>
                </div>
                <span className='shrink-0 font-mono text-xs text-foreground/80'>
                  {money(day.amount, currency)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {showAdvice && plan.warnings.length > 0 && (
        <div className='rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900'>
          <p className='inline-flex items-center gap-1.5 font-semibold'>
            <AlertTriangle className='h-3.5 w-3.5' />
            Worth noting
          </p>
          <ul className='mt-1 list-disc space-y-0.5 pl-4'>
            {plan.warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </div>
      )}

      {showAdvice && plan.suggestions.length > 0 && (
        <div className='rounded-xl border border-primary/20 bg-primary/5 p-3 text-xs leading-5 text-foreground/80'>
          <p className='inline-flex items-center gap-1.5 font-semibold text-foreground'>
            <Lightbulb className='h-3.5 w-3.5 text-primary' />
            How to make it work
          </p>
          <ul className='mt-1 list-disc space-y-0.5 pl-4'>
            {plan.suggestions.map((suggestion) => (
              <li key={suggestion}>{suggestion}</li>
            ))}
          </ul>
        </div>
      )}

      {showExpenses && plan.expenses.length > 0 && (
        <details className='rounded-xl border border-border bg-background/60 p-3 text-sm'>
          <summary className='cursor-pointer text-xs font-medium text-primary'>
            {plan.expenses.length} suggested expenses
          </summary>
          <ul className='mt-2 space-y-1.5'>
            {plan.expenses.slice(0, 16).map((expense, index) => (
              <li
                key={`${expense.title}-${index}`}
                className='flex items-start justify-between gap-3'
              >
                <span className='min-w-0'>
                  <span className='block truncate font-medium text-foreground'>
                    {expense.title}
                  </span>
                  <span className='text-xs text-muted-foreground'>
                    {expenseCategoryLabel(expense.category)} · {expense.date}
                  </span>
                </span>
                <span className='shrink-0 font-mono text-xs text-foreground/80'>
                  {money(expense.amount, currency)}
                </span>
              </li>
            ))}
          </ul>
          {plan.expenses.length > 16 && (
            <p className='mt-1 text-xs text-muted-foreground'>
              +{plan.expenses.length - 16} more
            </p>
          )}
        </details>
      )}
    </div>
  );
}

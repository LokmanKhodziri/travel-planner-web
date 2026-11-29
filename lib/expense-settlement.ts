export interface SettlementExpense {
  amount: number;
  paidBy?: string | null;
  splitBetween?: string[];
  conversionMissing?: boolean;
}

export interface SettlementBalance {
  /** Positive means this person is owed money; negative means they owe. */
  amount: number;
  name: string;
}

export interface SettlementTransfer {
  amount: number;
  from: string;
  to: string;
}

export interface SettlementResult {
  balances: SettlementBalance[];
  counted: number;
  transfers: SettlementTransfer[];
}

/**
 * Splits each expense equally between its participants and produces a greedy
 * settle-up plan. Values are calculated in cents so equal splits always add up
 * to the original amount.
 */
export function computeSettlement(
  expenses: SettlementExpense[],
): SettlementResult {
  const balances = new Map<string, number>();
  let counted = 0;

  const add = (name: string, deltaCents: number) => {
    const key = name.trim();
    if (!key) return;
    balances.set(key, (balances.get(key) ?? 0) + deltaCents);
  };

  for (const expense of expenses) {
    if (expense.conversionMissing) continue;

    const payer = expense.paidBy?.trim();
    const participants = Array.from(
      new Set(
        (expense.splitBetween ?? [])
          .map((name) => name.trim())
          .filter(Boolean),
      ),
    );
    const amountCents = Math.round(Number(expense.amount) * 100);

    if (!payer || participants.length === 0 || !Number.isFinite(amountCents)) {
      continue;
    }

    counted += 1;
    add(payer, amountCents);

    const baseShare = Math.floor(amountCents / participants.length);
    let remainder = amountCents - baseShare * participants.length;
    for (const participant of participants) {
      const share = baseShare + (remainder > 0 ? 1 : 0);
      if (remainder > 0) remainder -= 1;
      add(participant, -share);
    }
  }

  const creditors: { cents: number; name: string }[] = [];
  const debtors: { cents: number; name: string }[] = [];

  balances.forEach((cents, name) => {
    if (cents > 0) creditors.push({ name, cents });
    else if (cents < 0) debtors.push({ name, cents: -cents });
  });
  creditors.sort((left, right) => right.cents - left.cents);
  debtors.sort((left, right) => right.cents - left.cents);

  const transfers: SettlementTransfer[] = [];
  let debtorIndex = 0;
  let creditorIndex = 0;
  while (debtorIndex < debtors.length && creditorIndex < creditors.length) {
    const cents = Math.min(
      debtors[debtorIndex].cents,
      creditors[creditorIndex].cents,
    );
    if (cents > 0) {
      transfers.push({
        from: debtors[debtorIndex].name,
        to: creditors[creditorIndex].name,
        amount: cents / 100,
      });
    }
    debtors[debtorIndex].cents -= cents;
    creditors[creditorIndex].cents -= cents;
    if (debtors[debtorIndex].cents === 0) debtorIndex += 1;
    if (creditors[creditorIndex].cents === 0) creditorIndex += 1;
  }

  return {
    counted,
    transfers,
    balances: Array.from(balances.entries())
      .map(([name, cents]) => ({ name, amount: cents / 100 }))
      .sort((left, right) => right.amount - left.amount),
  };
}

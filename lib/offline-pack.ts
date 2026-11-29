import type {
  ApiExpense,
  ApiTripBudget,
  NearbyPlace,
  PrayerTimings,
} from "@/types/api";

const STORAGE_KEY = "musafir-offline-packs-v1";

export interface OfflineTripPlan {
  id: string;
  title: string;
  description: string;
  imageUrl: string | null;
  startDate: string;
  endDate: string;
  locations: {
    id: string;
    locationTitle: string;
    latitude: number;
    longitude: number;
    order: number;
  }[];
  activities: {
    id: string;
    title: string;
    description: string | null;
    address: string | null;
    startTime: string;
    endTime: string;
  }[];
}

export interface OfflineExpense {
  id: string;
  title: string;
  amount: number;
  currency: string;
  category: ApiExpense["category"];
  expenseDate: string;
  notes: string | null;
}

export interface OfflinePack {
  tripId: string;
  trip: OfflineTripPlan;
  updatedAt: string;
  prayer?: {
    date: string;
    timezone: string;
    timings: PrayerTimings["timings"];
  };
  nearby?: {
    updatedAt: string;
    mosques: NearbyPlace[];
    halal: NearbyPlace[];
    explore: NearbyPlace[];
  };
  expenses?: {
    updatedAt: string;
    items: OfflineExpense[];
  };
  budget?: {
    currency: string;
    totalAmount: number | null;
    categoryBudgets: ApiTripBudget["categoryBudgets"];
  };
}

function readPacks(): OfflinePack[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as OfflinePack[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writePacks(packs: OfflinePack[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(packs));
  } catch {
    // Quota or private mode; offline support is best-effort.
  }
}

function updatePack(
  tripId: string,
  updater: (pack: OfflinePack | undefined) => OfflinePack | null,
) {
  const packs = readPacks();
  const index = packs.findIndex((pack) => pack.tripId === tripId);
  const current = index >= 0 ? packs[index] : undefined;
  const next = updater(current);
  if (!next) return;
  if (index >= 0) packs[index] = next;
  else packs.push(next);
  writePacks(packs);
}

export function saveTripPlan(trip: OfflineTripPlan) {
  updatePack(trip.id, (pack) => ({
    tripId: trip.id,
    trip,
    updatedAt: new Date().toISOString(),
    prayer: pack?.prayer,
    nearby: pack?.nearby,
    expenses: pack?.expenses,
    budget: pack?.budget,
  }));
}

function toIsoDateKey(value: string) {
  const parts = value.split("-");
  if (parts.length !== 3) return value;
  return parts[0].length === 4
    ? value
    : `${parts[2]}-${parts[1]}-${parts[0]}`;
}

export function savePrayerTimes(tripId: string, timings: PrayerTimings) {
  updatePack(tripId, (pack) =>
    pack
      ? {
          ...pack,
          prayer: {
            date: toIsoDateKey(timings.date),
            timezone: timings.timezone,
            timings: timings.timings,
          },
          updatedAt: new Date().toISOString(),
        }
      : null,
  );
}

export function saveNearbyPlaces(
  tripId: string,
  places: { mosques: NearbyPlace[]; halal: NearbyPlace[]; explore: NearbyPlace[] },
) {
  updatePack(tripId, (pack) =>
    pack
      ? {
          ...pack,
          nearby: {
            updatedAt: new Date().toISOString(),
            mosques: places.mosques.slice(0, 10),
            halal: places.halal.slice(0, 10),
            explore: places.explore.slice(0, 10),
          },
          updatedAt: new Date().toISOString(),
        }
      : null,
  );
}

export function saveExpenses(tripId: string, expenses: ApiExpense[]) {
  updatePack(tripId, (pack) =>
    pack
      ? {
          ...pack,
          expenses: {
            updatedAt: new Date().toISOString(),
            items: expenses.slice(0, 40).map((expense) => ({
              id: expense.id,
              title: expense.title,
              amount: expense.amount,
              currency: expense.currency,
              category: expense.category,
              expenseDate: expense.expenseDate,
              notes: expense.notes,
            })),
          },
          updatedAt: new Date().toISOString(),
        }
      : null,
  );
}

export function saveBudget(tripId: string, budget: ApiTripBudget | null) {
  updatePack(tripId, (pack) =>
    pack
      ? {
          ...pack,
          budget: budget
            ? {
                currency: budget.currency,
                totalAmount: budget.totalAmount,
                categoryBudgets: budget.categoryBudgets,
              }
            : undefined,
          updatedAt: new Date().toISOString(),
        }
      : null,
  );
}

export function loadOfflinePacks(): OfflinePack[] {
  return readPacks().sort((left, right) =>
    right.updatedAt.localeCompare(left.updatedAt),
  );
}

export function clearOfflinePacks() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore.
  }
}

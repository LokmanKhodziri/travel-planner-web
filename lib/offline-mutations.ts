"use client";

import { api, ApiError } from "./api";
import type { ApiActivity, ApiExpense, ExpenseCategory } from "@/types/api";

const QUEUE_KEY = "musafir-offline-mutations-v1";
const META_KEY = "musafir-offline-meta-v1";
const EVENT = "musafir:offline-queue";
const SYNCED_EVENT = "musafir:offline-synced";

export function clearOfflineQueue() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(QUEUE_KEY);
    window.localStorage.removeItem(META_KEY);
  } catch {
    // Private mode may block storage.
  }
}

export const OFFLINE_ID_PREFIX = "offline-";

export type OfflineMutation =
  | {
      id: string;
      kind: "activity.create";
      tripId: string;
      createdAt: string;
      payload: {
        clientId: string;
        title: string;
        description?: string;
        address?: string;
        latitude?: number;
        longitude?: number;
        startTime: string;
        endTime: string;
      };
    }
  | {
      id: string;
      kind: "activity.update";
      tripId: string;
      activityId: string;
      createdAt: string;
      payload: {
        version: number;
        title?: string;
        description?: string;
        address?: string;
        startTime?: string;
        endTime?: string;
      };
    }
  | {
      id: string;
      kind: "activity.delete";
      tripId: string;
      activityId: string;
      createdAt: string;
    }
  | {
      id: string;
      kind: "expense.create";
      tripId: string;
      createdAt: string;
      payload: {
        clientId: string;
        title: string;
        amount: number;
        currency?: string;
        category: ExpenseCategory;
        expenseDate: string;
        notes?: string;
        activityId?: string;
        paidBy?: string | null;
        splitBetween?: string[];
      };
    }
  | {
      id: string;
      kind: "expense.delete";
      tripId: string;
      expenseId: string;
      createdAt: string;
    };

interface OfflineMeta {
  lastError: string | null;
  lastConflict: string | null;
  lastSyncedAt: string | null;
}

export interface OfflineSnapshot {
  pending: number;
  syncing: boolean;
  lastError: string | null;
  lastConflict: string | null;
  lastSyncedAt: string | null;
}

let syncing = false;

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown
  ? Omit<T, K>
  : never;

export type OfflineMutationInput = DistributiveOmit<
  OfflineMutation,
  "id" | "createdAt"
>;

function readQueue(): OfflineMutation[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as OfflineMutation[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function readMeta(): OfflineMeta {
  if (typeof window === "undefined") {
    return { lastError: null, lastConflict: null, lastSyncedAt: null };
  }
  try {
    const raw = window.localStorage.getItem(META_KEY);
    if (!raw) throw new Error("empty");
    return JSON.parse(raw) as OfflineMeta;
  } catch {
    return { lastError: null, lastConflict: null, lastSyncedAt: null };
  }
}

function writeQueue(queue: OfflineMutation[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
  } catch {
    // Quota or private mode; queueing is best-effort.
  }
  emit();
}

function writeMeta(meta: OfflineMeta) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(META_KEY, JSON.stringify(meta));
  } catch {
    // ignore
  }
  emit();
}

export function getOfflineSnapshot(): OfflineSnapshot {
  const meta = readMeta();
  return {
    pending: readQueue().length,
    syncing,
    lastError: meta.lastError,
    lastConflict: meta.lastConflict,
    lastSyncedAt: meta.lastSyncedAt,
  };
}

function emit() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<OfflineSnapshot>(EVENT, { detail: getOfflineSnapshot() }),
  );
}

export function subscribeOfflineQueue(
  listener: (snapshot: OfflineSnapshot) => void,
): () => void {
  if (typeof window === "undefined") return () => undefined;
  const handler = (event: Event) => {
    listener(
      (event as CustomEvent<OfflineSnapshot>).detail ?? getOfflineSnapshot(),
    );
  };
  window.addEventListener(EVENT, handler);
  return () => window.removeEventListener(EVENT, handler);
}

export function isNetworkError(error: unknown): boolean {
  if (error instanceof ApiError) return false;
  if (error instanceof TypeError) return true;
  const message = error instanceof Error ? error.message.toLowerCase() : "";
  return (
    message.includes("failed to fetch") ||
    message.includes("networkerror") ||
    message.includes("network error") ||
    message.includes("load failed")
  );
}

function mutationId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function newOfflineId() {
  return `${OFFLINE_ID_PREFIX}${mutationId()}`;
}

export function enqueueMutation(
  mutation: OfflineMutationInput,
) {
  const queue = readQueue();
  const entry = {
    ...mutation,
    id: mutationId(),
    createdAt: new Date().toISOString(),
  } as OfflineMutation;

  // Coalesce edits to an activity that has not reached the server yet.
  if (entry.kind === "activity.delete") {
    const pendingCreate = queue.find(
      (item) =>
        item.kind === "activity.create" &&
        item.payload.clientId === entry.activityId,
    );
    if (pendingCreate) {
      writeQueue(
        queue.filter(
          (item) =>
            !(
              item.kind === "activity.create" &&
              item.payload.clientId === entry.activityId
            ) &&
            !(
              item.kind === "activity.update" &&
              item.activityId === entry.activityId
            ),
        ),
      );
      return;
    }
  }

  if (entry.kind === "expense.delete") {
    const pendingCreate = queue.find(
      (item) =>
        item.kind === "expense.create" &&
        item.payload.clientId === entry.expenseId,
    );
    if (pendingCreate) {
      writeQueue(
        queue.filter(
          (item) =>
            !(
              item.kind === "expense.create" &&
              item.payload.clientId === entry.expenseId
            ),
        ),
      );
      return;
    }
  }

  if (entry.kind === "activity.update") {
    const pendingCreate = queue.find(
      (item) =>
        item.kind === "activity.create" &&
        item.payload.clientId === entry.activityId,
    );
    if (pendingCreate && pendingCreate.kind === "activity.create") {
      const merged = queue.map((item) =>
        item === pendingCreate
          ? {
              ...item,
              payload: {
                ...item.payload,
                ...Object.fromEntries(
                  Object.entries(entry.payload).filter(
                    ([key, value]) => key !== "version" && value !== undefined,
                  ),
                ),
              },
            }
          : item,
      );
      writeQueue(merged as OfflineMutation[]);
      return;
    }
  }

  writeQueue([...queue, entry]);
  if (typeof navigator === "undefined" || navigator.onLine) {
    void flushOfflineMutations();
  }
}

function replaceTempId(
  queue: OfflineMutation[],
  tempId: string,
  serverId: string,
): OfflineMutation[] {
  return queue.map((item) => {
    if (item.kind === "activity.update" && item.activityId === tempId) {
      return { ...item, activityId: serverId };
    }
    if (item.kind === "activity.delete" && item.activityId === tempId) {
      return { ...item, activityId: serverId };
    }
    if (
      item.kind === "expense.create" &&
      item.payload.activityId === tempId
    ) {
      return {
        ...item,
        payload: { ...item.payload, activityId: serverId },
      };
    }
    return item;
  });
}

async function executeMutation(mutation: OfflineMutation) {
  switch (mutation.kind) {
    case "activity.create":
      return api.createActivity(mutation.tripId, mutation.payload);
    case "activity.update":
      return api.updateActivity(
        mutation.tripId,
        mutation.activityId,
        mutation.payload,
      );
    case "activity.delete":
      return api.deleteActivity(mutation.tripId, mutation.activityId);
    case "expense.create":
      return api.createExpense(mutation.tripId, mutation.payload);
    case "expense.delete":
      return api.deleteExpense(mutation.tripId, mutation.expenseId);
  }
}

export async function flushOfflineMutations(): Promise<void> {
  if (typeof window === "undefined" || syncing) return;
  if (typeof navigator !== "undefined" && !navigator.onLine) return;

  let queue = readQueue();
  if (queue.length === 0) return;

  syncing = true;
  emit();

  const meta = readMeta();
  let synced = 0;
  let lastError = meta.lastError;
  let lastConflict = meta.lastConflict;

  try {
    while (queue.length > 0) {
      const mutation = queue[0];
      try {
        const result = await executeMutation(mutation);
        queue = queue.slice(1);

        if (
          mutation.kind === "activity.create" &&
          result &&
          typeof result === "object" &&
          "id" in result
        ) {
          const created = result as ApiActivity;
          queue = replaceTempId(
            queue,
            mutation.payload.clientId,
            created.id,
          );
        }
        if (
          mutation.kind === "expense.create" &&
          result &&
          typeof result === "object" &&
          "id" in result
        ) {
          const created = result as ApiExpense;
          queue = replaceTempId(
            queue,
            mutation.payload.clientId,
            created.id,
          );
        }

        writeQueue(queue);
        synced += 1;
        lastError = null;
      } catch (error) {
        if (isNetworkError(error)) {
          lastError = "Waiting for a connection to sync changes.";
          break;
        }

        if (error instanceof ApiError) {
          const isDelete =
            mutation.kind === "activity.delete" ||
            mutation.kind === "expense.delete";
          if (isDelete && error.status === 404) {
            queue = queue.slice(1);
            writeQueue(queue);
            synced += 1;
            continue;
          }
          if (mutation.kind === "activity.update" && error.status === 409) {
            queue = queue.slice(1);
            writeQueue(queue);
            lastConflict =
              "A planner edit was changed elsewhere and was not applied.";
            continue;
          }
          if (error.status >= 400 && error.status < 500) {
            queue = queue.slice(1);
            writeQueue(queue);
            lastError = error.message;
            continue;
          }
        }

        lastError =
          error instanceof Error ? error.message : "Could not sync changes.";
        break;
      }
    }
  } finally {
    syncing = false;
    writeMeta({
      lastError,
      lastConflict,
      lastSyncedAt:
        synced > 0 ? new Date().toISOString() : meta.lastSyncedAt,
    });
    if (synced > 0 && typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent(SYNCED_EVENT));
    }
  }
}

"use client";

import { useEffect, useState } from "react";
import { CloudUpload, Download, RefreshCw, WifiOff, X } from "lucide-react";
import { Button } from "./ui/button";
import {
  flushOfflineMutations,
  getOfflineSnapshot,
  subscribeOfflineQueue,
  type OfflineSnapshot,
} from "@/lib/offline-mutations";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const INSTALL_DISMISSED_KEY = "musafir-install-dismissed";

export default function PwaProvider() {
  const [offline, setOffline] = useState(false);
  const [offlineDismissed, setOfflineDismissed] = useState(false);
  const [installEvent, setInstallEvent] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [installDismissed, setInstallDismissed] = useState(true);
  const [queue, setQueue] = useState<OfflineSnapshot>(() => ({
    pending: 0,
    syncing: false,
    lastError: null,
    lastConflict: null,
    lastSyncedAt: null,
  }));

  useEffect(() => {
    setOffline(!navigator.onLine);
    setQueue(getOfflineSnapshot());

    const onOnline = () => {
      setOffline(false);
      setOfflineDismissed(false);
      void flushOfflineMutations();
    };
    const onOffline = () => setOffline(true);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    const unsubscribeQueue = subscribeOfflineQueue(setQueue);

    if (navigator.onLine) void flushOfflineMutations();

    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch((error) => {
        console.error("Service worker registration failed:", error);
      });
    }

    const dismissedAt = Number(
      window.localStorage.getItem(INSTALL_DISMISSED_KEY) ?? "0",
    );
    setInstallDismissed(
      Number.isFinite(dismissedAt) &&
        dismissedAt > 0 &&
        Date.now() - dismissedAt < 30 * 24 * 60 * 60 * 1000,
    );

    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);

    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      unsubscribeQueue();
    };
  }, []);

  async function install() {
    if (!installEvent) return;
    await installEvent.prompt();
    const choice = await installEvent.userChoice;
    if (choice.outcome === "accepted") {
      setInstallEvent(null);
    }
  }

  function dismissInstall() {
    setInstallEvent(null);
    setInstallDismissed(true);
    try {
      window.localStorage.setItem(INSTALL_DISMISSED_KEY, String(Date.now()));
    } catch {
      // Ignore private-mode storage errors.
    }
  }

  const showOffline = offline && !offlineDismissed;
  const showQueue =
    !offline && (queue.pending > 0 || queue.syncing) && !offlineDismissed;
  const showInstall =
    !offline && !showQueue && Boolean(installEvent) && !installDismissed;

  if (!showOffline && !showQueue && !showInstall) return null;

  return (
    <div className='fixed inset-x-3 bottom-24 z-40 md:left-auto md:right-4 md:w-[360px] md:bottom-4'>
      {showOffline ? (
        <div className='flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3 shadow-lg'>
          <WifiOff className='mt-0.5 h-4 w-4 shrink-0 text-amber-700' />
          <div className='min-w-0 flex-1'>
            <p className='text-sm font-semibold text-amber-900'>
              You’re offline
            </p>
            <p className='mt-0.5 text-xs text-amber-800'>
              {queue.pending > 0
                ? `${queue.pending} change${queue.pending === 1 ? "" : "s"} saved on this device will sync when you reconnect.`
                : "Cached plans still work."}{" "}
              <a href='/offline.html' className='font-medium underline'>
                Open today’s saved plan
              </a>
            </p>
          </div>
          <button
            type='button'
            onClick={() => setOfflineDismissed(true)}
            className='rounded p-1 text-amber-700 hover:bg-amber-100'
            aria-label='Dismiss offline notice'
          >
            <X className='h-3.5 w-3.5' />
          </button>
        </div>
      ) : showQueue ? (
        <div className='flex items-start gap-3 rounded-xl border border-blue-200 bg-white p-3 shadow-lg'>
          <CloudUpload className='mt-0.5 h-4 w-4 shrink-0 text-blue-600' />
          <div className='min-w-0 flex-1'>
            <p className='text-sm font-semibold text-gray-900'>
              {queue.syncing
                ? "Syncing changes…"
                : `${queue.pending} change${queue.pending === 1 ? "" : "s"} waiting to sync`}
            </p>
            <p className='mt-0.5 text-xs text-gray-600'>
              {queue.lastConflict ??
                queue.lastError ??
                "Saved on this device. They will sync automatically."}
            </p>
            <div className='mt-2'>
              <Button
                type='button'
                size='sm'
                onClick={() => void flushOfflineMutations()}
                disabled={queue.syncing}
                className='gap-1.5'
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${queue.syncing ? "animate-spin" : ""}`}
                />
                {queue.syncing ? "Syncing…" : "Sync now"}
              </Button>
            </div>
          </div>
          <button
            type='button'
            onClick={() => setOfflineDismissed(true)}
            className='rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600'
            aria-label='Dismiss sync notice'
          >
            <X className='h-3.5 w-3.5' />
          </button>
        </div>
      ) : (
        <div className='flex items-start gap-3 rounded-xl border border-blue-200 bg-white p-3 shadow-lg'>
          <Download className='mt-0.5 h-4 w-4 shrink-0 text-blue-600' />
          <div className='min-w-0 flex-1'>
            <p className='text-sm font-semibold text-gray-900'>
              Install Musafir-Go
            </p>
            <p className='mt-0.5 text-xs text-gray-600'>
              Add it to your home screen for a full-screen app and offline plans.
            </p>
            <div className='mt-2 flex gap-2'>
              <Button type='button' size='sm' onClick={() => void install()}>
                Install
              </Button>
              <Button
                type='button'
                size='sm'
                variant='ghost'
                onClick={dismissInstall}
              >
                Not now
              </Button>
            </div>
          </div>
          <button
            type='button'
            onClick={dismissInstall}
            className='rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600'
            aria-label='Dismiss install prompt'
          >
            <X className='h-3.5 w-3.5' />
          </button>
        </div>
      )}
    </div>
  );
}

"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";
import { api } from "@/lib/api";

export default function NotificationBell() {
  const [unread, setUnread] = useState(0);

  const refresh = useCallback(async () => {
    try {
      const result = await api.getUnreadNotificationCount();
      setUnread(result.unreadCount);
    } catch {
      // The bell is non-essential; keep the last known count.
    }
  }, []);

  useEffect(() => {
    void refresh();
    const interval = window.setInterval(refresh, 60_000);
    window.addEventListener("focus", refresh);
    window.addEventListener("notifications-read", refresh);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("notifications-read", refresh);
    };
  }, [refresh]);

  return (
    <Link
      href='/notifications'
      aria-label={
        unread > 0 ? `Notifications, ${unread} unread` : "Notifications"
      }
      className='relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-foreground transition hover:bg-secondary'
    >
      <Bell className='h-[18px] w-[18px]' />
      {unread > 0 && (
        <span className='absolute -right-1 -top-1 flex min-w-4 items-center justify-center rounded-full bg-saffron px-1 text-[10px] font-bold leading-4 text-[#17241f]'>
          {unread > 9 ? "9+" : unread}
        </span>
      )}
    </Link>
  );
}

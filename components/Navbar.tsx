"use client";

import { logout } from "@/lib/auth-actions";
import { api } from "@/lib/api";
import ThemeToggle from "@/components/theme-toggle";
import FeedbackButton from "@/components/feedback-button";
import NotificationBell from "@/components/notification-bell";
import type { ApiUser } from "@/types/api";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Menu, Moon, X } from "lucide-react";

export default function Navbar({ session }: { session: ApiUser | null }) {
  const [isClient, setIsClient] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [sessionState, setSessionState] = useState<ApiUser | null>(session);
  const lastCheckRef = useRef(0);

  const checkSession = useCallback(async () => {
    // Public pages have no session; skip a request that would always 401.
    if (!session) {
      setSessionState(null);
      return;
    }
    const now = Date.now();
    if (now - lastCheckRef.current < 5_000) return;
    lastCheckRef.current = now;
    try {
      const user = await api.getMe();
      setSessionState(user);
    } catch {
      setSessionState(null);
    }
  }, [session]);

  useEffect(() => {
    setIsClient(true);
    void checkSession();

    const refreshIfVisible = () => {
      if (document.visibilityState === "visible") void checkSession();
    };
    const interval = window.setInterval(refreshIfVisible, 5 * 60_000);
    window.addEventListener("focus", refreshIfVisible);
    document.addEventListener("visibilitychange", refreshIfVisible);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", refreshIfVisible);
      document.removeEventListener("visibilitychange", refreshIfVisible);
    };
  }, [checkSession]);

  async function handleLogout() {
    await logout();
    setSessionState(null);
  }

  const isLoggedIn = isClient ? !!sessionState : !!session;
  const brandHref = isLoggedIn ? "/dashboard" : "/";
  const pathname = usePathname();

  const navLinkClass = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`)
      ? "text-primary font-semibold"
      : "text-foreground/70 hover:text-primary";

  const links = [
    { href: "/trips", label: "My Trips" },
    { href: "/globe", label: "Globe" },
    { href: "/feed", label: "Feed" },
    { href: "/people", label: "Travelers" },
    { href: "/profile", label: "Profile" },
    ...(isClient && sessionState?.role === "ADMIN"
      ? [{ href: "/admin", label: "Admin" }]
      : []),
  ];

  return (
    <nav className='sticky top-0 z-50 border-b border-border/80 bg-background/85 backdrop-blur-xl'>
      <div className='page-shell'>
        <div className='flex items-center justify-between gap-2 py-3 sm:gap-4'>
          <Link href={brandHref} className='flex min-w-0 items-center gap-2 sm:gap-3'>
            <span className='relative flex h-11 w-11 items-center justify-center'>
              <span className='absolute inset-0 rounded-full bg-primary/10 ring-1 ring-primary/15' />
              <Image
                src='/logo.png'
                alt='Musafir-Go logo'
                width={44}
                height={44}
                priority
                className='relative h-9 w-9 object-contain'
              />
            </span>
            <span className='min-w-0 leading-tight'>
              <span className='block truncate font-display text-base font-semibold tracking-tight text-foreground sm:text-xl md:text-2xl'>
                Musafir<span className='text-saffron'>·</span>Go
              </span>
              <span className='hidden text-[10px] font-semibold uppercase tracking-[0.22em] text-muted-foreground sm:block'>
                Travel with intention
              </span>
            </span>
          </Link>

          <div className='flex shrink-0 items-center gap-1.5 sm:gap-2 md:gap-3'>
            {isClient && sessionState && <NotificationBell />}
            <ThemeToggle />
            <button
              type='button'
              className='inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-foreground transition hover:bg-secondary md:hidden'
              aria-label='Toggle navigation'
              aria-expanded={menuOpen}
              aria-controls='mobile-nav-menu'
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? (
                <X className='h-5 w-5' />
              ) : (
                <Menu className='h-5 w-5' />
              )}
            </button>

            <div className='hidden items-center gap-1 md:flex'>
              {isClient && sessionState ? (
                <>
                  <FeedbackButton variant='icon' />
                  {links.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      className={`relative rounded-full px-3.5 py-2 text-sm transition-colors ${navLinkClass(
                        link.href,
                      )}`}
                    >
                      {link.label}
                      {(pathname === link.href ||
                        pathname.startsWith(`${link.href}/`)) && (
                        <span className='absolute inset-x-3.5 -bottom-0.5 h-0.5 rounded-full bg-saffron' />
                      )}
                    </Link>
                  ))}
                  <button
                    className='ml-2 inline-flex cursor-pointer items-center justify-center rounded-full border border-border px-4 py-2 text-sm font-semibold text-foreground transition hover:border-primary/40 hover:bg-secondary'
                    onClick={handleLogout}
                  >
                    Sign Out
                  </button>
                </>
              ) : isClient ? (
                <Link
                  href='/login'
                  className='inline-flex items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition hover:opacity-90'
                >
                  <Moon className='h-4 w-4' />
                  Sign In
                </Link>
              ) : null}
            </div>
          </div>
        </div>

        {isClient && menuOpen ? (
          <div
            id='mobile-nav-menu'
            className='mb-4 flex flex-col gap-1 rounded-2xl border border-border bg-card p-3 shadow-lg md:hidden'
          >
            {sessionState ? (
              <>
                {[
                  { href: "/dashboard", label: "Dashboard" },
                  ...links,
                  { href: "/notifications", label: "Notifications" },
                ].map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`rounded-xl px-4 py-3 text-sm transition ${navLinkClass(
                      link.href,
                    )} hover:bg-secondary`}
                    onClick={() => setMenuOpen(false)}
                  >
                    {link.label}
                  </Link>
                ))}
                <FeedbackButton variant='menu' />
                <button
                  className='mt-1 w-full rounded-xl border border-border px-4 py-3 text-sm font-semibold text-foreground transition hover:bg-secondary'
                  onClick={() => {
                    setMenuOpen(false);
                    handleLogout();
                  }}
                >
                  Sign Out
                </button>
              </>
            ) : (
              <Link
                href='/login'
                className='block rounded-xl bg-primary px-4 py-3 text-center text-sm font-semibold text-primary-foreground'
                onClick={() => setMenuOpen(false)}
              >
                Sign In
              </Link>
            )}
          </div>
        ) : null}
      </div>
    </nav>
  );
}

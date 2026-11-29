"use client";

import { logout } from "@/lib/auth-actions";
import { api } from "@/lib/api";
import ThemeToggle from "@/components/theme-toggle";
import type { ApiUser } from "@/types/api";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

export default function Navbar({ session }: { session: ApiUser | null }) {
  const [isClient, setIsClient] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [sessionState, setSessionState] = useState<ApiUser | null>(session);

  const checkSession = useCallback(async () => {
    // Public pages have no session; skip a request that would always 401.
    if (!session) {
      setSessionState(null);
      return;
    }
    try {
      const user = await api.getMe();
      setSessionState(user);
    } catch {
      setSessionState(null);
    }
  }, [session]);

  useEffect(() => {
    setIsClient(true);
    checkSession();

    const interval = window.setInterval(checkSession, 60_000);
    window.addEventListener("focus", checkSession);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", checkSession);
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
      ? "font-semibold text-sky-600"
      : "text-slate-900 hover:text-sky-500";

  return (
    <nav className='bg-white shadow-md py-4 border-b border-gray-200'>
      <div className='page-shell'>
        <div className='flex items-center justify-between gap-4'>
          <Link href={brandHref} className='flex items-center gap-3'>
            <Image
              src='/logo.png'
              alt='Musafir-Go logo'
              width={48}
              height={48}
              priority
              className='h-10 w-10 rounded-full object-cover shadow-sm ring-1 ring-black/10 md:h-12 md:w-12'
            />
            <span
              className={`text-xl font-bold md:text-2xl ${
                pathname === "/dashboard"
                  ? "text-sky-600"
                  : "text-gray-800"
              }`}
            >
              Musafir-Go
            </span>
          </Link>

          <div className='flex items-center gap-3'>
            <div className='md:hidden'>
              <ThemeToggle />
            </div>
            <button
              type='button'
              className='inline-flex h-10 w-10 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-700 shadow-sm transition hover:bg-gray-50 md:hidden'
              aria-label='Toggle navigation'
              aria-expanded={menuOpen}
              aria-controls='mobile-nav-menu'
              onClick={() => setMenuOpen((open) => !open)}
            >
              <span className='text-xl'>☰</span>
            </button>

            <div className='hidden md:flex items-center gap-4'>
              <ThemeToggle />
              {isClient && sessionState ? (
                <>
                  <Link href='/trips' className={navLinkClass("/trips")}>
                    My Trips
                  </Link>
                  <Link href='/globe' className={navLinkClass("/globe")}>
                    Globe
                  </Link>
                  <Link href='/profile' className={navLinkClass("/profile")}>
                    Profile
                  </Link>
                  {sessionState.role === "ADMIN" && (
                    <Link href='/admin' className={navLinkClass("/admin")}>
                      Admin
                    </Link>
                  )}
                  <button
                    className='inline-flex items-center justify-center text-white bg-gray-800 hover:bg-gray-900 px-4 py-2 rounded-lg cursor-pointer'
                    onClick={handleLogout}
                  >
                    Sign Out
                  </button>
                </>
              ) : isClient ? (
                <Link
                  href='/login'
                  className='inline-flex items-center justify-center text-white bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg'
                >
                  Sign In
                </Link>
              ) : null}
            </div>
          </div>
        </div>

        {isClient && sessionState && menuOpen ? (
          <div id='mobile-nav-menu' className='mt-4 flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm md:hidden'>
            <Link
              href='/dashboard'
              className={navLinkClass("/dashboard")}
              onClick={() => setMenuOpen(false)}
            >
              Dashboard
            </Link>
            <Link
              href='/trips'
              className={navLinkClass("/trips")}
              onClick={() => setMenuOpen(false)}
            >
              My Trips
            </Link>
            <Link
              href='/globe'
              className={navLinkClass("/globe")}
              onClick={() => setMenuOpen(false)}
            >
              Globe
            </Link>
            <Link
              href='/profile'
              className={navLinkClass("/profile")}
              onClick={() => setMenuOpen(false)}
            >
              Profile
            </Link>
            {sessionState.role === "ADMIN" && (
              <Link
                href='/admin'
                className={navLinkClass("/admin")}
                onClick={() => setMenuOpen(false)}
              >
                Admin
              </Link>
            )}
            <button
              className='w-full rounded-lg bg-gray-800 px-4 py-2 text-white hover:bg-gray-900'
              onClick={() => {
                setMenuOpen(false);
                handleLogout();
              }}
            >
              Sign Out
            </button>
          </div>
        ) : isClient && !sessionState && menuOpen ? (
          <div id='mobile-nav-menu' className='mt-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm md:hidden'>
            <Link
              href='/login'
              className='block rounded-lg bg-blue-600 px-4 py-2 text-center text-white hover:bg-blue-700'
            >
              Sign In
            </Link>
          </div>
        ) : null}
      </div>
    </nav>
  );
}

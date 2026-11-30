"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Globe2, LayoutDashboard, Map, UserRound, UsersRound } from "lucide-react";

const items = [
  { href: "/dashboard", label: "Today", icon: LayoutDashboard },
  { href: "/trips", label: "Trips", icon: Map },
  { href: "/globe", label: "Globe", icon: Globe2 },
  { href: "/people", label: "Travelers", icon: UsersRound },
  { href: "/profile", label: "Profile", icon: UserRound },
];

export default function MobileTabBar() {
  const pathname = usePathname();

  return (
    <nav
      className='fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-10px_30px_-18px_rgba(23,36,31,0.45)] backdrop-blur-xl md:hidden'
      aria-label='Primary navigation'
    >
      <div className='grid grid-cols-5'>
        {items.map((item) => {
          const active =
            pathname === item.href ||
            (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`));
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`relative flex min-h-14 flex-col items-center justify-center gap-1 px-1 pt-2 text-[10px] font-semibold tracking-wide transition ${
                active ? "text-primary" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {active && (
                <span className='absolute top-0 h-0.5 w-8 rounded-full bg-saffron' />
              )}
              <Icon
                className={`h-5 w-5 ${active ? "stroke-[2.3]" : "stroke-[1.8]"}`}
              />
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

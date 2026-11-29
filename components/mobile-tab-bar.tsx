"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Globe2, LayoutDashboard, Map, UserRound } from "lucide-react";

const items = [
  { href: "/dashboard", label: "Today", icon: LayoutDashboard },
  { href: "/trips", label: "Trips", icon: Map },
  { href: "/globe", label: "Globe", icon: Globe2 },
  { href: "/profile", label: "Profile", icon: UserRound },
];

export default function MobileTabBar() {
  const pathname = usePathname();

  return (
    <nav
      className='fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_24px_-12px_rgba(15,23,42,0.25)] backdrop-blur md:hidden'
      aria-label='Primary navigation'
    >
      <div className='grid grid-cols-4'>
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
              className={`flex min-h-14 flex-col items-center justify-center gap-1 px-1 pt-2 text-[10px] font-medium transition ${
                active
                  ? "text-blue-600"
                  : "text-gray-500 hover:text-gray-900"
              }`}
            >
              <Icon className={`h-5 w-5 ${active ? "stroke-[2.4]" : ""}`} />
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

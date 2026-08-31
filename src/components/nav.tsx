"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import { logoutAction } from "@/lib/actions/logout";

export type NavItem = {
  href: string;
  label: string;
  icon: string;
};

export const MOBILE_NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Home", icon: "🏠" },
  { href: "/progress", label: "Progress", icon: "📈" },
  { href: "/progress-photos", label: "Photos", icon: "📷" },
  { href: "/people", label: "People", icon: "👥" },
];

export const DESKTOP_NAV_ITEMS: NavItem[] = [
  ...MOBILE_NAV_ITEMS,
  { href: "/programs", label: "Programs", icon: "📋" },
  { href: "/calendar", label: "Calendar", icon: "📅" },
  { href: "/history", label: "History", icon: "🕘" },
  { href: "/records", label: "Records", icon: "🏆" },
];

function isActive(pathname: string, href: string) {
  return href === "/dashboard" ? pathname === href : pathname.startsWith(href);
}

export function DesktopNav() {
  const pathname = usePathname();
  return (
    <nav className="hidden w-56 shrink-0 flex-col gap-1 border-r border-border p-4 md:flex">
      <span className="mb-4 px-2 text-sm font-bold">AI Workout Coach</span>
      {DESKTOP_NAV_ITEMS.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className={cn(
            "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition",
            isActive(pathname, item.href)
              ? "bg-surface-raised text-foreground"
              : "text-muted hover:bg-surface-raised"
          )}
        >
          <span>{item.icon}</span>
          {item.label}
        </Link>
      ))}
      <form action={logoutAction} className="mt-auto px-3 pt-4">
        <button type="submit" className="text-xs text-muted underline">
          Log out
        </button>
      </form>
    </nav>
  );
}

export function MobileNav() {
  const pathname = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-10 flex border-t border-border bg-surface md:hidden">
      {MOBILE_NAV_ITEMS.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className={cn(
            "flex flex-1 flex-col items-center gap-0.5 py-2 text-xs",
            isActive(pathname, item.href) ? "text-foreground" : "text-muted"
          )}
        >
          <span className="text-lg">{item.icon}</span>
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

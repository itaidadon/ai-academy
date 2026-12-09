"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, House, Route, Trophy } from "lucide-react";
import { cn } from "@/lib/utils";

/** The app's four places. */
export const TABS = [
  { href: "/", label: "Home", icon: House, match: (p: string) => p === "/" },
  { href: "/course", label: "Course", icon: Route, match: (p: string) => p.startsWith("/lessons") || p.startsWith("/units") || p.startsWith("/projects") || p.startsWith("/course") || p.startsWith("/lab") },
  { href: "/vault", label: "Words", icon: BookOpen, match: (p: string) => p.startsWith("/vault") },
  { href: "/builds", label: "My builds", icon: Trophy, match: (p: string) => p.startsWith("/builds") || p.startsWith("/badges") },
] as const;

/** Phones: a bottom tab bar. Tablet and up: the same links sit in the header (TopLinks). */
export function TabBar() {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="tab-bar fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden">
      <ul className="grid grid-cols-4">
        {TABS.map((t) => {
          const on = t.match(path);
          return (
            <li key={t.label}>
              <Link
                href={t.href}
                aria-current={on ? "page" : undefined}
                className={cn(
                  "flex min-h-14 flex-col items-center justify-center gap-0.5 border-t-[3px] text-[13px] font-bold",
                  on ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
                )}
              >
                <t.icon aria-hidden="true" className="size-5" />
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function TopLinks() {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="hidden sm:block">
      <ul className="flex items-center gap-1">
        {TABS.map((t) => {
          const on = t.match(path);
          return (
            <li key={t.label}>
              <Link
                href={t.href}
                aria-current={on ? "page" : undefined}
                className={cn(
                  // One line always (audit Dec 8: "My builds" wrapped at 768). Tablets (640-1023 px) drop the icons and
                  // use less padding so the header fits; desktops get them back.
                  "inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-md px-2 text-sm font-bold lg:px-3",
                  on ? "bg-brand-soft text-brand-ink" : "text-muted-foreground hover:bg-surface-raised hover:text-foreground"
                )}
              >
                <t.icon aria-hidden="true" className="hidden size-4 lg:block" />
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

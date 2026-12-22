"use client";

import { Globe2, LayoutDashboard, ListChecks, Search, Telescope } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { openSearch } from "@/components/shell/events";
import { isActive } from "@/components/shell/nav-items";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/", label: "Home", icon: LayoutDashboard },
  { href: "/markets", label: "Markets", icon: Globe2 },
  { href: "/screener", label: "Screener", icon: Telescope },
  { href: "/watchlist", label: "Watchlist", icon: ListChecks },
];

/** Thumb-reach navigation for phones: the four most used views plus search. */
export function MobileTabBar() {
  const pathname = usePathname();
  const item = "flex flex-1 flex-col items-center justify-center gap-0.5 text-[10.5px] transition-colors";

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-30 flex border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
    >
      {TABS.map((t) => {
        const active = isActive(pathname, t.href);
        const Icon = t.icon;
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={active ? "page" : undefined}
            className={cn(item, "relative h-14", active ? "text-foreground" : "text-muted-foreground")}
          >
            {active && <span aria-hidden className="absolute inset-x-5 top-0 h-[2px] rounded-full bg-primary" />}
            <Icon className={cn("h-[18px] w-[18px]", active && "text-primary")} />
            {t.label}
          </Link>
        );
      })}
      <button onClick={openSearch} className={cn(item, "h-14 text-muted-foreground")} aria-label="Search or jump to a page">
        <Search className="h-[18px] w-[18px]" />
        Search
      </button>
    </nav>
  );
}

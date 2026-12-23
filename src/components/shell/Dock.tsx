"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { openSearch } from "@/components/shell/events";
import { isActive } from "@/components/shell/nav-items";
import { Icon, type IconName } from "@/components/ui/icon";

const TABS: Array<{ href: string; label: string; icon: IconName }> = [
  { href: "/", label: "Today", icon: "home" },
  { href: "/markets", label: "Markets", icon: "markets" },
  { href: "/screener", label: "Screener", icon: "screener" },
  { href: "/watchlist", label: "Watchlist", icon: "watchlist" },
];

/** Thumb-reach navigation for phones: the four most used pages plus search. */
export function Dock() {
  const pathname = usePathname();
  return (
    <nav className="dock" aria-label="Most used pages">
      {TABS.map((t) => (
        <Link key={t.href} href={t.href} aria-current={isActive(pathname, t.href) ? "page" : undefined}>
          <Icon name={t.icon} size={22} />
          {t.label}
        </Link>
      ))}
      <button type="button" onClick={openSearch}>
        <Icon name="search" size={22} />
        Search
      </button>
    </nav>
  );
}

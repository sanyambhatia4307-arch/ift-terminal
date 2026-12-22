"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { NAV_GROUPS, REFERENCE_ITEMS, isActive, type NavItem } from "@/components/shell/nav-items";
import { cn } from "@/lib/utils";
import { useRecent } from "@/stores/recent";

function NavLink({ item, onNavigate, size }: { item: NavItem; onNavigate?: () => void; size: "sm" | "lg" }) {
  const pathname = usePathname();
  const active = isActive(pathname, item.href);
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative flex items-center rounded-md transition-colors duration-150",
        size === "lg" ? "gap-3 px-3 py-2.5 text-sm" : "gap-2.5 px-2.5 py-[7px] text-[13px]",
        active
          ? "bg-accent/70 text-foreground"
          : "text-muted-foreground hover:bg-accent/40 hover:text-foreground"
      )}
    >
      {active && <span aria-hidden className="absolute inset-y-1.5 left-0 w-[2px] rounded-full bg-primary" />}
      <Icon className={cn("shrink-0", size === "lg" ? "h-4 w-4" : "h-3.5 w-3.5", active && "text-primary")} />
      {item.label}
    </Link>
  );
}

/** The last few stocks opened, so you can hop back without searching again. */
function RecentStocks({ onNavigate, size }: { onNavigate?: () => void; size: "sm" | "lg" }) {
  const pathname = usePathname();
  const items = useRecent((s) => s.items);
  const clear = useRecent((s) => s.clear);
  // Stored in the browser, so render only after mount to match the server HTML.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted || items.length === 0) return null;

  return (
    <div className="flex flex-col gap-px">
      <div className="flex items-center justify-between px-2.5 pb-1">
        <span className="text-[10.5px] font-medium text-muted-foreground/55">Recent</span>
        <button
          onClick={clear}
          className="text-[10px] text-muted-foreground/45 transition-colors hover:text-foreground"
          aria-label="Clear recent stocks"
        >
          clear
        </button>
      </div>
      {items.slice(0, 5).map((r) => {
        const href = `/stock/${encodeURIComponent(r.symbol)}`;
        const active = decodeURIComponent(pathname).toUpperCase() === `/STOCK/${r.symbol}`;
        return (
          <Link
            key={r.symbol}
            href={href}
            onClick={onNavigate}
            title={r.name}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-baseline gap-2 rounded-md transition-colors duration-150",
              size === "lg" ? "px-3 py-2" : "px-2.5 py-[5px]",
              active ? "bg-accent/70 text-foreground" : "text-muted-foreground hover:bg-accent/40 hover:text-foreground"
            )}
          >
            <span className={cn("num shrink-0 text-[11.5px] font-medium", active ? "text-primary" : "text-foreground/80")}>
              {r.symbol}
            </span>
            {r.name && <span className="truncate text-[10.5px] text-muted-foreground/60">{r.name}</span>}
          </Link>
        );
      })}
    </div>
  );
}

/** Grouped navigation shared by the desktop sidebar and the mobile drawer. */
export function NavList({ onNavigate, size = "sm" }: { onNavigate?: () => void; size?: "sm" | "lg" }) {
  return (
    <nav className="flex flex-col gap-4">
      {NAV_GROUPS.map((group) => (
        <div key={group.label} className="flex flex-col gap-px">
          <div className="px-2.5 pb-1 text-[10.5px] font-medium text-muted-foreground/55">{group.label}</div>
          {group.items.map((item) => (
            <NavLink key={item.href} item={item} onNavigate={onNavigate} size={size} />
          ))}
        </div>
      ))}
      <RecentStocks onNavigate={onNavigate} size={size} />
      <div className="flex flex-col gap-px border-t border-border/60 pt-3">
        {REFERENCE_ITEMS.map((item) => (
          <NavLink key={item.href} item={item} onNavigate={onNavigate} size={size} />
        ))}
      </div>
    </nav>
  );
}

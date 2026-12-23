"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AllPages } from "@/components/shell/AllPages";
import { openSearch } from "@/components/shell/events";
import { MarketClock } from "@/components/shell/MarketClock";
import { isActive, TOP_LINKS, TOP_MENUS } from "@/components/shell/nav-items";
import { RouteProgress } from "@/components/shell/RouteProgress";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";

/** The top row. Clear over the sky, solid once the page moves under it. */
export function Header() {
  const pathname = usePathname();
  const [solid, setSolid] = useState(false);
  const [menu, setMenu] = useState<string | null>(null);
  const nav = useRef<HTMLElement>(null);

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => setMenu(null), [pathname]);

  useEffect(() => {
    if (!menu) return;
    const onDown = (e: PointerEvent) => {
      if (!nav.current?.contains(e.target as Node)) setMenu(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setMenu(null);
      nav.current?.querySelector<HTMLElement>(`[data-menu="${menu}"]`)?.focus();
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menu]);

  return (
    <header className={cn("top", solid && "solid")}>
      <RouteProgress />
      <div className="wrap">
        <Link href="/" className="mark" aria-label="IFT, today">
          IFT
        </Link>
        <nav className="nav" ref={nav} aria-label="Main">
          {TOP_LINKS.map((i) => (
            <Link key={i.href} href={i.href} aria-current={isActive(pathname, i.href) ? "page" : undefined}>
              {i.label}
            </Link>
          ))}
          {TOP_MENUS.map((m) => {
            const open = menu === m.label;
            const current = m.groups.some((g) => g.items.some((i) => isActive(pathname, i.href)));
            return (
              <div
                key={m.label}
                onBlur={(e) => {
                  if (open && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget as Node)) setMenu(null);
                }}
              >
                <button
                  type="button"
                  data-menu={m.label}
                  data-current={current || undefined}
                  aria-expanded={open}
                  onClick={() => setMenu(open ? null : m.label)}
                >
                  {m.label}
                  <Icon name="chevron" size={16} />
                </button>
                {open && (
                  <div className="menu fade">
                    {m.groups.map((g) => (
                      <div key={g.label}>
                        {g.label && <h3>{g.label}</h3>}
                        {g.items.map((i) => (
                          <Link
                            key={i.href}
                            href={i.href}
                            onClick={() => setMenu(null)}
                            aria-current={isActive(pathname, i.href) ? "page" : undefined}
                          >
                            {i.label}
                            <small>{i.hint}</small>
                          </Link>
                        ))}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>
        <button type="button" className="find" onClick={openSearch}>
          <Icon name="search" size={18} />
          Search
          <kbd>Cmd K</kbd>
        </button>
        <MarketClock />
        <AllPages />
      </div>
    </header>
  );
}

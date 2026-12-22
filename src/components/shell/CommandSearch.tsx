"use client";

import { ArrowRight, Clock } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { OPEN_SEARCH_EVENT } from "@/components/shell/events";
import { NAV } from "@/components/shell/nav-items";
import { startRouteProgress } from "@/components/shell/RouteProgress";
import { useSymbolSearch } from "@/hooks/queries";
import { useRecent } from "@/stores/recent";

/** Strip Yahoo suffixes so app routes use bare NSE-style symbols. */
function toAppSymbol(symbol: string): string {
  return symbol.replace(/\.(NS|BO)$/, "");
}

function isTyping(target: EventTarget | null) {
  const el = target as HTMLElement | null;
  if (!el) return false;
  return el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName);
}

/**
 * One palette for everything: jump to any page, reopen a recent stock, or
 * search NSE and BSE. Opens with ⌘K / Ctrl+K, with "/" anywhere outside a
 * text field, or from the mobile tab bar.
 */
export function CommandSearch({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const { data: results, isFetching } = useSymbolSearch(query);
  const recent = useRecent((s) => s.items);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        onOpenChange(!open);
      } else if (e.key === "/" && !open && !isTyping(e.target)) {
        e.preventDefault();
        onOpenChange(true);
      }
    };
    const openNow = () => onOpenChange(true);
    document.addEventListener("keydown", down);
    window.addEventListener(OPEN_SEARCH_EVENT, openNow);
    return () => {
      document.removeEventListener("keydown", down);
      window.removeEventListener(OPEN_SEARCH_EVENT, openNow);
    };
  }, [open, onOpenChange]);

  const q = query.trim().toLowerCase();
  const pages = useMemo(
    () =>
      q
        ? NAV.filter((p) => p.label.toLowerCase().includes(q) || p.hint?.toLowerCase().includes(q))
        : NAV,
    [q]
  );
  const recentMatches = useMemo(
    () =>
      (q
        ? recent.filter((r) => r.symbol.toLowerCase().includes(q) || r.name?.toLowerCase().includes(q))
        : recent
      ).slice(0, 5),
    [q, recent]
  );

  const go = (href: string) => {
    onOpenChange(false);
    setQuery("");
    if (href.split("#")[0] !== location.pathname) startRouteProgress();
    router.push(href);
  };

  return (
    <CommandDialog
      open={open}
      onOpenChange={(o) => {
        onOpenChange(o);
        if (!o) setQuery("");
      }}
      shouldFilter={false}
      title="Search and jump"
      description="Search stocks or jump to any page"
    >
      <CommandInput placeholder="Search a stock, or jump to a page…" value={query} onValueChange={setQuery} />
      <CommandList className="max-h-[min(440px,60vh)]">
        <CommandEmpty>
          {q.length < 2 ? "Type at least 2 characters to search stocks." : isFetching ? "Searching…" : "No matches."}
        </CommandEmpty>

        {recentMatches.length > 0 && (
          <CommandGroup heading="Recent">
            {recentMatches.map((r) => (
              <CommandItem
                key={`recent:${r.symbol}`}
                value={`recent:${r.symbol}`}
                onSelect={() => go(`/stock/${encodeURIComponent(r.symbol)}`)}
                className="flex items-center gap-3"
              >
                <Clock className="!h-3.5 !w-3.5 text-muted-foreground" />
                <span className="num text-xs font-medium text-primary">{r.symbol}</span>
                <span className="flex-1 truncate text-xs text-muted-foreground">{r.name}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {results && results.length > 0 && (
          <CommandGroup heading="Stocks and indices">
            {results.map((r) => (
              <CommandItem
                key={`sec:${r.symbol}`}
                value={`sec:${r.symbol}`}
                onSelect={() => go(`/stock/${encodeURIComponent(toAppSymbol(r.symbol))}`)}
                className="flex items-center gap-3"
              >
                <span className="num text-xs font-medium text-primary">{toAppSymbol(r.symbol)}</span>
                <span className="flex-1 truncate text-xs">{r.name}</span>
                <span className="text-[10px] text-muted-foreground">{r.exchange}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {pages.length > 0 && (
          <CommandGroup heading={q ? "Pages" : "Go to"}>
            {pages.map((p) => {
              const Icon = p.icon;
              return (
                <CommandItem
                  key={`page:${p.href}`}
                  value={`page:${p.href}`}
                  onSelect={() => go(p.href)}
                  className="group flex items-center gap-3"
                >
                  <Icon className="!h-3.5 !w-3.5 text-muted-foreground group-data-[selected=true]:text-primary" />
                  <span className="text-xs font-medium">{p.label}</span>
                  <span className="hidden flex-1 truncate text-[11px] text-muted-foreground sm:block">{p.hint}</span>
                  <ArrowRight className="ml-auto !h-3 !w-3 text-muted-foreground opacity-0 group-data-[selected=true]:opacity-100" />
                </CommandItem>
              );
            })}
          </CommandGroup>
        )}
      </CommandList>
      <div className="num hidden items-center gap-4 border-t border-border px-3 py-2 text-[10px] text-muted-foreground sm:flex">
        <span>
          <kbd className="rounded-sm border border-border px-1">↑</kbd>{" "}
          <kbd className="rounded-sm border border-border px-1">↓</kbd> move
        </span>
        <span>
          <kbd className="rounded-sm border border-border px-1">↵</kbd> open
        </span>
        <span>
          <kbd className="rounded-sm border border-border px-1">esc</kbd> close
        </span>
        <span className="ml-auto">
          <kbd className="rounded-sm border border-border px-1">/</kbd> or{" "}
          <kbd className="rounded-sm border border-border px-1">⌘K</kbd> opens this anywhere
        </span>
      </div>
    </CommandDialog>
  );
}

"use client";

import { Command } from "cmdk";
import { useRouter } from "next/navigation";
import { Dialog } from "radix-ui";
import { useEffect, useMemo, useRef, useState } from "react";
import { OPEN_SEARCH_EVENT } from "@/components/shell/events";
import { NAV } from "@/components/shell/nav-items";
import { startRouteProgress } from "@/components/shell/RouteProgress";
import { Change } from "@/components/ui/change";
import { Icon } from "@/components/ui/icon";
import { useIndices, useQuotes, useSymbolSearch } from "@/hooks/queries";
import { INDEX_YAHOO } from "@/lib/data/index-symbols";
import { indexLabel, tidyName } from "@/lib/names";
import { useRecent } from "@/stores/recent";

/** Indices with a page of their own. One of them goes by two symbols. */
const INDICES = Object.keys(INDEX_YAHOO).filter((s) => s !== "NIFTY MIDCAP SELECT");

function isTyping(target: EventTarget | null) {
  const el = target as HTMLElement | null;
  if (!el) return false;
  return el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName);
}

function Row({
  value,
  name,
  detail,
  right,
  onSelect,
}: {
  value: string;
  name: string;
  detail?: string;
  right?: React.ReactNode;
  onSelect: () => void;
}) {
  return (
    <Command.Item
      value={value}
      onSelect={onSelect}
      className="flex min-h-11 cursor-pointer items-center gap-4 rounded px-3 py-2 data-[selected=true]:bg-lift"
    >
      <span className="min-w-0 flex-1 truncate font-medium">
        {name}
        {detail && <small className="ml-2 text-[13px] font-normal text-second">{detail}</small>}
      </span>
      {right && <span className="shrink-0 text-[14px]">{right}</span>}
    </Command.Item>
  );
}

const GROUP =
  "[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:text-[13px] [&_[cmdk-group-heading]]:text-second";

/**
 * One box for everything: jump to any page, reopen a recent stock, or search
 * NSE and BSE. Opens with Cmd K or Ctrl K, with "/" anywhere outside a text
 * field, and from the phone dock.
 */
export function CommandSearch() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const { data: results, isFetching, isError } = useSymbolSearch(query);
  const { data: indices } = useIndices();
  const recent = useRecent((s) => s.items);
  const clearRecent = useRecent((s) => s.clear);

  // No button on the page belongs to this box, so it remembers where the focus was and gives it back.
  const from = useRef<HTMLElement | null>(null);
  const shown = useRef(open);
  shown.current = open;

  useEffect(() => {
    const openNow = () => {
      from.current = document.activeElement as HTMLElement | null;
      setOpen(true);
    };
    const down = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        if (shown.current) setOpen(false);
        else openNow();
      } else if (e.key === "/" && !isTyping(e.target)) {
        e.preventDefault();
        openNow();
      }
    };
    document.addEventListener("keydown", down);
    window.addEventListener(OPEN_SEARCH_EVENT, openNow);
    return () => {
      document.removeEventListener("keydown", down);
      window.removeEventListener(OPEN_SEARCH_EVENT, openNow);
    };
  }, []);

  const q = query.trim().toLowerCase();
  const pages = useMemo(
    () => (q ? NAV.filter((p) => `${p.label} ${p.hint}`.toLowerCase().includes(q)) : NAV),
    [q]
  );
  const recentMatches = useMemo(
    () => (q ? recent.filter((r) => `${r.symbol} ${r.name ?? ""}`.toLowerCase().includes(q)) : recent).slice(0, 5),
    [q, recent]
  );
  const indexMatches = useMemo(
    () =>
      q.length < 2
        ? []
        : INDICES.map((symbol) => {
            const live = indices?.all.find((i) => i.symbol === symbol);
            return { symbol, name: indexLabel(symbol), full: live?.name ?? "", change: live?.changePercent };
          })
            .filter((i) => `${i.symbol} ${i.name} ${i.full}`.toLowerCase().includes(q))
            .slice(0, 4),
    [q, indices]
  );
  const { data: quotes } = useQuotes(open ? recentMatches.map((r) => r.symbol) : []);
  const changeOf = (symbol: string) => quotes?.find((x) => x.symbol === symbol)?.changePercent;

  const go = (href: string) => {
    setOpen(false);
    setQuery("");
    if (href !== location.pathname) startRouteProgress();
    router.push(href);
  };

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) setQuery("");
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[#101d3899] data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content
          aria-describedby={undefined}
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            from.current?.focus({ preventScroll: true });
          }}
          className="fixed top-3 left-1/2 z-50 w-[calc(100%-1.5rem)] max-w-[620px] -translate-x-1/2 overflow-hidden rounded-lg bg-white text-ink shadow-[0_30px_90px_-20px_#101d3899] outline-none sm:top-[12vh]"
        >
          <Dialog.Title className="sr-only">Search a stock, index or page</Dialog.Title>
          <Command shouldFilter={false} loop label="Search results">
            <div className="flex items-center gap-3 border-b px-5">
              <Icon name="search" />
              <Command.Input
                value={query}
                onValueChange={setQuery}
                placeholder="Search a stock, index or page"
                className="h-[62px] w-full bg-transparent text-[18px] outline-none"
              />
              <Dialog.Close className="grid h-11 w-11 shrink-0 place-items-center sm:hidden" aria-label="Close search">
                <Icon name="close" />
              </Dialog.Close>
            </div>
            <Command.List className="max-h-[min(460px,62dvh)] overflow-y-auto overscroll-contain p-2">
              <Command.Empty className="px-3 py-5">
                {q.length < 2
                  ? "Type two letters or more to search stocks."
                  : isFetching
                    ? "Searching"
                    : isError
                      ? "The search did not go through. Try again in a moment."
                      : `Nothing matches "${query.trim()}". Try a company name or its NSE symbol.`}
              </Command.Empty>

              {recentMatches.length > 0 && (
                <Command.Group
                  className={GROUP}
                  heading={
                    <span className="flex justify-between">
                      Recent
                      <button
                        type="button"
                        aria-label="Clear recent stocks"
                        className="underline decoration-[var(--axis)] underline-offset-4 hover:text-ink"
                        onClick={clearRecent}
                      >
                        Clear
                      </button>
                    </span>
                  }
                >
                  {recentMatches.map((r) => {
                    const name = r.name ? tidyName(r.name, r.symbol) : indexLabel(r.symbol);
                    const c = changeOf(r.symbol);
                    return (
                      <Row
                        key={r.symbol}
                        value={`recent:${r.symbol}`}
                        name={name}
                        detail={name === r.symbol ? undefined : r.symbol}
                        right={c !== undefined ? <Change value={c} /> : undefined}
                        onSelect={() => go(`/stock/${encodeURIComponent(r.symbol)}`)}
                      />
                    );
                  })}
                </Command.Group>
              )}

              {(indexMatches.length > 0 || (results && results.length > 0)) && (
                <Command.Group className={GROUP} heading="Stocks and indices">
                  {indexMatches.map((i) => (
                    <Row
                      key={i.symbol}
                      value={`index:${i.symbol}`}
                      name={i.name}
                      detail="Index"
                      right={i.change !== undefined ? <Change value={i.change} /> : undefined}
                      onSelect={() => go(`/stock/${encodeURIComponent(i.symbol)}`)}
                    />
                  ))}
                  {results?.map((r) => (
                    <Row
                      key={r.symbol}
                      value={`stock:${r.symbol}`}
                      name={tidyName(r.name, r.symbol)}
                      detail={r.symbol}
                      right={<span className="text-[13px] text-second">{r.exchange}</span>}
                      onSelect={() => go(`/stock/${encodeURIComponent(r.symbol)}`)}
                    />
                  ))}
                </Command.Group>
              )}

              {pages.length > 0 && (
                <Command.Group className={GROUP} heading="Pages">
                  {pages.map((p) => (
                    <Row key={p.href} value={`page:${p.href}`} name={p.label} detail={p.hint} onSelect={() => go(p.href)} />
                  ))}
                </Command.Group>
              )}
            </Command.List>
          </Command>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

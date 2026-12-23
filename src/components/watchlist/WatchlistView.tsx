"use client";

import { useMemo, useState } from "react";
import { PageHeader } from "@/components/shell/PageHeader";
import { changeWords } from "@/components/ui/change";
import { Skeleton, SkeletonRows } from "@/components/ui/skeleton";
import { SymbolPicker } from "@/components/ui/symbol-picker";
import { dayWords, useLiveQuotes, useSaved } from "@/components/portfolio/live";
import { listWords } from "@/components/portfolio/positions";
import { Removed } from "@/components/portfolio/remove";
import { direction, fmt, fmtTime } from "@/lib/format";
import { tidyName } from "@/lib/names";
import { useAlerts } from "@/stores/alerts";
import { useWatchlist } from "@/stores/watchlist";
import type { StockQuote } from "@/types/market";
import { Alerts, alertStates, type AlertState } from "./Alerts";
import { FollowTable } from "./FollowTable";
import { nameOf } from "./name";
import { Signals } from "./Signals";

const NONE: string[] = [];

/** The best, the worst and the average day, in words. */
function daySentence(quotes: StockQuote[]): string {
  const s = [...quotes].sort((a, b) => b.changePercent - a.changePercent);
  const best = s[0];
  const worst = s[s.length - 1];
  const name = (q: StockQuote) => nameOf(q.symbol, q.name);
  const by = (q: StockQuote) => changeWords(q.changePercent);
  if (s.length === 1) return `${name(best)} is ${by(best)}, at ${fmt(best.last)}.`;
  const top =
    direction(best.changePercent) === "up"
      ? `${name(best)} rose the most, ${by(best)}.`
      : `None rose. ${name(best)} held up best, ${by(best)}.`;
  const low =
    direction(worst.changePercent) === "down"
      ? `${name(worst)} fell the most, ${by(worst)}.`
      : `None fell. ${name(worst)} did least, ${by(worst)}.`;
  const average = s.reduce((a, q) => a + q.changePercent, 0) / s.length;
  return `${top} ${low} On average the ${s.length} are ${changeWords(average)}.`;
}

function reachedSentence(reached: AlertState[]): string {
  if (reached.length === 1) {
    const [a] = reached;
    return `Alert reached: ${a.name} is at ${fmt(a.last)}, and you asked for ${a.direction} ${fmt(a.price)}.`;
  }
  return `${reached.length} alerts reached: ${listWords([...new Set(reached.map((a) => a.name))])}.`;
}

export function WatchlistView() {
  const saved = useSaved();
  const followed = useWatchlist((s) => s.symbols);
  const follow = useWatchlist((s) => s.add);
  const unfollow = useWatchlist((s) => s.remove);
  const alerts = useAlerts((s) => s.alerts);
  const [removed, setRemoved] = useState<{ symbol: string; name: string; at: number } | null>(null);
  const [added, setAdded] = useState("");

  // Before the saved list is read, the store still holds its starting list.
  const symbols = saved ? followed : NONE;
  // An alert stays live after you stop following its stock.
  const asked = useMemo(() => (saved ? [...new Set([...followed, ...alerts.map((a) => a.symbol)])] : NONE), [saved, followed, alerts]);
  const live = useLiveQuotes(asked);
  const states = useMemo(() => alertStates(alerts, live), [alerts, live]);
  const reached = states.filter((a) => a.reached);
  const reachedNote = reached.length > 0 && (
    <span role="status">
      {reachedSentence(reached)}{" "}
      <a className="underline underline-offset-4" href="#alerts">
        See alerts
      </a>
    </span>
  );

  const onAdd = (symbol: string, name: string) => {
    follow(symbol);
    setRemoved(null);
    setAdded(`Added ${tidyName(name, symbol)} to the end of the list.`);
  };
  const undo = () => {
    // Back to the place it had, which the store's own add cannot do.
    if (removed && !followed.includes(removed.symbol)) {
      useWatchlist.setState({ symbols: followed.toSpliced(removed.at, 0, removed.symbol) });
    }
    setRemoved(null);
  };

  if (saved && !symbols.length) {
    return (
      <>
        <PageHeader title="Watchlist" subtitle={reachedNote || "The stocks you want to keep an eye on."} />
        <div className="ground wrap">
          {removed && (
            <p className="mt-6">
              <Removed name={removed.name} onUndo={undo} />
            </p>
          )}
          <div className="row first">
            <p className="brief c6">
              Follow a stock to see its day line, price and 52 week range here and on Today, and to set a price alert. The list is saved
              only in this browser.
            </p>
            <SymbolPicker label="Follow your first stock" className="c6" onPick={onAdd} />
          </div>
          {alerts.length > 0 && <Alerts symbols={symbols} states={states} live={live} />}
        </div>
      </>
    );
  }

  const loading = !saved || live.first;
  const quotes = symbols.flatMap((s) => live.of(s) ?? []);
  const missing = live.waiting ? 0 : symbols.length - quotes.length;
  const up = quotes.filter((q) => direction(q.changePercent) === "up").length;

  return (
    <>
      <PageHeader
        title="Watchlist"
        big={loading ? <span className="wait h-[.8em] w-[3em] max-w-full" /> : quotes.length ? `${up} of ${quotes.length}` : "n/a"}
        move={
          loading ? (
            <span className="wait h-[1.3em] w-[15em] max-w-full" />
          ) : quotes.length ? (
            `${quotes.length === 1 ? "stock" : "stocks"} you follow rose ${dayWords(quotes)}`
          ) : (
            "Prices did not load for the stocks you follow."
          )
        }
        subtitle={reachedNote || (!loading && alerts.length > 0 && "No price alert has been reached.")}
      />
      <div className="ground wrap">
        {(loading || quotes.length > 0) && (
          <div className="row first">
            {loading ? (
              <>
                <div className="c7 space-y-3" aria-hidden>
                  <Skeleton className="h-7 w-[84%]" />
                  <Skeleton className="h-7 w-[70%]" />
                </div>
                <Skeleton className="c5 h-24" />
              </>
            ) : (
              <>
                <p className="brief c7">{daySentence(quotes)}</p>
                <Signals quotes={quotes} className="c5" />
              </>
            )}
          </div>
        )}

        <section className="row near">
          <div className="c12">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
              <div>
                <h2>Stocks you follow</h2>
                <p className="hint mt-2" role="status">
                  {added || "In the order you added them. The list is saved only in this browser."}
                </p>
              </div>
              <SymbolPicker label="Add a stock" className="w-full min-[821px]:w-80" exclude={symbols} onPick={onAdd} />
            </div>
            {loading ? (
              <SkeletonRows rows={symbols.length || 6} height={62} className="pt-7" />
            ) : (
              <>
                <FollowTable
                  symbols={symbols}
                  live={live}
                  removed={removed}
                  onUndo={undo}
                  onRemove={(symbol, name, at) => {
                    unfollow(symbol);
                    setAdded("");
                    setRemoved({ symbol, name, at });
                  }}
                />
                {missing > 0 && (
                  <p className="mt-5">
                    {missing === 1 ? "One price" : `${missing} prices`} did not load.{" "}
                    <button type="button" className="link min-h-11" disabled={live.busy} onClick={live.retry}>
                      {live.busy ? "Trying…" : "Try again"}
                    </button>
                  </p>
                )}
                <p className="cap mt-4">
                  {quotes.length > 0 && live.updatedAt > 0 && `Updated at ${fmtTime(live.updatedAt)}. `}Prices refresh every 45 seconds and can be up to 15
                  minutes late.
                </p>
              </>
            )}
          </div>
        </section>

        {saved && <Alerts symbols={symbols} states={states} live={live} />}
      </div>
    </>
  );
}

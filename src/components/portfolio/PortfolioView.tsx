"use client";

import { useMemo, useState } from "react";
import { PageHeader } from "@/components/shell/PageHeader";
import { changeWords } from "@/components/ui/change";
import { FlashValue } from "@/components/ui/flash";
import { Section } from "@/components/ui/section";
import { SkeletonRows } from "@/components/ui/skeleton";
import { fmtTime } from "@/lib/format";
import { usePortfolio, type Holding } from "@/stores/portfolio";
import { HoldingForm } from "./HoldingForm";
import { Gain, HoldingsTable } from "./HoldingsTable";
import { dayWords, useLiveQuotes, useSaved } from "./live";
import { listWords, positionsOf, rupees, totalsOf } from "./positions";
import { Removed } from "./remove";
import { Spread } from "./Spread";

export function PortfolioView() {
  const saved = useSaved();
  const holdings = usePortfolio((s) => s.holdings);
  const add = usePortfolio((s) => s.add);
  const remove = usePortfolio((s) => s.remove);
  const [removed, setRemoved] = useState<{ holding: Holding; name: string; at: number } | null>(null);

  const symbols = useMemo(() => [...new Set(holdings.map((h) => h.symbol))], [holdings]);
  const live = useLiveQuotes(symbols);
  const rows = useMemo(() => positionsOf(holdings, live), [holdings, live]);
  const totals = useMemo(() => totalsOf(rows), [rows]);

  const undo = () => {
    if (removed) add({ symbol: removed.holding.symbol, qty: removed.holding.qty, avgPrice: removed.holding.avgPrice });
    setRemoved(null);
  };

  if (saved && !holdings.length) {
    return (
      <>
        <PageHeader title="Portfolio" subtitle="What your shares are worth now, and what you have made on them." />
        <div className="ground wrap">
          {removed && (
            <p className="mt-6">
              <Removed name={removed.name} onUndo={undo} />
            </p>
          )}
          <div className="row first">
            <p className="brief c5">
              Add the shares you own and what you paid. You will see their value today, your profit or loss, and how much depends on
              any one company or sector.
            </p>
            <Section title="Add your first holding" className="c7">
              <HoldingForm onAdded={() => setRemoved(null)} />
            </Section>
          </div>
        </div>
      </>
    );
  }

  const loading = !saved || live.first;
  const missing = live.waiting ? [] : rows.filter((p) => !p.quote).map((p) => p.name);
  const known = totals.priced > 0;
  const when = dayWords(rows.flatMap((p) => (p.quote ? [p.quote] : [])));
  const total = Math.abs(totals.profit) < 0.005
    ? "You are level with what you paid."
    : `Total ${totals.profit > 0 ? "profit" : "loss"} ${rupees(Math.abs(totals.profit))}, ${changeWords(totals.profitPct)} on what you paid.`;

  return (
    <>
      <PageHeader
        title="Portfolio"
        big={
          loading ? (
            <span className="wait h-[.8em] w-[4.2em] max-w-full" />
          ) : known ? (
            <FlashValue value={totals.value}>{rupees(totals.value)}</FlashValue>
          ) : (
            "n/a"
          )
        }
        move={
          loading ? (
            <span className="wait h-[1.3em] w-[15em] max-w-full" />
          ) : known ? (
            <>
              <Gain value={totals.day} />, {changeWords(totals.dayPct)} {when}. {total}
            </>
          ) : (
            "Prices did not load, so the value is not known right now."
          )
        }
        subtitle={saved && `You paid ${rupees(totals.invested)} for ${rows.length === 1 ? "one holding" : `${rows.length} holdings`}.`}
      />
      <div className="ground wrap">
        <div className="row first">
          <Section title="Your holdings" className="c12" right={saved && <a href="#add">Add a holding</a>}>
            {loading ? (
              <SkeletonRows rows={rows.length || 4} height={48} className="pt-7" />
            ) : (
              <>
                <HoldingsTable
                  rows={rows}
                  totals={totals}
                  waiting={live.waiting}
                  removed={removed}
                  onUndo={undo}
                  onRemove={(p, at) => {
                    remove(p.id);
                    setRemoved({ holding: { id: p.id, symbol: p.symbol, qty: p.qty, avgPrice: p.avgPrice }, name: p.name, at });
                  }}
                />
                {missing.length > 0 && (
                  <p className="mt-5 max-w-[76ch]">
                    The price of {listWords(missing)} did not load. {missing.length === 1 ? "It is" : "They are"} counted at what you
                    paid and left out of the profit figures.{" "}
                    <button type="button" className="link min-h-11" disabled={live.busy} onClick={live.retry}>
                      {live.busy ? "Trying…" : "Try again"}
                    </button>
                  </p>
                )}
                <p className="cap mt-4 max-w-[90ch]">
                  {known && live.updatedAt > 0 && `Updated at ${fmtTime(live.updatedAt)}. `}Prices can be up to 15 minutes late. Profit leaves out brokerage, tax,
                  and share splits or bonus shares.
                </p>
              </>
            )}
          </Section>
        </div>
        {saved && (
          <div className="row near">
            <Section title="Add a holding" id="add" className="c12 stop">
              <HoldingForm onAdded={() => setRemoved(null)} />
            </Section>
          </div>
        )}
        {!loading && <Spread rows={rows} total={totals.value} />}
      </div>
    </>
  );
}

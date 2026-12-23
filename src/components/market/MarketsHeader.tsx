"use client";

import { useBreadth } from "@/components/market/breadth";
import { PageHeader } from "@/components/shell/PageHeader";
import { Change } from "@/components/ui/change";
import { useMarketStatus, useMovers } from "@/hooks/queries";
import { companyName } from "@/lib/names";
import type { Mover } from "@/types/market";

/** How many of the fifty are up, with the best and the worst of them. */
export function MarketsHeader() {
  const { data } = useMovers();
  const { data: status } = useMarketStatus();
  const { up, total, loading } = useBreadth();
  const name = (m: Mover | undefined) => (m ? companyName(m.symbol, m.name) : "");
  const best = data?.gainers[0];
  const worst = data?.losers[0];

  return (
    <PageHeader
      title="Markets"
      big={total ? `${up} of ${total}` : loading ? "\u00a0" : undefined}
      move={
        total
          ? `stocks in the Nifty 50 ${status?.isOpen ? "are" : "closed"} up`
          : loading
            ? "\u00a0"
            : "Prices for the Nifty 50 are not loading. They refresh on their own every minute."
      }
      subtitle={
        best && worst ? (
          <>
            {name(best)} is the best of them at <Change value={best.changePercent} />, and {name(worst)} the weakest at{" "}
            <Change value={worst.changePercent} />.
          </>
        ) : undefined
      }
    />
  );
}

"use client";

import { PageHeader } from "@/components/shell/PageHeader";
import { Change } from "@/components/ui/change";
import { useMarketStatus, useMovers } from "@/hooks/queries";
import { companyName } from "@/lib/names";
import type { Mover } from "@/types/market";

/** How many of the fifty are up, with the best and the worst of them. */
export function MarketsHeader() {
  const { data } = useMovers();
  const { data: status } = useMarketStatus();
  const up = data?.advances ?? 0;
  const total = up + (data?.declines ?? 0) + (data?.unchanged ?? 0);
  const name = (m: Mover | undefined) => (m ? companyName(m.symbol, m.name) : "");
  const best = data?.gainers[0];
  const worst = data?.losers[0];

  return (
    <PageHeader
      title="Markets"
      big={total ? `${up} of ${total}` : "n/a"}
      move={status?.isOpen ? "stocks in the Nifty 50 are up" : "stocks in the Nifty 50 closed up"}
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

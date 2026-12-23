"use client";

import { useMemo } from "react";
import { MarketMap, type MapItem } from "@/components/market/MarketMap";
import { Change } from "@/components/ui/change";
import { Section } from "@/components/ui/section";
import { Skeleton } from "@/components/ui/skeleton";
import { useConstituents } from "@/hooks/queries";
import { heat } from "@/lib/colour";
import { NIFTY50 } from "@/lib/data/nifty50";
import { fmtInr, fmtInrCompact, fmtPct } from "@/lib/format";
import { companyName, companySector, shortName } from "@/lib/names";

/** Last known values in rupees, so the map has its shape before live ones arrive. */
const CAPS = new Map(NIFTY50.map((c) => [c.symbol, c.cap * 1e12]));

const mapHeight = (w: number) => (w < 600 ? 760 : w < 1000 ? 540 : 560);

export function HeatKey() {
  return (
    <div className="key" role="img" aria-label="Colour key: red is down 2% or more, grey is unchanged, green is up 2% or more">
      Down 2%
      <span>
        {[-2, -1.2, -0.5, 0, 0.5, 1.2, 2].map((p) => (
          <i key={p} style={{ background: heat(p).bg }} />
        ))}
      </span>
      Up 2%
    </div>
  );
}

/** The Nifty 50 by size, sector and today's move. */
export function HeatMap({ title = "Market map" }: { title?: string }) {
  const { data, isLoading } = useConstituents("NIFTY 50");
  const items = useMemo<MapItem[]>(() => {
    return (data?.stocks ?? []).map((s) => {
      const name = companyName(s.symbol, s.name);
      return {
        symbol: s.symbol,
        name,
        short: shortName(s.symbol, name),
        size: s.marketCap || CAPS.get(s.symbol) || 1e12,
        group: companySector(s.symbol),
        paint: heat(s.changePercent),
        value: fmtPct(s.changePercent),
        price: fmtInr(s.last),
        card: [
          ["Price", fmtInr(s.last)],
          ["Today", <Change key="c" value={s.changePercent} />],
          ...(s.marketCap ? [["Market value", fmtInrCompact(s.marketCap)] as [string, string]] : []),
        ],
      };
    });
  }, [data]);

  return (
    <Section title={title} right={<HeatKey />}>
      {isLoading ? (
        <Skeleton className="h-[760px] sm:h-[560px]" />
      ) : items.length === 0 ? (
        <p className="hint">Prices for the Nifty 50 are not loading. They refresh on their own every minute.</p>
      ) : (
        <>
          <MarketMap
            items={items}
            height={mapHeight}
            label="Nifty 50 stocks by sector. Size is market value and colour is the change today."
          />
          <p className="hint mt-3">
            Bigger blocks are bigger companies. {items.length} stocks from the Nifty 50, grouped by sector.
          </p>
        </>
      )}
    </Section>
  );
}

"use client";

import Link from "next/link";
import { useState } from "react";
import type { CommodityRow } from "@/app/api/commodities/route";
import { PriceCanvas, ReadLine } from "@/components/chart/PriceCanvas";
import { NewsItems } from "@/components/market/NewsList";
import { RANGE_OPTIONS, rangeOf, type RangeKey } from "@/components/stock/ranges";
import { Bars } from "@/components/ui/bars";
import { Change } from "@/components/ui/change";
import { stockHref } from "@/components/ui/link-row";
import { Seg } from "@/components/ui/seg";
import { Skeleton, SkeletonRows } from "@/components/ui/skeleton";
import { useAnalysis, useChart, useNews } from "@/hooks/queries";
import { fmt, fmtChange, fmtDate, fmtDay, fmtTime } from "@/lib/format";

const NEWS: Record<string, string> = {
  "CL=F": "WTI crude price India",
  "INR=X": "rupee dollar exchange rate",
};

/** What a row opens to: chart, reading, headlines and the way to its full page. */
export function CommodityPart({ row }: { row: CommodityRow }) {
  const symbol = row.appSymbol ?? row.symbol;
  const money = row.currency === "USD" ? `US dollars ${row.unit}` : `rupees ${row.unit}`;
  return (
    <>
      <div className="row mt-0!">
        <div className="c8">
          <Chart symbol={symbol} name={row.label} money={money} />
        </div>
        <div className="c4">
          <Reading symbol={symbol} />
        </div>
      </div>
      <div className="row mt-10!">
        <div className="c8">
          <h3 className="mb-2">{row.label} in the news</h3>
          <Headlines query={NEWS[row.symbol] ?? `${row.label} price India`} />
        </div>
        <div className="c4">
          <h3 className="mb-1">In {money}</h3>
          <dl className="list">
            <Item name="Price" value={fmt(row.last, row.last < 10 ? 3 : 2)} />
            <Item name="Change since the previous close" value={fmtChange(row.change, row.last < 10 ? 3 : 2)} />
            <Item name="Day range" value={row.low !== undefined ? `${fmt(row.low)} to ${fmt(row.high)}` : "n/a"} />
            <Item
              name="52 week range"
              value={row.yearLow !== undefined ? `${fmt(row.yearLow)} to ${fmt(row.yearHigh)}` : "n/a"}
            />
          </dl>
          <Link className="btn mt-4" href={stockHref(symbol)}>
            Open the full page
          </Link>
        </div>
      </div>
    </>
  );
}

function Chart({ symbol, name, money }: { symbol: string; name: string; money: string }) {
  const [key, setKey] = useState<RangeKey>("6M");
  const [at, setAt] = useState<number | null>(null);
  const spec = rangeOf(key);
  const { data, isLoading, isError } = useChart(symbol, spec.range, spec.interval);
  const candles = data?.candles ?? [];
  const intraday = key === "1D" || key === "5D";
  const when = (t: number) => (key === "1D" ? fmtTime(t) : intraday ? `${fmtDay(t)}, ${fmtTime(t)}` : fmtDate(t));

  return (
    <>
      <div className="tools pb-3">
        <Seg
          label="Range"
          options={RANGE_OPTIONS}
          value={key}
          onChange={(k) => {
            setAt(null);
            setKey(k);
          }}
        />
        <span className="cap">In {money}</span>
      </div>
      <ReadLine
        candle={at !== null ? candles[at] : undefined}
        before={at !== null && at > 0 ? candles[at - 1]?.close : undefined}
        time={when}
        hint="Point at the chart to read any bar. On a phone, press and hold."
      />
      {isLoading ? (
        <Skeleton className="h-[300px] w-full md:h-[380px]" />
      ) : candles.length > 1 ? (
        <PriceCanvas
          candles={candles}
          intraday={intraday}
          onRead={setAt}
          label={`${name} in ${money}, ${key} range`}
          className="h-[300px] md:h-[380px]"
        />
      ) : (
        <p className="hint flex h-[300px] items-center md:h-[380px]">
          {isError
            ? "The price history did not load. Choose another range, or try again in a minute."
            : "There are no prices for this range yet. Try a longer one."}
        </p>
      )}
    </>
  );
}

function Reading({ symbol }: { symbol: string }) {
  const { data: a, isLoading } = useAnalysis(symbol);
  if (isLoading) return <SkeletonRows rows={9} height={40} />;
  if (!a) {
    return (
      <>
        <h3>Score</h3>
        <p className="hint mt-2">There is no score for this one. It needs about a year of daily prices.</p>
      </>
    );
  }
  const t = a.technicals;
  // The feed repeats the AI sentence in both lists, and it is already shown above them.
  const own = (list: string[]) => list.filter((s) => !s.startsWith("AI view:"));
  const parts = a.pillars
    .filter((p) => p.available)
    .map((p) => {
      const score = p.key === "risk" ? 100 - p.score : p.score;
      return { key: p.key, name: p.key === "risk" ? "Safety" : p.name, value: score, text: String(score) };
    });
  const good = own(a.drivers);
  const bad = own(a.risks);
  return (
    <>
      <h3>Score</h3>
      <p className="call sm mt-2 mb-1!">{a.overallScore} out of 100</p>
      <p className="hint">
        {a.stance}, with {a.confidence} confidence. It rests on price and headlines alone, because there are no
        company accounts to read.
      </p>
      {parts.length > 0 && (
        <div className="mt-3">
          <Bars items={parts} max={100} label="Parts of the score, out of 100" />
        </div>
      )}
      <p className="mt-3 text-pretty">{a.narrative}</p>
      {good.length > 0 && <p className="hint mt-3">For it: {good.join(". ")}.</p>}
      {bad.length > 0 && <p className="hint mt-3">To watch: {bad.join(". ")}.</p>}
      <dl className="list mt-3">
        <Item name="1 month" value={<Change value={t.return1M} digits={1} />} />
        <Item name="3 months" value={<Change value={t.return3M} digits={1} />} />
        <Item name="Support" value={fmt(t.support)} />
        <Item name="Resistance" value={fmt(t.resistance)} />
      </dl>
      <p className="cap mt-2">
        {a.narrativeSource === "ai" ? "The sentence is written by an AI model. " : ""}Not investment advice.
      </p>
    </>
  );
}

function Headlines({ query }: { query: string }) {
  const { data, isLoading } = useNews(query);
  if (isLoading) return <SkeletonRows rows={6} height={64} />;
  if (!data?.length) return <p className="hint">No headlines came back. They are asked for again every five minutes.</p>;
  return (
    <div className="small-news [&_b]:line-clamp-3 min-[821px]:[&>.news]:grid min-[821px]:[&>.news]:grid-cols-2 min-[821px]:[&>.news]:gap-x-10">
      <NewsItems items={data.slice(0, 10)} lead={false} />
    </div>
  );
}

function Item({ name, value }: { name: string; value: React.ReactNode }) {
  return (
    <div>
      <dt>{name}</dt>
      <dd>{value}</dd>
    </div>
  );
}

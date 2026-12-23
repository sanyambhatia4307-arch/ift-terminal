"use client";

import Link from "next/link";
import type { Stock } from "@/components/compare/use-compare";
import { Change } from "@/components/ui/change";
import { stockHref } from "@/components/ui/link-row";
import { fmt, fmtInr, fmtInrCompact, fmtPct } from "@/lib/format";
import { RATINGS, sectorLabel } from "@/lib/names";
import type { FundamentalsData, StockQuote } from "@/types/market";

const share = (v: number | undefined | null, digits = 1) => (v != null ? fmtPct(v * 100, false, digits) : "n/a");

function target(f: FundamentalsData, q?: StockQuote) {
  const t = f.targetMeanPrice;
  if (t == null) return "n/a";
  const gap = q?.last ? (t / q.last - 1) * 100 : null;
  return (
    <>
      {fmtInr(t)}
      {gap !== null && (
        <span className="cap block">
          {fmt(Math.abs(gap), 1)}% {gap >= 0 ? "above" : "below"} the price
        </span>
      )}
    </>
  );
}

function view(f: FundamentalsData) {
  const v = f.recommendationKey && RATINGS[f.recommendationKey];
  if (!v) return "n/a";
  return (
    <>
      {v}
      {f.numberOfAnalysts ? <span className="cap block">{f.numberOfAnalysts} analysts</span> : null}
    </>
  );
}

/** Name, what it means in a few words, and how to read it from the feed. */
const MEASURES: Array<[string, string, (f: FundamentalsData, q?: StockQuote) => React.ReactNode]> = [
  ["Sector", "What it does", (f) => (f.sector ? sectorLabel(f.sector) : "n/a")],
  ["Market value", "All its shares at today's price", (f) => fmtInrCompact(f.marketCap)],
  ["P/E", "Price against a year of profit", (f) => fmt(f.trailingPE)],
  ["P/B", "Price against its net assets", (f) => fmt(f.priceToBook)],
  ["Return on equity", "Profit on shareholders' money", (f) => share(f.returnOnEquity)],
  ["Net margin", "Profit kept from each sale", (f) => share(f.profitMargin)],
  ["Revenue growth", "Against the same quarter last year", (f) => <Change value={f.revenueGrowth != null ? f.revenueGrowth * 100 : null} digits={1} />],
  // The feed gives debt as a percentage of equity.
  ["Debt to equity", "Debt for each rupee of net assets", (f) => (f.debtToEquity != null ? fmt(f.debtToEquity / 100) : "n/a")],
  // The feed gives the yield as a fraction: 0.019 is 1.9%.
  ["Dividend yield", "Dividends against the price", (f) => share(f.dividendYield, 2)],
  ["Beta", "Swings against the market, which is 1", (f) => fmt(f.beta)],
  ["Average target", "Where analysts see the price", target],
  ["Analysts' view", "Their average rating", view],
];

const WIDTH: Record<number, string> = { 1: "max-w-[600px]", 2: "max-w-[860px]", 3: "max-w-[1120px]" };
const FIRST = "sticky left-0 z-[1] bg-background max-[820px]:!w-[142px] max-[820px]:min-w-[142px] max-[820px]:whitespace-normal";

/** Twelve measures, one column per stock. The first column stays in view when it scrolls. */
export function MeasureTable({ stocks }: { stocks: Stock[] }) {
  return (
    <div className={`scrollx ${WIDTH[stocks.length] ?? ""}`}>
      <table className="t keep [&_tbody_tr]:hover:bg-transparent">
        <thead>
          <tr>
            <th scope="col" className={FIRST}>
              Measure
            </th>
            {stocks.map((s) => (
              <th key={s.symbol} scope="col">
                <span className="inline-flex items-center gap-2">
                  <i aria-hidden className="h-[3px] w-[14px]" style={{ background: s.colour }} />
                  <Link className="nm hover:underline" href={stockHref(s.symbol)} prefetch={false}>
                    {s.short}
                  </Link>
                </span>
                <span className="block text-ink">{s.quote.data ? fmtInr(s.quote.data.last) : s.quote.isLoading ? "…" : "n/a"}</span>
                <span className="block">{s.quote.data ? <Change value={s.quote.data.changePercent} /> : <>&nbsp;</>}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {MEASURES.map(([name, meaning, read]) => (
            <tr key={name} className="border-t border-rule">
              <th scope="row" className={`${FIRST} !text-left`}>
                <span className="block py-2.5">
                  <span className="nm block">{name}</span>
                  <span className="cap block leading-[1.35]">{meaning}</span>
                </span>
              </th>
              {stocks.map((s) => (
                <td key={s.symbol} className="font-medium [&_.cap]:font-normal">
                  {s.company.data ? read(s.company.data, s.quote.data) : s.company.isLoading ? "…" : "n/a"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

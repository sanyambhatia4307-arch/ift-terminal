"use client";

import { Section } from "@/components/ui/section";
import { SkeletonRows } from "@/components/ui/skeleton";
import { useFundamentals } from "@/hooks/queries";
import { fmt, fmtInr, fmtInrCompact, fmtMoney, fmtPct, fmtVolume } from "@/lib/format";

/** A list of names and values, used for company figures. */
export function List({ items }: { items: Array<[string, React.ReactNode]> }) {
  return (
    <dl className="list">
      {items.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

const share = (v?: number) => (v != null ? fmtPct(v * 100, false, 1) : "n/a");

export function KeyNumbers({ symbol }: { symbol: string }) {
  const { data: f, isLoading } = useFundamentals(symbol);
  return (
    <Section title="Key numbers" id="numbers" className="c5 stop">
      {isLoading || !f ? (
        <SkeletonRows rows={11} height={38} />
      ) : (
        <List
          items={[
            ["Market value", fmtInrCompact(f.marketCap)],
            ["P/E", fmt(f.trailingPE)],
            ["P/E on next year's earnings", fmt(f.forwardPE)],
            ["P/B", fmt(f.priceToBook)],
            ["Earnings per share", fmtInr(f.eps)],
            ["Book value per share", fmtInr(f.bookValue)],
            ["Dividend yield", f.dividendYield != null ? fmtPct(f.dividendYield * 100, false) : "n/a"],
            ["Beta", fmt(f.beta)],
            ["Shares issued", fmtVolume(f.sharesOutstanding)],
            ["Held by insiders", share(f.heldByInsiders)],
            ["Held by institutions", share(f.heldByInstitutions)],
          ]}
        />
      )}
    </Section>
  );
}

/** Profit and balance sheet figures for the last twelve months. Growth compares the latest quarter with the same one a year before. */
export function TwelveMonths({ symbol }: { symbol: string }) {
  const { data: f, isLoading } = useFundamentals(symbol);
  if (isLoading) return <SkeletonRows rows={10} height={38} />;
  if (!f) return null;
  return (
    <List
      items={[
        ["Revenue", fmtMoney(f.totalRevenue, f.financialCurrency)],
        ["Net profit", fmtMoney(f.netIncome, f.financialCurrency)],
        ["Revenue growth, latest quarter", f.revenueGrowth != null ? fmtPct(f.revenueGrowth * 100, true, 1) : "n/a"],
        ["Profit growth, latest quarter", f.earningsGrowth != null ? fmtPct(f.earningsGrowth * 100, true, 1) : "n/a"],
        ["Net margin", share(f.profitMargin)],
        ["Operating margin", share(f.operatingMargin)],
        ["Return on equity", share(f.returnOnEquity)],
        ["Cash", fmtMoney(f.totalCash, f.financialCurrency)],
        ["Debt", fmtMoney(f.totalDebt, f.financialCurrency)],
        ["Debt to equity", f.debtToEquity != null ? fmt(f.debtToEquity / 100) : "n/a"],
      ]}
    />
  );
}

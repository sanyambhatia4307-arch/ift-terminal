"use client";

import { useLayoutEffect, useRef } from "react";
import { TwelveMonths } from "@/components/stock/KeyNumbers";
import { Change } from "@/components/ui/change";
import { SkeletonRows } from "@/components/ui/skeleton";
import { useFinancials, useFundamentals } from "@/hooks/queries";
import { fmt, fmtPct } from "@/lib/format";
import type { FinancialsData, FinancialYear, FundamentalsData } from "@/types/market";

const ROWS: Array<{ label: string; key: keyof FinancialYear; pct?: boolean; strong?: boolean }> = [
  { label: "Revenue", key: "revenue" },
  { label: "Operating profit", key: "ebit" },
  { label: "Net profit", key: "netIncome" },
  { label: "Operating margin", key: "ebitMargin", pct: true },
  { label: "Net margin", key: "netMargin", pct: true },
  { label: "Return on capital", key: "roce", pct: true, strong: true },
  { label: "Free cash flow", key: "fcf" },
  { label: "Profit turned into cash", key: "cashConversion", pct: true },
];

/** Rupee companies in crore, the few that report in dollars in millions. */
const unitOf = (currency = "INR") =>
  currency === "INR"
    ? { name: "\u20b9 crore", size: 1e7 }
    : { name: `${currency === "USD" ? "US$" : currency} million`, size: 1e6 };
const amount = (n: number | undefined, size: number) => fmt(n == null ? undefined : n / size, 0);

const MONTHS = "January February March April May June July August September October November December".split(" ");
/** "year ending in March", or both months when the company has moved its year. */
function yearEnd(d: FinancialsData | undefined): string {
  const months = [...new Set((d?.years ?? []).map((y) => MONTHS[Number(y.date.slice(5, 7)) - 1]))];
  return months.length ? `, ${months.length > 1 ? "years" : "year"} ending in ${months.join(" and ")}` : "";
}

const QUARTERS = ["Jan to Mar", "Apr to Jun", "Jul to Sep", "Oct to Dec"];
const quarterName = (date: string) => `${QUARTERS[Math.floor((Number(date.slice(5, 7)) - 1) / 3)]} ${date.slice(0, 4)}`;
const daysBetween = (a: string, b: string) => (Date.parse(b) - Date.parse(a)) / 86_400_000;

/** The feed names one currency per company, yet HCL's statements come in rupees. The size gives it away. */
function statementCurrency(f: FundamentalsData | undefined, d: FinancialsData | undefined): string | undefined {
  const own = f?.financialCurrency;
  const latest = d?.years[d.years.length - 1]?.revenue;
  return own !== "INR" && f?.totalRevenue && latest && latest > f.totalRevenue * 10 ? "INR" : own;
}

/** Banks' quarterly revenue leaves out lines that the yearly figure has. Then it is better not shown. */
function quartersAddUp(d: FinancialsData, f: FundamentalsData | undefined, sameCurrency: boolean): boolean {
  const four = d.quarters.slice(-4).map((q) => q.revenue);
  if (four.length < 4 || four.some((v) => v == null)) return true;
  const sum = four.reduce<number>((a, v) => a + (v ?? 0), 0);
  const year = sameCurrency ? f?.totalRevenue : d.years[d.years.length - 1]?.revenue;
  if (!year) return true;
  return sum / year > 0.85 && sum / year < (sameCurrency ? 1.15 : 2);
}

/** The four headline ratios as sentences rather than tiles. */
function readout(d: FinancialsData): string {
  const out: string[] = [];
  const first = d.years[0]?.fy;
  if (d.revenueCagr != null && first)
    out.push(`Revenue has ${d.revenueCagr >= 0 ? "grown" : "fallen"} ${fmt(Math.abs(d.revenueCagr), 1)}% a year since ${first}.`);
  if (d.latestRoce != null)
    out.push(
      d.latestRoce >= 0
        ? `In the latest year each ₹100 of capital employed earned ₹${fmt(d.latestRoce, 1)} before interest and tax.`
        : "In the latest year the business lost money on the capital it employs."
    );
  if (d.latestFcf != null && d.latestFcf <= 0) out.push("It spent more cash than it brought in.");
  else if (d.latestCashConversion != null) out.push(`${fmt(d.latestCashConversion, 0)}% of net profit became free cash.`);
  else if (d.latestFcf != null) out.push("It made a loss, yet brought in more cash than it spent.");
  return out.join(" ");
}

export function Financials({ symbol }: { symbol: string }) {
  const { data, isLoading } = useFinancials(symbol);
  const { data: f } = useFundamentals(symbol);
  const years = data?.years ?? [];
  const all = data?.quarters ?? [];
  const quarters = all.slice(-4);
  const currency = statementCurrency(f, data);
  const unit = unitOf(currency);
  const withRevenue = !!data && quartersAddUp(data, f, currency === f?.financialCurrency);

  // On a phone the table is wider than the screen, so it opens at the newest year.
  const scroller = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (scroller.current) scroller.current.scrollLeft = scroller.current.scrollWidth;
  }, [years.length]);

  return (
    <section className="row stop" id="financials">
      <div className="c8">
        <div className="hd">
          <h2>Financials</h2>
          <span className="cap">
            {unit.name}
            {yearEnd(data)}
          </span>
        </div>
        {isLoading ? (
          <SkeletonRows rows={8} height={44} />
        ) : !years.length ? (
          <p className="hint">Yearly statements are not available for this company.</p>
        ) : (
          <>
            {data && <p className="hint">{readout(data)}</p>}
            <div className="scrollx" ref={scroller}>
              <table className="t keep dense">
                <thead>
                  <tr>
                    <th scope="col" className="max-[820px]:sticky max-[820px]:left-0 max-[820px]:z-[1] max-[820px]:bg-background">
                      <span className="sr-only">Figure</span>
                    </th>
                    {years.map((y) => (
                      <th scope="col" key={y.date}>
                        {y.fy}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {ROWS.filter((r) => years.some((y) => y[r.key] != null)).map((r) => (
                    <tr key={r.key}>
                      <th scope="row" className="tl max-[820px]:sticky max-[820px]:left-0 max-[820px]:z-[1] max-[820px]:w-[124px] max-[820px]:min-w-[124px] max-[820px]:bg-background max-[820px]:whitespace-normal">
                        {r.label}
                      </th>
                      {years.map((y) => {
                        const v = y[r.key] as number | undefined;
                        return (
                          <td key={y.date} className={v != null && v < 0 ? "down" : r.strong ? "font-medium" : undefined}>
                            {r.pct ? fmtPct(v, false, 1) : amount(v, unit.size)}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
        {quarters.length > 0 && (
          <>
            <div className="hd mt-12" style={{ marginBottom: 10 }}>
              <h3>Last {quarters.length} quarters</h3>
              <span className="cap">{unit.name}</span>
            </div>
            <table className="t keep dense">
              <thead>
                <tr>
                  <th scope="col">Quarter</th>
                  {withRevenue && <th scope="col">Revenue</th>}
                  <th scope="col">Net profit</th>
                  <th scope="col" className="max-[820px]:whitespace-normal">
                    Profit against the quarter before
                  </th>
                </tr>
              </thead>
              <tbody>
                {quarters.map((q) => {
                  const p = all[all.indexOf(q) - 1];
                  const before = p && daysBetween(p.date, q.date) < 100 ? p.netIncome : undefined;
                  return (
                    <tr key={q.date}>
                      <th scope="row" className="tl">
                        {quarterName(q.date)}
                      </th>
                      {withRevenue && <td>{amount(q.revenue, unit.size)}</td>}
                      <td>{amount(q.netIncome, unit.size)}</td>
                      <td>
                        {before && q.netIncome != null ? (
                          <Change value={((q.netIncome - before) / Math.abs(before)) * 100} digits={1} />
                        ) : (
                          <span className="cap">n/a</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {!withRevenue && (
              <p className="cap mt-3">Quarterly revenue is left out because the feed counts it differently from the yearly figure.</p>
            )}
          </>
        )}
      </div>
      <div className="c4">
        <div className="hd">
          <h3>Last twelve months</h3>
        </div>
        <TwelveMonths symbol={symbol} />
      </div>
    </section>
  );
}

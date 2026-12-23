import { Change } from "@/components/ui/change";
import { fmt, fmtInrCompact, fmtPct } from "@/lib/format";
import { r1 } from "@/lib/horizon";
import type { ScreenerRow } from "@/lib/screener";
import type { SortKey } from "@/components/screener/screens";

export interface Column {
  key: SortKey;
  label: string;
  /** Full name, for the sort list and the tooltip */
  title: string;
  /** Smaller is the better end, so the first click sorts upwards */
  low?: boolean;
  className?: string;
  cell: (r: ScreenerRow) => React.ReactNode;
}

const pct = (n: number | undefined, digits = 1) => (n === undefined ? "n/a" : fmtPct(n, false, digits));
const score = (n: number | undefined) => (n === undefined ? "n/a" : n);

const COLUMN = {
  price: { key: "price", label: "Price", title: "Price", className: "c-p", cell: (r) => fmt(r.price) },
  changePct: { key: "changePct", label: "Change", title: "Change today", className: "c-c", cell: (r) => <Change value={r.changePct} /> },
  marketCap: { key: "marketCap", label: "Market value", title: "Market value", className: "c-mv", cell: (r) => fmtInrCompact(r.marketCap) },
  pe: { key: "pe", label: "P/E", title: "Price to earnings, last 12 months", low: true, cell: (r) => fmt(r.pe, 1) },
  fwdPe: { key: "fwdPe", label: "Forward P/E", title: "Price to expected earnings", low: true, cell: (r) => fmt(r.fwdPe, 1) },
  pb: { key: "pb", label: "P/B", title: "Price to book value", low: true, cell: (r) => fmt(r.pb, 1) },
  peg: { key: "peg", label: "PEG", title: "P/E divided by profit growth", low: true, cell: (r) => fmt(r.peg) },
  divYield: { key: "divYield", label: "Dividend yield", title: "Dividend yield", cell: (r) => pct(r.divYield) },
  roe: { key: "roe", label: "ROE", title: "Return on equity", cell: (r) => pct(r.roe) },
  netMargin: { key: "netMargin", label: "Net margin", title: "Net profit margin", cell: (r) => pct(r.netMargin) },
  opMargin: { key: "opMargin", label: "Operating margin", title: "Operating margin", cell: (r) => pct(r.opMargin) },
  revGrowth: { key: "revGrowth", label: "Revenue growth", title: "Revenue growth, year on year", cell: (r) => pct(r.revGrowth) },
  epsGrowth: { key: "epsGrowth", label: "Profit growth", title: "Profit growth, year on year", cell: (r) => pct(r.epsGrowth) },
  debtToEquity: { key: "debtToEquity", label: "Debt to equity", title: "Debt to equity", low: true, cell: (r) => fmt(r.debtToEquity) },
  vs200dma: {
    key: "vs200dma",
    label: "200 day",
    title: "Distance from the 200 day average",
    cell: (r) => fmtPct(r.vs200dma, true, 1),
  },
  from52wHigh: {
    key: "from52wHigh",
    label: "52 week high",
    title: "Distance from the 52 week high",
    cell: (r) => fmtPct(r.from52wHigh, true, 1),
  },
  valueScore: { key: "valueScore", label: "Value", title: "Value score", cell: (r) => score(r.valueScore) },
  qualityScore: { key: "qualityScore", label: "Quality", title: "Quality score", cell: (r) => score(r.qualityScore) },
  growthScore: { key: "growthScore", label: "Growth", title: "Growth score", cell: (r) => score(r.growthScore) },
  momentumScore: { key: "momentumScore", label: "Momentum", title: "Momentum score", cell: (r) => score(r.momentumScore) },
  composite: {
    key: "composite",
    label: "Overall",
    title: "Overall score",
    className: "c-sc",
    cell: (r) =>
      r.composite === undefined ? (
        "n/a"
      ) : (
        <>
          <i style={{ width: r1((r.composite / 100) * 56) }} />
          {r.composite}
        </>
      ),
  },
} satisfies Record<string, Column>;

const list = (...keys: Array<keyof typeof COLUMN>): Column[] => keys.map((k) => COLUMN[k]);

export type ViewKey = "scores" | "valuation" | "business" | "price";

/** Four sets of columns, so each table stays readable. */
export const VIEWS: Array<{ value: ViewKey; label: string; columns: Column[] }> = [
  {
    value: "scores",
    label: "Scores",
    columns: list("price", "changePct", "marketCap", "pe", "roe", "vs200dma", "valueScore", "qualityScore", "growthScore", "momentumScore", "composite"),
  },
  {
    value: "valuation",
    label: "Valuation",
    columns: list("price", "changePct", "marketCap", "pe", "fwdPe", "pb", "peg", "divYield", "valueScore", "composite"),
  },
  {
    value: "business",
    label: "Business",
    columns: list("price", "changePct", "roe", "netMargin", "opMargin", "revGrowth", "epsGrowth", "debtToEquity", "qualityScore", "growthScore", "composite"),
  },
  {
    value: "price",
    label: "Price",
    columns: list("price", "changePct", "marketCap", "from52wHigh", "vs200dma", "momentumScore", "composite"),
  },
];

export const ALL_COLUMNS: Column[] = Object.values(COLUMN);

/** The second line of a row on a phone: the column being sorted, then the usual three. */
export function phoneLine(r: ScreenerRow, sort: SortKey): string {
  const usual = [`Score ${score(r.composite)}`, `P/E ${fmt(r.pe, 1)}`, `ROE ${pct(r.roe)}`];
  if (["composite", "pe", "roe", "price", "changePct", "name"].includes(sort)) return usual.join(", ");
  const c = ALL_COLUMNS.find((x) => x.key === sort)!;
  return [`${c.label} ${c.cell(r)}`, usual[0], usual[1]].join(", ");
}

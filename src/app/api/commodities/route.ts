import { handle } from "@/lib/api-route";
import { cached } from "@/lib/cache";
import { yahooQuotes } from "@/lib/sources/yahoo";
import type { StockQuote } from "@/types/market";

export const dynamic = "force-dynamic";

const OZ_TO_G = 31.1035; // grams in a troy ounce
const LB_TO_KG = 0.453592;

interface CommodityItem {
  symbol: string;
  label: string;
  unit: string; // what the native price is for
  appSymbol?: string; // research-view symbol (ETFs)
  inrUnit: string; // what the rupee price is for
  // Native price and the live dollar rate, to rupees for one inrUnit.
  toInr?: (native: number, usdinr: number) => number;
}

const GROUPS: Array<{ group: string; items: CommodityItem[] }> = [
  {
    group: "Precious metals",
    items: [
      {
        symbol: "GC=F",
        label: "Gold",
        unit: "an ounce",
        inrUnit: "10 grams",
        toInr: (u, fx) => (u * fx * 10) / OZ_TO_G,
      },
      {
        symbol: "SI=F",
        label: "Silver",
        unit: "an ounce",
        inrUnit: "1 kilo",
        toInr: (u, fx) => (u * fx * 1000) / OZ_TO_G,
      },
      {
        symbol: "PL=F",
        label: "Platinum",
        unit: "an ounce",
        inrUnit: "10 grams",
        toInr: (u, fx) => (u * fx * 10) / OZ_TO_G,
      },
    ],
  },
  {
    group: "Energy",
    items: [
      {
        symbol: "BZ=F",
        label: "Brent crude",
        unit: "a barrel",
        inrUnit: "1 barrel",
        toInr: (u, fx) => u * fx,
      },
      {
        symbol: "CL=F",
        label: "US crude (WTI)",
        unit: "a barrel",
        inrUnit: "1 barrel",
        toInr: (u, fx) => u * fx,
      },
      {
        symbol: "NG=F",
        label: "Natural gas",
        unit: "a million BTU",
        inrUnit: "1 million BTU",
        toInr: (u, fx) => u * fx,
      },
    ],
  },
  {
    group: "Base metals",
    items: [
      {
        symbol: "HG=F",
        label: "Copper",
        unit: "a pound",
        inrUnit: "1 kilo",
        toInr: (u, fx) => (u * fx) / LB_TO_KG,
      },
    ],
  },
  {
    group: "Indian gold and silver funds",
    items: [
      { symbol: "GOLDBEES.NS", label: "Nippon Gold BeES", unit: "a unit", inrUnit: "1 unit", appSymbol: "GOLDBEES" },
      { symbol: "SBIGOLD.NS", label: "SBI Gold ETF", unit: "a unit", inrUnit: "1 unit", appSymbol: "SBIGOLD" },
      { symbol: "SILVERBEES.NS", label: "Nippon Silver BeES", unit: "a unit", inrUnit: "1 unit", appSymbol: "SILVERBEES" },
    ],
  },
  {
    group: "Currency",
    items: [{ symbol: "INR=X", label: "US dollar", unit: "a dollar", inrUnit: "1 dollar", appSymbol: "INR=X" }],
  },
];

export interface CommodityRow extends StockQuote {
  label: string;
  unit: string;
  appSymbol?: string;
  inrValue?: number;
  inrUnit: string;
}

export function GET() {
  return handle(() =>
    cached("commodities:v4", 60_000, async () => {
      const symbols = GROUPS.flatMap((g) => g.items.map((i) => i.symbol));
      const quotes = await yahooQuotes(symbols);
      const usdinr = quotes.find((q) => q.symbol === "INR=X")?.last ?? 0;

      return GROUPS.map((g) => ({
        group: g.group,
        rows: g.items
          .map((item) => {
            const q = quotes.find((x) => x.symbol === item.symbol);
            if (!q) return null;
            const inrValue = item.toInr
              ? usdinr
                ? item.toInr(q.last, usdinr)
                : undefined
              : q.last; // funds and the dollar are already in rupees
            return {
              ...q,
              label: item.label,
              unit: item.unit,
              appSymbol: item.appSymbol,
              inrUnit: item.inrUnit,
              inrValue,
            } as CommodityRow;
          })
          .filter((r): r is CommodityRow => r !== null),
      }));
    })
  );
}

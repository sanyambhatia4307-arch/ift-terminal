import type { ScreenerRow } from "@/lib/screener";

export interface Filters {
  mcapMinCr?: number;
  peMax?: number;
  pbMax?: number;
  roeMin?: number;
  revGrowthMin?: number;
  epsGrowthMin?: number;
  deMax?: number;
  momentumOnly?: boolean;
}

export type SortKey = Exclude<keyof ScreenerRow, "symbol" | "sector">;

export interface Screen {
  id: string;
  label: string;
  text: string;
  filters: Filters;
  sort: SortKey;
}

export const SCREENS: Screen[] = [
  { id: "all", label: "All stocks", text: "Every stock with a score, best first", filters: {}, sort: "composite" },
  {
    id: "quality",
    label: "Quality compounders",
    text: "Return on equity of 15% or more, debt below 0.6 of equity, and profit up 8% or more in the latest quarter",
    filters: { roeMin: 15, deMax: 0.6, epsGrowthMin: 8 },
    sort: "qualityScore",
  },
  { id: "value", label: "Value", text: "P/E of 20 or less and P/B of 3 or less", filters: { peMax: 20, pbMax: 3 }, sort: "valueScore" },
  {
    id: "growth",
    label: "Growth leaders",
    text: "Revenue and profit both up 12% or more in the latest quarter, against a year before",
    filters: { revGrowthMin: 12, epsGrowthMin: 12 },
    sort: "growthScore",
  },
  {
    id: "momentum",
    label: "Momentum",
    text: "Above the 200 day average and within 12% of the 52 week high",
    filters: { momentumOnly: true },
    sort: "momentumScore",
  },
  {
    id: "lowdebt",
    label: "Low debt, high return",
    text: "Debt of half of equity or less, and return on equity of 15% or more",
    filters: { deMax: 0.5, roeMin: 15 },
    sort: "qualityScore",
  },
];

/** The boxes under "More filters". A stock without the figure does not pass. */
export const LIMITS: Array<{ key: Exclude<keyof Filters, "momentumOnly">; label: string; hint: string }> = [
  { key: "mcapMinCr", label: "Market value from, ₹ crore", hint: "50000" },
  { key: "peMax", label: "P/E up to", hint: "20" },
  { key: "pbMax", label: "P/B up to", hint: "3" },
  { key: "roeMin", label: "Return on equity from, %", hint: "15" },
  { key: "revGrowthMin", label: "Revenue growth from, %", hint: "12" },
  { key: "epsGrowthMin", label: "Profit growth from, %", hint: "12" },
  { key: "deMax", label: "Debt to equity up to", hint: "0.5" },
];

export function passes(r: ScreenerRow, f: Filters): boolean {
  if (f.mcapMinCr != null && (r.marketCap == null || r.marketCap / 1e7 < f.mcapMinCr)) return false;
  if (f.peMax != null && (r.pe == null || r.pe <= 0 || r.pe > f.peMax)) return false;
  if (f.pbMax != null && (r.pb == null || r.pb > f.pbMax)) return false;
  if (f.roeMin != null && (r.roe == null || r.roe < f.roeMin)) return false;
  if (f.revGrowthMin != null && (r.revGrowth == null || r.revGrowth < f.revGrowthMin)) return false;
  if (f.epsGrowthMin != null && (r.epsGrowth == null || r.epsGrowth < f.epsGrowthMin)) return false;
  if (f.deMax != null && (r.debtToEquity == null || r.debtToEquity > f.deMax)) return false;
  if (f.momentumOnly && !(r.vs200dma != null && r.vs200dma >= 0 && (r.from52wHigh ?? -100) > -12)) return false;
  return true;
}

export const countFilters = (f: Filters) => Object.values(f).filter((v) => v !== undefined && v !== false).length;

/** True when the boxes hold exactly what this ready made screen set. */
export function sameFilters(a: Filters, b: Filters): boolean {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]) as Set<keyof Filters>;
  // An empty box and an unticked one are the same. A limit of 0 is a limit.
  const set = (v: Filters[keyof Filters]) => (v === false ? undefined : v);
  return [...keys].every((k) => set(a[k]) === set(b[k]));
}

export function median(xs: Array<number | undefined>): number | undefined {
  const s = xs.filter((x): x is number => x !== undefined && Number.isFinite(x)).sort((a, b) => a - b);
  if (!s.length) return undefined;
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

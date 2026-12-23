/** One set of ranges, shared by the horizon at the top and the detailed chart. */
export const RANGES = [
  { key: "1D", range: "1d", interval: "5m", unit: "five minutes", fan: false },
  { key: "5D", range: "5d", interval: "15m", unit: "15 minutes", fan: false },
  { key: "1M", range: "1mo", interval: "1d", unit: "day", fan: true },
  { key: "3M", range: "3mo", interval: "1d", unit: "day", fan: true },
  { key: "6M", range: "6mo", interval: "1d", unit: "day", fan: true },
  { key: "1Y", range: "1y", interval: "1d", unit: "day", fan: true },
  { key: "5Y", range: "5y", interval: "1wk", unit: "week", fan: false },
  { key: "Max", range: "max", interval: "1mo", unit: "month", fan: false },
] as const;

export type RangeKey = (typeof RANGES)[number]["key"];

export const rangeOf = (key: RangeKey) => RANGES.find((r) => r.key === key)!;
export const RANGE_OPTIONS = RANGES.map((r) => ({ value: r.key, label: r.key }));

/** Sessions the projection looks ahead. */
export const AHEAD = 30;

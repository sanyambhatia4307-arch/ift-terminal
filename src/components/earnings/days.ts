import type { EarningsEntry } from "@/app/api/earnings/route";

const IST = 19_800;
const DAY = 86_400;

/** A calendar day in India, counted from 1970, so days can be subtracted. */
export const dayNumber = (iso: string | number) => Math.floor((new Date(iso).getTime() / 1000 + IST) / DAY);

const words = (o: Intl.DateTimeFormatOptions) => {
  const f = new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", ...o });
  return (day: number) => f.format(new Date(day * DAY * 1000));
};
export const longDay = words({ day: "numeric", month: "long" });
export const shortDay = words({ day: "numeric", month: "short" });
export const weekday = words({ weekday: "long" });
export const monthName = words({ month: "short" });
export const dateNumber = (day: number) => new Date(day * DAY * 1000).getUTCDate();

/** Monday is 0. */
export const inWeek = (day: number) => (day + 3) % 7;

export interface ResultDay {
  day: number;
  /** Days from today, below zero when it has passed */
  ahead: number;
  entries: EarningsEntry[];
}

interface Group {
  title: string;
  days: ResultDay[];
  count: number;
}

export function resultDays(entries: EarningsEntry[], today: number): ResultDay[] {
  const map = new Map<number, EarningsEntry[]>();
  for (const e of entries) {
    const day = dayNumber(e.start);
    map.set(day, [...(map.get(day) ?? []), e]);
  }
  return [...map].sort((a, b) => a[0] - b[0]).map(([day, list]) => ({ day, ahead: day - today, entries: list }));
}

const GROUPS: Array<[string, number]> = [
  ["Today or just reported", 0],
  ["In the next seven days", 7],
  ["The week after", 14],
  ["Within a month", 31],
  ["Later", Infinity],
];

export function groupDays(days: ResultDay[]): Group[] {
  return GROUPS.map(([title, until], i) => {
    const from = i ? GROUPS[i - 1][1] : -Infinity;
    const list = days.filter((d) => d.ahead > from && d.ahead <= until);
    return { title, days: list, count: list.reduce((n, d) => n + d.entries.length, 0) };
  }).filter((g) => g.count > 0);
}

export const companies = (n: number) => `${n} ${n === 1 ? "company" : "companies"}`;

export function aheadWords(ahead: number): string {
  if (ahead < 0) return ahead === -1 ? "yesterday" : `${-ahead} days ago`;
  return ahead === 0 ? "today" : ahead === 1 ? "tomorrow" : `in ${ahead} days`;
}

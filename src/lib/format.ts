const MINUS = "\u2212";
const formatters = new Map<number, Intl.NumberFormat>();

function nf(digits: number): Intl.NumberFormat {
  let f = formatters.get(digits);
  if (!f) {
    f = new Intl.NumberFormat("en-IN", { minimumFractionDigits: digits, maximumFractionDigits: digits });
    formatters.set(digits, f);
  }
  return f;
}

const isNum = (n: number | undefined | null): n is number => n !== undefined && n !== null && Number.isFinite(n);

/** 25,877.85 with Indian grouping. Missing values read "n/a". */
export function fmt(n: number | undefined | null, digits = 2): string {
  if (!isNum(n)) return "n/a";
  return `${n < 0 ? MINUS : ""}${nf(digits).format(Math.abs(n))}`;
}

/** Always carries its sign, for changes. */
export function fmtChange(n: number | undefined | null, digits = 2): string {
  if (!isNum(n)) return "n/a";
  return `${n > 0 ? "+" : n < 0 ? MINUS : ""}${nf(digits).format(Math.abs(n))}`;
}

export function fmtPct(n: number | undefined | null, signed = true, digits = 2): string {
  if (!isNum(n)) return "n/a";
  return `${signed ? fmtChange(n, digits) : fmt(n, digits)}%`;
}

export function fmtInr(n: number | undefined | null, digits = 2): string {
  if (!isNum(n)) return "n/a";
  return `${n < 0 ? MINUS : ""}₹${nf(digits).format(Math.abs(n))}`;
}

/** A price inside a sentence: "₹1,291", "US$3,974", or plain points when no currency is given. */
export function fmtPrice(n: number | undefined | null, currency?: string): string {
  if (!isNum(n)) return "n/a";
  const unit = currency === "INR" ? "₹" : currency === "USD" ? "US$" : currency ? `${currency} ` : "";
  return `${n < 0 ? MINUS : ""}${unit}${nf(Math.abs(n) < 100 ? 2 : 0).format(Math.abs(n))}`;
}

/** Rupees in the units people say aloud: "₹18.24 lakh cr", "₹4,120 cr", "₹3.5 lakh". */
export function fmtInrCompact(n: number | undefined | null): string {
  if (!isNum(n)) return "n/a";
  const sign = n < 0 ? MINUS : "";
  const abs = Math.abs(n);
  if (abs >= 1e12) return `${sign}₹${nf(2).format(abs / 1e12)} lakh cr`;
  if (abs >= 1e9) return `${sign}₹${nf(0).format(abs / 1e7)} cr`;
  if (abs >= 1e7) return `${sign}₹${nf(2).format(abs / 1e7)} cr`;
  if (abs >= 1e5) return `${sign}₹${nf(2).format(abs / 1e5)} lakh`;
  return `${sign}₹${nf(2).format(abs)}`;
}

/** Company figures in the currency they were reported in. */
export function fmtMoney(n: number | undefined | null, currency = "INR"): string {
  if (currency === "INR" || !isNum(n)) return fmtInrCompact(n);
  const sign = n < 0 ? MINUS : "";
  const unit = currency === "USD" ? "US$" : `${currency} `;
  const abs = Math.abs(n);
  return abs >= 1e9 ? `${sign}${unit}${nf(2).format(abs / 1e9)} bn` : `${sign}${unit}${nf(0).format(abs / 1e6)} mn`;
}

export function fmtVolume(n: number | undefined | null): string {
  if (!isNum(n)) return "n/a";
  if (n >= 1e7) return `${nf(2).format(n / 1e7)} cr`;
  if (n >= 1e5) return `${nf(2).format(n / 1e5)} lakh`;
  return nf(0).format(n);
}

export type Direction = "up" | "down" | "flat";

/** Direction as it reads after rounding to two decimals. */
export function direction(n: number | undefined | null): Direction {
  if (!isNum(n)) return "flat";
  return n >= 0.005 ? "up" : n <= -0.005 ? "down" : "flat";
}

export function changeClass(n: number | undefined | null): string {
  return direction(n);
}

/* ---------- dates, always in Indian time ---------- */

type When = number | string | Date;
const dtf = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", ...o });
const TIME = dtf({ hour: "2-digit", minute: "2-digit", hour12: false });
const DAY = dtf({ day: "numeric", month: "short" });
const DATE = dtf({ day: "numeric", month: "short", year: "numeric" });
const MONTH = dtf({ month: "short" });
const YEAR = dtf({ year: "numeric" });

/** Numbers below 1e11 are epoch seconds, larger ones are milliseconds. */
const toDate = (t: When) => (t instanceof Date ? t : new Date(typeof t === "number" && t < 1e11 ? t * 1000 : t));
const tidy = (f: Intl.DateTimeFormat, t: When) => {
  const d = toDate(t);
  return Number.isNaN(d.getTime()) ? "n/a" : f.format(d).replace(/-/g, " ").replace("Sept", "Sep");
};

export const fmtTime = (t: When) => tidy(TIME, t).replace(/^24:/, "00:");
export const fmtDay = (t: When) => tidy(DAY, t);
export const fmtDate = (t: When) => tidy(DATE, t);
export const fmtMonth = (t: When) => tidy(MONTH, t);
export const fmtYear = (t: When) => tidy(YEAR, t);

/** "12 minutes ago", "3 hours ago", then the date. */
export function fmtAgo(t: When): string {
  const mins = Math.round((Date.now() - toDate(t).getTime()) / 60000);
  if (!Number.isFinite(mins)) return "n/a";
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} ${mins === 1 ? "minute" : "minutes"} ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;
  return fmtDate(t);
}

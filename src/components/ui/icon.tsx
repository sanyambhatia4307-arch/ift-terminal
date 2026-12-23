import { direction } from "@/lib/format";
import { cn } from "@/lib/utils";

/** One small icon set, drawn on a 20 box with a 1.6 stroke. */
const PATHS = {
  home: "M3.5 9.2 10 3.8l6.5 5.4v6.3a1 1 0 0 1-1 1h-3.7v-4.4H8.2v4.4H4.5a1 1 0 0 1-1-1z",
  markets: "M3.5 3.5h7v7h-7zM13 3.5h3.5V7H13zM13 9.5h3.5v7H13zM3.5 13h7v3.5h-7z",
  screener: "M3 5h14M5.5 10h9M8 15h4",
  watchlist: "M4 5.5h8M4 10h8M4 14.5h5M14.5 9.5v6M11.5 12.5h6",
  search: "M9 14.5a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11ZM13 13l3.8 3.8",
  close: "m5 5 10 10M15 5 5 15",
  menu: "M3 6h14M3 13.5h14",
  chevron: "m5.5 8 4.5 4.5L14.5 8",
  right: "m8 5.5 4.5 4.5L8 14.5",
  arrowUp: "M10 16V4.5M5 9.5l5-5 5 5",
  check: "m4.5 10.5 3.5 3.5 7.5-8",
  plus: "M10 4v12M4 10h12",
  minus: "M4 10h12",
  bell: "M5 13.5V9a5 5 0 0 1 10 0v4.5l1.3 1.5H3.7zM8.3 17.2h3.4",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 20, className }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg
      className={cn("ico", className)}
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={PATHS[name]} />
    </svg>
  );
}

/** Small filled triangle, so colour is never the only sign of direction. */
export function Tri({ value, size = 8 }: { value: number | undefined | null; size?: number }) {
  const d = direction(value);
  return (
    <svg className="tri" width={size} height={size} viewBox="0 0 8 8" fill="currentColor" aria-hidden>
      <path d={d === "up" ? "M4 1 7.5 7h-7z" : d === "down" ? "M4 7 .5 1h7z" : "M1 3.3h6v1.4H1z"} />
    </svg>
  );
}

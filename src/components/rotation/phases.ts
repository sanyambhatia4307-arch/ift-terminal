import type { Quadrant } from "@/lib/analysis/rotation";

/** The four phases in the order sectors tend to pass through them. */
export const PHASES: Array<{ key: Quadrant; text: string }> = [
  { key: "Improving", text: "Behind the Nifty 50, but catching up" },
  { key: "Leading", text: "Ahead of the Nifty 50 and pulling away" },
  { key: "Weakening", text: "Ahead of the Nifty 50, but slipping back" },
  { key: "Lagging", text: "Behind the Nifty 50 and not catching up" },
];

/** "9.7 points ahead" or "2.3 points behind". */
export function lead(points: number | undefined): string {
  if (points === undefined) return "n/a";
  if (Math.abs(points) < 0.05) return "level";
  return `${Math.abs(points).toFixed(1)} points ${points > 0 ? "ahead" : "behind"}`;
}

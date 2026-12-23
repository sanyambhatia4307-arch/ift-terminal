import { fmt } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Where the price sits between a low and a high. */
export function RangeMark({
  low,
  high,
  last,
  name = "52 week",
  className,
}: {
  low?: number;
  high?: number;
  last?: number;
  name?: string;
  className?: string;
}) {
  if (low === undefined || high === undefined || last === undefined || high <= low) {
    return <span className="cap">n/a</span>;
  }
  const at = Math.round(Math.max(0, Math.min(1, (last - low) / (high - low))) * 1000) / 10;
  return (
    <span
      className={cn("range", className)}
      role="img"
      aria-label={`${at}% of the way from the ${name} low of ${fmt(low)} to the high of ${fmt(high)}`}
      title={`Low ${fmt(low)}, high ${fmt(high)}`}
    >
      <i style={{ left: `${at}%` }} />
    </span>
  );
}

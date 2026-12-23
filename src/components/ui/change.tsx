import { Tri } from "@/components/ui/icon";
import { direction, fmtPct } from "@/lib/format";
import { cn } from "@/lib/utils";

/** A percentage change: triangle, sign and colour together. */
export function Change({
  value,
  digits = 2,
  className,
}: {
  value: number | undefined | null;
  digits?: number;
  className?: string;
}) {
  if (value === undefined || value === null || !Number.isFinite(value)) {
    return <span className={cn("flat", className)}>n/a</span>;
  }
  return (
    <span className={cn(direction(value), className)}>
      <Tri value={value} />
      {fmtPct(value, true, digits)}
    </span>
  );
}

/** "down 0.42%" for sentences. */
export function changeWords(value: number | undefined | null, digits = 2): string {
  const d = direction(value);
  if (value === undefined || value === null || d === "flat") return "unchanged";
  return `${d} ${Math.abs(value).toFixed(digits)}%`;
}

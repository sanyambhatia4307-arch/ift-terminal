import { direction } from "@/lib/format";
import { extent, scale, smoothPath, type Point } from "@/lib/horizon";
import { cn } from "@/lib/utils";
import type { Candle } from "@/types/market";

/** A small day line with the previous close dotted behind it. */
export function Sparkline({
  candles,
  baseline,
  width = 110,
  height = 30,
  className,
}: {
  candles?: Candle[];
  baseline?: number;
  width?: number;
  height?: number;
  className?: string;
}) {
  if (!candles || candles.length < 2) {
    return <span className={cn("spark", className)} style={{ width, height }} aria-hidden />;
  }
  const closes = candles.map((c) => c.close);
  const base = baseline ?? closes[0];
  const [lo, hi] = extent([...closes, base]);
  const Y = scale(lo, hi, height - 2, 2);
  const X = scale(0, closes.length - 1, 1, width - 1);
  const d = smoothPath(closes.map((v, i) => [X(i), Y(v)] as Point));
  const y = Math.round(Y(base) * 10) / 10;
  return (
    <svg
      className={cn("spark", direction((closes[closes.length - 1] / base - 1) * 100), className)}
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      aria-hidden
    >
      <line x1="0" x2={width} y1={y} y2={y} />
      <path d={d} />
    </svg>
  );
}

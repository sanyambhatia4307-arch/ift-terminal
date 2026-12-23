"use client";

import { Section } from "@/components/ui/section";
import { Skeleton } from "@/components/ui/skeleton";
import { useShareholding } from "@/hooks/queries";
import { useWidth } from "@/hooks/use-width";
import { fmt } from "@/lib/format";
import { extent, linePath, r1, scale, type Point } from "@/lib/horizon";

function Trend({ points }: { points: Array<{ label: string; value: number }> }) {
  const [ref, w] = useWidth();
  const H = 132;
  const n = points.length;
  const [lo, hi] = extent(points.map((p) => p.value));
  // Show at least two percentage points, so a tiny move does not look like a cliff.
  const pad = Math.max(0, (2 - (hi - lo)) / 2);
  const X = scale(0, n - 1, 6, w - 6);
  const Y = scale(lo - pad, hi + pad, H - 34, 14);
  const pts = points.map((p, i) => [X(i), Y(p.value)] as Point);
  return (
    <div
      ref={ref}
      style={{ height: H }}
      role="img"
      aria-label={`Promoter holding by quarter: ${points.map((p) => `${p.label} ${fmt(p.value)}%`).join(", ")}`}
    >
      {w > 0 && (
        <svg width={w} height={H} className="block overflow-visible">
          <path d={linePath(pts)} fill="none" stroke="var(--bar)" strokeWidth="2" strokeLinejoin="round" />
          {pts.map((p, i) => (
            <circle key={points[i].label} cx={r1(p[0])} cy={r1(p[1])} r="4" fill="var(--bar)" stroke="var(--ground)" strokeWidth="2">
              <title>
                {points[i].label}: {fmt(points[i].value)}%
              </title>
            </circle>
          ))}
          <text className="ax" x="0" y={H - 4}>
            {points[0].label}, {fmt(points[0].value)}%
          </text>
          <text className="ax" x={w} y={H - 4} textAnchor="end">
            {points[n - 1].label}, {fmt(points[n - 1].value)}%
          </text>
        </svg>
      )}
    </div>
  );
}

export function Promoters({ symbol, className }: { symbol: string; className?: string }) {
  const { data, isLoading } = useShareholding(symbol);
  const points = (data?.quarters ?? []).filter((q) => q.promoter != null).map((q) => ({ label: q.date.replace(/-/g, " "), value: q.promoter! }));
  const latest = points[points.length - 1];
  const change = data?.promoterChange;

  return (
    <Section title="Promoters" id="promoters" className={className}>
      {isLoading ? (
        <Skeleton className="h-52 w-full" />
      ) : !latest ? (
        <p className="hint">The founding group&apos;s holding is not in our feed for this company.</p>
      ) : points.every((p) => p.value === 0) ? (
        <>
          <p className="call">None</p>
          <p className="hint">
            The filing for {latest.label} lists no promoter, so no founding group controls this company. Funds, insurers and the
            public hold its shares.
          </p>
          <p className="cap mt-4">From company filings with the NSE.</p>
        </>
      ) : (
        <>
          <p className="call">{fmt(latest.value)}%</p>
          <p className="hint">
            held by the founding group on {latest.label}.{" "}
            {change != null && points.length > 1
              ? Math.abs(change) <= 0.3
                ? `It has barely moved in ${points.length} quarters.`
                : `It has ${change > 0 ? "risen" : "fallen"} by ${fmt(Math.abs(change))} percentage points in ${points.length} quarters.`
              : ""}
          </p>
          {points.length > 1 && (
            <div className="mt-6">
              <Trend points={points} />
            </div>
          )}
          {data?.trend === "falling" && (
            <p className="cap mt-4">
              A falling stake is worth a closer look. It can mean a share sale, new shares being issued, or pledged shares
              being sold.
            </p>
          )}
          <p className="cap mt-4">From company filings with the NSE. Pledged shares are not in this feed.</p>
        </>
      )}
    </Section>
  );
}

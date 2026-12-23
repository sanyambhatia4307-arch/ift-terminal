"use client";

import { Change } from "@/components/ui/change";
import { NameCell } from "@/components/ui/link-row";
import { Section } from "@/components/ui/section";
import { SkeletonRows } from "@/components/ui/skeleton";
import { usePulse } from "@/hooks/queries";
import { fmt } from "@/lib/format";

const SHORT_LIST = ["^GSPC", "ES=F", "^FTSE", "^N225", "^HSI", "INR=X", "BZ=F", "GC=F"];

/** Shares, currency, commodities and rates outside India. */
export function WorldMarkets({ all = false }: { all?: boolean }) {
  const { data, isLoading } = usePulse();
  const rows = all
    ? (data?.global ?? [])
    : SHORT_LIST.map((s) => data?.global.find((g) => g.symbol === s)).filter((g) => g !== undefined);
  const notes = all ? "" : (data?.anomalies ?? []).slice(0, 2).map((a) => a.text).join(" ");

  return (
    <Section title="World markets" hint={notes || undefined}>
      {isLoading ? (
        <SkeletonRows rows={8} />
      ) : rows.length === 0 ? (
        <p className="hint">World prices are not loading. They refresh on their own every two minutes.</p>
      ) : (
        <table className="t dense">
          <thead>
            <tr>
              <th scope="col">Market</th>
              <th scope="col">Level</th>
              <th scope="col">Change</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((g) => (
              <tr key={g.symbol}>
                <NameCell name={g.label} />
                <td className="c-p">{fmt(g.last)}</td>
                <td className="c-c">
                  <Change value={g.changePercent} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Section>
  );
}

"use client";

import Link from "next/link";
import { Change } from "@/components/ui/change";
import { LinkRow, NameCell, stockHref } from "@/components/ui/link-row";
import { Section } from "@/components/ui/section";
import { SkeletonRows } from "@/components/ui/skeleton";
import { useIndices } from "@/hooks/queries";
import { sectorIndexLabel } from "@/lib/names";

/** Sector indices from best to worst today. */
export function SectorTable({ link = true }: { link?: boolean }) {
  const { data, isLoading } = useIndices();
  const rows = (data?.sectors ?? []).slice().sort((a, b) => b.changePercent - a.changePercent);
  const counted = rows.some((r) => r.advances !== undefined);

  return (
    <Section title="Sectors" right={link ? <Link href="/rotation">Rotation</Link> : undefined}>
      {isLoading ? (
        <SkeletonRows rows={12} height={44} />
      ) : !rows.length ? (
        <p className="hint">Sector levels are not loading. They refresh on their own every 30 seconds.</p>
      ) : (
        <table className="t dense">
          <thead>
            <tr>
              <th scope="col">Best to worst</th>
              {counted && (
                <th scope="col" className="max-[1000px]:hidden">
                  Stocks
                </th>
              )}
              <th scope="col">Change</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const split = r.advances !== undefined ? `${r.advances} up, ${r.declines ?? 0} down` : undefined;
              return (
                <LinkRow key={r.symbol} href={stockHref(r.symbol)}>
                  <NameCell href={stockHref(r.symbol)} name={sectorIndexLabel(r.symbol)} phone={split} />
                  {counted && (
                    <td className="max-[1000px]:hidden">
                      <span className="cap">{split}</span>
                    </td>
                  )}
                  <td className="c-p">
                    <Change value={r.changePercent} />
                  </td>
                </LinkRow>
              );
            })}
          </tbody>
        </table>
      )}
    </Section>
  );
}

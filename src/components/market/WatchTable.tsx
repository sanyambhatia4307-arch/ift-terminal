"use client";

import Link from "next/link";
import { Change } from "@/components/ui/change";
import { FlashValue } from "@/components/ui/flash";
import { LinkRow, NameCell, stockHref } from "@/components/ui/link-row";
import { Section } from "@/components/ui/section";
import { SkeletonRows } from "@/components/ui/skeleton";
import { Sparkline } from "@/components/ui/sparkline";
import { openSearch } from "@/components/shell/events";
import { useQuotes, useSparks } from "@/hooks/queries";
import { fmt } from "@/lib/format";
import { companyName } from "@/lib/names";
import { useWatchlist } from "@/stores/watchlist";

/** The first stocks of your watchlist with today's line. */
export function WatchTable({ limit = 7 }: { limit?: number }) {
  const all = useWatchlist((s) => s.symbols);
  const symbols = all.slice(0, limit);
  const { data: quotes, isLoading } = useQuotes(symbols);
  const sparks = useSparks(symbols);

  return (
    <Section title="Your watchlist" right={<Link href="/watchlist">Edit list</Link>}>
      {symbols.length === 0 ? (
        <div className="none">
          <p>Follow a stock to see its day line here.</p>
          <button type="button" className="btn" onClick={openSearch}>
            Search for a stock
          </button>
        </div>
      ) : isLoading ? (
        <SkeletonRows rows={symbols.length} height={62} />
      ) : (
        <>
          <table className="t watch">
            <thead>
              <tr>
                <th scope="col">Stock</th>
                <th scope="col">Today</th>
                <th scope="col">Price</th>
                <th scope="col">Change</th>
              </tr>
            </thead>
            <tbody>
              {symbols.map((s) => {
                const q = quotes?.find((x) => x.symbol === s);
                const spark = sparks[s];
                return (
                  <LinkRow key={s} href={stockHref(s)}>
                    <NameCell href={stockHref(s)} name={companyName(s, q?.name)} detail={s} phone={s} />
                    <td className="c-s">
                      <Sparkline
                        candles={spark?.candles}
                        baseline={spark?.previousClose ?? q?.previousClose}
                        width={150}
                        height={34}
                      />
                    </td>
                    <td className="c-p">
                      <FlashValue value={q?.last}>{fmt(q?.last)}</FlashValue>
                    </td>
                    <td className="c-c">
                      <Change value={q?.changePercent} />
                    </td>
                  </LinkRow>
                );
              })}
            </tbody>
          </table>
          {all.length > limit && (
            <p className="mt-3">
              <Link className="more" href="/watchlist">
                All {all.length} stocks you follow
              </Link>
            </p>
          )}
        </>
      )}
    </Section>
  );
}

"use client";

import { useMemo } from "react";
import { Change } from "@/components/ui/change";
import { LinkRow, NameCell, stockHref } from "@/components/ui/link-row";
import { SkeletonRows } from "@/components/ui/skeleton";
import { useScreener } from "@/hooks/queries";
import { fmt, fmtInrCompact, fmtPct } from "@/lib/format";
import { companyName, sectorLabel } from "@/lib/names";
import type { ScreenerRow } from "@/lib/screener";

function median(xs: Array<number | undefined>): number | undefined {
  const s = xs.filter((x): x is number => x != null && Number.isFinite(x)).sort((a, b) => a - b);
  if (!s.length) return undefined;
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

const nth = (n: number) => {
  const t = n % 100;
  const tail = t >= 11 && t <= 13 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th");
  return `${n}${tail}`;
};

function place(value: number | undefined, all: Array<number | undefined>): [number, number] | null {
  if (value == null) return null;
  const known = all.filter((x): x is number => x != null);
  return [known.filter((x) => x > value).length + 1, known.length];
}

function summary(me: ScreenerRow, peers: ScreenerRow[]): string {
  const out: string[] = [];
  const mid = median(peers.map((p) => p.pe));
  if (me.pe != null && mid) {
    const gap = (me.pe / mid - 1) * 100;
    out.push(
      Math.abs(gap) < 3
        ? "Its P/E is in line with the sector median."
        : `Its P/E is ${fmt(Math.abs(gap), 0)}% ${gap > 0 ? "above" : "below"} the sector median.`
    );
  }
  const roe = place(me.roe, peers.map((p) => p.roe));
  const score = place(me.composite, peers.map((p) => p.composite));
  if (roe && score) out.push(`It ranks ${nth(roe[0])} of ${roe[1]} on return on equity and ${nth(score[0])} of ${score[1]} on the screener score.`);
  else if (score) out.push(`It ranks ${nth(score[0])} of ${score[1]} on the screener score.`);
  return out.join(" ");
}

/** The largest companies in the same sector, side by side. */
export function Peers({ symbol }: { symbol: string }) {
  const { data, isLoading, isError } = useScreener();
  const view = useMemo(() => {
    const me = data?.rows.find((r) => r.symbol === symbol);
    if (!data || !me?.sector) return null;
    const all = data.rows.filter((r) => r.sector === me.sector).sort((a, b) => (b.marketCap ?? 0) - (a.marketCap ?? 0));
    const shown = all.slice(0, 12);
    if (!shown.includes(me)) shown.push(me);
    return { me, all, shown };
  }, [data, symbol]);

  return (
    <section className="row stop" id="peers">
      <div className="c12">
        <div className="hd">
          <h2>Against its peers</h2>
          {view && <span className="cap">{sectorLabel(view.me.sector)}</span>}
        </div>
        {isLoading ? (
          <SkeletonRows rows={8} />
        ) : !view || view.all.length < 2 ? (
          <p className="hint">
            {isError
              ? "The comparison did not load. Reload the page in a minute to try again."
              : view
                ? "No other company from this sector is on the screener list."
                : "This company is not on the screener list, so there is nothing to compare it with."}
          </p>
        ) : (
          <>
            <p className="hint">
              {summary(view.me, view.all)} The screener score uses a different scale from the score at the top of this
              page, so compare it only within this list.
            </p>
            <div className="scrollx max-[820px]:contents">
              <table className="t">
                <thead>
                  <tr>
                    <th scope="col">Company</th>
                    <th scope="col">Price</th>
                    <th scope="col">Change</th>
                    <th scope="col">Market value</th>
                    <th scope="col">P/E</th>
                    <th scope="col">P/B</th>
                    <th scope="col">Return on equity</th>
                    <th scope="col" className="lap">
                      Revenue growth
                    </th>
                    <th scope="col" className="lap">
                      Net margin
                    </th>
                    <th scope="col">Screener score</th>
                  </tr>
                </thead>
                <tbody>
                  {view.shown.map((r) => (
                    <LinkRow key={r.symbol} href={stockHref(r.symbol)} className={r === view.me ? "on" : undefined}>
                      <NameCell
                        href={stockHref(r.symbol)}
                        name={companyName(r.symbol, r.name)}
                        phone={`P/E ${fmt(r.pe, 1)}, screener score ${r.composite ?? "n/a"}`}
                      />
                      <td className="c-p">{fmt(r.price)}</td>
                      <td className="c-c">
                        <Change value={r.changePct} />
                      </td>
                      <td>{fmtInrCompact(r.marketCap)}</td>
                      <td>{fmt(r.pe, 1)}</td>
                      <td>{fmt(r.pb, 1)}</td>
                      <td>{fmtPct(r.roe, false, 1)}</td>
                      <td className="lap">{fmtPct(r.revGrowth, true, 1)}</td>
                      <td className="lap">{fmtPct(r.netMargin, false, 1)}</td>
                      <td>
                        <b className="nm">{r.composite ?? "n/a"}</b>
                      </td>
                    </LinkRow>
                  ))}
                </tbody>
                <tfoot className="max-[820px]:hidden">
                  <tr>
                    <td>Sector median</td>
                    <td />
                    <td />
                    <td />
                    <td>{fmt(median(view.all.map((p) => p.pe)), 1)}</td>
                    <td>{fmt(median(view.all.map((p) => p.pb)), 1)}</td>
                    <td>{fmtPct(median(view.all.map((p) => p.roe)), false, 1)}</td>
                    <td className="lap">{fmtPct(median(view.all.map((p) => p.revGrowth)), true, 1)}</td>
                    <td className="lap">{fmtPct(median(view.all.map((p) => p.netMargin)), false, 1)}</td>
                    <td>{fmt(median(view.all.map((p) => p.composite)), 0)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

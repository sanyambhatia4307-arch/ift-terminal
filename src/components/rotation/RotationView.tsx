"use client";

import Link from "next/link";
import { useState } from "react";
import { PHASES, lead } from "@/components/rotation/phases";
import { RotationChart } from "@/components/rotation/RotationChart";
import { PageHeader } from "@/components/shell/PageHeader";
import { Change } from "@/components/ui/change";
import { LinkRow, NameCell, stockHref } from "@/components/ui/link-row";
import { Section } from "@/components/ui/section";
import { Skeleton, SkeletonRows } from "@/components/ui/skeleton";
import { useRotation } from "@/hooks/queries";
import { direction, fmtChange } from "@/lib/format";
import { r1 } from "@/lib/horizon";
import type { SectorRS } from "@/lib/analysis/rotation";
import { cn } from "@/lib/utils";

/** A lead or a lag as a length either side of the Nifty 50. */
function LeadBar({ value, max }: { value: number | undefined; max: number }) {
  if (value === undefined) return <span className="cap">n/a</span>;
  return (
    <span className={cn("leadbar", direction(value))}>
      <span className="t2">{fmtChange(value, 1)}</span>
      <span className="b2" aria-hidden>
        <i style={{ width: `${r1((Math.abs(value) / max) * 50)}%`, [value < 0 ? "right" : "left"]: "50%" }} />
      </span>
    </span>
  );
}

export function RotationView() {
  const { data, isLoading, isError } = useRotation();
  const [active, setActive] = useState<string | null>(null);
  const sectors = data?.sectors ?? [];
  const ranked = sectors.filter((s) => s.rsScore !== undefined);
  const best = ranked[0];
  const worst = ranked[ranked.length - 1];
  const leading = sectors.filter((s) => s.quadrant === "Leading").length;
  const max = Math.max(1, ...ranked.map((s) => Math.abs(s.rs3M ?? 0)));
  const bench = data?.benchmark;

  const phone = (s: SectorRS) =>
    s.quadrant ? `${s.quadrant}, ${lead(s.rs3M)} over 3 months` : "No price history in our feed";

  return (
    <>
      <PageHeader
        title="Sector rotation"
        big={best ? best.name : isLoading ? "\u00a0" : undefined}
        move={best ? `is the strongest sector, ${lead(best.rs3M)} of the Nifty 50 over three months`.replace("behind of", "behind") : undefined}
        subtitle={
          best && worst
            ? `${leading} of ${ranked.length} sectors are ahead and pulling away. ${worst.name} is the weakest, ${lead(worst.rs3M)}.`
            : "Which sectors are pulling ahead of the Nifty 50, and which are falling behind."
        }
      />
      <div className="ground wrap">
        <div className="row first">
          <div className="c8">
            <Section
              title="Where each sector stands"
              hint="Further right is further ahead of the Nifty 50 over three months, in percentage points. Higher up means the last month went better than that pace. The tail shows the past four weeks."
            >
              {isLoading ? (
                <Skeleton className="h-[440px] sm:h-[560px]" />
              ) : isError || !ranked.length ? (
                <p className="hint">Sector prices are not loading. This page refreshes on its own every 15 minutes.</p>
              ) : (
                <RotationChart sectors={sectors} active={active} onActive={setActive} />
              )}
            </Section>
          </div>
          <div className="c4">
            <Section title="The four phases">
              {isLoading ? (
                <SkeletonRows rows={4} height={92} />
              ) : (
                <dl className="phases">
                  {PHASES.map((p) => {
                    const inside = sectors.filter((s) => s.quadrant === p.key);
                    return (
                      <div key={p.key}>
                        <dt>{p.key}</dt>
                        <dd className="cap">{p.text}</dd>
                        <dd>
                          {inside.length
                            ? inside.map((s, i) => (
                                <span key={s.symbol}>
                                  <Link
                                    className="link"
                                    href={stockHref(s.symbol)}
                                    onPointerEnter={() => setActive(s.symbol)}
                                    onPointerLeave={() => setActive(null)}
                                    onFocus={() => setActive(s.symbol)}
                                    onBlur={() => setActive(null)}
                                  >
                                    {s.name}
                                  </Link>
                                  {i < inside.length - 1 && ", "}
                                </span>
                              ))
                            : ranked.length
                              ? "None now"
                              : "n/a"}
                        </dd>
                      </div>
                    );
                  })}
                </dl>
              )}
              <p className="hint mt-6">
                Sectors tend to move through these in order: improving, leading, weakening, lagging, then improving again. It is a
                habit of markets, not a rule.
              </p>
            </Section>
          </div>
        </div>

        <div className="row">
          <div className="c12">
            <Section
              title="Returns against the Nifty 50"
              hint="Ranked by strength across one, three and six months, with three months counting most."
            >
              {isLoading ? (
                <SkeletonRows rows={12} height={48} />
              ) : !sectors.length ? (
                <p className="hint">Sector prices are not loading. This page refreshes on its own every 15 minutes.</p>
              ) : (
                <table className="t">
                  <thead>
                    <tr>
                      <th scope="col">Sector</th>
                      <th scope="col">1 month</th>
                      <th scope="col">3 months</th>
                      <th scope="col">6 months</th>
                      <th scope="col">Lead over 1 month</th>
                      <th scope="col">Lead over 3 months</th>
                      <th scope="col">Phase</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sectors.map((s) => (
                      <LinkRow key={s.symbol} href={stockHref(s.symbol)}>
                        <NameCell href={stockHref(s.symbol)} name={s.name} phone={phone(s)} />
                        <td>
                          <Change value={s.ret1M} digits={1} />
                        </td>
                        <td className="c-p">
                          <Change value={s.ret3M} digits={1} />
                        </td>
                        <td>
                          <Change value={s.ret6M} digits={1} />
                        </td>
                        <td>{s.rs1M === undefined ? "n/a" : <span className={direction(s.rs1M)}>{fmtChange(s.rs1M, 1)}</span>}</td>
                        <td>
                          <LeadBar value={s.rs3M} max={max} />
                        </td>
                        <td>{s.quadrant ?? "n/a"}</td>
                      </LinkRow>
                    ))}
                  </tbody>
                  {bench && (
                    <tfoot>
                      <tr>
                        <td className="c-n">
                          <span className="nm">Nifty 50</span>
                          <small className="ph">For comparison, 3 months</small>
                        </td>
                        <td>
                          <Change value={bench.ret1M} digits={1} />
                        </td>
                        <td className="c-p">
                          <Change value={bench.ret3M} digits={1} />
                        </td>
                        <td>
                          <Change value={bench.ret6M} digits={1} />
                        </td>
                        <td colSpan={3} />
                      </tr>
                    </tfoot>
                  )}
                </table>
              )}
              <p className="hint mt-6">
                A lead is the return of the sector index less the return of the Nifty 50 over the same days, in percentage points. One
                month is 21 trading days and three months is 63. Not investment advice.
              </p>
            </Section>
          </div>
        </div>
      </div>
    </>
  );
}

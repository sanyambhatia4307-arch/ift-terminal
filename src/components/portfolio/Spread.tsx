"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Bars } from "@/components/ui/bars";
import { stockHref } from "@/components/ui/link-row";
import { Section } from "@/components/ui/section";
import { Skeleton, SkeletonRows } from "@/components/ui/skeleton";
import { useBetas, useScreener } from "@/hooks/queries";
import { fmt } from "@/lib/format";
import { sectorLabel, shortName } from "@/lib/names";
import { Gain } from "./HoldingsTable";
import { listWords, type Position } from "./positions";

/** Above any of these the holdings count as concentrated. In percent of the value. */
const LIMIT = { one: 25, five: 70, sector: 40 };
/** Beta is shown only when this share of the value has one. */
const BETA_COVER = 0.6;
const NO_SECTOR = "Sector not known";

/** The shorter of the two names, so it fits beside its bar. */
const barName = (p: Position) => {
  const short = shortName(p.symbol, p.quote?.name);
  return short.length < p.name.length ? short : p.name;
};

const pct = (n: number) => `${fmt(n, 1)}%`;

/** How much rides on a few holdings, where the money sits, and what made or lost the most. */
export function Spread({ rows, total }: { rows: Position[]; total: number }) {
  const { data: screener, isLoading: sectorsLoading } = useScreener();
  const symbols = useMemo(() => rows.map((p) => p.symbol), [rows]);
  const { data: betas, isLoading: betaLoading } = useBetas(symbols);

  const sectorOf = useMemo(() => new Map((screener?.rows ?? []).map((r) => [r.symbol, r.sector])), [screener]);
  if (total <= 0) return null;

  const n = rows.length;
  const share = (p: Position) => (p.value / total) * 100;
  const largest = rows[0];
  const five = rows.slice(0, 5).reduce((a, p) => a + share(p), 0);
  // One over the sum of squared weights.
  const equal = 1 / rows.reduce((a, p) => a + (p.value / total) ** 2, 0);

  const bySector = new Map<string, number>();
  for (const p of rows) {
    const sector = sectorOf.get(p.symbol);
    const key = sector ? sectorLabel(sector) : NO_SECTOR;
    bySector.set(key, (bySector.get(key) ?? 0) + share(p));
  }
  const sectors = [...bySector].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  const unknown = bySector.get(NO_SECTOR) ?? 0;
  const topSector = sectors.find((s) => s.name !== NO_SECTOR);

  const withBeta = rows.filter((p) => betas?.[p.symbol] !== undefined);
  const covered = withBeta.reduce((a, p) => a + p.value, 0) / total;
  const beta =
    covered >= BETA_COVER ? withBeta.reduce((a, p) => a + (betas?.[p.symbol] ?? 0) * p.value, 0) / (covered * total) : undefined;

  const over = [
    share(largest) > LIMIT.one && `${largest.name} alone is ${pct(share(largest))} of the value (the limit here is ${LIMIT.one}%)`,
    five > LIMIT.five &&
      (n <= 5 ? `with only ${n} holdings there is little to spread it over` : `the five largest hold ${pct(five)} (limit ${LIMIT.five}%)`),
    topSector && topSector.value > LIMIT.sector && `${pct(topSector.value)} is in one sector, ${topSector.name.toLowerCase()} (limit ${LIMIT.sector}%)`,
  ].filter((s): s is string => !!s);
  const why =
    n === 1
      ? `All of it is in one holding, ${largest.name}`
      : over.length
        ? listWords(over)
        : `No holding is above ${LIMIT.one}% of the value, the five largest hold ${pct(five)}, which is within ${LIMIT.five}%, and no sector we can name is above ${LIMIT.sector}%`;

  const ranked = rows.filter((p) => p.profit !== undefined).sort((a, b) => (b.profit ?? 0) - (a.profit ?? 0));
  const made = ranked.slice(0, 2).filter((p) => (p.profit ?? 0) > 0);
  const lost = ranked.slice(-2).reverse().filter((p) => (p.profit ?? 0) < 0);

  return (
    <>
      <div className="row">
        <Section title="How spread out it is" className="c5">
          {sectorsLoading && !over.length ? (
            <>
              <Skeleton className="h-12 w-56" />
              <Skeleton className="mt-4 h-20 w-full" />
            </>
          ) : (
            <>
              <p className="call">{over.length ? "Concentrated" : "Diversified"}</p>
              <p className="read">{why.charAt(0).toUpperCase() + why.slice(1)}.</p>
              {!sectorsLoading && n > 1 && unknown > 0 && (
                <p className="hint mt-3">
                  {screener
                    ? `We have no sector for ${pct(unknown)} of the value, so the sector check leaves it out.`
                    : "Sectors did not load, so that check is left out."}
                </p>
              )}
            </>
          )}
        </Section>
        <dl className="facts c7 content-start">
          <dt>{pct(share(largest))}</dt>
          <dd>
            <b>in {largest.name},</b> {n === 1 ? "your only holding." : "your largest holding. If it falls 10%, the whole falls about "}
            {n > 1 && `${pct(share(largest) / 10)}.`}
          </dd>
          <dt>{pct(five)}</dt>
          <dd>
            <b>in your five largest holdings.</b> {n <= 5 ? `You hold ${n}, so this is all of it.` : `The other ${n - 5} share the rest.`}
          </dd>
          <dt>{fmt(equal, 1)}</dt>
          <dd>
            <b>holdings of equal size</b> would be spread as widely as yours. You hold {n}.
            {equal < 4 && " Below four, a few stocks decide most of the result."}
          </dd>
          <dt>{beta !== undefined ? fmt(beta) : betaLoading ? "…" : "n/a"}</dt>
          <dd>
            <b>beta, how much they move with the market.</b>{" "}
            {beta !== undefined
              ? `When the Nifty 50 moved 1%, these holdings tended to move ${fmt(beta)}%. From one year of daily prices${
                  covered < 0.99 ? `, covering ${fmt(covered * 100, 0)}% of the value` : ""
                }.`
              : betaLoading
                ? "Working it out from one year of daily prices."
                : betas
                  ? `It needs a year of prices for at least 60% of the value. We have ${fmt(covered * 100, 0)}%.`
                  : "It did not load. Refresh the page to try again."}
          </dd>
        </dl>
      </div>

      <div className="row">
        <Section
          title="Share of each holding"
          className="c7"
          hint={rows.some((p) => !p.quote) && "Where a price is missing, the share uses what you paid."}
        >
          <div style={{ "--name": "150px" } as React.CSSProperties}>
            <Bars
              label="Share of the total value in each holding, largest first"
              items={rows.map((p) => ({
                key: p.id,
                name: barName(p),
                value: p.value,
                text: pct(share(p)),
                href: stockHref(p.symbol),
              }))}
            />
          </div>
        </Section>
        <div className="c5">
          <Section title="By sector">
            {sectorsLoading ? (
              <SkeletonRows rows={Math.min(5, n)} height={40} />
            ) : (
              <div style={{ "--name": "150px" } as React.CSSProperties}>
                <Bars
                  label="Share of the total value in each sector, largest first"
                  items={sectors.map((s) => ({ key: s.name, name: s.name, value: s.value, text: pct(s.value) }))}
                />
              </div>
            )}
          </Section>
          {made.length + lost.length > 0 && (
            <div className="mt-14">
              <h3>Most made and most lost</h3>
              <dl className="list mt-3">
                {[...made, ...lost].map((p) => (
                  <div key={p.id}>
                    <dt>
                      <Link className="link" href={stockHref(p.symbol)} prefetch={false}>
                        {p.name}
                      </Link>
                    </dt>
                    <dd>
                      <Gain value={p.profit ?? 0} />
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="cap mt-2">Profit or loss since you bought, in rupees.</p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

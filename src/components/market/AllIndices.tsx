"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Constituents } from "@/components/market/Constituents";
import { Change } from "@/components/ui/change";
import { ExpandRow } from "@/components/ui/expand-row";
import { LinkRow, NameCell, stockHref } from "@/components/ui/link-row";
import { RangeMark } from "@/components/ui/range-bar";
import { Section } from "@/components/ui/section";
import { Seg } from "@/components/ui/seg";
import { SkeletonRows } from "@/components/ui/skeleton";
import { SortHead, type Sort } from "@/components/ui/sort-head";
import { useIndices } from "@/hooks/queries";
import { INDEX_CONSTITUENTS } from "@/lib/data/constituents";
import { INDEX_YAHOO } from "@/lib/data/index-symbols";
import { fmt } from "@/lib/format";
import { indexName } from "@/lib/names";
import type { IndexQuote } from "@/types/market";

type Group = "main" | "sectors" | "themes" | "strategies" | "bonds" | "all";
type Key = "last" | "changePercent" | "pe" | "pb" | "divYield";

/** The exchange's own groups, in plain words. */
const GROUPS: Array<{ value: Group; label: string; match: RegExp }> = [
  { value: "main", label: "Main", match: /DERIVATIVES|BROAD/ },
  { value: "sectors", label: "Sectors", match: /SECTORAL/ },
  { value: "themes", label: "Themes", match: /THEMATIC/ },
  { value: "strategies", label: "Strategies", match: /STRATEGY/ },
  { value: "bonds", label: "Bonds", match: /FIXED/ },
  { value: "all", label: "All", match: /./ },
];
const COLUMNS = 11;

/** Every index the exchange publishes. Those whose companies we follow open in place. */
export function AllIndices() {
  const { data, isLoading } = useIndices();
  const [group, setGroup] = useState<Group>("main");
  const [open, setOpen] = useState<string | null>(null);
  const [sort, setSort] = useState<Sort<Key> | null>(null);
  const list = useMemo(() => data?.all ?? [], [data]);
  const grouped = list.some((i) => i.category);

  const rows = useMemo(() => {
    const match = GROUPS.find((g) => g.value === group)!.match;
    const kept = grouped ? list.filter((i) => match.test(i.category ?? "")) : list;
    if (!sort) return kept;
    const m = sort.asc ? 1 : -1;
    return kept.slice().sort((a, b) => {
      const x = a[sort.key];
      const y = b[sort.key];
      if (x === undefined) return y === undefined ? 0 : 1;
      if (y === undefined) return -1;
      return (x - y) * m;
    });
  }, [list, group, grouped, sort]);

  const onSort = (key: Key) => setSort((s) => ({ key, asc: s?.key === key ? !s.asc : false }));
  const head = { sort, onSort };

  const cells = (i: IndexQuote) => (
    <>
      <td className="c-p">{fmt(i.last)}</td>
      <td className="c-c">
        <Change value={i.changePercent} />
      </td>
      <td className="lap">{fmt(i.open)}</td>
      <td>{fmt(i.low)}</td>
      <td>{fmt(i.high)}</td>
      {/* The exchange sends 0 for an index younger than a year. */}
      <td>{fmt(i.yearLow || undefined)}</td>
      <td>{fmt(i.yearHigh || undefined)}</td>
      <td>{fmt(i.pe, 1)}</td>
      <td>{fmt(i.pb, 1)}</td>
      <td>{i.divYield === undefined ? "n/a" : `${fmt(i.divYield)}%`}</td>
    </>
  );
  const year = (i: IndexQuote) => (i.yearLow ? `52 weeks ${fmt(i.yearLow, 0)} to ${fmt(i.yearHigh, 0)}` : undefined);

  return (
    <Section
      id="indices"
      className="stop"
      title="All indices"
      right={
        grouped ? (
          <Seg
            label="Group of indices"
            value={group}
            onChange={(g) => {
              setGroup(g);
              setOpen(null);
            }}
            options={GROUPS}
          />
        ) : undefined
      }
      hint="An index with an arrow opens to show its companies. Choose a heading to sort."
    >
      {isLoading ? (
        <SkeletonRows rows={14} height={46} />
      ) : rows.length === 0 ? (
        <p className="hint">Index levels are not loading. They refresh on their own every 30 seconds.</p>
      ) : (
        <table className="t scr">
          <thead>
            <tr>
              <th scope="col">Index</th>
              <SortHead id="last" title="Sort by level" {...head}>
                Level
              </SortHead>
              <SortHead id="changePercent" title="Sort by change" {...head}>
                Change
              </SortHead>
              <th scope="col" className="lap">
                Open
              </th>
              <th scope="col">Day low</th>
              <th scope="col">Day high</th>
              <th scope="col">52 week low</th>
              <th scope="col">52 week high</th>
              <SortHead id="pe" title="Sort by price to earnings" {...head}>
                P/E
              </SortHead>
              <SortHead id="pb" title="Sort by price to book value" {...head}>
                P/B
              </SortHead>
              <SortHead id="divYield" title="Sort by dividend yield" {...head}>
                Yield
              </SortHead>
            </tr>
          </thead>
          <tbody>
            {rows.map((i) => {
              const name = indexName(i.name);
              if (INDEX_CONSTITUENTS[i.symbol]) {
                return (
                  <ExpandRow
                    key={i.symbol}
                    name={name}
                    phone={year(i)}
                    open={open === i.symbol}
                    onToggle={() => setOpen(open === i.symbol ? null : i.symbol)}
                    span={COLUMNS}
                    cells={cells(i)}
                  >
                    <div className="hd">
                      <h3>Companies in the {name}</h3>
                      <Link href={stockHref(i.symbol)}>Chart and analysis</Link>
                    </div>
                    <Constituents index={i.symbol} />
                  </ExpandRow>
                );
              }
              const href = INDEX_YAHOO[i.symbol] ? stockHref(i.symbol) : undefined;
              const row = (
                <>
                  <NameCell href={href} name={name} phone={year(i)} />
                  {cells(i)}
                </>
              );
              return href ? (
                <LinkRow key={i.symbol} href={href}>
                  {row}
                </LinkRow>
              ) : (
                <tr key={i.symbol}>{row}</tr>
              );
            })}
          </tbody>
        </table>
      )}
    </Section>
  );
}

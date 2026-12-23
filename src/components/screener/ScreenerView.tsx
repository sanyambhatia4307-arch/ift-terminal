"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { MarketMap, type MapItem } from "@/components/market/MarketMap";
import { ALL_COLUMNS, VIEWS, phoneLine, type ViewKey } from "@/components/screener/columns";
import { LIMITS, SCREENS, countFilters, median, passes, sameFilters, type Filters, type SortKey } from "@/components/screener/screens";
import { PageHeader } from "@/components/shell/PageHeader";
import { Change } from "@/components/ui/change";
import { Icon, Tri } from "@/components/ui/icon";
import { LinkRow, NameCell, stockHref } from "@/components/ui/link-row";
import { Section } from "@/components/ui/section";
import { Seg } from "@/components/ui/seg";
import { Skeleton, SkeletonRows } from "@/components/ui/skeleton";
import { SortHead, type Sort } from "@/components/ui/sort-head";
import { useScreener } from "@/hooks/queries";
import { scoreBlue } from "@/lib/colour";
import { fmt, fmtInr, fmtInrCompact, fmtPct } from "@/lib/format";
import { companyName, sectorLabel, shortName } from "@/lib/names";
import type { ScreenerRow } from "@/lib/screener";
import { cn } from "@/lib/utils";

const SHOWN = 25;
const KEY_STEPS = [40, 48, 56, 64, 72, 79];
const mapHeight = (w: number) => (w < 600 ? 620 : Math.round(Math.max(480, Math.min(640, w * 0.45))));
const firstSort = (key: SortKey): Sort<SortKey> => ({
  key,
  asc: key === "name" || !!ALL_COLUMNS.find((c) => c.key === key)?.low,
});

export function ScreenerView() {
  const { data, isLoading, isError } = useScreener();
  const [filters, setFilters] = useState<Filters>({});
  const [sector, setSector] = useState("");
  const [query, setQuery] = useState("");
  const [more, setMore] = useState(false);
  const [view, setView] = useState<ViewKey>("scores");
  const [sort, setSort] = useState<Sort<SortKey>>(firstSort("composite"));
  const [all, setAll] = useState(false);
  const [near, setNear] = useState<string | null>(null);

  // Stocks without enough company figures have no score, so they are left out.
  const universe = useMemo(
    () =>
      (data?.rows ?? [])
        .filter((r) => r.composite !== undefined)
        .map((r) => ({ ...r, name: companyName(r.symbol, r.name) })),
    [data]
  );
  const screen = SCREENS.find((s) => sameFilters(s.filters, filters));

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const kept = universe.filter(
      (r) => passes(r, filters) && (!sector || r.sector === sector) && (!q || `${r.symbol} ${r.name}`.toLowerCase().includes(q))
    );
    const m = sort.asc ? 1 : -1;
    return kept.sort((a, b) => {
      const x = a[sort.key];
      const y = b[sort.key];
      if (x === undefined) return y === undefined ? 0 : 1; // missing values stay at the bottom
      if (y === undefined) return -1;
      const d = typeof x === "string" ? x.localeCompare(y as string) : x - (y as number);
      return d * m || (b.marketCap ?? 0) - (a.marketCap ?? 0);
    });
  }, [universe, filters, sector, query, sort]);

  useEffect(() => setAll(false), [filters, sector, query]);

  const matches = useMemo(() => new Set(rows.map((r) => r.symbol)), [rows]);
  const items = useMemo<MapItem[]>(
    () =>
      universe.map((r) => ({
        symbol: r.symbol,
        name: r.name,
        short: shortName(r.symbol, r.name),
        size: r.marketCap || 1e11,
        group: r.sector ?? "Other",
        paint: scoreBlue(r.composite!),
        value: String(r.composite),
        price: fmtInr(r.price),
        card: [
          ["Overall score", r.composite],
          ["Value", r.valueScore ?? "n/a"],
          ["Quality", r.qualityScore ?? "n/a"],
          ["Growth", r.growthScore ?? "n/a"],
          ["Momentum", r.momentumScore ?? "n/a"],
          ["Today", <Change key="c" value={r.changePct} />],
          ["Market value", fmtInrCompact(r.marketCap)],
        ],
      })),
    [universe]
  );

  const pick = (id: string) => {
    const s = SCREENS.find((x) => x.id === id)!;
    setFilters(s.filters);
    setSort(firstSort(s.sort));
  };
  const onSort = (key: SortKey) => setSort((s) => (s.key === key ? { key, asc: !s.asc } : firstSort(key)));
  const reset = () => {
    setFilters({});
    setSector("");
    setQuery("");
    setSort(firstSort("composite"));
  };

  const active = countFilters(filters);
  const touched = active > 0 || !!sector || !!query;
  const columns = VIEWS.find((v) => v.value === view)!.columns;
  const pe = median(rows.map((r) => (r.pe && r.pe > 0 ? r.pe : undefined)));
  const roe = median(rows.map((r) => r.roe));
  const only = [sector && `in ${sectorLabel(sector).toLowerCase()}`, query.trim() && `named "${query.trim()}"`].filter(Boolean).join(", ");
  const cell = (r: ScreenerRow, key: string) => columns.find((c) => c.key === key)!.cell(r);

  return (
    <>
      <PageHeader
        title="Screener"
        big={data ? `${rows.length} ${rows.length === 1 ? "stock" : "stocks"}` : "\u00a0"}
        move={`${screen ? screen.text : "Your own filters"}${only ? `, ${only}` : ""}`}
      >
        <div className="presets seg" role="group" aria-label="Ready made screens">
          {SCREENS.map((s) => (
            <button key={s.id} type="button" aria-pressed={screen?.id === s.id} onClick={() => pick(s.id)}>
              {s.label}
              {data && <span>{universe.filter((r) => passes(r, s.filters)).length}</span>}
            </button>
          ))}
        </div>
      </PageHeader>

      <div className="ground wrap">
        <div className="pt-11">
          <Section
            title="Score map"
            right={
              <div className="key" role="img" aria-label="Colour key: pale blue is an overall score of 40 or less, dark blue is 79 or more">
                Score 40
                <span>
                  {KEY_STEPS.map((s) => (
                    <i key={s} style={{ background: scoreBlue(s).bg }} />
                  ))}
                </span>
                79
              </div>
            }
          >
            {isLoading ? (
              <Skeleton className="h-[620px]" />
            ) : isError || !items.length ? (
              <p className="hint">Company figures are not loading. Try again in a minute, since the source limits how often we can ask.</p>
            ) : (
              <>
                <MarketMap
                  items={items}
                  height={mapHeight}
                  label="Stocks by sector. Size is market value and a darker blue is a higher overall score."
                  groupLabel={sectorLabel}
                  onPick={(g) => setSector((s) => (s === g ? "" : g))}
                  picked={sector}
                  isOff={(i) => !matches.has(i.symbol)}
                  highlight={near}
                />
                <p className="hint mt-3">
                  Darker is a higher overall score, and size is market value. Choose a sector name to see only that sector. Stocks
                  outside your screen turn grey.
                </p>
              </>
            )}
          </Section>
        </div>

        <div className="filters">
          <label className="field wideq">
            Company or symbol
            <input
              type="search"
              autoComplete="off"
              placeholder="For example, Infosys"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <label className="field">
            Sector
            <select value={sector} onChange={(e) => setSector(e.target.value)}>
              <option value="">All sectors</option>
              {(data?.sectors ?? []).map((s) => (
                <option key={s} value={s}>
                  {sectorLabel(s)}
                </option>
              ))}
            </select>
          </label>
          <label className="field sorter">
            Sort by
            <select value={sort.key} onChange={(e) => setSort(firstSort(e.target.value as SortKey))}>
              <option value="name">Name</option>
              {ALL_COLUMNS.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.title}
                </option>
              ))}
            </select>
          </label>
          <button type="button" className="btn" aria-expanded={more} aria-controls="limits" onClick={() => setMore(!more)}>
            {active ? `More filters, ${active} on` : "More filters"}
            <Icon name="chevron" size={18} className={cn("transition-transform", more && "rotate-180")} />
          </button>
          {touched && (
            <button type="button" className="btn" onClick={reset}>
              Clear filters
            </button>
          )}
          <p className="count" role="status">
            {data ? `${rows.length} of ${universe.length} stocks` : isError ? "The list did not load" : "Loading stocks"}
          </p>
        </div>
        {more && (
          <div className="limits" id="limits">
            {LIMITS.map((l) => (
              <label key={l.key} className="field">
                {l.label}
                <input
                  type="number"
                  inputMode="decimal"
                  step="any"
                  placeholder={l.hint}
                  value={filters[l.key] ?? ""}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, [l.key]: e.target.value === "" ? undefined : Number(e.target.value) }))
                  }
                />
              </label>
            ))}
            <label className="tick wide">
              <input
                type="checkbox"
                checked={!!filters.momentumOnly}
                onChange={(e) => setFilters((f) => ({ ...f, momentumOnly: e.target.checked || undefined }))}
              />
              Above the 200 day average and within 12% of the 52 week high
            </label>
          </div>
        )}

        <Section
          title="Results"
          right={<Seg label="Columns to show" value={view} onChange={setView} options={VIEWS} className="dk" />}
          hint={
            rows.length > 1 && pe !== undefined && roe !== undefined ? (
              <>
                The middle stock here has a P/E of {fmt(pe, 1)} and a return on equity of {fmtPct(roe, false, 1)}.
                <span className="dk"> Choose a heading to sort.</span>
              </>
            ) : undefined
          }
        >
          {isLoading ? (
            <SkeletonRows rows={12} height={46} />
          ) : rows.length === 0 ? (
            !isError && (
              <div className="none">
                <p>No stock passes all of these filters. Try another sector, a shorter name, or start again.</p>
                <button type="button" className="btn" onClick={reset}>
                  Clear filters
                </button>
              </div>
            )
          ) : (
            <>
              <table className="t scr">
                <thead>
                  <tr>
                    <th scope="col" aria-sort={sort.key === "name" ? (sort.asc ? "ascending" : "descending") : undefined}>
                      <button type="button" title="Sort by name" onClick={() => onSort("name")}>
                        Company
                        {sort.key === "name" && <Tri value={sort.asc ? 1 : -1} />}
                      </button>
                    </th>
                    {columns.map((c) => (
                      <SortHead
                        key={c.key}
                        id={c.key}
                        sort={sort}
                        onSort={onSort}
                        title={`Sort by ${c.title.toLowerCase().replace("p/", "P/")}`}
                        className={c.key === "marketCap" ? c.className : undefined}
                      >
                        {c.label}
                      </SortHead>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(all ? rows : rows.slice(0, SHOWN)).map((r) => (
                    <LinkRow
                      key={r.symbol}
                      href={stockHref(r.symbol)}
                      onPointerEnter={() => setNear(r.symbol)}
                      onPointerLeave={() => setNear(null)}
                    >
                      <NameCell href={stockHref(r.symbol)} name={r.name} detail={r.symbol} phone={phoneLine(r, sort.key)} />
                      {columns.map((c) => (
                        <td key={c.key} className={c.className}>
                          {cell(r, c.key)}
                        </td>
                      ))}
                    </LinkRow>
                  ))}
                </tbody>
              </table>
              {rows.length > SHOWN && !all && (
                <div className="after">
                  <button type="button" className="btn" onClick={() => setAll(true)}>
                    Show all {rows.length} stocks
                  </button>
                </div>
              )}
            </>
          )}
          <p className="hint mt-8">
            Each score runs from 0 to 100 and comes from fixed bands, so a P/E of 15 or less always earns the same marks. Overall is the
            plain average of value, quality, growth and momentum. The score on a stock&apos;s own page has seven parts, so the two can
            differ. The bands are set out in the <Link className="link" href="/methodology">methodology</Link>.
            {data ? ` ${universe.length} of the ${data.universe} stocks we follow have enough figures to be scored.` : ""} Company figures
            come from Yahoo and refresh every six hours. Not investment advice.
          </p>
        </Section>
      </div>
    </>
  );
}

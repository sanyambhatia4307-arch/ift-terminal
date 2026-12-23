"use client";

import { useMemo, useRef, useState } from "react";
import { MeasureTable } from "@/components/compare/MeasureTable";
import { ScoreRows } from "@/components/compare/ScoreRows";
import { MOST, useCompare, type Pick } from "@/components/compare/use-compare";
import { yearOf, yearSentence } from "@/components/compare/year";
import { YearChart } from "@/components/compare/YearChart";
import { Icon } from "@/components/ui/icon";
import { Section } from "@/components/ui/section";
import { Skeleton } from "@/components/ui/skeleton";
import { SymbolPicker } from "@/components/ui/symbol-picker";

const START: Pick[] = [
  { symbol: "TCS", slot: 0 },
  { symbol: "INFY", slot: 1 },
];

export function CompareView() {
  const [picks, setPicks] = useState<Pick[]>(START);
  const stocks = useCompare(picks);
  const year = yearOf(stocks);
  const shown = useMemo(() => picks.map((p) => p.symbol), [picks]);
  const waiting = stocks.some((s) => s.chart.isLoading);
  const noChart = stocks.filter((s) => !s.chart.isLoading && !year.lines.some((l) => l.symbol === s.symbol));

  // The button that was pressed goes away with its stock, so the keyboard needs a new place to be.
  const bar = useRef<HTMLDivElement>(null);
  const focusIn = (where: string) => requestAnimationFrame(() => bar.current?.querySelector<HTMLElement>(where)?.focus());

  const add = (symbol: string, name: string) => {
    if (picks.length === MOST - 1) focusIn(".chip:nth-last-child(2) button");
    setPicks((now) => {
      if (now.length >= MOST || now.some((p) => p.symbol === symbol)) return now;
      // Take the first free colour, so the stocks already here keep theirs.
      const slot = Array.from({ length: MOST }, (_, i) => i).find((i) => !now.some((p) => p.slot === i))!;
      return [...now, { symbol, name, slot }];
    });
  };

  return (
    <div className="ground wrap">
      <div className="row first">
        <div className="c12">
          <div className="flex flex-wrap items-end gap-3" ref={bar}>
            {stocks.map((s) => (
              <span key={s.symbol} className="chip">
                <i aria-hidden style={{ color: s.colour }} />
                {s.short}
                <button
                  type="button"
                  aria-label={`Remove ${s.name}`}
                  onClick={(e) => {
                    setPicks((now) => now.filter((p) => p.symbol !== s.symbol));
                    if (e.detail === 0) focusIn("input");
                  }}
                >
                  <Icon name="close" size={16} />
                </button>
              </span>
            ))}
            {picks.length < MOST ? (
              <SymbolPicker
                label={`Add a stock, up to ${MOST}`}
                exclude={shown}
                onPick={add}
                className="w-full sm:w-[280px]"
              />
            ) : (
              <p className="cap leading-10">Four is the most. Remove one to add another.</p>
            )}
          </div>
        </div>
      </div>

      {!stocks.length ? (
        <div className="none">
          <p>There is nothing to compare yet. Search for a stock above, or start with two large IT companies.</p>
          <button type="button" className="btn dark" onClick={() => setPicks(START)}>
            Compare TCS and Infosys
          </button>
        </div>
      ) : (
        <>
          <div className="mt-9 min-h-[76px]" aria-live="polite">
            {waiting ? (
              <div aria-hidden className="space-y-3">
                <Skeleton className="h-7 w-[min(92%,620px)]" />
                <Skeleton className="h-7 w-[min(64%,420px)]" />
              </div>
            ) : (
              <p className="brief !max-w-[34em]">
                {yearSentence(year.lines) || "There is no year of prices for this choice."}
                {stocks.length === 1 && " Add another stock to compare it with."}
              </p>
            )}
          </div>

          <div className="row near !mt-14">
            <Section
              className="c12"
              title="One year of prices"
              hint="Every stock starts at 100, so 120 means it has risen 20%. Point at the chart to read a day. Dividends are not counted."
            >
              {year.lines.length ? (
                <YearChart year={year} />
              ) : waiting ? (
                <Skeleton className="h-[320px] w-full min-[661px]:h-[430px]" />
              ) : (
                <p className="hint">The price feed did not answer. Reload the page in a minute, or pick another stock.</p>
              )}
              {noChart.length > 0 && year.lines.length > 0 && (
                <p className="cap mt-3">No year of prices for {noChart.map((s) => s.name).join(", ")}.</p>
              )}
            </Section>
          </div>

          <ScoreRows stocks={stocks} />

          <div className="row">
            <Section
              className="c12"
              title="The numbers"
              hint="From each company's latest accounts and the analysts who follow it. Prices can be 15 minutes late."
            >
              <MeasureTable stocks={stocks} />
            </Section>
          </div>
        </>
      )}
    </div>
  );
}

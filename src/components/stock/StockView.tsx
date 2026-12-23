"use client";

import { useState } from "react";
import { ResultsBrief } from "@/components/earnings/EarningsBrief";
import { Constituents } from "@/components/market/Constituents";
import { NewsList } from "@/components/market/NewsList";
import { About } from "@/components/stock/About";
import { Analysts } from "@/components/stock/Analysts";
import { Financials } from "@/components/stock/Financials";
import { JumpBar, type JumpLink } from "@/components/stock/JumpBar";
import { KeyNumbers } from "@/components/stock/KeyNumbers";
import { Peers } from "@/components/stock/Peers";
import { PriceDetail } from "@/components/stock/PriceDetail";
import { Promoters } from "@/components/stock/Promoters";
import type { RangeKey } from "@/components/stock/ranges";
import { Score } from "@/components/stock/Score";
import { displayName, StockHero } from "@/components/stock/StockHero";
import { useFundamentals, useQuote } from "@/hooks/queries";
import { isIndex } from "@/lib/data/index-symbols";

const COMPANY: JumpLink[] = [
  { id: "score", label: "Score" },
  { id: "chart", label: "Chart" },
  { id: "analysts", label: "Analysts" },
  { id: "numbers", label: "Key numbers" },
  { id: "financials", label: "Financials" },
  { id: "peers", label: "Peers" },
  { id: "promoters", label: "Promoters" },
  { id: "results", label: "Results" },
  { id: "news", label: "News" },
];

export function StockView({ symbol }: { symbol: string }) {
  const [range, setRange] = useState<RangeKey>("1Y");
  const { data: q } = useQuote(symbol);
  const { data: f, isError } = useFundamentals(symbol);
  // Indices, commodities and funds have a price but no company behind them.
  const index = isIndex(symbol);
  // India VIX is worked out from option prices, so it has no companies to list.
  const members = index && !symbol.includes("VIX");
  const company = !index && (f ? !!(f.sector || f.marketCap) : !isError);
  const name = displayName(symbol, q?.name);
  const links = COMPANY.filter((l) => company || ["score", "chart", "news"].includes(l.id));
  if (members) links.splice(2, 0, { id: "companies", label: "Companies" });

  return (
    <>
      <StockHero symbol={symbol} rangeKey={range} onRange={setRange} />
      <JumpBar links={links} />
      <div className="ground wrap">
        <Score symbol={symbol} />
        <PriceDetail symbol={symbol} name={name} rangeKey={range} onRange={setRange} />
        {members && (
          <section className="row stop" id="companies">
            <div className="c12">
              <div className="hd">
                <h2>Companies in the index</h2>
              </div>
              <Constituents index={symbol} />
            </div>
          </section>
        )}
        {!index && !f && isError && !symbol.includes("=") && (
          <p className="hint mt-14">The company figures did not load. Reload the page in a minute to try again.</p>
        )}
        {company && (
          <>
            <div className="row">
              <Analysts symbol={symbol} />
              <KeyNumbers symbol={symbol} />
            </div>
            <Financials symbol={symbol} />
            <Peers symbol={symbol} />
            <div className="row">
              <Promoters symbol={symbol} className="c4 stop" />
              <section className="c8 stop" id="results">
                <div className="hd">
                  <h2>Latest results</h2>
                </div>
                <ResultsBrief symbol={symbol} />
              </section>
            </div>
          </>
        )}
        <section className="row stop" id="news">
          <div className={company ? "c7" : "c12"}>
            <NewsList query={`${f?.name ?? q?.name ?? name} ${company ? "stock" : ""}`.trim()} count={8} title={`${name} in the news`} link />
          </div>
          {company && <About symbol={symbol} className="c5" />}
        </section>
      </div>
    </>
  );
}

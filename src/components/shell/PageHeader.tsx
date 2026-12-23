"use client";

import Link from "next/link";
import { HorizonLine, STRIP_GEO } from "@/components/horizon/HorizonLine";
import { Change } from "@/components/ui/change";
import { useChart } from "@/hooks/queries";
import { fmt, fmtDay } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface HeaderLine {
  symbol: string;
  label: string;
  /** NSE hours: spread the line over the trading day */
  session?: boolean;
}

const NIFTY: HeaderLine = { symbol: "NIFTY 50", label: "Nifty 50", session: true };

/**
 * The top of every page except Today and a stock: a short sky whose lower edge
 * is a real day line, so the market is always in view.
 */
export function PageHeader({
  title,
  big,
  move,
  subtitle,
  right,
  line = NIFTY,
  children,
}: {
  title: string;
  /** The page's own key number. Without one the title takes its place. */
  big?: React.ReactNode;
  move?: React.ReactNode;
  subtitle?: React.ReactNode;
  right?: React.ReactNode;
  line?: HeaderLine;
  /** A row of choices under the words */
  children?: React.ReactNode;
}) {
  const { data } = useChart(line.symbol, "1d", "5m");
  const candles = data?.candles ?? [];
  const last = candles[candles.length - 1];
  const prev = data?.previousClose;

  return (
    <section className="sky band" aria-label={title}>
      <div className="wrap say">
        <div className="min-w-0">
          <h1 className={cn(big === undefined && "title")}>{title}</h1>
          {big !== undefined && <p className="big">{big}</p>}
          {move && <p className="move">{move}</p>}
          {subtitle && <p className="sub">{subtitle}</p>}
        </div>
        {right && <div className="side">{right}</div>}
        {children && <div className="w-full min-w-0">{children}</div>}
      </div>
      <div className="strip">
        <HorizonLine
          candles={candles}
          prev={prev}
          geo={STRIP_GEO}
          session={line.session}
          tipMinY={-60}
          label={`${line.label}, latest session`}
        />
        {last && (
          <Link className="strip-label" href={`/stock/${encodeURIComponent(line.symbol)}`}>
            {line.label}, {fmtDay(last.time)} <b>{fmt(last.close)}</b>{" "}
            {prev ? <Change value={(last.close / prev - 1) * 100} /> : null}
          </Link>
        )}
      </div>
    </section>
  );
}

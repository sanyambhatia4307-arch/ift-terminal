"use client";

import { useState } from "react";
import { companies, dayNumber, groupDays, longDay, resultDays, type ResultDay } from "@/components/earnings/days";
import { DayRow } from "@/components/earnings/DayRow";
import { ResultsCalendar } from "@/components/earnings/ResultsCalendar";
import { PageHeader } from "@/components/shell/PageHeader";
import { Section } from "@/components/ui/section";
import { Skeleton, SkeletonRows } from "@/components/ui/skeleton";
import { useEarnings } from "@/hooks/queries";
import { NIFTY50 } from "@/lib/data/nifty50";

const SOURCE = "Results dates for the Nifty 50. They come from a public feed, and companies can move them.";

/** "Wipro", "TCS and Infosys", "Titan, Grasim and 2 others". */
function names(d: ResultDay): string {
  const all = d.entries.map((e) => e.name);
  if (all.length <= 2) return all.join(" and ");
  const rest = all.length - 2;
  return `${all[0]}, ${all[1]} and ${rest} ${rest === 1 ? "other" : "others"}`;
}

export function EarningsView() {
  const { data, isLoading, isError, refetch } = useEarnings();
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const toggle = (symbol: string) =>
    setOpen((now) => {
      const next = new Set(now);
      if (!next.delete(symbol)) next.add(symbol);
      return next;
    });

  if (isLoading) {
    return (
      <>
        <PageHeader title="Earnings" big={<span className="wait h-[.95em] w-[3em]" />} move="Reading the dates…" subtitle={SOURCE} />
        <div className="ground wrap">
          <div className="row first">
            <div className="c6 space-y-3">
              <Skeleton className="h-7 w-[92%]" />
              <Skeleton className="h-7 w-[84%]" />
              <Skeleton className="h-7 w-[50%]" />
            </div>
            <Skeleton className="c6 h-[360px]" />
          </div>
          <div className="row">
            <SkeletonRows rows={10} className="c12" />
          </div>
        </div>
      </>
    );
  }

  if (!data?.length) {
    return (
      <>
        <PageHeader title="Earnings" subtitle={SOURCE} />
        <div className="ground wrap">
          <div className="none">
            <p>
              {isError
                ? "The results dates could not be loaded."
                : "No results dates are published right now. The list can be empty between results seasons, and it refreshes every 12 hours."}
            </p>
            <button type="button" className="btn" onClick={() => refetch()}>
              Try again
            </button>
          </div>
        </div>
      </>
    );
  }

  const days = resultDays(data, dayNumber(Date.now()));
  const soon = days.filter((d) => d.ahead >= 0 && d.ahead <= 7).reduce((n, d) => n + d.entries.length, 0);
  const next = days.find((d) => d.ahead >= 0);
  const last = days[days.length - 1];
  const busiest = days.reduce((a, b) => (b.entries.length > a.entries.length ? b : a));
  const confirmed = data.filter((e) => e.confirmed).length;

  return (
    <>
      <PageHeader
        title="Earnings"
        big={soon || "None"}
        move={
          soon
            ? `${soon === 1 ? "company reports" : "companies report"} in the next seven days`
            : `in the next seven days.${next ? ` Next: ${names(next)}, on ${longDay(next.day)}.` : ""}`
        }
        subtitle={SOURCE}
      />
      <div className="ground wrap">
        <div className="row first">
          <div className="c6">
            <p className="brief">
              {data.length} of the {NIFTY50.length} companies have a date
              {days.length > 1 ? `, from ${longDay(days[0].day)} to ${longDay(last.day)}` : `, ${longDay(last.day)}`}.
              {busiest.entries.length > 1 && ` The busiest day is ${longDay(busiest.day)}, when ${busiest.entries.length} report.`}
            </p>
            <dl className="facts mt-10">
              {next && next.ahead > 0 && (
                <>
                  <dt>
                    {next.ahead} {next.ahead === 1 ? "day" : "days"}
                  </dt>
                  <dd>
                    <b>until the next results.</b> {names(next)} {next.entries.length === 1 ? "reports" : "report"} on{" "}
                    {longDay(next.day)}.
                  </dd>
                </>
              )}
              <dt>
                {confirmed} of {data.length}
              </dt>
              <dd>
                <b>dates are marked confirmed,</b> which means the feed gives a single day.{" "}
                {confirmed === data.length
                  ? "None is an estimate."
                  : data.length - confirmed === 1
                    ? "The other one is an estimate, given as a range of days."
                    : `The other ${data.length - confirmed} are estimates, given as a range of days.`}
              </dd>
            </dl>
          </div>
          <section className="c6" aria-label="Days with results">
            <p className="cap mb-3">Companies reporting each day. Choose a day to go to it.</p>
            <ResultsCalendar days={days} />
          </section>
        </div>

        {groupDays(days).map((g, i) => (
          <div className={i ? "row near" : "row"} key={g.title}>
            <Section
              className="c12"
              title={g.title}
              right={<span className="cap">{companies(g.count)}</span>}
              hint={i ? undefined : "Open a company to read its last results and see how the price moved after each one."}
            >
              {g.days.map((d) => (
                <DayRow key={d.day} day={d} open={open} onToggle={toggle} />
              ))}
            </Section>
          </div>
        ))}

        <p className="hint mt-14">
          Prices often move sharply on a results day, and options tend to cost more just before one. Check the score and
          the usual swings on the stock page before holding through it. Not investment advice.
        </p>
      </div>
    </>
  );
}

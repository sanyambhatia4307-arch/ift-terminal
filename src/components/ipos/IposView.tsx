"use client";

import { useQuery } from "@tanstack/react-query";
import type { Ipo, IposPayload } from "@/app/api/ipos/route";
import { IpoTable } from "@/components/ipos/IpoTable";
import { ListedTable } from "@/components/ipos/ListedTable";
import { PageHeader } from "@/components/shell/PageHeader";
import { Section } from "@/components/ui/section";
import { Skeleton, SkeletonRows } from "@/components/ui/skeleton";
import { get } from "@/hooks/queries";
import { fmtDate } from "@/lib/format";

const WHAT = "An IPO is the first time a company sells its shares to the public.";

const TERMS: Array<[string, string]> = [
  ["DRHP", "The draft filing a company sends to SEBI, the market regulator, before it lists."],
  ["Fresh issue", "New shares. The money goes to the company."],
  ["OFS", "Offer for sale. Existing holders sell their shares, so the money goes to them."],
  ["GMP", "Grey market premium: what people pay unofficially, above the issue price, before the shares list."],
  ["Float", "The part of the company that the public can trade."],
  ["AUM", "Assets under management: the money a fund house looks after."],
];

function useIpos() {
  return useQuery({
    queryKey: ["ipos"],
    queryFn: () => get<IposPayload>("/api/ipos"),
    staleTime: 10 * 60 * 1000,
    refetchInterval: 10 * 60 * 1000,
  });
}

function age(iso: string): string {
  const days = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000));
  if (days < 45) return days === 1 ? "1 day ago" : `${days} days ago`;
  return `${Math.round(days / 30.4)} months ago`;
}

const list = (ipos: Ipo[]) => {
  const names = ipos.map((i) => i.company);
  return names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
};

/** Our view of each first day, in one sentence. */
function firstDays(ipos: Ipo[]): string {
  const parts = (
    [
      ["positive", "favourable"],
      ["neutral", "balanced"],
      ["caution", "cautious"],
    ] as const
  ).flatMap(([key, word]) => {
    const those = ipos.filter((i) => i.gainSentiment === key);
    return those.length ? [`${word} for ${list(those)}`] : [];
  });
  return `Our view of the first day of trading is ${parts.join(", and ")}.`;
}

export function IposView() {
  const { data, isLoading, refetch } = useIpos();

  if (isLoading) {
    return (
      <>
        <PageHeader title="IPOs" big={<span className="wait h-[.95em] w-[1.4em]" />} move="Reading the notes…" subtitle={WHAT} />
        <div className="ground wrap">
          <div className="row first">
            <div className="c6 space-y-3">
              <Skeleton className="h-7 w-[92%]" />
              <Skeleton className="h-7 w-[84%]" />
              <Skeleton className="h-7 w-[70%]" />
            </div>
            <Skeleton className="c6 h-40" />
          </div>
          <div className="row">
            <SkeletonRows rows={5} height={74} className="c12" />
          </div>
        </div>
      </>
    );
  }

  if (!data?.ipos.length) {
    return (
      <>
        <PageHeader title="IPOs" subtitle={WHAT} />
        <div className="ground wrap">
          <div className="none">
            <p>The IPO notes could not be loaded.</p>
            <button type="button" className="btn" onClick={() => refetch()}>
              Try again
            </button>
          </div>
        </div>
      </>
    );
  }

  const { ipos, listed, asOf } = data;
  const checked = fmtDate(asOf);
  const news = ipos.flatMap((i) => i.news);
  const since = news.filter((n) => new Date(n.publishedAt).getTime() > new Date(asOf).getTime()).length;

  return (
    <>
      <PageHeader
        title="IPOs"
        big={ipos.length}
        move={`large companies still to list: ${list(ipos)}`}
        subtitle={`${WHAT} ${listed.length} more from our list have done so and now trade.`}
      />
      <div className="ground wrap">
        <div className="row first">
          <div className="c6">
            <p className="brief">{firstDays(ipos)}</p>
          </div>
          <dl className="facts c6">
            <dt>{checked}</dt>
            <dd>
              <b>is when we last checked these facts, {age(asOf)}.</b> Plans may have changed since.
            </dd>
            <dt>
              {since} of {news.length}
            </dt>
            <dd>
              <b>headlines are newer than that.</b> They refresh every ten minutes. Where a headline and a fact disagree,
              go with the newer one.
            </dd>
          </dl>
        </div>

        <div className="row">
          <div className="c12">
            <IpoTable ipos={ipos} checked={checked} />
          </div>
        </div>

        <div className="row">
          <div className="c12">
            <ListedTable listed={listed} />
          </div>
        </div>

        <div className="row">
          <Section title="Words used here" className="c12">
            <dl className="grid gap-x-16 gap-y-5 md:grid-cols-2">
              {TERMS.map(([term, meaning]) => (
                <div key={term} className="grid grid-cols-[104px_minmax(0,1fr)] gap-x-4">
                  <dt className="font-medium">{term}</dt>
                  <dd className="text-second">{meaning}</dd>
                </div>
              ))}
            </dl>
            <p className="hint mt-10">
              The facts and risks are our summaries of public filings and press reports. The first day view is a
              judgement, not a forecast, and grey market prices are unofficial and swing widely. Not investment advice.
            </p>
          </Section>
        </div>
      </div>
    </>
  );
}

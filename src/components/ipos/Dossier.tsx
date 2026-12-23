"use client";

import type { Ipo } from "@/app/api/ipos/route";
import { NewsItems } from "@/components/market/NewsList";
import type { NewsItem } from "@/types/market";

export const VIEW: Record<Ipo["gainSentiment"], string> = {
  positive: "Favourable",
  neutral: "Balanced",
  caution: "Caution",
};

/** Some feeds send a whole post as the title. Keep its first line, without the pictures. */
const tidy = (n: NewsItem): NewsItem => ({
  ...n,
  title: n.title.split("\n")[0].replace(/[\p{Extended_Pictographic}\u200b\ufe0f]/gu, "").trim(),
});

/** Everything known about one listing, opened from the table. */
export function Dossier({ ipo, checked }: { ipo: Ipo; checked: string }) {
  const facts: Array<[string, string]> = [
    ["Valuation", ipo.valuation],
    ["Issue size", ipo.issueSize],
    ["Structure", ipo.structure],
    ["Timeline", ipo.expectedTimeline],
    ["Status", ipo.status],
    ...ipo.metrics,
  ];
  return (
    <div className="grid gap-x-16 gap-y-10 md:grid-cols-2">
      <div className="min-w-0">
        <h3>First day of trading</h3>
        <p className="call sm mt-2">{VIEW[ipo.gainSentiment]}</p>
        <p className="hint">{ipo.expectedListingGain}</p>
      </div>
      <div className="small-news min-w-0">
        <h3 className="mb-2">Latest headlines</h3>
        {ipo.news.length ? (
          <div className="[&_b]:line-clamp-2">
            <NewsItems items={ipo.news.map(tidy)} lead={false} />
          </div>
        ) : (
          <p className="hint">No recent headlines.</p>
        )}
      </div>
      <div className="min-w-0">
        <h3 className="mb-2">The facts on {checked}</h3>
        <dl className="list">
          {facts.map(([k, v]) => (
            <div key={k}>
              <dt className="flex-none">{k}</dt>
              <dd className="max-w-[34ch]">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="min-w-0">
        <h3 className="mb-2">Risks to know</h3>
        <ul className="plain [&_li]:text-[15px]">
          {ipo.drhpFlags.map((flag) => (
            <li key={flag}>{flag}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}

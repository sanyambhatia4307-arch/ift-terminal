"use client";

import Link from "next/link";
import { Section } from "@/components/ui/section";
import { SkeletonRows } from "@/components/ui/skeleton";
import { useNews } from "@/hooks/queries";
import { fmtAgo } from "@/lib/format";
import type { NewsItem } from "@/types/market";

/** Feeds often repeat the publisher after the headline, and a few put the whole story in the title. */
export function headline(item: NewsItem): string {
  const title = item.title.trim().split("\n")[0].replace(/\s*\u2014\s*|\s+\u2013\s+/g, " - ");
  const tail = title.lastIndexOf(" - ");
  return tail > 20 && title.slice(tail + 3).toLowerCase().startsWith(item.source.toLowerCase().slice(0, 6))
    ? title.slice(0, tail)
    : title;
}

export function NewsItems({ items, lead = true }: { items: NewsItem[]; lead?: boolean }) {
  return (
    <div className="news">
      {items.map((n, i) => (
        <a key={n.id} href={n.link} target="_blank" rel="noopener noreferrer" className={lead && !i ? "top1" : undefined}>
          {lead && !i ? <span className="lead-news">{headline(n)}</span> : <b>{headline(n)}</b>}
          <span className="cap">
            {n.source}, {fmtAgo(n.publishedAt)}
          </span>
        </a>
      ))}
    </div>
  );
}

export function NewsList({
  query,
  count = 6,
  title = "News",
  lead = true,
  link = false,
}: {
  query?: string;
  count?: number;
  title?: string;
  lead?: boolean;
  link?: boolean;
}) {
  const { data, isLoading } = useNews(query);
  return (
    <Section title={title} right={link ? <Link href="/news">All news</Link> : undefined}>
      {isLoading ? (
        <SkeletonRows rows={count} height={68} />
      ) : !data?.length ? (
        <p className="hint">No recent headlines. This list refreshes every five minutes.</p>
      ) : (
        <NewsItems items={data.slice(0, count)} lead={lead} />
      )}
    </Section>
  );
}

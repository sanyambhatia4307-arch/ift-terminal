"use client";

import { useState } from "react";
import { FrontPage } from "@/components/news/FrontPage";
import { PageHeader } from "@/components/shell/PageHeader";
import { Icon } from "@/components/ui/icon";
import { Seg } from "@/components/ui/seg";
import { Skeleton, SkeletonRows } from "@/components/ui/skeleton";
import { useNews } from "@/hooks/queries";
import { fmtAgo } from "@/lib/format";

const TOPICS: Array<{ value: string; label: string; query?: string }> = [
  { value: "markets", label: "Markets" },
  { value: "earnings", label: "Earnings", query: "(Q2 OR Q3 OR quarterly) results net profit crore" },
  { value: "macro", label: "RBI and macro", query: 'RBI (inflation OR "repo rate" OR GDP OR rupee)' },
  { value: "ipos", label: "IPOs", query: "india IPO listing NSE BSE" },
  { value: "global", label: "Global", query: "global markets fed dow nasdaq asia" },
];
const MOST = 50;

/** "came 12 minutes ago" for today, "is from 25 Nov 2026" for anything older. */
function fresh(when: string): string {
  const ago = fmtAgo(when);
  return /ago$|now$/.test(ago) ? `came ${ago}` : `is from ${ago}`;
}

export function NewsView() {
  const [topic, setTopic] = useState("markets");
  const [text, setText] = useState("");
  const [search, setSearch] = useState("");
  const chosen = TOPICS.find((t) => t.value === topic) ?? TOPICS[0];
  const { data, isLoading, isError, isFetching, refetch } = useNews(search || chosen.query);
  const items = data?.slice(0, MOST) ?? [];
  const newest = items[0];
  const outlets = new Set(items.map((n) => n.source)).size;
  const clear = () => {
    setText("");
    setSearch("");
  };

  return (
    <>
      <PageHeader
        title="News"
        move={
          newest ? (
            `${search ? `The newest story on "${search}"` : "The newest story"} ${fresh(newest.publishedAt)}, from ${newest.source}.`
          ) : isLoading ? (
            <span className="wait h-[1.3em] w-[20em] max-w-full" />
          ) : undefined
        }
        subtitle={
          newest
            ? `${items.length} ${items.length === 1 ? "story" : "stories"} from ${outlets} ${outlets === 1 ? "source" : "sources"}, newest first. The list updates every five minutes.`
            : undefined
        }
        right={
          <div className="flex max-w-full flex-col items-end gap-3 max-[820px]:items-stretch">
            <Seg
              label="Topic"
              options={TOPICS}
              value={search ? "" : topic}
              onChange={(t) => {
                setTopic(t);
                clear();
              }}
            />
            <form
              role="search"
              className="relative w-[320px] max-w-full max-[820px]:w-full"
              onSubmit={(e) => {
                e.preventDefault();
                setSearch(text.trim());
              }}
            >
              <input
                value={text}
                onChange={(e) => setText(e.target.value)}
                aria-label="Search the news"
                placeholder="Search the news"
                enterKeyHint="search"
                className="h-11 w-full rounded-[4px] border border-white/70 bg-transparent pr-[88px] pl-3 text-[16px] text-white placeholder:text-white/90"
              />
              <span className="absolute inset-y-0 right-0 flex">
                {(text || search) && (
                  <button type="button" aria-label="Clear the search" onClick={clear} className="grid w-11 place-items-center">
                    <Icon name="close" size={18} />
                  </button>
                )}
                <button type="submit" aria-label="Search" className="grid w-11 place-items-center">
                  <Icon name="search" />
                </button>
              </span>
            </form>
          </div>
        }
      />
      <div className="ground wrap">
        {isLoading ? (
          <>
            <div className="row first">
              <div className="c7">
                <Skeleton className="h-36 w-full" />
              </div>
              <div className="c5">
                <SkeletonRows rows={3} height={72} />
              </div>
            </div>
            <div className="row near">
              <div className="c12">
                <SkeletonRows rows={10} height={64} />
              </div>
            </div>
          </>
        ) : items.length ? (
          <FrontPage items={items} />
        ) : search ? (
          <div className="none">
            <p>
              No stories came back for &quot;{search}&quot;. Try fewer or simpler words, such as a company name.
              {isError && " If every search comes back empty, the news feed may be down."}
            </p>
            <button type="button" className="btn dark" onClick={clear}>
              Clear the search
            </button>
          </div>
        ) : (
          <div className="none">
            <p>The news feeds did not answer for {chosen.label}. The list tries again every five minutes.</p>
            <button type="button" className="btn" disabled={isFetching} onClick={() => refetch()}>
              {isFetching ? "Trying…" : "Try again"}
            </button>
          </div>
        )}
      </div>
    </>
  );
}

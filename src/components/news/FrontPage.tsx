import { headline, NewsItems } from "@/components/market/NewsList";
import { fmtDate } from "@/lib/format";
import type { NewsItem } from "@/types/market";

const HOUR = 3_600_000;
const YEAR = 365 * 24 * HOUR;

/** By the clock in India, newest group first. Empty groups are left out. */
function byTime(items: NewsItem[], now: number) {
  const today = fmtDate(now);
  const yesterday = fmtDate(now - 24 * HOUR);
  const groups: Array<{ name: string; items: NewsItem[] }> = [
    { name: "Last hour", items: [] },
    { name: "Earlier today", items: [] },
    { name: "Yesterday", items: [] },
    { name: "Older", items: [] },
  ];
  for (const n of items) {
    const t = new Date(n.publishedAt).getTime();
    const day = fmtDate(t);
    groups[now - t < HOUR ? 0 : day === today ? 1 : day === yesterday ? 2 : 3].items.push(n);
  }
  return groups.filter((g) => g.items.length);
}

/** One lead, three beside it, then the rest by time. */
export function FrontPage({ items }: { items: NewsItem[] }) {
  const now = Date.now();
  // A whole post pasted in as a title does not belong at the top of the page.
  const top = items.filter((n) => headline(n).length <= 140).slice(0, 4);
  const [lead, ...beside] = top;
  const groups = byTime(items.filter((n) => !top.includes(n)), now);

  return (
    <>
      {lead && (
        <div className="row first">
          <section
            aria-label="Lead story"
            className="c7 [&_.lead-news]:text-[40px] [&_.lead-news]:leading-[1.18] max-[1240px]:[&_.lead-news]:text-[33px] max-[820px]:[&_.lead-news]:text-[27px]"
          >
            <NewsItems items={[lead]} />
          </section>
          {beside.length > 0 && (
            <section aria-label="Next stories" className="c5 -mt-[11px]">
              <NewsItems items={beside} lead={false} />
            </section>
          )}
        </div>
      )}
      {groups.map((g) => {
        const oldest = g.items[g.items.length - 1].publishedAt;
        return (
          <section className="row near" key={g.name}>
            <div className="c3">
              <h2>{g.name}</h2>
              <p className="cap mt-1">
                {g.items.length} {g.items.length === 1 ? "story" : "stories"}
              </p>
              {now - new Date(oldest).getTime() > YEAR && (
                <p className="cap mt-2 max-w-[24em]">
                  Some are years old, back to {fmtDate(oldest)}. Check the date before you rely on one.
                </p>
              )}
            </div>
            <div className="c9 -mt-[11px] max-[820px]:mt-3! [&_b]:line-clamp-3 min-[821px]:[&>.news]:grid min-[821px]:[&>.news]:grid-cols-2 min-[821px]:[&>.news]:gap-x-12">
              <NewsItems items={g.items} lead={false} />
            </div>
          </section>
        );
      })}
      <p className="cap mt-16">
        Headlines come from Google News and The Economic Times and open on the publisher&apos;s site. We do not check them.
      </p>
    </>
  );
}

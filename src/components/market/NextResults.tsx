"use client";

import Link from "next/link";
import { stockHref } from "@/components/ui/link-row";
import { Section } from "@/components/ui/section";
import { SkeletonRows } from "@/components/ui/skeleton";
import { useEarnings } from "@/hooks/queries";
import { fmtDay } from "@/lib/format";

/** The next few result dates, grouped by day. */
export function NextResults({ limit = 8 }: { limit?: number }) {
  const { data, isLoading, isError } = useEarnings();
  const days = new Map<string, NonNullable<typeof data>>();
  for (const e of (data ?? []).slice(0, limit)) {
    const day = fmtDay(e.start);
    days.set(day, [...(days.get(day) ?? []), e]);
  }
  return (
    <Section title="Next results" right={<Link href="/earnings">All dates</Link>}>
      {isLoading ? (
        <SkeletonRows rows={6} height={44} />
      ) : days.size === 0 ? (
        <p className="hint">
          {isError
            ? "The result dates did not load. Reload the page in a minute to try again."
            : "No dates announced for the Nifty 50 yet."}
        </p>
      ) : (
        <ul className="dates">
          {[...days].map(([day, list]) => (
            <li key={day}>
              <time>{day}</time>
              <div>
                {list.map((e) => (
                  <Link key={e.symbol} href={stockHref(e.symbol)} prefetch={false}>
                    {e.name}
                  </Link>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

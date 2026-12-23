"use client";

import { Section } from "@/components/ui/section";
import { SkeletonRows } from "@/components/ui/skeleton";
import { usePulse } from "@/hooks/queries";

/** Moves outside their normal daily range, from world prices, India VIX and fund flows. */
export function Unusual() {
  const { data, isLoading } = usePulse();
  const list = data?.anomalies ?? [];
  return (
    <Section title="Unusual today">
      {isLoading ? (
        <SkeletonRows rows={3} height={44} />
      ) : list.length === 0 ? (
        <p className="hint">Nothing stands out. World prices, India VIX and fund flows are all inside their normal range.</p>
      ) : (
        <ul className="plain">
          {list.map((a) => (
            <li key={a.text}>{a.text}</li>
          ))}
        </ul>
      )}
      <p className="hint mt-3">
        Each market has its own limit for a normal day, such as 1.2% for the S&P 500. Anything beyond it is listed here.
      </p>
    </Section>
  );
}

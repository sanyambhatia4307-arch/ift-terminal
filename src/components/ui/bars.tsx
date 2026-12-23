import Link from "next/link";
import { r1 } from "@/lib/horizon";

export interface Bar {
  key: string;
  name: string;
  value: number;
  /** The figure as it should read, such as "24.1%" */
  text: React.ReactNode;
  href?: string;
}

/** Plain lengths on one scale, in one colour: name, bar, figure. */
export function Bars({ items, max, label }: { items: Bar[]; max?: number; label: string }) {
  const top = max ?? Math.max(...items.map((i) => i.value), 0.0001);
  return (
    <div className="bars" role="list" aria-label={label}>
      {items.map((i) => {
        const inside = (
          <>
            <span className="n">{i.name}</span>
            <span className="b" aria-hidden>
              <i style={{ width: `${r1(Math.max(0, Math.min(1, i.value / top)) * 100)}%` }} />
            </span>
            <span className="v">{i.text}</span>
          </>
        );
        return i.href ? (
          <Link key={i.key} role="listitem" href={i.href} prefetch={false}>
            {inside}
          </Link>
        ) : (
          <div key={i.key} role="listitem">
            {inside}
          </div>
        );
      })}
    </div>
  );
}

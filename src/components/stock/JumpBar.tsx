"use client";

import { useEffect, useRef, useState } from "react";
import { scrollMode } from "@/components/shell/events";
import { cn } from "@/lib/utils";

export interface JumpLink {
  id: string;
  label: string;
}

/** Stays under the top row and marks the part of the page being read. */
export function JumpBar({ links, label = "On this page" }: { links: JumpLink[]; label?: string }) {
  const [active, setActive] = useState(links[0]?.id);
  const [stuck, setStuck] = useState(false);
  const bar = useRef<HTMLElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const chosen = useRef("");
  const ids = links.map((l) => l.id).join(" ");

  useEffect(() => {
    const list = ids.split(" ");
    let frame = 0;
    const read = () => {
      frame = 0;
      const top = bar.current?.getBoundingClientRect().top ?? 0;
      setStuck(top <= parseFloat(getComputedStyle(bar.current!).top) + 1);
      let current = list[0];
      let best = -Infinity;
      for (const id of list) {
        const y = document.getElementById(id)?.getBoundingClientRect().top;
        if (y === undefined) continue;
        if (y - 200 <= 0 && y > best) {
          best = y;
          current = id;
        }
      }
      // Two parts side by side are equally near, so the one that was asked for counts.
      const asked = document.getElementById(chosen.current)?.getBoundingClientRect().top;
      if (asked !== undefined && Math.abs(asked - best) < 8) current = chosen.current;
      if (innerHeight + scrollY > document.documentElement.scrollHeight - 160) {
        const last = [...list].reverse().find((id) => document.getElementById(id));
        if (last) current = last;
      }
      setActive(current);
    };
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    read();
    addEventListener("scroll", queue, { passive: true });
    addEventListener("resize", queue);
    return () => {
      removeEventListener("scroll", queue);
      removeEventListener("resize", queue);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [ids]);

  // Keep the marked name in view when the row itself scrolls on a phone.
  useEffect(() => {
    const el = row.current?.querySelector<HTMLElement>("[aria-current]");
    if (!el || !row.current || row.current.scrollWidth <= row.current.clientWidth) return;
    row.current.scrollTo({ left: el.offsetLeft - 20, behavior: scrollMode() });
  }, [active]);

  return (
    <nav ref={bar} className={cn("jump", stuck && "stuck")} aria-label={label}>
      <div className="wrap" ref={row}>
        {links.map((l) => (
          <button
            key={l.id}
            type="button"
            aria-current={l.id === active ? "true" : undefined}
            onClick={() => {
              chosen.current = l.id;
              document.getElementById(l.id)?.scrollIntoView({ behavior: scrollMode() });
            }}
          >
            {l.label}
          </button>
        ))}
      </div>
    </nav>
  );
}

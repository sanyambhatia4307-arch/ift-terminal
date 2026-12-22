"use client";

import { useEffect, useRef, useState } from "react";
import { scrollRoot } from "@/components/shell/events";
import { cn } from "@/lib/utils";

export interface SectionLink {
  id: string;
  label: string;
}

/**
 * Sticky jump bar for long pages. Highlights the section in view, hides links
 * whose panel rendered nothing, and keeps the active chip visible on phones.
 */
export function SectionNav({ sections }: { sections: SectionLink[] }) {
  const [active, setActive] = useState(sections[0]?.id);
  const [present, setPresent] = useState<string[]>(sections.map((s) => s.id));
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = scrollRoot();
    if (!root) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = root.getBoundingClientRect().top + 96;
      const shown = sections.filter((s) => (document.getElementById(s.id)?.offsetHeight ?? 0) > 0);
      setPresent((prev) => (prev.join() === shown.map((s) => s.id).join() ? prev : shown.map((s) => s.id)));
      // The section whose top most recently passed under the bar is the one being read.
      let best: string | undefined = shown[0]?.id;
      let bestTop = -Infinity;
      for (const s of shown) {
        const top = document.getElementById(s.id)!.getBoundingClientRect().top;
        if (top <= line && top > bestTop) {
          best = s.id;
          bestTop = top;
        }
      }
      // At the very bottom, the last section wins even if it is short.
      if (root.scrollTop + root.clientHeight >= root.scrollHeight - 4 && shown.length) {
        const last = shown.reduce((a, b) =>
          document.getElementById(a.id)!.getBoundingClientRect().bottom >
          document.getElementById(b.id)!.getBoundingClientRect().bottom
            ? a
            : b
        );
        best = last.id;
      }
      setActive(best);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    root.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    // Panels load data after mount and change height; re-measure as they do.
    const ro = new ResizeObserver(onScroll);
    sections.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el) ro.observe(el);
    });
    return () => {
      root.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      ro.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, [sections]);

  // Keep the active chip in view when the bar scrolls sideways on small screens.
  useEffect(() => {
    const bar = barRef.current;
    const chip = bar?.querySelector<HTMLElement>(`[data-id="${active}"]`);
    if (!bar || !chip) return;
    const left = chip.offsetLeft - 12;
    const right = chip.offsetLeft + chip.offsetWidth + 12;
    if (left < bar.scrollLeft) bar.scrollTo({ left, behavior: "smooth" });
    else if (right > bar.scrollLeft + bar.clientWidth)
      bar.scrollTo({ left: right - bar.clientWidth, behavior: "smooth" });
  }, [active]);

  const jump = (id: string) => {
    setActive(id);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    history.replaceState(null, "", `#${id}`);
  };

  return (
    <nav
      aria-label="Sections on this page"
      className="sticky top-0 z-20 -mx-2 border-b border-border/70 bg-background/85 px-2 backdrop-blur-md"
    >
      <div ref={barRef} className="no-scrollbar flex gap-1 overflow-x-auto py-1.5">
        {sections
          .filter((s) => present.includes(s.id))
          .map((s) => (
            <button
              key={s.id}
              data-id={s.id}
              onClick={() => jump(s.id)}
              aria-current={active === s.id ? "true" : undefined}
              className={cn(
                "relative shrink-0 rounded-md px-2.5 py-1 text-[12px] transition-colors duration-150",
                active === s.id
                  ? "bg-accent/80 text-foreground"
                  : "text-muted-foreground hover:bg-accent/40 hover:text-foreground"
              )}
            >
              {s.label}
              {active === s.id && (
                <span aria-hidden className="absolute inset-x-2.5 -bottom-1.5 h-[2px] rounded-full bg-primary" />
              )}
            </button>
          ))}
      </div>
    </nav>
  );
}

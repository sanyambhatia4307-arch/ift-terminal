"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";

export interface ContentsGroup {
  label?: string;
  /** Section id and the name shown for it */
  items: Array<[string, string]>;
}

/** The last section whose top has passed under the top row. */
function useCurrent(ids: string): string {
  const [current, setCurrent] = useState(ids.split(" ")[0]);
  useEffect(() => {
    const list = ids.split(" ");
    let frame = 0;
    const read = () => {
      frame = 0;
      let next = list[0];
      for (const id of list) {
        const top = document.getElementById(id)?.getBoundingClientRect().top;
        if (top !== undefined && top <= 180) next = id;
      }
      if (innerHeight + scrollY > document.documentElement.scrollHeight - 160) next = list[list.length - 1];
      setCurrent(next);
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
  return current;
}

/**
 * The contents of a long page. A list that stays beside the text on wide
 * screens, one control under the top row on phones. Use it as the first child
 * of a ".row", followed by the ".c9" that holds the text.
 */
export function Contents({ groups }: { groups: ContentsGroup[] }) {
  const items = groups.flatMap((g) => g.items);
  const current = useCurrent(items.map(([id]) => id).join(" "));
  const [open, setOpen] = useState(false);
  const side = useRef<HTMLElement>(null);
  const sheet = useRef<HTMLDivElement>(null);

  // Keep the marked name in view when the list is taller than the window.
  useEffect(() => {
    const box = side.current;
    const link = box?.querySelector<HTMLElement>("[aria-current]");
    if (!box || !link || box.scrollHeight <= box.clientHeight) return;
    const a = link.getBoundingClientRect();
    const b = box.getBoundingClientRect();
    if (a.top < b.top + 24) box.scrollTop -= b.top + 24 - a.top;
    else if (a.bottom > b.bottom - 24) box.scrollTop += a.bottom - b.bottom + 24;
  }, [current]);

  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const press = (e: PointerEvent) => {
      if (!sheet.current?.contains(e.target as Node)) setOpen(false);
    };
    addEventListener("keydown", key);
    addEventListener("pointerdown", press);
    return () => {
      removeEventListener("keydown", key);
      removeEventListener("pointerdown", press);
    };
  }, [open]);

  const links = (phone: boolean) =>
    groups.map((g, i) => (
      <div key={g.label ?? i} className={cn(i > 0 && "mt-4")}>
        {g.label && <p className="cap pb-1">{g.label}</p>}
        <ul>
          {g.items.map(([id, label]) => (
            <li key={id}>
              <a
                href={`#${id}`}
                aria-current={id === current ? "true" : undefined}
                onClick={() => setOpen(false)}
                className={cn(
                  "block",
                  phone ? "text-[16px] leading-[44px]" : "py-[3px] leading-snug",
                  id === current ? "font-medium text-ink" : "text-second hover:text-ink"
                )}
              >
                {label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    ));

  return (
    <>
      <div
        ref={sheet}
        className="sticky top-[var(--nav)] z-20 mx-[calc(var(--gut)*-1)] hidden border-b border-rule bg-[var(--ground)] max-[821px]:block"
      >
        <button
          type="button"
          aria-expanded={open}
          aria-controls="page-contents"
          onClick={() => setOpen(!open)}
          className="flex h-[52px] w-full items-center justify-between gap-4 px-[var(--gut)] text-left"
        >
          <span className="shrink-0 font-medium">On this page</span>
          <span className="flex min-w-0 items-center gap-2 text-second">
            <span className="truncate">{items.find(([id]) => id === current)?.[1]}</span>
            <Icon name="chevron" size={18} className={cn("transition-transform", open && "rotate-180")} />
          </span>
        </button>
        <nav
          id="page-contents"
          hidden={!open}
          aria-label="On this page"
          className="absolute inset-x-0 top-full max-h-[62dvh] overflow-y-auto border-b border-rule bg-[var(--ground)] px-[var(--gut)] pt-2 pb-6"
        >
          {links(true)}
        </nav>
      </div>
      <nav
        ref={side}
        aria-label="On this page"
        className="c3 sticky top-[calc(var(--nav)+24px)] max-h-[calc(100dvh-var(--nav)-48px)] overflow-y-auto pb-4 [scrollbar-width:thin] max-[821px]:hidden"
      >
        {links(false)}
      </nav>
    </>
  );
}

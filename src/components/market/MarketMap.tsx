"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useWidth } from "@/hooks/use-width";
import { stockHref } from "@/components/ui/link-row";
import { r1, treemapBy } from "@/lib/horizon";
import type { Paint } from "@/lib/colour";
import { cn } from "@/lib/utils";

export interface MapItem {
  symbol: string;
  name: string;
  short: string;
  /** Sets the area */
  size: number;
  group: string;
  paint: Paint;
  /** The figure on the tile, such as "+0.42%" or "71" */
  value: string;
  price: string;
  /** Lines of the pointer card, under the name */
  card: Array<[string, React.ReactNode]>;
}

/** Each tile starts with the fullest label its size allows, then steps down until it fits. */
const STEPS = [
  { level: 3, label: "name" },
  { level: 3, label: "short" },
  { level: 2, label: "short" },
  { level: 1, label: "short" },
  { level: 2, label: "symbol" },
  { level: 1, label: "symbol" },
  { level: 0, label: "symbol" },
] as const;

function firstStep(w: number, h: number): number {
  if (w > 80 && h > 78) return 0;
  if (w > 34 && h > 40) return 2;
  if (w > 28 && h > 20) return 3;
  return 6;
}

function write(el: HTMLElement, item: MapItem, step: number) {
  const { level, label } = STEPS[step];
  el.dataset.l = String(level);
  const span = el.firstElementChild!;
  if (!level) {
    span.textContent = "";
    return;
  }
  const line = (tag: string, text: string) => {
    const node = document.createElement(tag);
    node.textContent = text;
    return node;
  };
  const lines = [line("b", item[label])];
  if (level === 3) lines.push(line("em", item.price));
  lines.push(line("em", item.value));
  span.replaceChildren(...lines);
}

/** A treemap of stocks grouped by sector. Bigger blocks are bigger companies. */
export function MarketMap({
  items,
  height,
  label,
  groupLabel = (g) => g,
  onPick,
  picked,
  isOff,
  highlight,
}: {
  items: MapItem[];
  height: (width: number) => number;
  label: string;
  groupLabel?: (group: string) => string;
  /** Turns the sector names into buttons */
  onPick?: (group: string) => void;
  picked?: string;
  isOff?: (item: MapItem) => boolean;
  highlight?: string | null;
}) {
  const [ref, w] = useWidth();
  const h = height(w || 1200);
  const gap = w < 600 ? 6 : 8;
  const head = 20;

  const groups = useMemo(
    () =>
      w
        ? treemapBy(items, (d) => d.group, (d) => d.size, w + gap, h + gap, { gap, head })
        : [],
    [items, w, h, gap]
  );
  const cells = useMemo(
    () =>
      groups.flatMap((g) =>
        g.cells.map((c) => ({
          item: c.d,
          x: c.x,
          y: c.y,
          // Two pixels between tiles, none at the edge of a group.
          w: Math.max(1, c.w - (c.x + c.w > g.x + g.w - 1 ? 0 : 2)),
          h: Math.max(1, c.h - (c.y + c.h > g.y + g.h - 1 ? 0 : 2)),
        }))
      ),
    [groups]
  );

  // Labels are measured in the page, so the longest one that fits is used.
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root || !cells.length) return;
    let live = true;
    const fit = () => {
      if (!live) return;
      const tiles = [...root.querySelectorAll<HTMLElement>(".tile")].map((el, i) => ({
        el,
        item: cells[i].item,
        step: firstStep(cells[i].w, cells[i].h),
      }));
      tiles.forEach((t) => write(t.el, t.item, t.step));
      for (let pass = 0; pass < STEPS.length; pass++) {
        const over = tiles.filter((t) => {
          const q = t.el.firstElementChild!;
          return t.step < 6 && (q.scrollWidth > q.clientWidth || q.scrollHeight > q.clientHeight + 1);
        });
        if (!over.length) break;
        over.forEach((t) => write(t.el, t.item, ++t.step));
      }
    };
    fit();
    document.fonts?.ready.then(fit);
    return () => {
      live = false;
    };
  }, [cells, ref]);

  /* ---------- pointer card ---------- */
  const [at, setAt] = useState<{ i: number; x: number; y: number } | null>(null);
  const card = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = card.current;
    if (!el || !at) return;
    const left = Math.max(0, Math.min(w - el.offsetWidth, at.x + 14));
    const below = at.y + 16;
    const top = below + el.offsetHeight > h + 40 ? at.y - el.offsetHeight - 14 : below;
    el.style.transform = `translate(${Math.round(left)}px,${Math.round(top)}px)`;
  }, [at, w, h]);
  useEffect(() => setAt(null), [cells]);

  const focus = (i: number) => {
    const tiles = ref.current?.querySelectorAll<HTMLElement>(".tile");
    if (!tiles?.length) return;
    const n = (i + tiles.length) % tiles.length;
    tiles.forEach((t, j) => (t.tabIndex = j === n ? 0 : -1));
    tiles[n].focus();
  };
  const shown = at && cells[at.i] ? cells[at.i].item : null;

  return (
    <div
      ref={ref}
      className="map"
      role="group"
      aria-label={label}
      style={{ height: h }}
      onPointerMove={(e) => {
        const t = (e.target as HTMLElement).closest<HTMLElement>(".tile");
        if (!t || e.pointerType === "touch") return setAt(null);
        const box = e.currentTarget.getBoundingClientRect();
        setAt({ i: Number(t.dataset.i), x: e.clientX - box.left, y: e.clientY - box.top });
      }}
      onPointerLeave={() => setAt(null)}
      onFocus={(e) => {
        const t = (e.target as HTMLElement).closest<HTMLElement>(".tile");
        if (!t?.matches(":focus-visible")) return;
        const c = cells[Number(t.dataset.i)];
        setAt({ i: Number(t.dataset.i), x: c.x + c.w / 2, y: c.y + c.h / 2 });
      }}
      onBlur={() => setAt(null)}
      onKeyDown={(e) => {
        const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        const t = (e.target as HTMLElement).closest<HTMLElement>(".tile");
        if (!step || !t) return;
        e.preventDefault();
        focus(Number(t.dataset.i) + step);
      }}
    >
      {groups.map((g) => {
        const box = { left: r1(g.x), top: r1(g.y), width: r1(g.w) };
        const text = groupLabel(g.key);
        return onPick ? (
          <button
            key={g.key}
            type="button"
            className="gh"
            style={box}
            title={`Show only ${text}`}
            aria-pressed={picked === g.key}
            onClick={() => onPick(g.key)}
          >
            {text}
          </button>
        ) : (
          <div key={g.key} className="gh" style={box} title={text}>
            {text}
          </div>
        );
      })}
      {cells.map((c, i) => (
        <Link
          key={c.item.symbol}
          href={stockHref(c.item.symbol)}
          prefetch={false}
          data-i={i}
          tabIndex={i ? -1 : 0}
          className={cn("tile", isOff?.(c.item) && "off", highlight === c.item.symbol && "at")}
          aria-label={`${c.item.name}, ${c.item.value}`}
          style={
            {
              left: r1(c.x),
              top: r1(c.y),
              width: r1(c.w),
              height: r1(c.h),
              backgroundColor: c.item.paint.bg,
              color: c.item.paint.fg,
              "--f": `${r1(Math.max(15, Math.min(27, Math.sqrt(c.w * c.h) / 8.5)))}px`,
            } as React.CSSProperties
          }
        >
          <span />
        </Link>
      ))}
      <div ref={card} className={cn("tip", shown && "on")} aria-hidden>
        {shown && (
          <>
            <b>{shown.name}</b>
            <dl className="mt-1 grid grid-cols-[auto_auto] gap-x-5">
              {shown.card.map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="opacity-75">{k}</dt>
                  <dd className="text-right">{v}</dd>
                </div>
              ))}
            </dl>
          </>
        )}
      </div>
    </div>
  );
}

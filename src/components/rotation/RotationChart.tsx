"use client";

import { useMemo, useRef, useState } from "react";
import { lead } from "@/components/rotation/phases";
import { useWidth } from "@/hooks/use-width";
import { fmtPct } from "@/lib/format";
import { r1, scale } from "@/lib/horizon";
import type { SectorRS } from "@/lib/analysis/rotation";
import { cn } from "@/lib/utils";

interface Dot {
  s: SectorRS;
  x: number;
  y: number;
  path: Array<[number, number]>;
}

interface Label {
  x: number;
  y: number;
  anchor: "start" | "middle" | "end";
}

/** Tries a few places around each dot and keeps the one that touches the least. */
function placeLabels(dots: Dot[], w: number, h: number): Label[] {
  const taken = dots.map((d) => [d.x - 8, d.y - 8, d.x + 8, d.y + 8]);
  return dots.map((d) => {
    const tw = d.s.name.length * 7.3 + 4;
    const spots: Array<[number, number, Label["anchor"]]> = [
      [12, 5, "start"],
      [-12, 5, "end"],
      [0, -14, "middle"],
      [0, 24, "middle"],
      [10, -9, "start"],
      [-10, -9, "end"],
      [10, 20, "start"],
      [-10, 20, "end"],
    ];
    let best: { cost: number; label: Label; box: number[] } | null = null;
    for (const [i, [dx, dy, anchor]] of spots.entries()) {
      const x = d.x + dx;
      const y = d.y + dy;
      const left = anchor === "start" ? x : anchor === "end" ? x - tw : x - tw / 2;
      const box = [left, y - 13, left + tw, y + 4];
      let cost = i * 0.5;
      if (box[0] < 2 || box[2] > w - 2) cost += 4000;
      if (box[1] < 30 || box[3] > h - 30) cost += 900;
      for (const [a, b, c, e] of taken) {
        cost += Math.max(0, Math.min(box[2], c) - Math.max(box[0], a)) * Math.max(0, Math.min(box[3], e) - Math.max(box[1], b));
      }
      if (!best || cost < best.cost) best = { cost, label: { x, y, anchor }, box };
    }
    taken.push(best!.box);
    return best!.label;
  });
}

/** A soft curve through every point, so four weeks read as one movement. */
function curve(points: Array<[number, number]>): string {
  return points
    .map(([x, y], i) => {
      if (!i) return `M${r1(x)} ${r1(y)}`;
      const [ax, ay] = points[i - 1];
      const [bx, by] = points[Math.max(0, i - 2)];
      const [cx, cy] = points[Math.min(points.length - 1, i + 1)];
      return `C${r1(ax + (x - bx) / 6)} ${r1(ay + (y - by) / 6)} ${r1(x - (cx - ax) / 6)} ${r1(y - (cy - ay) / 6)} ${r1(x)} ${r1(y)}`;
    })
    .join("");
}

const steps = (lo: number, hi: number, by: number) => {
  const out: number[] = [];
  for (let v = Math.ceil(lo / by) * by; v <= hi; v += by) out.push(v);
  return out;
};

/**
 * Sectors against the Nifty 50. Across: how far ahead or behind over three
 * months. Up: whether the last month beat that pace. The tail is four weeks.
 */
export function RotationChart({
  sectors,
  active,
  onActive,
}: {
  sectors: SectorRS[];
  active: string | null;
  onActive: (symbol: string | null) => void;
}) {
  const [ref, w] = useWidth();
  const phone = w > 0 && w < 600;
  const h = phone ? Math.round(w * 1.2) : Math.round(Math.min(600, Math.max(460, w * 0.66)));
  const touched = useRef(false);
  const [byPointer, setByPointer] = useState(false);

  const view = useMemo(() => {
    const list = sectors.filter((s) => s.rsLevel !== undefined && s.rsMomentum !== undefined);
    if (!w || !list.length) return null;
    const points = list.flatMap((s) => [...(s.trail ?? []), { level: s.rsLevel!, momentum: s.rsMomentum! }]);
    const range = (vs: number[]): [number, number] => {
      const lo = Math.min(...vs, -2);
      const hi = Math.max(...vs, 2);
      // Neither side gets less than a third, so all four names fit.
      return [Math.min(lo, -hi / 2) * 1.12, Math.max(hi, -lo / 2) * 1.12];
    };
    const [x0, x1] = range(points.map((p) => p.level));
    const [y0, y1] = range(points.map((p) => p.momentum));
    const X = scale(x0, x1, 6, w - 6);
    const Y = scale(y0, y1, h - 36, 14);
    const dots: Dot[] = list.map((s) => ({
      s,
      x: X(s.rsLevel!),
      y: Y(s.rsMomentum!),
      path: (s.trail ?? []).map((p) => [X(p.level), Y(p.momentum)]),
    }));
    return { X, Y, dots, labels: placeLabels(dots, w, h - 6), xs: steps(x0, x1, phone ? 10 : 5) };
  }, [sectors, w, h, phone]);

  const shown = view?.dots.find((d) => d.s.symbol === active);

  const nearest = (e: React.PointerEvent) => {
    if (!view) return;
    const box = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - box.left;
    const py = e.clientY - box.top;
    let best: Dot | null = null;
    let gap = e.pointerType === "touch" ? 44 : 60;
    for (const d of view.dots) {
      const far = Math.hypot(d.x - px, d.y - py);
      if (far < gap) {
        gap = far;
        best = d;
      }
    }
    setByPointer(true);
    onActive(best ? best.s.symbol : null);
  };

  const card = shown && byPointer ? shown : null;
  const cardLeft = card ? Math.max(0, Math.min(w - 236, card.x + 16)) : 0;
  const cardTop = card ? (card.y > h - 150 ? card.y - 128 : card.y + 18) : 0;

  return (
    <div
      ref={ref}
      className="relative select-none"
      style={{ height: h }}
      role="img"
      aria-label={`Sectors against the Nifty 50. ${sectors
        .filter((s) => s.quadrant)
        .map((s) => `${s.name}, ${s.quadrant!.toLowerCase()}`)
        .join("; ")}.`}
      onPointerDown={(e) => {
        touched.current = e.pointerType === "touch";
        nearest(e);
      }}
      onPointerMove={(e) => e.pointerType !== "touch" && nearest(e)}
      onPointerLeave={() => {
        if (touched.current) return;
        setByPointer(false);
        onActive(null);
      }}
    >
      {view && (
        <svg width={w} height={h} className="block overflow-visible">
          <rect x={r1(view.X(0))} y={0} width={r1(w - view.X(0))} height={h - 30} fill="var(--lift)" opacity={0.6} />
          <line x1={r1(view.X(0))} x2={r1(view.X(0))} y1={0} y2={h - 30} stroke="var(--axis)" />
          <line x1={0} x2={w} y1={r1(view.Y(0))} y2={r1(view.Y(0))} stroke="var(--axis)" />
          {(
            [
              ["Improving", 10, 20, "start"],
              ["Leading", w - 10, 20, "end"],
              ["Lagging", 10, h - 42, "start"],
              ["Weakening", w - 10, h - 42, "end"],
            ] as const
          ).map(([text, x, y, anchor]) => (
            <text key={text} className="phase" x={x} y={y} textAnchor={anchor}>
              {text}
            </text>
          ))}
          {view.xs.map((v) => (
            <text key={v} className="ax" x={r1(view.X(v))} y={h - 10} textAnchor="middle">
              {v === 0 ? "Nifty 50" : `${v > 0 ? "+" : "\u2212"}${Math.abs(v)}`}
            </text>
          ))}
          {view.dots.map((d) => (
            <path
              key={d.s.symbol}
              className={cn("tail", d.s.symbol === active && "on")}
              d={curve(d.path)}
            />
          ))}
          {shown?.path.slice(0, -1).map(([x, y], i) => <circle key={i} cx={r1(x)} cy={r1(y)} r={2.5} fill="var(--ink)" />)}
          {view.dots.map((d, i) => (
            <g key={d.s.symbol} className={cn("sector", active && d.s.symbol !== active && "dim")}>
              <circle cx={r1(d.x)} cy={r1(d.y)} r={d.s.symbol === active ? 8 : 6} />
              <text x={r1(view.labels[i].x)} y={r1(view.labels[i].y)} textAnchor={view.labels[i].anchor}>
                {d.s.name}
              </text>
            </g>
          ))}
        </svg>
      )}
      <div
        className={cn("tip", card && "on")}
        style={{ transform: `translate(${Math.round(cardLeft)}px,${Math.round(cardTop)}px)` }}
        aria-hidden
      >
        {card && (
          <>
            <b>{card.s.name}</b>
            <br />
            {lead(card.s.rs3M)} over 3 months
            <br />
            {lead(card.s.rs1M)} over 1 month
            <br />
            Its own 3 months: {fmtPct(card.s.ret3M, true, 1)}
          </>
        )}
      </div>
    </div>
  );
}

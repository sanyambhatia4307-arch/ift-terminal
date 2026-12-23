/** Geometry shared by the horizon lines, sparklines and market maps. */

export type Point = [number, number];

/** Below this width the phone layout applies. Matches the CSS breakpoint. */
export const PHONE = 820;

export const r1 = (n: number) => Math.round(n * 10) / 10;

export function scale(d0: number, d1: number, r0: number, r2: number) {
  const k = (r2 - r0) / (d1 - d0 || 1);
  return (v: number) => r0 + (v - d0) * k;
}

export function extent(values: Array<number | undefined | null>): [number, number] {
  let lo = Infinity;
  let hi = -Infinity;
  for (const v of values) {
    if (v == null || !Number.isFinite(v)) continue;
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  return [lo, hi];
}

/** Side gutter in pixels, the same number the .wrap class produces. */
export function gutter(width: number): number {
  if (width <= PHONE) return 20;
  if (width <= 1240) return 36;
  return 48 + Math.max(0, (width - 1440) / 2);
}

export function linePath(points: Point[]): string {
  return points.length ? `M${points.map((p) => `${r1(p[0])},${r1(p[1])}`).join("L")}` : "";
}

/** Monotone cubic curve: smooth without inventing peaks that are not in the data. */
export function smoothPath(p: Point[]): string {
  const n = p.length;
  if (n < 3) return linePath(p);
  const dx: number[] = [];
  const m: number[] = [];
  const t: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    dx[i] = p[i + 1][0] - p[i][0] || 1e-6;
    m[i] = (p[i + 1][1] - p[i][1]) / dx[i];
  }
  t[0] = m[0];
  t[n - 1] = m[n - 2];
  for (let i = 1; i < n - 1; i++) {
    t[i] =
      m[i - 1] * m[i] <= 0
        ? 0
        : (3 * (dx[i - 1] + dx[i])) / ((2 * dx[i] + dx[i - 1]) / m[i - 1] + (dx[i] + 2 * dx[i - 1]) / m[i]);
  }
  let d = `M${r1(p[0][0])},${r1(p[0][1])}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    d += `C${r1(p[i][0] + h)},${r1(p[i][1] + t[i] * h)} ${r1(p[i + 1][0] - h)},${r1(p[i + 1][1] - t[i + 1] * h)} ${r1(p[i + 1][0])},${r1(p[i + 1][1])}`;
  }
  return d;
}

export interface LabelSpot {
  /** Right end of the text and its baseline */
  x: number;
  y: number;
  ground: boolean;
}

/**
 * Where the name of a level line can be read in full. Above the line on clear
 * sky, starting from the right, or below it on the ground. The ridge, the dot
 * at its end and the `avoid` box (x0, x1, y0, y1) are kept clear.
 */
export function labelSpot(
  pts: Point[],
  level: number,
  right: number,
  left: number,
  textWidth: number,
  avoid?: [number, number, number, number]
): LabelSpot {
  const [dotX, dotY] = pts[pts.length - 1];
  const heightAt = (x: number) => {
    const i = pts.findIndex((p) => p[0] >= x);
    if (i < 0) return dotY;
    if (i === 0) return pts[0][1];
    return scale(pts[i - 1][0], pts[i][0], pts[i - 1][1], pts[i][1])(x);
  };
  const ridge = (x0: number, x1: number) =>
    extent([heightAt(x0), heightAt(x1), ...pts.filter((p) => p[0] > x0 && p[0] < x1).map((p) => p[1])]);
  const boxes: Array<[number, number, number, number]> = [[dotX - 15, dotX + 15, dotY - 15, dotY + 15]];
  if (avoid) boxes.push(avoid);

  for (const ground of [false, true]) {
    const y0 = ground ? level + 7 : level - 23;
    const y1 = y0 + 17;
    for (let x = right; x - textWidth >= left; x -= 6) {
      const [highest, lowest] = ridge(x - textWidth - 6, x + 6);
      if (ground ? lowest > y0 - 2 : highest < y1 + 3) continue;
      if (boxes.some(([a, b, c, d]) => b > x - textWidth && a < x && d > y0 && c < y1)) continue;
      return { x, y: ground ? level + 20 : level - 10, ground };
    }
  }
  // No clear stretch: lift the name over the ridge.
  const [highest] = ridge(left, left + textWidth);
  return { x: left + textWidth, y: Math.min(level - 10, highest - 14), ground: false };
}

/* ---------- squarified treemap ---------- */

export interface Cell<T> {
  d: T;
  x: number;
  y: number;
  w: number;
  h: number;
}

export function treemap<T>(items: T[], W: number, H: number, value: (d: T) => number): Cell<T>[] {
  const total = items.reduce((a, d) => a + value(d), 0) || 1;
  const queue = items
    .slice()
    .sort((a, b) => value(b) - value(a))
    .map((d) => ({ d, a: (value(d) / total) * W * H }));
  const out: Cell<T>[] = [];
  let x = 0;
  let y = 0;
  let w = W;
  let h = H;
  let row: Array<{ d: T; a: number }> = [];

  const worst = (r: Array<{ a: number }>, s: number) => {
    const t = r.reduce((a, c) => a + c.a, 0);
    return Math.max(...r.map((c) => Math.max((s * s * c.a) / (t * t), (t * t) / (s * s * c.a))));
  };
  const flush = () => {
    const t = row.reduce((a, c) => a + c.a, 0);
    const vertical = w >= h;
    const side = vertical ? h : w;
    const depth = t / side;
    let o = 0;
    for (const c of row) {
      const l = c.a / depth;
      out.push(vertical ? { d: c.d, x, y: y + o, w: depth, h: l } : { d: c.d, x: x + o, y, w: l, h: depth });
      o += l;
    }
    if (vertical) {
      x += depth;
      w -= depth;
    } else {
      y += depth;
      h -= depth;
    }
    row = [];
  };

  while (queue.length) {
    const side = Math.min(w, h);
    const next = queue[0];
    if (!row.length || worst(row.concat(next), side) <= worst(row, side)) row.push(queue.shift()!);
    else flush();
  }
  if (row.length) flush();
  return out;
}

export interface Group<T> {
  key: string;
  x: number;
  y: number;
  w: number;
  h: number;
  cells: Cell<T>[];
}

/** Two levels: groups by summed value, then the items inside each. `head` leaves room for the group's name. */
export function treemapBy<T>(
  items: T[],
  key: (d: T) => string,
  value: (d: T) => number,
  W: number,
  H: number,
  { gap = 6, head = 0 }: { gap?: number; head?: number } = {}
): Group<T>[] {
  const groups = new Map<string, T[]>();
  for (const d of items) {
    const k = key(d);
    const list = groups.get(k);
    if (list) list.push(d);
    else groups.set(k, [d]);
  }
  const sized = [...groups].map(([k, a]) => ({ k, a, m: a.reduce((s, d) => s + value(d), 0) }));
  return treemap(sized, W, H, (g) => g.m).map((r) => {
    const iw = Math.max(1, r.w - gap);
    const ih = Math.max(1, r.h - gap - head);
    return {
      key: r.d.k,
      x: r.x,
      y: r.y,
      w: iw,
      h: r.h - gap,
      cells: treemap(r.d.a, iw, ih, value).map((c) => ({ ...c, x: r.x + c.x, y: r.y + head + c.y })),
    };
  });
}

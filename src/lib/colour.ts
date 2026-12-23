/**
 * Map colours. Mixed in OKLab and resolved to a real rgb value, so the label on
 * top can be chosen from the contrast it will actually have.
 */

type Triple = [number, number, number];

const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
const gam = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);
const parse = (h: string) => [1, 3, 5].map((i) => lin(parseInt(h.slice(i, i + 2), 16) / 255)) as Triple;

function toLab([r, g, b]: Triple): Triple {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function toRgb([L, a, b]: Triple): Triple {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((c) => Math.min(1, Math.max(0, c))) as Triple;
}

export interface Paint {
  bg: string;
  fg: string;
}

function paint(from: string, to: string, k: number): Paint {
  const A = toLab(parse(from));
  const B = toLab(parse(to));
  const c = toRgb(A.map((v, i) => v + (B[i] - v) * k) as Triple);
  const L = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  const white = 1.05 / (L + 0.05);
  const ink = (L + 0.05) / 0.0583;
  return {
    bg: `rgb(${c.map((v) => Math.round(gam(v) * 255)).join(",")})`,
    fg: white >= 4.5 ? "#ffffff" : ink >= 4.65 ? "#10162f" : "#000000",
  };
}

/** Day change. Small moves stay visible; 2% and beyond is full colour. */
export function heat(pct: number): Paint {
  if (Math.abs(pct) < 0.005) return paint("#e0e5eb", "#e0e5eb", 0);
  return paint("#e0e5eb", pct > 0 ? "#4db387" : "#dd6f70", Math.pow(Math.min(1, Math.abs(pct) / 2), 0.7));
}

/** Screener score on one blue scale, pale at 40 and full at 79. */
export function scoreBlue(score: number): Paint {
  return paint("#e3eaf6", "#1a2f80", Math.pow(Math.max(0, Math.min(1, (score - 40) / 39)), 1.7));
}

/**
 * Four line colours for comparing stocks. None is green or red, because those
 * mean direction here.
 */
export const SERIES = ["#1f4fa3", "#c77700", "#9a4fd0", "#2898c0"] as const;

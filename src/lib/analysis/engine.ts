import { getAiAnalysis, type AiAnalysis } from "@/lib/analysis/ai";
import type { EnsembleModelView } from "@/lib/analysis/llm";
import { getCompany } from "@/lib/analysis/risk";
import { computeIndicators, type TechnicalIndicators } from "@/lib/analysis/technical";
import { scoreNewsSentiment, type SentimentResult } from "@/lib/analysis/sentiment";
import { isIndex } from "@/lib/data/index-symbols";
import { fmtPrice } from "@/lib/format";
import { getChart, getEstimates, getFinancials, getNews } from "@/lib/market";
import { getSectorMedians, type SectorMedians } from "@/lib/screener";
import type { EstimatesData, FinancialsData, FundamentalsData, NewsItem } from "@/types/market";

/**
 * Investment Intelligence Framework.
 *
 * No black-box Buy/Sell labels: each security is scored 0 to 100 across seven
 * explainable pillars, every pillar lists the exact data points that drove
 * it, and the overall score plus a derived stance roll up transparently.
 */

export type PillarKey =
  | "valuation"
  | "growth"
  | "quality"
  | "momentum"
  | "strength"
  | "sentiment"
  | "risk";

export interface PillarScore {
  key: PillarKey;
  name: string;
  /** 0 to 100. For `risk`, higher = MORE risk (UI inverts its color). */
  score: number;
  weight: number;
  drivers: string[];
  cautions: string[];
  available: boolean;
}

export interface AnalysisResult {
  symbol: string;
  name?: string;
  overallScore: number; // 0-100
  stance: "Constructive" | "Balanced" | "Cautious";
  confidence: "low" | "medium" | "high";
  pillars: PillarScore[];
  drivers: string[]; // top cross-pillar positives
  risks: string[]; // top cross-pillar negatives
  technicals: TechnicalIndicators;
  sentiment: SentimentResult;
  analyst: {
    consensus?: string;
    targetMeanPrice?: number;
    upsidePercent?: number;
    numberOfAnalysts?: number;
  };
  narrative: string;
  narrativeSource: "ai" | "rules";
  sentimentSource: "ai" | "lexicon";
  aiSource: "ensemble" | "free" | "none";
  modelViews: EnsembleModelView[];
  generatedAt: number;
}

const clamp100 = (n: number) => Math.round(Math.max(0, Math.min(100, n)));
const pct = (v: number) => `${(v * 100).toFixed(1).replace("-", "\u2212")}%`;
const abs1 = (v: number) => Math.abs(v).toFixed(1);
/** "Revenue has grown 8.2% a year over 3 years" */
const LATEST = "in the latest quarter, against a year before";
const grew = (what: string, g: number, span: string) => `${what} has ${g >= 0 ? "grown" : "fallen"} ${abs1(g)}% ${span}`;

interface PillarBuild {
  scores: number[];
  drivers: string[];
  cautions: string[];
}

function pillar(b: PillarBuild): { score: number; available: boolean } {
  if (b.scores.length === 0) return { score: 50, available: false };
  return {
    score: clamp100(b.scores.reduce((a, x) => a + x, 0) / b.scores.length),
    available: true,
  };
}

/** How each rating reads in "28 analysts rate it ... on average". Yahoo also sends "none", which is no rating. */
const RATING: Record<string, { words: string; score: number }> = {
  strong_buy: { words: "a strong buy", score: 90 },
  buy: { words: "a buy", score: 74 },
  hold: { words: "a hold", score: 50 },
  underperform: { words: "below the market", score: 30 },
  sell: { words: "a sell", score: 15 },
};

/** Lower-cases a sentence start, but leaves "RSI" and "P/E" alone. */
const midSentence = (s: string) => (/^[A-Z][A-Z/]/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1));

function valuationPillar(
  f: FundamentalsData | null,
  last: number,
  secMed?: SectorMedians | null
): PillarScore {
  const b: PillarBuild = { scores: [], drivers: [], cautions: [] };

  // P/E is scored against the sector median when there is one (38 is not
  // expensive in a sector that trades at 40). Fixed bands are the fallback.
  if (f?.trailingPE != null && f.trailingPE > 0) {
    const pe = f.trailingPE;
    if (secMed?.pe && secMed.pe > 0) {
      const rel = pe / secMed.pe; // <1 = cheaper than peers
      const s = rel < 0.7 ? 86 : rel < 0.9 ? 70 : rel < 1.1 ? 55 : rel < 1.4 ? 40 : 26;
      b.scores.push(s);
      (s >= 55 ? b.drivers : b.cautions).push(
        `P/E is ${pe.toFixed(1)} against a sector median of ${secMed.pe.toFixed(1)}`
      );
    } else {
      const s = pe < 15 ? 82 : pe < 22 ? 68 : pe < 32 ? 52 : pe < 45 ? 38 : 24;
      b.scores.push(s);
      (s >= 60 ? b.drivers : b.cautions).push(
        `P/E is ${pe.toFixed(1)}, ${s >= 60 ? "reasonable for the wider market" : "high enough that growth has to deliver"}`
      );
    }
  }

  // PEG: the price paid for each point of growth.
  if (f?.trailingPE != null && f.trailingPE > 0 && f.earningsGrowth != null && f.earningsGrowth > 0) {
    const peg = f.trailingPE / (f.earningsGrowth * 100);
    const s = peg < 1 ? 86 : peg < 1.5 ? 68 : peg < 2.5 ? 50 : 32;
    b.scores.push(s);
    (s >= 55 ? b.drivers : b.cautions).push(`P/E is ${peg.toFixed(2)} times the profit growth of the latest quarter`);
  }

  if (f?.priceToBook != null && f.priceToBook > 0) {
    const pb = f.priceToBook;
    if (secMed?.pb && secMed.pb > 0) {
      const rel = pb / secMed.pb;
      const s = rel < 0.7 ? 80 : rel < 0.95 ? 64 : rel < 1.3 ? 50 : 34;
      b.scores.push(s);
      (s >= 55 ? b.drivers : b.cautions).push(
        `P/B is ${pb.toFixed(1)} against ${secMed.pb.toFixed(1)} for the sector`
      );
    } else {
      const s = pb < 2 ? 78 : pb < 4 ? 60 : pb < 8 ? 45 : 30;
      b.scores.push(s);
      (s >= 60 ? b.drivers : b.cautions).push(`P/B is ${pb.toFixed(1)}`);
    }
  }

  if (f?.targetMeanPrice != null && last > 0) {
    const upside = ((f.targetMeanPrice - last) / last) * 100;
    const s = clamp100(50 + upside * 1.8);
    b.scores.push(s);
    (upside >= 0 ? b.drivers : b.cautions).push(
      `The average analyst target is ${abs1(upside)}% ${upside >= 0 ? "above" : "below"} the price`
    );
  }
  return { key: "valuation", name: "Valuation", weight: 0.15, ...pillar(b), drivers: b.drivers, cautions: b.cautions };
}

function growthPillar(f: FundamentalsData | null, fin?: FinancialsData | null): PillarScore {
  const b: PillarBuild = { scores: [], drivers: [], cautions: [] };

  // Growth over several years says more than one noisy year.
  if (fin?.revenueCagr != null && (fin.revenueSpan ?? 0) >= 2) {
    const g = fin.revenueCagr;
    const s = g > 18 ? 88 : g > 12 ? 74 : g > 7 ? 58 : g > 2 ? 44 : 26;
    b.scores.push(s);
    (s >= 58 ? b.drivers : b.cautions).push(grew("Revenue", g, `a year over ${fin.revenueSpan} years`));
  } else if (f?.revenueGrowth != null) {
    const g = f.revenueGrowth;
    const s = g > 0.18 ? 88 : g > 0.1 ? 72 : g > 0.04 ? 56 : g > 0 ? 44 : 22;
    b.scores.push(s);
    (s >= 56 ? b.drivers : b.cautions).push(grew("Revenue", g * 100, LATEST));
  }

  if (fin?.earningsCagr != null && (fin.earningsSpan ?? 0) >= 2) {
    const g = fin.earningsCagr;
    const s = g > 20 ? 88 : g > 12 ? 74 : g > 5 ? 58 : g > 0 ? 44 : 24;
    b.scores.push(s);
    (s >= 58 ? b.drivers : b.cautions).push(grew("Profit", g, `a year over ${fin.earningsSpan} years`));
  } else if (f?.earningsGrowth != null) {
    const g = f.earningsGrowth;
    const s = g > 0.2 ? 88 : g > 0.1 ? 72 : g > 0 ? 54 : 24;
    b.scores.push(s);
    (s >= 54 ? b.drivers : b.cautions).push(grew("Profit", g * 100, LATEST));
  }

  // Consistency: steady growth scores above lumpy growth.
  const yrs = fin?.years ?? [];
  if (yrs.length >= 3) {
    let pos = 0;
    let tot = 0;
    for (let i = 1; i < yrs.length; i++) {
      const a = yrs[i - 1].revenue;
      const c = yrs[i].revenue;
      if (a != null && c != null) {
        tot++;
        if (c > a) pos++;
      }
    }
    if (tot >= 2) {
      const ratio = pos / tot;
      const s = ratio === 1 ? 82 : ratio >= 0.66 ? 62 : ratio >= 0.5 ? 46 : 30;
      b.scores.push(s);
      (s >= 60 ? b.drivers : b.cautions).push(`Revenue rose in ${pos} of the last ${tot} years`);
    }
  }
  return { key: "growth", name: "Growth", weight: 0.15, ...pillar(b), drivers: b.drivers, cautions: b.cautions };
}

function qualityPillar(f: FundamentalsData | null, fin?: FinancialsData | null): PillarScore {
  const b: PillarBuild = { scores: [], drivers: [], cautions: [] };
  // ROCE leads quality for Indian equities (capital-efficiency, debt-adjusted).
  if (fin?.latestRoce != null) {
    const r = fin.latestRoce;
    const s = r > 20 ? 90 : r > 15 ? 76 : r > 12 ? 58 : r > 8 ? 42 : 22;
    b.scores.push(s);
    (s >= 58 ? b.drivers : b.cautions).push(`Return on capital employed is ${pct(r / 100)}`);
  }
  // Cash going out counts against any company. The share of profit turned into cash needs a profit.
  if (fin?.latestFcf != null && fin.latestFcf <= 0) {
    b.scores.push(28);
    b.cautions.push("Free cash flow was negative in the latest year");
  } else if (fin?.latestCashConversion != null) {
    const c = fin.latestCashConversion;
    const s = c > 80 ? 84 : c > 50 ? 66 : 48;
    b.scores.push(s);
    (s >= 60 ? b.drivers : b.cautions).push(`${c.toFixed(0)}% of profit turned into free cash`);
  }
  if (f?.returnOnEquity != null) {
    const roe = f.returnOnEquity;
    const s = roe > 0.2 ? 90 : roe > 0.14 ? 74 : roe > 0.08 ? 55 : roe > 0 ? 38 : 18;
    b.scores.push(s);
    (s >= 55 ? b.drivers : b.cautions).push(`Return on equity is ${pct(roe)}`);
  }
  if (f?.profitMargin != null) {
    const m = f.profitMargin;
    const s = m > 0.18 ? 86 : m > 0.1 ? 70 : m > 0.04 ? 52 : m > 0 ? 38 : 15;
    b.scores.push(s);
    (s >= 52 ? b.drivers : b.cautions).push(`Net margin is ${pct(m)}`);
  }
  if (f?.operatingMargin != null) {
    const m = f.operatingMargin;
    const s = m > 0.2 ? 84 : m > 0.12 ? 66 : m > 0.05 ? 50 : 32;
    b.scores.push(s);
    (s >= 50 ? b.drivers : b.cautions).push(`Operating margin is ${pct(m)}`);
  }
  return { key: "quality", name: "Quality", weight: 0.15, ...pillar(b), drivers: b.drivers, cautions: b.cautions };
}

function momentumPillar(t: TechnicalIndicators): PillarScore {
  const b: PillarBuild = { scores: [], drivers: [], cautions: [] };
  if (t.sma50 && t.sma200) {
    const above50 = t.last > t.sma50;
    const above200 = t.last > t.sma200;
    const golden = t.sma50 > t.sma200;
    const s = (above50 ? 30 : 8) + (above200 ? 25 : 8) + (golden ? 30 : 8);
    b.scores.push(clamp100(s + 7));
    (above50 && above200 ? b.drivers : b.cautions).push(
      above50 === above200
        ? `Price is ${above50 ? "above" : "below"} its 50 and 200 day averages`
        : `Price is ${above50 ? "above" : "below"} its 50 day average but ${above200 ? "above" : "below"} its 200 day average`
    );
  }
  if (t.return3M !== undefined) {
    const s = clamp100(50 + t.return3M * 2.2);
    b.scores.push(s);
    (t.return3M >= 0 ? b.drivers : b.cautions).push(
      `${t.return3M >= 0 ? "Up" : "Down"} ${abs1(t.return3M)}% in three months`
    );
  }
  if (t.rsi14 !== undefined) {
    const r = t.rsi14;
    const s = r >= 45 && r <= 65 ? 75 : r > 65 && r <= 72 ? 60 : r > 72 ? 40 : r >= 35 ? 55 : 35;
    b.scores.push(s);
    if (r > 72) b.cautions.push(`RSI is ${r.toFixed(0)}, which means it has been bought heavily`);
    else if (r < 32) b.cautions.push(`RSI is ${r.toFixed(0)}, which means it has been sold heavily`);
    else b.drivers.push(`RSI is ${r.toFixed(0)}, in the normal range`);
  }
  if (t.pctFrom52wHigh !== undefined && t.pctFrom52wHigh > -6) {
    b.drivers.push("Trading within 6% of its 52 week high");
  }
  return { key: "momentum", name: "Momentum", weight: 0.2, ...pillar(b), drivers: b.drivers, cautions: b.cautions };
}

function strengthPillar(f: FundamentalsData | null): PillarScore {
  const b: PillarBuild = { scores: [], drivers: [], cautions: [] };
  if (f?.debtToEquity != null) {
    const de = f.debtToEquity; // Yahoo reports in %
    const s = de < 40 ? 88 : de < 90 ? 68 : de < 180 ? 46 : 24;
    b.scores.push(s);
    (s >= 60 ? b.drivers : b.cautions).push(`Debt is ${(de / 100).toFixed(2)} times equity`);
  }
  if (f?.totalCash != null && f?.totalDebt != null && f.totalDebt > 0) {
    const ratio = f.totalCash / f.totalDebt;
    const s = ratio > 1 ? 85 : ratio > 0.5 ? 65 : ratio > 0.2 ? 48 : 32;
    b.scores.push(s);
    (ratio > 0.5 ? b.drivers : b.cautions).push(
      ratio >= 1 ? "Cash is larger than total debt" : `Cash covers ${(ratio * 100).toFixed(0)}% of total debt`
    );
  }
  return { key: "strength", name: "Financial strength", weight: 0.1, ...pillar(b), drivers: b.drivers, cautions: b.cautions };
}

function sentimentPillar(
  s: SentimentResult,
  f: FundamentalsData | null,
  newsCount: number,
  ai: AiAnalysis | null,
  est?: EstimatesData | null
): PillarScore {
  const b: PillarBuild = { scores: [], drivers: [], cautions: [] };

  const rating = f?.recommendationKey ? RATING[f.recommendationKey] : undefined;
  if (f && rating) {
    const n = f.numberOfAnalysts;
    b.scores.push(rating.score);
    (rating.score >= 60 ? b.drivers : b.cautions).push(
      n === 1 ? `1 analyst rates it ${rating.words}` : `${n ? `${n} analysts` : "Analysts"} rate it ${rating.words} on average`
    );
  }

  // Analyst estimate revisions are a hard signal, unlike the tone of the news.
  const up = est?.current?.up30 ?? 0;
  const down = est?.current?.down30 ?? 0;
  if (up + down > 0) {
    const net = up - down;
    const sc = clamp100(50 + (net / (up + down)) * 42);
    b.scores.push(sc);
    // As many raised as cut says nothing either way, so it scores 50 and is not listed.
    if (net) (net > 0 ? b.drivers : b.cautions).push(
      `${up} earnings ${up === 1 ? "estimate" : "estimates"} raised and ${down} cut in 30 days`
    );
  }

  const aiUsable = ai && ai.source !== "none" && ai.models.length > 0;
  if (aiUsable) {
    // Dual-model averaged sentiment, materiality-weighted, preferred over lexicon.
    const sc = clamp100(50 + ai.sentiment * 38);
    b.scores.push(sc);
    (ai.sentiment >= 0 ? b.drivers : b.cautions).push(
      `AI view: ${ai.models[0].note}`
    );
  } else if (newsCount > 0) {
    const sc = clamp100(50 + s.score * 38);
    b.scores.push(sc);
    (s.score >= 0 ? b.drivers : b.cautions).push(
      `${s.positive} positive and ${s.negative} negative among ${newsCount} recent headlines`
    );
  }
  return { key: "sentiment", name: "Sentiment", weight: 0.1, ...pillar(b), drivers: b.drivers, cautions: b.cautions };
}

function riskPillar(t: TechnicalIndicators, f: FundamentalsData | null): PillarScore {
  const b: PillarBuild = { scores: [], drivers: [], cautions: [] };
  // Here drivers = risk factors (what makes it risky), cautions = mitigants.
  if (t.annualizedVolatility !== undefined) {
    const v = t.annualizedVolatility;
    const s = v < 18 ? 25 : v < 28 ? 42 : v < 42 ? 62 : 82;
    b.scores.push(s);
    (s >= 50 ? b.drivers : b.cautions).push(
      `${s >= 50 ? "Large" : "Modest"} price swings, about ${v.toFixed(0)}% a year`
    );
  }
  if (t.pctFrom52wHigh !== undefined && t.pctFrom52wHigh < -25) {
    b.scores.push(70);
    b.drivers.push(`${Math.abs(t.pctFrom52wHigh).toFixed(0)}% below its 52 week high`);
  }
  if (f?.beta != null) {
    const s = f.beta > 1.4 ? 72 : f.beta > 1.1 ? 55 : 35;
    b.scores.push(s);
    (s >= 55 ? b.drivers : b.cautions).push(
      f.beta > 1.1
        ? `Beta is ${f.beta.toFixed(2)}, so it moves more than the market`
        : f.beta < 0.9
          ? `Beta is ${f.beta.toFixed(2)}, so it moves less than the market`
          : `Beta is ${f.beta.toFixed(2)}, so it moves about as much as the market`
    );
  }
  if (f?.debtToEquity != null && f.debtToEquity > 180) {
    b.scores.push(75);
    b.drivers.push(`Debt is ${(f.debtToEquity / 100).toFixed(1)} times equity, which is high`);
  }
  if (f?.heldByInstitutions != null && f.heldByInstitutions > 0.45) {
    b.drivers.push(
      `Institutions hold ${pct(f.heldByInstitutions)}, so a rush to sell would move the price`
    );
  }
  return { key: "risk", name: "Risk", weight: 0.15, ...pillar(b), drivers: b.drivers, cautions: b.cautions };
}

export async function buildAnalysis(symbol: string): Promise<AnalysisResult> {
  const chart = await getChart(symbol, "1y", "1d");
  const technicals = computeIndicators(chart.candles);
  if (!technicals) throw new Error("Insufficient price history for analysis");

  let fundamentals: FundamentalsData | null = null;
  try {
    fundamentals = await getCompany(symbol);
  } catch {
    // Indices/ETFs may have no fundamentals: pillars degrade gracefully.
  }

  let news: NewsItem[] = [];
  try {
    news = (await getNews(`${fundamentals?.name ?? symbol} stock`)).slice(0, 25);
  } catch {
    // News source down: sentiment pillar marks itself unavailable.
  }
  const sentiment = scoreNewsSentiment(news);
  const ai = await getAiAnalysis(symbol).catch(() => null);

  // Sector medians for relative valuation: best-effort, falls back gracefully.
  let secMed: SectorMedians | null = null;
  if (fundamentals?.sector) {
    const medians = await getSectorMedians().catch(() => null);
    secMed = medians?.[fundamentals.sector] ?? null;
  }

  // Multi-year financials for ROCE / cash conversion: best-effort.
  const financials = await getFinancials(symbol).catch(() => null);
  const estimates = await getEstimates(symbol).catch(() => null);

  const pillars: PillarScore[] = [
    valuationPillar(fundamentals, technicals.last, secMed),
    growthPillar(fundamentals, financials),
    qualityPillar(fundamentals, financials),
    momentumPillar(technicals),
    strengthPillar(fundamentals),
    sentimentPillar(sentiment, fundamentals, news.length, ai, estimates),
    riskPillar(technicals, fundamentals),
  ];

  // Overall: weighted mean over available pillars; risk enters inverted.
  const usable = pillars.filter((p) => p.available);
  const totalWeight = usable.reduce((a, p) => a + p.weight, 0) || 1;
  const overallScore = clamp100(
    usable.reduce((a, p) => {
      const effective = p.key === "risk" ? 100 - p.score : p.score;
      return a + effective * (p.weight / totalWeight);
    }, 0)
  );

  const stance: AnalysisResult["stance"] =
    overallScore >= 68 ? "Constructive" : overallScore >= 45 ? "Balanced" : "Cautious";

  const availableCount = usable.length;
  // Under 200 days there is no long average, and the year's high and low are not a year's.
  const confidence: AnalysisResult["confidence"] =
    chart.candles.length < 200 ? "low" : availableCount >= 6 ? "high" : availableCount >= 4 ? "medium" : "low";

  // Cross-pillar rollups, ranked by pillar weight × distance from neutral.
  const rank = (p: PillarScore) => p.weight * Math.abs((p.key === "risk" ? 100 - p.score : p.score) - 50);
  const sorted = [...usable].sort((a, b) => rank(b) - rank(a));
  const drivers = sorted
    .filter((p) => (p.key === "risk" ? 100 - p.score : p.score) >= 58)
    // The risk part lists what makes it risky as drivers, so what speaks for it is on the other side.
    .flatMap((p) => (p.key === "risk" ? p.cautions : p.drivers).slice(0, 1))
    .slice(0, 4);
  const risks = [
    ...pillars.find((p) => p.key === "risk")!.drivers,
    ...sorted
      .filter((p) => p.key !== "risk" && p.score < 45)
      .flatMap((p) => (p.cautions.length ? [p.cautions[0]] : [])),
  ].slice(0, 4);

  const upside = fundamentals?.targetMeanPrice
    ? ((fundamentals.targetMeanPrice - technicals.last) / technicals.last) * 100
    : undefined;

  const aiNote = ai && ai.source !== "none" && ai.models.length > 0 ? ai.models[0].note : null;

  const say = (n: number | undefined) => fmtPrice(n, isIndex(symbol) ? undefined : chart.currency);
  const rulesNarrative = [
    drivers.length ? `In its favour: ${drivers.slice(0, 2).map(midSentence).join("; ")}.` : "",
    risks.length ? `Against it: ${risks.slice(0, 2).map(midSentence).join("; ")}.` : "",
    `Support is near ${say(technicals.support)} and resistance near ${say(technicals.resistance)}.`,
  ]
    .filter(Boolean)
    .join(" ");

  return {
    symbol,
    name: fundamentals?.name,
    overallScore,
    stance,
    confidence,
    pillars,
    drivers,
    risks,
    technicals,
    sentiment,
    analyst: {
      consensus: fundamentals?.recommendationKey,
      targetMeanPrice: fundamentals?.targetMeanPrice,
      upsidePercent: upside,
      numberOfAnalysts: fundamentals?.numberOfAnalysts,
    },
    narrative: aiNote ?? rulesNarrative,
    narrativeSource: aiNote ? "ai" : "rules",
    sentimentSource: ai && ai.source !== "none" ? "ai" : "lexicon",
    aiSource: ai?.source ?? "none",
    modelViews: ai?.models ?? [],
    generatedAt: Date.now(),
  };
}

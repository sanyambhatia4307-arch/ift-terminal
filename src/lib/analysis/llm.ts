import Anthropic from "@anthropic-ai/sdk";
import { cached } from "@/lib/cache";
import type { TechnicalIndicators } from "@/lib/analysis/technical";

/**
 * LLM layer with a two-tier OpenRouter setup:
 *
 *   FREE tier  (OPENROUTER_FREE_MODEL, $0)  : earnings briefs, headline
 *              sentiment NLP. Used liberally; no daily cap.
 *   PAID tier  (OPENROUTER_PAID_MODEL)      : only the Intelligence Score
 *              narrative, guarded by LLM_PAID_DAILY_TOKENS. When the daily
 *              budget is exhausted the call silently downgrades to FREE.
 *
 * Fallback chain per call: OpenRouter, DeepSeek direct, Anthropic, null
 * (deterministic non-LLM output). All providers are optional.
 */

/* ---- Paid-tier daily budget (IST day, in-memory per server process) ---- */

const paidBudget = { day: "", tokensUsed: 0 };

function istDay(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}

function paidDailyLimit(): number {
  return parseInt(process.env.LLM_PAID_DAILY_TOKENS ?? "1000000");
}

function paidBudgetAvailable(): boolean {
  const today = istDay();
  if (paidBudget.day !== today) {
    paidBudget.day = today;
    paidBudget.tokensUsed = 0;
  }
  return paidBudget.tokensUsed < paidDailyLimit();
}

function recordPaidUsage(tokens: number) {
  paidBudget.tokensUsed += tokens;
}

export function getPaidBudgetStatus() {
  paidBudgetAvailable(); // roll the day if needed
  return { day: paidBudget.day, tokensUsed: paidBudget.tokensUsed, limit: paidDailyLimit() };
}

/* ---- OpenRouter client ---- */

type Tier = "free" | "paid";

/** Free models come and go and are often busy, so there are several, tried in this order. The slowest is last. */
const FREE_MODELS = [
  "google/gemma-4-31b-it:free",
  "nvidia/nemotron-3.5-lightning:free",
  "nvidia/nemotron-3-ultra-550b-a55b:free",
];
/** Models that OpenRouter has withdrawn since the server started */
const withdrawn = new Set<string>();

function freeModels(): string[] {
  const own = process.env.OPENROUTER_FREE_MODEL;
  return [...new Set(own ? [own, ...FREE_MODELS] : FREE_MODELS)].filter((m) => !withdrawn.has(m));
}

/** The free model that is asked first. */
export function freeModel(): string {
  return freeModels()[0] ?? FREE_MODELS[0];
}

/** The two paid models that run together as an ensemble. */
export function paidModels(): string[] {
  return [
    process.env.OPENROUTER_PAID_MODEL_A ?? "deepseek/deepseek-v4-flash",
    process.env.OPENROUTER_PAID_MODEL_B ?? "openai/gpt-4o-mini",
  ];
}

/** Model text goes straight onto the page, so it follows the same rules as the rest: no long dashes, no markdown. */
const clean = (text: string | null | undefined): string | null =>
  text
    ?.replace(/^\s*```(?:json)?|```\s*$/g, "")
    .replace(/\u2011/g, "-")
    .replace(/\s*(?:\u2014|\\u2014)\s*/g, ", ")
    .replace(/\s+(?:\u2013|\\u2013)\s+/g, ", ")
    .replace(/\*\*/g, "")
    .trim() || null;

/** Low-level call to a specific OpenRouter model. `paid` flags budget metering. */
async function openrouterModel(
  model: string,
  paid: boolean,
  system: string,
  user: string,
  maxTokens: number,
  jsonMode: boolean
): Promise<string | null> {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) return null;
  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${key}`,
      "HTTP-Referer": "http://localhost:3000",
      "X-Title": "Indian Financial Terminal",
    },
    body: JSON.stringify({
      model,
      max_tokens: maxTokens,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      ...(jsonMode ? { response_format: { type: "json_object" } } : {}),
      // Many models think at length by default and can use up the whole answer on it.
      reasoning: { enabled: false },
    }),
    signal: AbortSignal.timeout(paid ? 60_000 : 25_000),
  });
  if (res.status === 404) withdrawn.add(model);
  if (!res.ok) throw new Error(`OpenRouter ${model} ${res.status}`);
  const json = (await res.json()) as {
    choices?: Array<{ message?: { content?: string | null } }>;
    usage?: { total_tokens?: number };
  };
  if (paid) recordPaidUsage(json.usage?.total_tokens ?? maxTokens);
  return clean(json.choices?.[0]?.message?.content);
}

async function openrouterFree(
  system: string,
  user: string,
  maxTokens: number,
  jsonMode: boolean
): Promise<{ model: string; text: string } | null> {
  const end = Date.now() + 40_000;
  for (const model of freeModels()) {
    if (Date.now() > end) break;
    const text = await openrouterModel(model, false, system, user, maxTokens, jsonMode).catch(() => null);
    if (text) return { model, text };
  }
  return null;
}

async function openrouterChat(
  tier: Tier,
  system: string,
  user: string,
  maxTokens: number,
  jsonMode: boolean
): Promise<string | null> {
  // Paid single-model requests use model A, and downgrade to free once spent.
  if (tier === "paid" && paidBudgetAvailable())
    return openrouterModel(paidModels()[0], true, system, user, maxTokens, jsonMode);
  return (await openrouterFree(system, user, maxTokens, jsonMode))?.text ?? null;
}

/* ---- Legacy fallback providers ---- */

async function deepseekChat(
  system: string,
  user: string,
  maxTokens: number,
  jsonMode: boolean
): Promise<string | null> {
  const key = process.env.DEEPSEEK_API_KEY;
  if (!key) return null;
  const base = process.env.DEEPSEEK_BASE_URL ?? "https://api.deepseek.com";
  const res = await fetch(`${base}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: process.env.DEEPSEEK_MODEL ?? "deepseek-chat",
      max_tokens: maxTokens,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      ...(jsonMode ? { response_format: { type: "json_object" } } : {}),
    }),
    signal: AbortSignal.timeout(45_000),
  });
  if (!res.ok) throw new Error(`DeepSeek ${res.status}`);
  const json = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
  return clean(json.choices?.[0]?.message?.content);
}

async function anthropicChat(
  system: string,
  user: string,
  maxTokens: number
): Promise<string | null> {
  if (!process.env.ANTHROPIC_API_KEY) return null;
  const client = new Anthropic();
  const response = await client.messages.create({
    model: process.env.ANALYSIS_MODEL ?? "claude-opus-4-8",
    max_tokens: maxTokens,
    system,
    messages: [{ role: "user", content: user }],
  });
  return clean(
    response.content
      .filter((b): b is Anthropic.TextBlock => b.type === "text")
      .map((b) => b.text)
      .join(" ")
  );
}

/** Provider waterfall. Each provider is attempted at most once. */
async function complete(
  tier: Tier,
  system: string,
  user: string,
  maxTokens: number,
  jsonMode = false
): Promise<string | null> {
  for (const attempt of [
    () => openrouterChat(tier, system, user, maxTokens, jsonMode),
    () => deepseekChat(system, user, maxTokens, jsonMode),
    () => anthropicChat(system, user, maxTokens),
  ]) {
    try {
      const out = await attempt();
      if (out) return out;
    } catch {
      // try next provider
    }
  }
  return null;
}

/* ---- Headline sentiment NLP (FREE tier) ---- */

export interface LlmSentiment {
  score: number; // -1..1
  rationale: string;
  positives: string[];
  negatives: string[];
}

export async function llmSentiment(
  company: string,
  headlines: string[]
): Promise<LlmSentiment | null> {
  if (headlines.length < 3) return null;
  const text = await complete(
    "free",
    "You are a markets NLP engine. Read news headlines about an Indian listed company and judge " +
      "the net sentiment FOR ITS STOCK (not general news tone). Weigh materiality: results, " +
      "guidance, orders, regulation and ratings matter more than routine coverage. Respond with " +
      'a JSON object: {"score": number between -1 and 1, "rationale": "one sentence", ' +
      '"positives": ["up to 3 short phrases"], "negatives": ["up to 3 short phrases"]}',
    JSON.stringify({ company, headlines }),
    500,
    true
  );
  if (!text) return null;
  try {
    const obj = JSON.parse(text) as Partial<LlmSentiment>;
    if (typeof obj.score !== "number" || !obj.rationale) return null;
    return {
      score: Math.max(-1, Math.min(1, obj.score)),
      rationale: obj.rationale,
      positives: obj.positives ?? [],
      negatives: obj.negatives ?? [],
    };
  } catch {
    return null;
  }
}

/**
 * Shared cache so the Intelligence Score and the chart projection consume a
 * single free-tier sentiment call per symbol per window.
 */
export function cachedLlmSentiment(
  symbol: string,
  company: string,
  headlines: string[]
): Promise<LlmSentiment | null> {
  return cached(`llm-sentiment:${symbol}`, 10 * 60 * 1000, () =>
    llmSentiment(company, headlines)
  );
}

/* ---- Intelligence Score narrative (PAID tier, budget-guarded) ---- */

interface NarrativeInput {
  symbol: string;
  name?: string;
  overallScore: number;
  stance: string;
  pillars: Array<{ pillar: string; score: number; drivers: string[]; cautions: string[] }>;
  technicals: TechnicalIndicators;
  headlines: string[];
}

export async function generateNarrative(input: NarrativeInput): Promise<string | null> {
  const context = JSON.stringify({
    security: input.name ?? input.symbol,
    overall_score_0_100: input.overallScore,
    derived_stance: input.stance,
    pillars: input.pillars,
    technicals: {
      last: input.technicals.last,
      rsi14: input.technicals.rsi14?.toFixed(1),
      support: input.technicals.support,
      resistance: input.technicals.resistance,
      pct_from_52w_high: input.technicals.pctFrom52wHigh?.toFixed(1),
      annualized_vol_pct: input.technicals.annualizedVolatility?.toFixed(0),
    },
    recent_headlines: input.headlines,
  });

  return complete(
    "paid",
    "You are a senior Indian equity research analyst writing a terminal note. " +
      "You are given a multi-pillar intelligence score (0-100) for an NSE-listed security. " +
      "Write a tight 4-6 sentence analyst note: explain WHY the score is what it is by " +
      "synthesizing the strongest and weakest pillars, reconcile the technical picture with the " +
      "news flow, flag the single biggest risk to the thesis, and mention concrete price levels. " +
      "Never issue buy/sell commands; explain. Plain text only, no markdown, no preamble, " +
      "no disclaimers (the UI shows one).",
    context,
    600
  );
}

/* ---- Dual-model ensemble: technical + sentiment + projection ---- */

export interface EnsembleModelView {
  model: string;
  sentiment: number; // -1..1
  technicalBias: number; // -1..1
  baseReturnPct: number; // expected % move over the horizon (base case)
  bullReturnPct: number;
  bearReturnPct: number;
  confidence?: number; // 0..1, only when the model gives one
  note?: string; // only when it agrees with the figures
}

export interface EnsembleInput {
  security: string;
  horizonSessions: number;
  technicals: Record<string, unknown>;
  fundamentals: Record<string, unknown>;
  patternShape?: string;
  headlines: string[];
}

const ENSEMBLE_SYSTEM = (h: number) =>
  "You are an Indian equity desk analyst. Given technicals, fundamentals, a detected chart " +
  "pattern and recent headlines for an NSE security, judge BOTH the technical posture and the " +
  "news sentiment, then project the likely path. Be decisive but calibrated; base your return " +
  `estimates on the ~${h}-trading-session horizon given. Respond with ONLY a JSON object: ` +
  '{"sentiment": <-1..1 news/stock sentiment>, "technical_bias": <-1..1 chart posture>, ' +
  '"base_return_pct": <most-likely % move over the horizon>, "bull_return_pct": <upside case %>, ' +
  '"bear_return_pct": <downside case %>, "confidence": <0..1>, ' +
  '"note": "2 short sentences on the call, naming the pattern and the single biggest risk, in plain ' +
  'words a new investor understands, with no abbreviations beyond P/E and RSI and no dashes"}';

/** Periods such as the 50 day average or the 52 week high */
const PERIODS = [1, 2, 3, 6, 12, 45, 50, 52, 200];

/**
 * A model can misread the figures it was given. Its note counts only when every
 * number in it stands in those figures, in a headline or in its own estimate, and
 * when it calls a price overbought or oversold only where the RSI says so.
 */
export function agrees(note: string, input: EnsembleInput, own: number[] = []): boolean {
  const values = Object.values({ ...input.technicals, ...input.fundamentals });
  const given = [...values.filter((v): v is number => typeof v === "number"), ...own, ...PERIODS].map(Math.abs);
  const told = new Set(input.headlines.flatMap(numbersIn));
  if (!numbersIn(note).every((n) => told.has(n) || given.some((g) => Math.abs(g - Number(n)) <= Math.max(1, g * 0.02)))) return false;

  const rsi = input.technicals.rsi14;
  if (typeof rsi !== "number") return !/\bRSI\b/.test(note);
  const said = note.match(/\bRSI\b[^.\d]{0,24}(\d+(?:\.\d+)?)/);
  if (said && Math.abs(Number(said[1]) - rsi) > 2) return false;
  return note.split(/(?<=[.!?])\s+/).every((s) => {
    const nearly = /\b(near\w*|close to|approach\w*|almost|not|below|above)\b/i.test(s) ? 7 : 0;
    return !(/oversold/i.test(s) && rsi > 33 + nearly) && !(/overbought/i.test(s) && rsi < 67 - nearly);
  });
}

function parseModelView(model: string, text: string | null, input: EnsembleInput): EnsembleModelView | null {
  if (!text) return null;
  try {
    const o = JSON.parse(text) as Record<string, unknown>;
    const num = (k: string, d = 0) => {
      const v = o[k];
      return typeof v === "number" && Number.isFinite(v) ? v : d;
    };
    if (typeof o.note !== "string" || !o.note) return null;
    const own = ["base_return_pct", "bull_return_pct", "bear_return_pct"].map((k) => num(k));
    return {
      model,
      sentiment: Math.max(-1, Math.min(1, num("sentiment"))),
      technicalBias: Math.max(-1, Math.min(1, num("technical_bias"))),
      baseReturnPct: num("base_return_pct"),
      bullReturnPct: num("bull_return_pct"),
      bearReturnPct: num("bear_return_pct"),
      ...(typeof o.confidence === "number" && o.confidence > 0 && o.confidence <= 1 ? { confidence: o.confidence } : {}),
      ...(agrees(o.note, input, own) ? { note: o.note } : {}),
    };
  } catch {
    return null;
  }
}

export interface EnsembleResult {
  source: "ensemble" | "free" | "none";
  models: EnsembleModelView[];
  sentiment: number;
  technicalBias: number;
  baseReturnPct: number;
  bullReturnPct: number;
  bearReturnPct: number;
}

function average(views: EnsembleModelView[]): Omit<EnsembleResult, "source" | "models"> {
  const m = (sel: (v: EnsembleModelView) => number) =>
    views.reduce((a, v) => a + sel(v), 0) / views.length;
  return {
    sentiment: m((v) => v.sentiment),
    technicalBias: m((v) => v.technicalBias),
    baseReturnPct: m((v) => v.baseReturnPct),
    bullReturnPct: Math.max(...views.map((v) => v.bullReturnPct)),
    bearReturnPct: Math.min(...views.map((v) => v.bearReturnPct)),
  };
}

/**
 * Runs BOTH paid models in parallel (DeepSeek + GPT-4o-mini) and averages their
 * numeric calls, keeping each model's note for transparency. Both draw from the
 * shared paid token budget; once it is exhausted the whole ensemble downgrades
 * to a single free-model call.
 */
export async function runEnsemble(input: EnsembleInput): Promise<EnsembleResult> {
  const system = ENSEMBLE_SYSTEM(input.horizonSessions);
  const user = JSON.stringify(input);

  if (process.env.OPENROUTER_API_KEY && paidBudgetAvailable()) {
    const results = await Promise.all(
      paidModels().map((model) =>
        openrouterModel(model, true, system, user, 500, true)
          .then((t) => parseModelView(model, t, input))
          .catch(() => null)
      )
    );
    const views = results.filter((v): v is EnsembleModelView => v !== null);
    if (views.length > 0) {
      return { source: "ensemble", models: views, ...average(views) };
    }
  }

  // The paid budget is spent or both failed, so a free model answers alone.
  const free = await openrouterFree(system, user, 500, true);
  const view = free && parseModelView(free.model, free.text, input);
  if (view) return { source: "free", models: [view], ...average([view]) };

  return {
    source: "none",
    models: [],
    sentiment: 0,
    technicalBias: 0,
    baseReturnPct: 0,
    bullReturnPct: 0,
    bearReturnPct: 0,
  };
}

/* ---- Earnings brief (FREE tier) ---- */

export interface EarningsBriefSummary {
  /** Orders, dividends, deals and the like. Profit and revenue come from the statements instead. */
  otherPoints?: string;
  managementCommentary?: string;
}

const numbersIn = (s: string) => (s.match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map((n) => n.replace(/,/g, ""));
const EARNED = /\b(profits?|revenues?|sales|PAT|NII|EBITDA|(interest|net|total) income)\b/i;
const AHEAD = /\b(guidance|guides?|expects?|expected|targets?|aims?|forecasts?|outlook|plans?|will)\b/i;
const TITLE = /\b(chair\w*|vice|president|ceo|cfo|coo|cto|md|chief|managing|director|executive|founder|head)\b/gi;
/** A title next to a name, in either order */
const TITLED =
  /\b(?:MD|C[EFOT]O|[Cc]hair\w*|[Pp]resident|[Dd]irector),? (?:[A-Z][\w.]*,? ?)+|[A-Z][\w.]*, (?:[a-z]+ )?(?:MD|C[EFOT]O|[Cc]hair\w*|[Pp]resident|[Dd]irector)/g;
const TOPIC =
  /\b(order ?book|order (?:inflow|intake|win)|dividend|bonus|buyback|split|merger|acqui|guidance|margin|deal|loan|deposit|fresher|hir(?:e|ing)|monsoon|festive)/g;
/** Capital letters that need no source */
const PLAIN = new Set(["rs", "inr", "fy", "india", "indian"]);

/** The short form of a title, so that "managing director" agrees with a headline's "MD" */
const shortTitles = (s: string) =>
  s
    .replace(/managing director/gi, "MD")
    .replace(/chief executive( officer)?/gi, "CEO")
    .replace(/chief financial officer|finance chief/gi, "CFO");
/** Bank terms in words */
const spelled = (s: string) =>
  s
    .replace(/\bNIMs?\b/g, "net interest margin")
    .replace(/\bNPA ratio\b/g, "bad loan ratio")
    .replace(/\bG?NPAs?\b/g, "bad loans");
const topicsIn = (s: string) => (s.toLowerCase().match(TOPIC) ?? []).map((t) => t.replace(" ", "").replace(/order(inflow|win)/, "orderintake"));
const lettersOf = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/**
 * A small model can swap two figures, guess a year or give a speaker a title
 * that belongs to somebody else. So a sentence stays only when its names and
 * titles stand together in the headlines, when each number comes from a headline
 * on the same subject, when it does not tell what was earned, and when it is
 * more than a headline copied.
 */
function supported(text: unknown, headlines: string[], company: string, dates: string): string | undefined {
  if (typeof text !== "string") return undefined;
  const all = `${company} ${headlines.join(" ")}`;
  const words = new Set(shortTitles(`${all} ${dates}`).toLowerCase().match(/[a-z&]+/g));
  const letters = lettersOf(shortTitles(all));
  const dated = new Set(numbersIn(dates));
  const known = headlines.map((h) => ({ numbers: new Set(numbersIn(h)), topics: new Set(topicsIn(h)) }));

  const kept = text.split(/(?<=[.!?])\s+(?=[A-Z0-9"'\u2018\u201c$\u20b9])/).filter((full) => {
    const s = shortTitles(full);
    const names = s.replace(/^\W*\w+/, "").match(/\b[A-Z][A-Za-z&]+/g) ?? [];
    const topics = topicsIn(s);
    return (
      topics.every((t) => known.some((h) => h.topics.has(t))) &&
      numbersIn(s).every(
        (n) => dated.has(n) || known.some((h) => h.numbers.has(n) && (!topics.length || topics.some((t) => h.topics.has(t))))
      ) &&
      [...names, ...(s.match(TITLE) ?? [])].map((w) => w.toLowerCase()).every((w) => words.has(w) || PLAIN.has(w)) &&
      (s.match(TITLED) ?? []).every((m) => letters.includes(lettersOf(m))) &&
      !(EARNED.test(s) && /\d/.test(s) && !AHEAD.test(s)) &&
      !/;|\bheadlines?\b/i.test(s) &&
      !letters.includes(lettersOf(s))
    );
  });
  return spelled(kept.join(" ")).trim() || undefined;
}

/** Leaves out the sentences that another text already says in much the same words. */
function without(text: string | undefined, said = ""): string | undefined {
  const longWords = (s: string) => s.toLowerCase().match(/[a-z]{5,}/g) ?? [];
  const known = new Set(longWords(said));
  const kept = text?.split(/(?<=[.!?])\s+/).filter((s) => {
    const words = longWords(s);
    return !words.length || words.filter((w) => known.has(w)).length / words.length < 0.7;
  });
  return kept?.join(" ") || undefined;
}

export async function generateEarningsBrief(
  company: string,
  resultHeadlines: string[],
  commentaryHeadlines: string[],
  reportedOn?: string
): Promise<EarningsBriefSummary | null> {
  if (resultHeadlines.length + commentaryHeadlines.length === 0) return null;
  const day = (t: string | number) =>
    new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
  // The outlet at the end of a title says nothing about the company.
  const titles = (list: string[]) => list.map((t) => t.replace(/ - [^-]+$/, ""));
  const about = titles(resultHeadlines);
  const spoken = titles(commentaryHeadlines);
  const today = day(Date.now());
  const reported = reportedOn && day(reportedOn);

  const text = await complete(
    "free",
    "You are an equity research associate. From news headlines about an Indian company's " +
      "last quarterly results, write two short notes in plain English for a reader who is new " +
      "to investing. State only what the headlines say, and give numbers exactly as they do. " +
      "Never add a name, a job title, a year or a reason that is not in them. Leave out profit, " +
      "revenue and income figures, because the page already shows them. Write whole sentences in " +
      "your own words, one fact each, and spell out short forms such as NIM or NPA. If the " +
      "headlines have nothing for a note, make it an empty string. No advice, no markdown. " +
      'Respond with a JSON object exactly of the shape {"otherPoints": "1-3 sentences on ' +
      'orders, dividends, deals, segments, margins or outlook", "managementCommentary": "1-3 ' +
      "sentences on what the company's own executives said\"}. " +
      'For example, from "Acme Q1 results: profit up 9%, Rs 4 dividend declared", "Acme opens ' +
      'second plant in Pune" and "Demand to pick up after monsoon, says Acme MD A Rao" you ' +
      'would write {"otherPoints": "Acme declared a dividend of Rs 4 a share. It has opened a ' +
      'second plant in Pune.", "managementCommentary": "Acme\'s managing director, A Rao, ' +
      'expects demand to pick up after the monsoon."}',
    JSON.stringify({
      today,
      ...(reported ? { results_reported_on: reported } : {}),
      company,
      results_coverage: about,
      management_commentary_coverage: spoken,
    }),
    600,
    true
  );
  if (!text) return null;
  try {
    const obj = JSON.parse(text) as Record<string, unknown>;
    const checked = (note: unknown) => supported(note, [...about, ...spoken], company, `${today} ${reported ?? ""}`);
    const managementCommentary = checked(obj.managementCommentary);
    const otherPoints = without(checked(obj.otherPoints), managementCommentary);
    return otherPoints || managementCommentary ? { otherPoints, managementCommentary } : null;
  } catch {
    return null; // not JSON, so the page shows the headlines on their own
  }
}

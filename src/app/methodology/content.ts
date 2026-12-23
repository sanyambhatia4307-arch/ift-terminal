/**
 * Words for the Methodology page: the financial concepts behind every number,
 * and worked examples run through the app's real rules.
 */

export interface Concept {
  term: string;
  /** Keeps an old link working after the term was reworded. */
  id?: string;
  what: string;
  why?: string;
  read?: string;
  watch?: string;
}

export interface Example {
  title: string;
  /** What is worked out, the working, and the answer */
  rows: Array<[label: string, working: string, result?: string]>;
  note?: string;
}

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export const conceptId = (c: Concept) => `c-${c.id ?? slug(c.term)}`;

export const CONCEPTS = {
  pipeline: [
    {
      term: "Delayed quotes",
      what: "Free market data can lag the exchange by up to 15 minutes. Data from the NSE is close to live when it can be reached. Prices from Yahoo Finance can be delayed.",
      why: "A page left open refreshes its prices by itself, but a refreshed price can still be a delayed one.",
      read: "Fine for research and for decisions that take days or weeks. Not suitable for trading by the second.",
    },
    {
      term: "Source fallback",
      what: "When the primary source for a number fails, the server tries the next source instead of leaving the page empty.",
      why: "Free sources are unreliable. A second source keeps the pages usable when one of them blocks or is slow.",
      watch: "A fallback source can be slower or slightly different, for example index data from Yahoo instead of the NSE. Yahoo has about 30 of the indices, and no P/E or P/B for any of them.",
    },
  ],

  indicators: [
    {
      term: "Simple moving average (SMA)",
      what: "The average closing price over the last n trading days. Each day the oldest price drops out and the newest is added, so the line follows the stock but smooths out daily noise.",
      why: "Moving averages define the trend. The 50 day average follows the trend over months and the 200 day the trend over a year. Many institutions treat the 200 day as a simple bull or bear line.",
      read: "Price above a rising average is an uptrend; below a falling average is a downtrend. Price far above its average can mean the move is stretched.",
      watch: "Averages always lag. They confirm trends late, and give one false signal after another in sideways markets.",
    },
    {
      term: "Exponential moving average (EMA)",
      what: "A moving average that gives more weight to recent prices, using a smoothing factor k = 2 ÷ (n + 1).",
      why: "It reacts faster than an SMA, so it is used for short-term signals: inside MACD here, and as the 20 bar trend check on the Intraday page.",
      read: "Read it like an SMA: price above the EMA means short-term strength.",
    },
    {
      term: "Golden cross and death cross",
      what: "A golden cross is the 50 day average crossing above the 200 day average. A death cross is the reverse.",
      why: 'A widely watched sign that the long-term trend has changed. The app does not look for the day of the crossing. It checks which average is higher now, says "50 day average above the 200 day" or below it, and uses that as one of the three trend checks in the Momentum part.',
      watch: "Very lagging: by the time the cross happens, much of the move is often over.",
    },
    {
      term: "Relative Strength Index (RSI)",
      what: "A momentum oscillator from 0 to 100 that compares the size of recent gains with recent losses over 14 days, using Wilder smoothing.",
      why: "Shows whether buying or selling pressure is in control and whether a move looks stretched.",
      read: 'Above 70 is usually called overbought and below 30 oversold. The stock page says "Bought heavily" and "Sold heavily". 45 to 65 is a healthy trend zone, which the Momentum part rewards most.',
      watch: "In strong trends RSI can stay overbought for weeks. Overbought on its own is not a sell signal.",
    },
    {
      term: "MACD histogram",
      what: "MACD is the gap between the 12 day and 26 day EMAs. Its signal line is a 9 day EMA of MACD, and the histogram is MACD minus the signal line.",
      why: "Shows whether momentum is accelerating or fading.",
      read: 'A positive and rising histogram means upward momentum is building; a negative one means momentum is fading or turning down. The stock page says "Momentum improving" or "Momentum fading".',
    },
    {
      term: "Trailing returns",
      what: "The percentage price change over the last 21, 63 or 126 trading days, roughly 1, 3 and 6 months.",
      why: "Momentum is one of the most persistent effects in equity research: stocks that outperformed over the past 3 to 12 months have tended to keep outperforming in the near term.",
      watch: "Momentum can reverse sharply at market turning points.",
    },
    {
      term: "Volatility (annualised)",
      what: "The standard deviation of daily returns, scaled to a year by multiplying by √252, because there are about 252 trading days a year and the spread of returns grows with the square root of time.",
      why: 'The standard measure of how violently a stock swings. It feeds the Risk part, and sets the width of the projection when no AI model answers. The stock page calls it "Swings in a year".',
      read: "Large, steady Indian blue chips often run at roughly 15 to 25%; small and mid caps at 30% and above.",
      watch: "It treats up and down moves the same and assumes the recent size of swings continues.",
    },
    {
      term: "Volume ratio",
      what: "The average traded volume of the last 5 days divided by the average of the last 20.",
      why: "A price move on heavy volume carries more conviction than one on thin volume.",
      read: 'Above 1.4 the stock page lists "Volume above normal" as a signal.',
    },
    {
      term: "Support and resistance",
      what: "Price zones where buying (support) or selling (resistance) has repeatedly appeared. Here they are simplified to the lowest and highest close of the last 60 sessions.",
      why: "They give natural reference points for stops and targets.",
      watch: "A simplification. The chart shapes and the intraday levels are more precise.",
    },
    {
      term: "52 week high and low",
      what: "The highest and lowest closing price over the past year, and how far today's price sits from each.",
      why: "Distance from the high is a clean read of trend health and drawdown. Stocks trading near their 52 week high have historically tended to show continued strength.",
      read: "Within 5% of the high is a sign of strength. More than 25% below it counts as a large fall in the Risk part.",
    },
  ],

  score: [
    {
      term: "Multi-factor investing",
      what: "Judging a stock on several independent dimensions (value, quality, growth, momentum, financial strength, sentiment and risk) instead of a single number such as P/E.",
      why: "Each factor works in some market phases and fails in others. Combining them is steadier than relying on any one of them.",
    },
    {
      term: "Weighted average with missing parts left out",
      id: "weighted-average-with-re-normalisation",
      what: "Each part's score is multiplied by its weight, the results are added, and the total is divided by the combined weight of the parts that have data.",
      why: "A stock with missing data is judged on what is known, instead of being penalised or having the gap guessed.",
    },
    {
      term: "Stance",
      what: "A one-word summary (Constructive, Balanced or Cautious) derived from the overall score.",
      why: "It summarises the evidence on the page. It is never a buy or sell instruction, and it is always derived from the score, not the other way around.",
    },
    {
      term: "Score confidence",
      what: "How many of the seven parts had enough data to score.",
      why: "A score built on three parts deserves less trust than one built on seven.",
    },
  ],

  valuation: [
    {
      term: "Price to earnings (P/E)",
      what: "Share price divided by earnings per share over the last 12 months. It is how many years of current profit you pay for the business.",
      why: "The most widely used valuation yardstick.",
      read: "Lower is cheaper, but only against comparable companies: banks often trade at 10 to 20 times earnings, consumer brands at 40 to 70 times.",
      watch: "Meaningless when earnings are negative and misleading when they are temporarily depressed or inflated.",
    },
    {
      term: "Price to book (P/B)",
      what: "Share price divided by book value per share, where book value is shareholders' equity on the balance sheet.",
      why: "Most useful for asset-heavy businesses such as banks, where book value is close to the real asset base.",
      read: "Below 1 means the market values the company below its accounting net worth: either cheap or in trouble.",
      watch: "Weak for asset-light companies such as software or consumer brands, whose value is not on the balance sheet.",
    },
    {
      term: "PEG ratio",
      what: "P/E divided by the earnings growth rate in percent. Here that is the profit growth of the latest quarter against the same quarter a year before.",
      why: "Adjusts valuation for growth. A P/E of 40 can be reasonable for a company growing earnings 40% a year.",
      read: "Below 1 suggests growth is cheap; above about 2.5 suggests you are paying heavily for it.",
      watch: "Only meaningful when growth is positive and likely to last.",
    },
    {
      term: "Sector-relative valuation",
      what: "Comparing a stock's multiple with the median multiple of its own sector, instead of a fixed market-wide threshold.",
      why: "Different industries deserve different multiples. Judging against the sector avoids punishing good companies in expensive sectors and rewarding weak ones in cheap sectors.",
      read: "A ratio of 0.8 means the stock trades 20% below its sector's typical multiple.",
    },
    {
      term: "Analyst target price",
      what: "The average 12 month price target published by brokerage analysts covering the stock.",
      why: "The average view of fair value. The gap to today's price is the upside or downside it implies.",
      watch: "Targets tend to follow the share price and lean optimistic.",
    },
    {
      term: "Value trap",
      what: "A stock that looks cheap on its multiples because its business is deteriorating.",
      why: "The reason Valuation is never read alone: cheap combined with weak quality and falling growth is a warning, not a bargain.",
    },
  ],

  growth: [
    {
      term: "Compound annual growth rate (CAGR)",
      what: "The constant yearly rate that takes a value from its first level to its last: (last ÷ first) raised to 1 ÷ years, minus 1.",
      why: "It smooths out lumpy years, so it reveals the durable rate of growth.",
      read: "Revenue CAGR above roughly 12% is strong for a large company.",
    },
    {
      term: "Year on year growth",
      id: "year-on-year-yoy-growth",
      what: "The change versus the same period a year earlier.",
      why: "Used when fewer than three years of statements are available.",
      watch: "A single period can be distorted by a weak base year, a one-off gain or an acquisition.",
    },
    {
      term: "Growth consistency",
      what: "The share of years in which revenue actually grew.",
      why: "Companies that grow steadily tend to be better businesses than those that grow in spurts.",
    },
  ],

  quality: [
    {
      term: "Return on capital employed (ROCE)",
      what: "Operating profit (EBIT) divided by capital employed, which is total assets minus current liabilities.",
      why: "Measures the profit earned on all the long-term money tied up in the business, from both shareholders and lenders. It is the headline quality metric among Indian investors.",
      read: "Above 15% is strong. A ROCE that stays below the cost of borrowing means the business destroys value as it grows.",
    },
    {
      term: "Return on equity (ROE)",
      what: "Net profit divided by shareholders' equity.",
      why: "Shows the return generated on the owners' money.",
      watch: "Debt inflates ROE because equity becomes small relative to the assets it controls. That is why the Quality part lists ROCE first. Each input still counts equally in the average.",
    },
    {
      term: "Operating and net margin",
      what: "Operating profit and net profit as a percentage of revenue.",
      why: "Margins reveal pricing power and cost control. High and stable margins usually mean a stronger business.",
      read: "Compare within an industry: a 5% margin is normal for a retailer and weak for a software company.",
    },
    {
      term: "Cash conversion",
      what: "Free cash flow divided by net profit.",
      why: "Profit is an accounting estimate; cash is a fact. Low or negative conversion can signal aggressive accounting, heavy investment, or money stuck in receivables and inventory.",
      read: "Above 80% is healthy. Persistently below 50% deserves investigation.",
    },
  ],

  strength: [
    {
      term: "Debt to equity",
      what: "Total debt divided by shareholders' equity.",
      why: "The main measure of borrowing. Debt magnifies returns in good years and losses in bad ones, and raises the risk of financial distress.",
      read: "Below 0.5 is conservative and above 2 is heavily borrowed. Banks and lenders naturally run much higher, because borrowing is their business.",
    },
    {
      term: "Cash coverage of debt",
      what: "Cash and equivalents divided by total debt.",
      why: "Shows how much of the debt could be repaid immediately.",
      read: "Above 1 means the company holds more cash than debt (net cash).",
    },
  ],

  sentimentPillar: [
    {
      term: "Analyst consensus rating",
      what: "The average recommendation across brokerages covering the stock, from strong buy to sell.",
      why: "A summary of professional opinion.",
      watch: "Sell ratings are rare, so the scale leans heavily toward buy.",
    },
    {
      term: "Estimate revisions",
      what: "How many analysts raised or cut their earnings estimate for the current year over the last 30 days. An equal number of each counts as neutral.",
      why: "A leading signal: rising estimates have tended to precede rising prices, and the direction of revisions often persists for a while.",
    },
    {
      term: "News sentiment",
      what: "Whether recent headlines about the company are positive or negative, read by the AI models or by the keyword method.",
      why: "Captures new information before it reaches the financial statements.",
    },
  ],

  risk: [
    {
      term: "Beta",
      what: "How much a stock tends to move for each 1% move in the market.",
      why: "Measures market (systematic) risk, the part that diversification cannot remove.",
      read: "1 moves with the market, above 1 moves more than it and below 1 moves less.",
      watch: "Every page here uses a beta worked out from a year of daily prices against the Nifty 50. The one Yahoo Finance publishes looks far too low for Indian stocks.",
    },
    {
      term: "Drawdown",
      what: "How far the price sits below a previous peak, here the 52 week high.",
      why: "A large fall points to a broken trend or a problem in the business.",
    },
    {
      term: "Institutional crowding",
      what: "A high share of the stock held by large institutions.",
      why: "If many big holders sell at once the exit is crowded and the fall can be sharp.",
    },
  ],

  screener: [
    {
      term: "Quantitative screening",
      what: "Filtering a list of stocks with fixed rules instead of picking them one by one.",
      why: "Narrows a long list to a short one worth researching in depth.",
    },
    {
      term: "Dividend yield",
      what: "Annual dividends per share divided by the share price.",
      why: "The cash you receive just for holding the stock, often a sign of a mature, cash-generating business.",
      watch: "A very high yield can mean the price has collapsed or the dividend is at risk.",
    },
    {
      term: "Fixed bands and relative bands",
      id: "absolute-vs-relative-bands",
      what: "The screener scores every stock against the same fixed bands, while the stock page scores valuation against the stock's own sector.",
      why: "Fixed bands make the whole market comparable in one table; relative bands give a fairer view of a single stock. The two scores use different scales, so never compare one with the other.",
    },
    {
      term: "Screening universe",
      what: "About 200 widely traded companies: the members of the Nifty 50, the Nifty Next 50 and the sector indices, and a few more. The lists are the ones the NSE published on 24 December 2026.",
      watch: "Smaller companies outside these lists are not covered. The NSE changes its indices at the end of March and September, and the lists here are updated by hand.",
    },
  ],

  peers: [
    {
      term: "Comparable company analysis (comps)",
      what: "Judging a company by comparing its multiples and returns with similar listed companies.",
      why: "The standard way analysts decide whether a stock is cheap or expensive.",
    },
    {
      term: "Median",
      what: "The middle value of a sorted list.",
      why: "Unlike the average, one extreme value (say a P/E of 200) cannot drag it.",
    },
    {
      term: "Peer rank",
      what: "A company's position in its sector on one figure, where 1 is best. The stock page gives it for return on equity and for the screener score.",
      watch: "Sector labels are broad. A conglomerate can be grouped with peers it barely resembles.",
    },
  ],

  financials: [
    {
      term: "The three financial statements",
      what: "The income statement (revenue, costs and profit), the balance sheet (assets, liabilities and equity) and the cash flow statement (cash coming in and going out).",
      why: "Together they show whether a business is profitable, solvent and generating cash.",
    },
    {
      term: "Revenue",
      what: "Total sales for the year, often called the top line.",
      watch: "When a company does not report total revenue in the data, operating revenue is used instead.",
    },
    {
      term: "EBIT",
      what: "Earnings before interest and tax: the operating profit of the core business. The stock page calls it operating profit. When it is missing, operating income is used.",
      why: "It strips out financing choices and tax, so companies with different debt levels can be compared fairly.",
    },
    {
      term: "Net income (PAT)",
      what: "Profit after all costs, interest and tax, often called the bottom line. The stock page calls it net profit.",
    },
    {
      term: "Capital employed",
      what: "Total assets minus current liabilities: the long-term capital, from shareholders and lenders, that the business runs on.",
    },
    {
      term: "Operating cash flow and capex",
      what: "Operating cash flow is the cash generated by the business itself. Capital expenditure (capex) is cash spent on long-term assets such as plants, machinery and technology.",
    },
    {
      term: "Free cash flow (FCF)",
      what: "Operating cash flow minus capex.",
      why: "The cash left for dividends, buybacks, paying down debt or growth. Many investors value businesses on it.",
      watch: "It is lumpy: a year of heavy investment can make FCF negative even for a strong company.",
    },
    {
      term: "Indian fiscal year",
      what: "Most Indian companies report on an April to March year. FY26 runs from April 2025 to March 2026. A few end their year in another month, such as ABB India in December and Siemens in September.",
    },
    {
      term: "Reporting currency",
      what: "The currency a company publishes its accounts in. Most use rupees. Infosys reports in US dollars, so its figures are shown in dollars. For HCL Technologies the feed has the yearly table in rupees and the last twelve months in dollars.",
      why: "Growth rates and margins can be compared across currencies. Amounts cannot.",
    },
  ],

  estimates: [
    {
      term: "Consensus EPS estimate",
      what: "The average earnings-per-share forecast across the analysts covering a company, for a given fiscal year.",
      why: "It is what the market expects. Prices react to results relative to this expectation, not to the results alone.",
    },
    {
      term: "Forward and trailing figures",
      id: "forward-vs-trailing-figures",
      what: "Trailing figures use the last 12 months of actual results; forward figures use estimates for the coming year.",
    },
    {
      term: "Earnings surprise",
      what: "How far reported EPS beat or missed the consensus estimate.",
      why: "Surprises move prices, and positive surprises have tended to be followed by further drift in the same direction, an effect known as post-earnings drift.",
    },
  ],

  ownership: [
    {
      term: "Promoter",
      what: "In India, the founders or controlling group of a listed company, disclosed separately in its filings.",
      why: "Promoters know the business best. A rising stake signals confidence; a falling stake can signal selling, dilution or financial stress.",
    },
    {
      term: "Public shareholding",
      what: "Shares held by everyone else: foreign and domestic institutions, mutual funds, insurers and retail investors.",
      why: "SEBI rules require listed companies to keep at least 25% of their shares in public hands.",
    },
    {
      term: "Promoter pledge",
      what: "Promoter shares given to lenders as collateral for loans.",
      why: "If the share price falls, lenders can sell pledged shares, which can deepen the fall. A widely watched warning sign.",
      watch: "Not in the free data used here, so it is neither shown nor scored.",
    },
    {
      term: "Shareholding pattern",
      what: "The quarterly ownership breakdown every listed company files with the exchange.",
    },
  ],

  patterns: [
    {
      term: "Swing high and swing low",
      what: "A local peak or trough: a candle whose high (or low) is the most extreme within a set number of candles on either side, 5 here.",
      why: "Swing points are the building blocks of trendlines.",
    },
    {
      term: "Least-squares trendline",
      what: "The straight line that best fits a set of points, found by minimising the squared vertical distance from each point to the line.",
      why: "An objective trendline: anyone running the same data gets the same line.",
    },
    {
      term: "Triangle",
      what: "Price squeezed between two converging lines. Ascending: flat top, rising bottom. Descending: falling top, flat bottom. Symmetrical: both lines converge.",
      why: "Shows buyers and sellers reaching a balance before a decisive move.",
      read: "Ascending triangles usually resolve upward, descending ones downward, and symmetrical ones either way.",
    },
    {
      term: "Wedge",
      what: "Both lines slope the same way and converge.",
      read: "A rising wedge often resolves lower and a falling wedge higher, because the trend is losing force.",
    },
    {
      term: "Channel",
      what: "Two roughly parallel lines sloping up or down.",
      read: "Price tends to move between the two lines until one of them breaks. A close below the lower line ends a rising channel. A close above the upper line ends a falling one.",
    },
    {
      term: "Double top and double bottom",
      what: "Two peaks (or two troughs) at about the same level, separated by a dip (or a bounce).",
      why: "A classic reversal pattern: failing twice at the same level suggests the trend is exhausted.",
      read: "The neckline is the low between two tops, or the high between two bottoms. A close beyond it confirms the shape. A dip or bounce of under 3% is too small to count here.",
    },
    {
      term: "Breakout and measured move",
      what: "A breakout is a decisive close beyond a pattern's boundary. The measured move projects the pattern's height from the level that broke to estimate a target.",
      watch: "False breakouts are common. Shapes describe what is more likely, not what will happen, and targets are rough guides.",
    },
  ],

  scenario: [
    {
      term: "Scenario analysis",
      what: "Describing a range of outcomes, here high, middle and low, instead of one forecast.",
      why: "Markets are uncertain. A range is more honest than a single target and shows whether the possible gain or loss is larger.",
    },
    {
      term: "Model ensemble",
      what: "Asking several independent AI models the same question and combining their answers. Two are asked here. If only one replies, its answer is used alone.",
      why: "Averaging cancels part of each model's errors, and disagreement between the models is itself useful: it signals uncertainty.",
    },
    {
      term: "Drift and volatility band",
      what: "Drift is the average daily direction implied by recent momentum. The band is one standard deviation of the price movement expected over the period.",
      why: "A plain statistical method, used when no AI model answers. The band grows with the square root of time, hence √(30 ÷ 252).",
    },
    {
      term: "Projection horizon",
      what: "The period the projection covers. It is always the next 30 trading sessions, about six weeks, and can be drawn on the 1M, 3M, 6M and 1Y charts.",
      watch: "The AI models answer for 45 sessions. Scaling that down to 30 assumes a steady path, and real prices do not move in straight lines.",
    },
  ],

  sentiment: [
    {
      term: "Keyword sentiment",
      id: "lexicon-based-sentiment",
      what: "Scoring text by counting words from fixed positive and negative word lists.",
      why: "Free, fast, and the same headlines always give the same answer.",
      watch: "It misses negation, context and how material the news is, which is why the AI reading is used first when it is available.",
    },
    {
      term: "Materiality",
      what: "How much a piece of news could change a company's value. Results, guidance, orders and regulatory action matter far more than routine coverage.",
      why: "The AI models are asked to give more weight to headlines that matter more.",
    },
  ],

  intraday: [
    {
      term: "Floor-trader pivot points",
      what: "Support and resistance levels for a session, worked out from the previous session's high, low and close. P is the pivot. Resistance 1 to 3 sit above it and support 1 to 3 below.",
      why: "So many traders watch them that they become partly self-fulfilling.",
      read: "Trading above P favours buyers; below P favours sellers.",
    },
    {
      term: "Central pivot range (CPR)",
      what: "The band around the pivot. One edge is the middle of the basis session's range and the other is the same distance on the far side of the pivot. The Intraday page calls it the middle band.",
      why: "Its width hints at the type of day ahead.",
      read: "A narrow band often comes before a day that trends one way, and a wide band before a sideways one.",
    },
    {
      term: "Opening range",
      what: "The high and low of the first 15 minutes of trading.",
      why: "The opening range breakout is a classic intraday strategy: a move beyond the range often sets the direction for the day.",
    },
    {
      term: "Index futures and options",
      what: "Derivative contracts on an index. A future tracks the index; an option gives the right to buy (call) or sell (put) at a fixed strike price.",
      read: "An at-the-money option moves roughly half as much as the index, which is called a delta of about 0.5.",
    },
    {
      term: "Lot size",
      what: "The minimum contract quantity set by the exchange, 65 units for the Nifty in the plan here.",
      why: "Converts index points into rupees: profit or loss equals points times lot size.",
      watch: "Exchanges change lot sizes from time to time, and the ones here were last checked on 23 December 2026. Check the current size before trading.",
    },
    {
      term: "Stop loss and risk to reward",
      what: "A stop is the price that proves a trade wrong. Risk to reward compares the distance to the target with the distance to the stop.",
      why: "It sets in advance the loss you are ready to take. A ratio below 1 to 1 means risking more than the expected gain.",
      watch: "In a fast market you can get out at a worse price than the stop, so the real loss can be larger.",
    },
  ],

  options: [
    {
      term: "Open interest (OI)",
      what: "The number of option contracts outstanding at a strike, opened and not yet closed or expired.",
      why: "Shows where large positions sit. Unlike volume, it counts positions held, not trades made.",
    },
    {
      term: "Option writers",
      what: "Sellers of options, usually large institutions, who collect a premium and lose if the price moves through their strike.",
      why: "Writers defend their strikes, so heavy call OI tends to act as resistance and heavy put OI as support.",
    },
    {
      term: "Put-call ratio (PCR)",
      what: "Total put open interest divided by total call open interest.",
      read: "Above about 1.3 puts dominate (writers expect support below); below about 0.75 calls dominate (resistance above). Some traders read an extreme value as a sign that the crowd is on the wrong side.",
    },
    {
      term: "Max pain",
      what: "The strike at which option buyers as a group would lose the most, and writers pay out the least, at expiry.",
      why: "A popular theory holds that price tends to drift toward max pain as expiry approaches.",
      watch: "Debated and unreliable on its own. Treat it as a reference level, not a prediction.",
    },
    {
      term: "Expiry",
      what: "The date option contracts settle. The Intraday page uses the nearest expiry listed for the index you choose.",
      why: "Open interest and max pain matter most in the days just before expiry.",
    },
  ],

  rotation: [
    {
      term: "Relative strength",
      id: "relative-strength-rs",
      what: "A sector's return minus the benchmark's return over the same period. Not the same thing as RSI.",
      why: "Shows whether a sector is leading or lagging the market regardless of which way the market itself is moving.",
    },
    {
      term: "Sector rotation",
      what: "Money moving between sectors as the economy and the market change, for example into defensive sectors when growth slows.",
    },
    {
      term: "Relative Rotation Graph (RRG)",
      what: "A chart, developed by Julius de Kempenaer, that plots relative strength against the momentum of that relative strength.",
      read: "Sectors tend to move clockwise through the quadrants: Improving, then Leading, then Weakening, then Lagging.",
    },
    {
      term: "Benchmark",
      what: "The index everything is measured against, here the Nifty 50.",
    },
  ],

  market: [
    {
      term: "Market breadth",
      what: "How many stocks rose versus how many fell (advances against declines).",
      why: "A rally led by a few heavyweights on weak breadth is fragile; broad participation is healthier.",
    },
    {
      term: "India VIX",
      what: "The market's expected volatility over the next 30 days, derived from Nifty option prices and quoted as an annualised percentage.",
      read: "Below about 15 is calm and above 20 is fearful. Divide by √252 for the implied one-day move: a VIX of 15 implies about 0.94% a day.",
    },
    {
      term: "FII and DII flows",
      what: "Net buying or selling by foreign institutional investors (FII) and by domestic institutions (DII) such as mutual funds and insurers, published each trading day by the NSE. The app calls them foreign funds and domestic funds.",
      why: "Large, persistent flows move the market, and domestic buying often absorbs foreign selling.",
    },
    {
      term: "Global cues",
      what: "Moves in US, European and Asian markets, US futures, crude oil, the rupee and US bond yields while India is closed.",
      why: "Indian markets often open in the direction these cues point.",
    },
    {
      term: "Market map",
      id: "heatmap",
      what: "A map of stocks coloured by their move, with deeper colour for bigger moves. The size of each tile is the company's live market value.",
      why: "Shows at a glance whether a move is broad or driven by a handful of stocks.",
    },
  ],

  portfolio: [
    {
      term: "Portfolio weight",
      what: "Each position's value as a share of the whole portfolio.",
    },
    {
      term: "Concentration risk",
      what: "Too much of the portfolio sitting in one stock or one sector.",
      why: "A single bad outcome can then dominate the results of the whole portfolio.",
    },
    {
      term: "Herfindahl-Hirschman Index (HHI)",
      what: "The sum of squared portfolio weights, a measure borrowed from competition economics.",
      why: "Turns concentration into a single number: the higher it is, the more concentrated the portfolio.",
    },
    {
      term: "Effective number of positions",
      what: "1 ÷ HHI: the number of equal-sized positions the portfolio behaves like.",
      read: "Ten holdings dominated by one large position might behave like only three or four.",
    },
    {
      term: "Diversification",
      what: "Holding assets that do not all move together.",
      why: "It reduces company-specific risk. Market risk, captured by beta, remains.",
    },
    {
      term: "Portfolio beta",
      what: "The weighted average beta of the holdings.",
      read: "1.2 means the portfolio tends to move 1.2% for each 1% move in the Nifty 50.",
    },
    {
      term: "Covariance and variance",
      what: "Covariance measures how two return series move together; variance measures how much one series moves on its own. Beta is their ratio: covariance with the market divided by the market's variance.",
      why: "This ratio is the slope of the best-fit line through daily stock returns plotted against daily Nifty returns.",
    },
    {
      term: "Unrealised profit and today's profit",
      id: "unrealised-and-day-p-l",
      what: "Unrealised profit is current value minus cost. Today's profit is today's price change times the quantity held.",
      watch: "Excludes brokerage, taxes and corporate actions such as splits or bonuses.",
    },
  ],

  scans: [
    {
      term: "Composite technical score",
      what: "A single number that adds up several technical signals using fixed weights.",
      why: "Lets a whole index be ranked quickly on trend and momentum.",
    },
    {
      term: "Event study",
      what: "Measuring how a stock moved around a specific event, here its quarterly results.",
      why: "Shows how the market has reacted to this company's results and how large the move tends to be.",
      watch: "Uses the raw price change, not adjusted for the market's own move on the same day.",
    },
    {
      term: "Hit rate",
      what: "The share of past results reactions that were positive.",
    },
    {
      term: "Average move, ignoring direction",
      id: "average-absolute-move",
      what: "The typical size of the results-day move, ignoring direction.",
      why: "Useful for sizing positions, and for options strategies, around results.",
    },
  ],

  watchlist: [
    {
      term: "Price alert",
      what: "A level you set. It is checked against each new quote while the Watchlist page is open.",
    },
    {
      term: "Big mover",
      what: "A stock that has moved 3% or more in a day.",
    },
    {
      term: "Near a 52 week extreme",
      what: "Trading within 3% of the 52 week high or low.",
      why: "Breakouts to new highs and breakdowns to new lows are often where trends begin or accelerate.",
    },
  ],
} satisfies Record<string, Concept[]>;

/** Illustrative numbers, run through the real rules. */
export const EXAMPLES = {
  indicators: [
    {
      title: "volatility over a year",
      rows: [
        ["Daily spread", "Standard deviation of daily returns", "1.5%"],
        ["Over a year", "1.5% × √252 = 1.5% × 15.87", "23.8%"],
      ],
    },
  ],

  score: [
    {
      title: "the Valuation part",
      rows: [
        ["P/E 30, sector median 25", "30 ÷ 25 = 1.20, which is under 1.4", "40"],
        ["PEG with 20% earnings growth", "30 ÷ 20 = 1.50. It is not under 1.5, so the next step applies: under 2.5", "50"],
        ["P/B 4, sector median 5", "4 ÷ 5 = 0.80, which is under 0.95", "64"],
        ["Target ₹1,150, price ₹1,000", "15% above the price: 50 + 15 × 1.8", "77"],
        ["Valuation", "(40 + 50 + 64 + 77) ÷ 4 = 57.75", "58"],
      ],
    },
    {
      title: "the Momentum part",
      rows: [
        ["Trend", "Price 1,100, 50 day average 1,050, 200 day average 1,000: 30 + 25 + 30 + 7", "92"],
        ["3 month return of 10%", "50 + 10 × 2.2", "72"],
        ["RSI 58", "Between 45 and 65", "75"],
        ["Momentum", "(92 + 72 + 75) ÷ 3 = 79.7", "80"],
      ],
    },
    {
      title: "the overall score",
      rows: [
        ["Valuation 58", "58 × 0.15", "8.70"],
        ["Growth 60", "60 × 0.15", "9.00"],
        ["Quality 70", "70 × 0.15", "10.50"],
        ["Momentum 80", "80 × 0.20", "16.00"],
        ["Financial strength 68", "68 × 0.10", "6.80"],
        ["Sentiment 55", "55 × 0.10", "5.50"],
        ["Risk 40", "Shown as Safety, 100 − 40 = 60, then 60 × 0.15", "9.00"],
        ["Overall", "The weights add up to 1.00, and the lines above to 65.50", "66"],
        ["Stance", "Constructive needs 68", "Balanced"],
        ["Without Sentiment", "(65.50 − 5.50) ÷ 0.90 = 66.7", "67"],
      ],
    },
  ],

  screener: [
    {
      title: "the Momentum factor",
      rows: [
        ["10% above the 200 day average", "50 + 10 × 1.6", "66"],
        ["5% below the 52 week high", "90 − 5 × 1.2", "84"],
        ["Momentum", "(66 + 84) ÷ 2", "75"],
      ],
    },
  ],

  peers: [
    {
      title: "gap to the sector, and rank",
      rows: [
        ["P/E 30, sector median 25", "(30 ÷ 25 − 1) × 100", "20% above"],
        ["Return on equity 18%", "3 of the 11 other companies are higher, so 1 + 3", "4th of 12"],
      ],
    },
  ],

  financials: [
    {
      title: "return on capital, cash and growth",
      rows: [
        ["Capital employed", "Total assets ₹1,500 cr − current liabilities ₹500 cr", "₹1,000 cr"],
        ["ROCE", "Operating profit ₹200 cr ÷ ₹1,000 cr. Exactly 20% is not over 20%, so it scores 76", "20%"],
        ["Free cash flow", "Operating cash flow ₹180 cr − capital spending ₹60 cr", "₹120 cr"],
        ["Cash conversion", "₹120 cr ÷ net profit of ₹120 cr, over 80%, so it scores 84", "100%"],
        ["Revenue growth a year", "₹100 cr to ₹133.1 cr in 3 years: (133.1 ÷ 100)^(1 ÷ 3) − 1, over 7%, so it scores 58", "10%"],
      ],
    },
  ],

  estimates: [
    {
      title: "scoring estimate changes",
      rows: [
        ["Net change", "15 analysts raised their estimate and 19 cut it: 15 − 19", "−4, falling"],
        ["Input to Sentiment", "50 + (15 − 19) ÷ 34 × 42 = 45.1", "45"],
      ],
    },
  ],

  ownership: [
    {
      title: "the promoter trend",
      rows: [
        ["50.11% to 50.00%", "Down 0.11 points over five quarters, inside 0.3", "Stable"],
        ["62.0% to 58.5%", "Down 3.5 points over five quarters", "Falling"],
      ],
    },
  ],

  patterns: [
    {
      title: "a descending triangle",
      rows: [
        ["Starting point", "Flat support at ₹1,300, height ₹211, price ₹1,310"],
        ["Trigger", "A daily close below the support line", "₹1,300"],
        ["Target", "1,300 − 211", "₹1,089"],
        ["Distance", "(1,089 ÷ 1,310 − 1) × 100", "−16.9%"],
      ],
    },
  ],

  scenario: [
    {
      title: "from 45 sessions to 30",
      rows: [["AI middle case", "+6.0% over 45 sessions: 6.0 × 30 ÷ 45", "+4.0%"]],
    },
    {
      title: "no AI model answers",
      rows: [
        ["Starting point", "3 months +12%, 1 month +3%, 6 months +18%, volatility 24%"],
        ["Daily drift", "0.5 × 12 ÷ 63 + 0.3 × 3 ÷ 21 + 0.2 × 18 ÷ 126", "0.167%"],
        ["Middle", "0.167 × 30", "+5.0%"],
        ["Band", "24 × √(30 ÷ 252) = 24 × 0.345", "8.3%"],
        ["High", "5.0 + 8.3", "+13.3%"],
        ["Low", "5.0 − 8.3", "−3.3%"],
      ],
    },
  ],

  sentiment: [
    {
      title: "the keyword score",
      rows: [
        ["18 headlines", "5 positive, 1 negative, 12 neutral: (5 − 1) ÷ 6", "+0.67"],
        ["One positive headline", "(1 − 0) ÷ 3. The floor of 3 stops it reaching +1", "+0.33"],
      ],
    },
  ],

  intraday: [
    {
      title: "the levels",
      rows: [
        ["Basis session", "High 24,000, low 23,700, close 23,900"],
        ["Pivot", "(24,000 + 23,700 + 23,900) ÷ 3", "23,866.67"],
        ["Middle band, bottom", "(24,000 + 23,700) ÷ 2", "23,850.00"],
        ["Middle band, top", "2 × 23,866.67 − 23,850", "23,883.33"],
        ["Resistance 1", "2 × 23,866.67 − 23,700", "24,033.33"],
        ["Support 1", "2 × 23,866.67 − 24,000", "23,733.33"],
        ["Resistance 2", "23,866.67 + 300", "24,166.67"],
        ["Support 2", "23,866.67 − 300", "23,566.67"],
        ["Width of the band", "33.33 ÷ 23,866.67, under 0.15%", "0.14%, narrow"],
      ],
    },
    {
      title: "the plan from those levels",
      rows: [
        ["Reading", "Price 23,950, above the band and the 20 bar average. Opening range 23,860 to 23,940", "Up"],
        ["Entry", "The higher of 23,950 and 23,940", "23,950"],
        ["Stop", "The highest of 23,850, 23,860 and 23,733.33", "23,860"],
        ["Target 1", "The entry is below resistance 1, so resistance 1", "24,033.33"],
        ["Target 2", "The next level up, resistance 2", "24,166.67"],
        ["Reward to risk", "83.33 points to gain ÷ 90 points to lose. Below 1, so a weak trade", "0.93"],
        ["Gain on one lot at target 1", "83.33 × 65, rounded", "₹5,416"],
        ["Loss on one lot at the stop", "90 × 65", "₹5,850"],
      ],
    },
  ],

  options: [
    {
      title: "the put-call ratio",
      rows: [["Put to call", "Put open interest 30.6 lakh ÷ call open interest 17.6 lakh. Over 1.3, so more puts", "1.74"]],
    },
    {
      title: "max pain",
      rows: [
        ["Strike 23,500", "Open interest: calls 100, puts 400"],
        ["Strike 23,600", "Open interest: calls 200, puts 200"],
        ["Strike 23,700", "Open interest: calls 400, puts 100"],
        ["Pain at 23,500", "Puts 200 × 100 + 100 × 200", "40,000"],
        ["Pain at 23,600", "Calls 100 × 100 + puts 100 × 100", "20,000"],
        ["Pain at 23,700", "Calls 100 × 200 + 200 × 100", "40,000"],
        ["Max pain", "The strike with the lowest total", "23,600"],
      ],
    },
  ],

  rotation: [
    {
      title: "placing a sector",
      rows: [
        ["Against the Nifty, 3 months", "Sector +8%, Nifty +2%", "+6"],
        ["Against the Nifty, 1 month", "Sector +1%, Nifty +2%", "−1"],
        ["Average month of the three", "6 ÷ 3", "+2"],
        ["Momentum", "−1 − 2", "−3"],
        ["Group", "Ahead over 3 months, but the last month was worse than the average", "Weakening"],
      ],
    },
  ],

  market: [
    {
      title: "breadth, India VIX and an unusual move",
      rows: [
        ["Share of stocks rising", "37 rose and 12 fell: 37 ÷ 49", "75.5%"],
        ["India VIX of 15", "15 ÷ √252, the move expected in one day", "0.94%"],
        ["Brent crude up 2.7%", "Past its 2.5% mark. High would need 2.5 × 1.8 = 4.5%", "Medium"],
      ],
    },
  ],

  portfolio: [
    {
      title: "concentration and beta",
      rows: [
        ["Four holdings of 25%", "HHI = 4 × 0.25² = 0.25, and 1 ÷ 0.25", "Acts like 4.0"],
        ["70%, 10%, 10% and 10%", "HHI = 0.49 + 3 × 0.01 = 0.52, and 1 ÷ 0.52", "Acts like 1.9"],
        ["Half at beta 1.2, half at 0.6", "0.5 × 1.2 + 0.5 × 0.6", "Beta 0.90"],
      ],
    },
  ],

  scans: [
    {
      title: "the trend score",
      rows: [
        ["Averages", "Price above both, and the 50 day above the 200 day: 0.20 + 0.15 + 0.15", "+0.50"],
        ["3 month return of 12.5%", "12.5 ÷ 25 × 0.25", "+0.125"],
        ["RSI 55", "Neither below 32 nor above 72", "0"],
        ["MACD histogram", "Above zero", "+0.10"],
        ["Trend score", "0.725 × 100, rounded", "73"],
      ],
    },
    {
      title: "moves after results",
      rows: [
        ["One result", "Last close before ₹1,000, first close after ₹1,050", "+5.0%"],
        ["Last eight", "+5, −2, +3, +1, −4, +6, +2, −1"],
        ["Times risen", "5 of 8 = 63%", "5 of 8"],
        ["Usual move", "(5 + 2 + 3 + 1 + 4 + 6 + 2 + 1) ÷ 8, ignoring direction", "3.0%"],
        ["Best and worst", "The highest and lowest of the eight", "+6%, −4%"],
        ["Average", "10 ÷ 8", "+1.25%"],
        ["Median", "With an even count, the upper of the two middle values", "+2.0%"],
      ],
    },
  ],

  watchlist: [
    {
      title: "a signal and an alert",
      rows: [
        ["52 week high ₹1,000, price ₹975", "97% of 1,000 is 970, and 975 is above it", "Near its high"],
        ["Alert above ₹1,250, price ₹1,293", "1,293 is above 1,250", "Reached"],
      ],
    },
  ],
} satisfies Record<string, Example[]>;

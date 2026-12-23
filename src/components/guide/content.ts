/** Words for the Guide: the short version for a new reader. */

type Line = [name: string, text: string];

export const PAGES: Array<{ href: string; name: string; text: string }> = [
  {
    href: "/",
    name: "Today",
    text: "The whole market on one page: the Nifty 50, what happened in words, your watchlist, the biggest moves, a map of the market, sectors, strongest trends, next results, news and world markets.",
  },
  {
    href: "/markets",
    name: "Markets",
    text: "Every NSE index, with the day's movers, sectors, and bulk and block deals. The Nifty 50, the Next 50 and the sector indices open to show their companies.",
  },
  {
    href: "/rotation",
    name: "Rotation",
    text: "Which of twelve sectors are ahead of the Nifty 50 or behind it over 1, 3 and 6 months, and whether that is getting better or worse.",
  },
  {
    href: "/screener",
    name: "Screener",
    text: "About 200 stocks to filter and rank on value, quality, growth and momentum. Start from a ready made screen or set your own limits.",
  },
  {
    href: "/compare",
    name: "Compare",
    text: "Up to four stocks side by side: one year of prices from the same start, the seven parts of the score, and the key figures.",
  },
  {
    href: "/earnings",
    name: "Earnings",
    text: "When Nifty 50 companies report. Open a company for a summary of its last results and how the price moved after each one.",
  },
  {
    href: "/ipos",
    name: "IPOs",
    text: "Large companies expected to list, with their valuation, issue size, warnings from their filings and current news. Below them, the big names that have started trading.",
  },
  { href: "/news", name: "News", text: "Indian market headlines by topic, with a search box." },
  {
    href: "/intraday",
    name: "Intraday",
    text: "For index trades within a day: a five minute chart with levels, a plan made by rules, profit and loss for one lot, and the option chain.",
  },
  {
    href: "/commodities",
    name: "Commodities",
    text: "Gold, silver, crude, metals and Indian funds, turned into rupees in the units used in India. Open a row for its chart and headlines.",
  },
  {
    href: "/portfolio",
    name: "Portfolio",
    text: "Your holdings with profit so far and today, how spread out they are, and how they tend to move with the market.",
  },
  {
    href: "/watchlist",
    name: "Watchlist",
    text: "The stocks you follow, which of them stand out today, and price alerts.",
  },
  { href: "/methodology", name: "Methodology", text: "Every formula, scoring rule and concept, with worked examples." },
];

export const MOVING: Line[] = [
  [
    "Search",
    "Press Cmd K, Ctrl K or the / key on any page. Type a company, a symbol, an index or a page. Stocks you opened lately are listed first.",
  ],
  ["Open a stock", "Press its name in any list, table or map."],
  [
    "On a phone",
    "The bar at the bottom has Today, Markets, Screener, Watchlist and Search. The menu button at the top right lists every page.",
  ],
  ["Is the market open?", "The top right corner says so, with the time in India, the opening time or the last trading day."],
  [
    "The sky",
    "It is dawn before the market opens, day while it trades and dusk after it closes. Its lower edge is a real price line: the Nifty 50 for the day on most pages, or the stock itself on a stock page.",
  ],
  [
    "Colours",
    "Green means up and red means down, always with a small triangle or a sign. Scores and sizes are in blue, which says nothing about direction.",
  ],
  [
    "Prices that blink",
    "A price is tinted for a moment when it changes. Pages refresh their own prices, so there is no need to reload.",
  ],
];

export const STOCK_PAGE: Line[] = [
  ["Top of the page", "The price, the change and the price line. Follow adds the stock to your watchlist."],
  [
    "Score",
    "One number out of 100 made of seven parts. Press a part to see the facts for and against. Below are the reasons for and the things to watch.",
  ],
  [
    "Chart",
    "Pick a range and candles or a line. From 1M to 1Y you can also draw the next 30 sessions as a high, a middle and a low. Under it are the averages, the shape of the chart, signals and what the AI models said.",
  ],
  ["Analysts", "What brokers recommend, their average target, and whether they are raising or cutting earnings estimates."],
  ["Key numbers", "Market value, P/E, P/B, earnings per share, dividend, beta and who holds the shares."],
  [
    "Financials",
    "Several years of revenue, profit, margins, return on capital and cash, with the last twelve months beside them. Infosys reports in US dollars, so its accounts are shown in dollars.",
  ],
  ["Peers", "The largest companies in the same sector, with the sector median."],
  ["Promoters", "How much the founders or controlling group own, quarter by quarter."],
  ["Results", "A summary of the last results, and how the price moved after each one."],
  ["News", "Recent headlines about the company."],
];

export const PARTS: Array<[name: string, weight: number, from: string, read: string]> = [
  [
    "Valuation",
    15,
    "P/E and P/B against the sector median, P/E against growth, and the average analyst target",
    "A P/E of 40 is not high if the whole sector trades at 40.",
  ],
  [
    "Growth",
    15,
    "Yearly growth in revenue and profit over several years, and how steady it was",
    "Steady growth counts for more than one good year.",
  ],
  [
    "Quality",
    15,
    "Return on capital, profit turned into cash, return on equity and margins",
    "Profit that never turns into cash is a warning.",
  ],
  [
    "Momentum",
    20,
    "Price against its 50 and 200 day averages, the 3 month return and RSI",
    "The market's own vote, and the part that counts most.",
  ],
  ["Financial strength", 10, "Debt against equity, and cash against debt", "How well the company could get through a bad year."],
  [
    "Sentiment",
    10,
    "Analyst ratings, changes to their estimates, and the tone of recent news",
    "Estimates that keep rising are a good sign.",
  ],
  [
    "Safety",
    15,
    "Price swings, distance below the 52 week high, beta and debt",
    "This is risk turned round, so a longer bar means less risk.",
  ],
];

export const WORDS: Array<[group: string, words: Line[]]> = [
  [
    "Valuation and company figures",
    [
      ["P/E", "Price ÷ earnings per share over the last twelve months. How many years of current profit you pay for the business."],
      ["P/B", "Price ÷ book value per share. Below about 1 can mean good value or trouble."],
      ["EPS", "Earnings per share: net profit divided by the number of shares."],
      ["ROE", "Return on equity: profit made on each rupee of shareholders' money. Above 15% is generally strong."],
      [
        "ROCE",
        "Return on capital employed: operating profit ÷ (total assets − current liabilities). It counts money from lenders as well as owners. Above 15% is strong.",
      ],
      ["PEG", "P/E ÷ profit growth in %, here that of the latest quarter. Below 1 suggests growth is cheap for the price paid."],
      [
        "Free cash flow",
        "Operating cash flow − spending on plants, machines and technology. Divided by net profit, it shows how much profit turned into cash.",
      ],
      ["Debt to equity", "Total debt ÷ shareholders' equity. Above about 2 is a lot of debt, except for banks and lenders."],
      ["Market value", "The value of all shares together. One crore is 10 million, and one lakh crore is one trillion."],
      ["Dividend yield", "Yearly dividends ÷ price, in %."],
      [
        "Promoter and institutional holding",
        "What the founders own, and what funds and insurers own. A sharp fall in the promoter stake is a warning sign.",
      ],
    ],
  ],
  [
    "Charts",
    [
      ["50 and 200 day average", "The average close over the last 50 or 200 trading days. A price above both is an uptrend."],
      [
        "Golden and death cross",
        "The moment the 50 day average moves above the 200 day average (golden) or below it (death). The app tells you which is higher now.",
      ],
      ["RSI", "Momentum from 0 to 100. Above 70 the stock has been bought heavily, below 30 sold heavily. 45 to 65 is healthy."],
      ["MACD", "The gap between a fast and a slow average, compared with its own recent average. It shows whether momentum is improving."],
      ["Support and resistance", "Prices where buying or selling has shown up before. Here, the lowest and highest close of 60 sessions."],
      ["52 week high and low", "The highest and lowest price in a year."],
      ["Volume", "Shares traded. A move on high volume carries more weight."],
      ["Volatility", "How much the price swings, stated for a year. The stock page calls it swings in a year."],
    ],
  ],
  [
    "Intraday and options",
    [
      ["Pivot", "(high + low + close) ÷ 3 of the last finished session. Resistance 1 to 3 sit above it and support 1 to 3 below."],
      ["Middle band", "A narrow band round the pivot, also called the central pivot range or CPR. A thin band often comes before a day that trends."],
      ["Opening range", "The high and low of the first 15 minutes. A break beyond it often sets the early direction."],
      ["Average of 20 bars", "A fast average of five minute closes. A price holding above it supports buyers."],
      ["Lot size", "The smallest amount you can trade in futures and options. Exchanges change it from time to time."],
      ["At the money option", "The option whose strike is nearest the current price. It moves about half as much as the index."],
      ["Open interest", "Option contracts still open at a strike. A strike with a lot of it is a level option sellers tend to defend."],
      ["Put-call ratio", "Open puts ÷ open calls. Above about 1.3 is often read as support below, under about 0.75 as resistance above."],
      ["Max pain", "The strike where option buyers as a group would lose the most at expiry. Some traders expect the price to drift towards it."],
      ["Strikes with the most calls or puts", "The most calls often act as resistance, and the most puts as support."],
      ["Reward to risk", "Points to the target ÷ points to the stop. Below 1 means risking more than you expect to gain."],
    ],
  ],
  [
    "The market as a whole",
    [
      ["Foreign funds (FII)", "Foreign institutional investors. The NSE publishes what they bought and sold after each trading day."],
      ["Domestic funds (DII)", "Indian mutual funds and insurers. They often buy when foreign funds sell."],
      ["Stocks that rose and fell", "Also called breadth. A rise carried by only a few stocks is fragile."],
      ["India VIX", "How much movement option prices expect in the Nifty 50. Above 20 is high."],
      ["Sector rotation", "Money moving between sectors. A sector tends to go from improving to leading, then weakening, then lagging."],
      ["Against the Nifty", "A sector's or stock's return minus the Nifty's over the same time. Above zero means it did better."],
      [
        "Bulk and block deals",
        "Large trades the NSE publishes by name. A bulk deal is over 0.5% of a company's shares in a day. A block deal is agreed in a separate window.",
      ],
    ],
  ],
  [
    "The score, AI and the next 30 sessions",
    [
      ["Score", "0 to 100, from seven parts. Constructive, Balanced or Cautious is only a name for the number."],
      ["Part", "One thing being scored, such as growth. Press it on a stock page to see the facts behind it."],
      ["News sentiment", "An AI reading of recent headlines that gives more weight to results, orders and rulings than to routine news."],
      ["High, middle and low", "The range for the next 30 sessions. It shows what could happen, and the price can end above or below it. It is not a forecast or a target."],
      ["Estimate revisions", "How many analysts raised or cut their earnings estimate in the last 30 days. Equal numbers count as neutral."],
      ["Shape of the chart", "Triangles, wedges, channels, double tops and bottoms found by rule, with the price that would confirm or end each one."],
      ["Move after results", "The change from the last close before results to the first close after, for up to eight past results."],
      ["Earnings surprise", "How far reported earnings per share were above or below what analysts expected."],
    ],
  ],
  [
    "IPOs",
    [
      ["DRHP", "Draft red herring prospectus: the filing before an IPO, with the accounts and the risks."],
      ["Offer for sale and fresh issue", "In an offer for sale, existing owners sell and the company gets nothing. A fresh issue brings new money into the company."],
      ["Grey market premium", "An unofficial price before listing. Few trades sit behind it and it is often wrong."],
      ["Listing gain", "The change from the issue price on the first day."],
      ["Price band and issue size", "The range of prices on offer, and the total amount raised."],
    ],
  ],
];

export const sources = (iposReviewed: string): Array<[what: string, source: string, every: string, note: string]> => [
  ["Indices", "NSE, then Yahoo Finance", "30 seconds", "Yahoo has about 30 of the indices, without their P/E and P/B."],
  ["Is the market open?", "NSE, then worked out from trading hours", "60 seconds", "Shown at the top right."],
  ["Gainers and losers", "NSE, then Yahoo Finance", "60 seconds", "From the Nifty 50."],
  ["Strongest trends", "Yahoo Finance daily prices", "30 minutes", "The Nifty 50 ranked by price trend alone."],
  ["World markets", "Yahoo Finance", "2 minutes", "Live to 15 minutes late, depending on the market."],
  ["Foreign and domestic funds", "NSE", "2 minutes", "Published after each trading day. First figures can be revised."],
  ["Stock prices and charts", "Yahoo Finance", "30 to 60 seconds", "Can be up to 15 minutes late."],
  ["Key numbers", "Yahoo Finance", "6 hours", "Worked out from the statements when Yahoo limits its summary."],
  ["Financials", "Yahoo Finance", "24 hours", "The last four to five fiscal years."],
  ["Analyst estimates", "Yahoo Finance", "6 hours", "This year and next, with revisions over 30 days."],
  ["Score", "Worked out here", "10 minutes", "From company figures, prices, estimates and news."],
  ["AI reading of news", "AI models through OpenRouter", "10 minutes", "A count of positive and negative words is used when no model answers."],
  ["Next 30 sessions and chart shapes", "Worked out here, with the AI reading", "10 minutes", "A range, not a forecast."],
  ["Screener and sector medians", "Yahoo Finance, scored here", "30 minutes", "Company figures inside it can be up to 6 hours old."],
  ["Sector rotation", "Yahoo Finance daily prices", "15 minutes", "Six months for twelve sector indices."],
  ["News", "Google News and ET Markets", "5 minutes", "Repeated stories and price listing pages are removed. Stories older than 45 days are left out when there are enough newer ones."],
  ["Result dates", "NSE, then Yahoo Finance", "6 hours", "The NSE has the announced dates. Yahoo's are estimates."],
  ["Summary of results", "AI model, from headlines", "30 minutes", "Uses a free model."],
  ["Moves after results", "NSE dates, Yahoo Finance prices", "12 hours", "Up to eight past results."],
  ["Bulk and block deals", "NSE", "5 minutes", "With the client's name, side and value."],
  ["Shareholding", "NSE filings", "12 hours", "Quarterly. Pledged shares are not in this feed."],
  ["Compare", "Yahoo Finance", "When you open it", "One year of prices, each starting at 100."],
  ["Intraday levels", "Yahoo Finance five minute prices", "60 seconds", "Can be up to 15 minutes late."],
  ["Option chain", "NSE", "90 seconds", "Nifty, Bank Nifty, Nifty Financial and Midcap Select only."],
  ["Portfolio", "Your holdings and Yahoo Finance prices", "45 seconds", "Holdings stay in your browser."],
  ["Beta", "Worked out here from a year of prices", "6 hours", "Against the Nifty 50."],
  ["Commodities", "Yahoo Finance futures and Indian funds", "60 seconds", "Turned into rupees with the current dollar rate."],
  ["IPOs", "Researched by hand, plus Google News", "News, 10 minutes", `The research was last reviewed on ${iposReviewed}.`],
];

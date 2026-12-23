import type { Metadata } from "next";
import Link from "next/link";
import { Concepts, Examples, Ladder, Note, Part, Rows, ScorePart, Sub } from "@/components/methodology/blocks";
import { Contents, type ContentsGroup } from "@/components/methodology/Contents";
import { Glossary } from "@/components/methodology/Glossary";
import { PageHeader } from "@/components/shell/PageHeader";
import { Bars } from "@/components/ui/bars";
import { CONCEPTS, EXAMPLES, conceptId } from "./content";

export const metadata: Metadata = {
  title: "Methodology",
  description: "The financial concepts, formulas and scoring rules behind every number, with worked examples.",
};

const CONTENTS: ContentsGroup[] = [
  {
    label: "Foundations",
    items: [
      ["framework", "How it fits together"],
      ["pipeline", "Where data comes from"],
      ["indicators", "Technical indicators"],
    ],
  },
  {
    label: "Scoring",
    items: [
      ["score", "The score"],
      ["screener", "Screener score"],
      ["peers", "Peers"],
    ],
  },
  {
    label: "Company accounts",
    items: [
      ["financials", "Financial statements"],
      ["estimates", "Analyst estimates"],
      ["ownership", "Shareholding"],
    ],
  },
  {
    label: "Charts and AI",
    items: [
      ["patterns", "Chart shapes"],
      ["scenario", "The next 30 sessions"],
      ["sentiment", "News sentiment"],
    ],
  },
  {
    label: "Trading",
    items: [
      ["intraday", "Intraday levels"],
      ["options", "Options"],
    ],
  },
  {
    label: "Markets and you",
    items: [
      ["rotation", "Sector rotation"],
      ["market", "The market today"],
      ["portfolio", "Portfolio risk"],
      ["scans", "Trends and results"],
      ["watchlist", "Watchlist"],
    ],
  },
  {
    label: "Reference",
    items: [
      ["limits", "Limitations"],
      ["glossary", "Glossary A to Z"],
    ],
  },
];

const TERMS = Object.values(CONCEPTS)
  .flat()
  .map((c) => ({ term: c.term, short: c.what.split(/(?<=\.)\s/)[0], id: conceptId(c) }))
  .sort((a, b) => a.term.localeCompare(b.term, "en", { sensitivity: "base" }));

const WEIGHTS: Array<[string, number]> = [
  ["Momentum", 20],
  ["Valuation", 15],
  ["Growth", 15],
  ["Quality", 15],
  ["Risk", 15],
  ["Financial strength", 10],
  ["Sentiment", 10],
];

const SHAPES: Array<[name: string, seen: string, trigger: string, target: string]> = [
  [
    "Double top",
    "The last two swing highs are within 2% of each other and more than 8 bars apart, the price fell 3% or more between them, and it is below the first now",
    "Close below the neckline, the lowest price between the two tops",
    "Neckline − (top − neckline)",
  ],
  [
    "Double bottom",
    "The same with swing lows: a rise of 3% or more between them, and the price is above the first now",
    "Close above the neckline, the highest price between the two bottoms",
    "Neckline + (neckline − bottom)",
  ],
  [
    "Symmetrical triangle",
    "The lines converge, the upper one falling and the lower one rising",
    "Close beyond the line in the direction of the two slopes added together",
    "Upper line + height, or lower line − height",
  ],
  ["Ascending triangle", "The upper line is flat and the lower one rises", "Close above the upper line", "Upper line + height"],
  ["Descending triangle", "The upper line falls and the lower one is flat", "Close below the lower line", "Lower line − height"],
  ["Rising wedge", "The lines converge and both rise", "Close below the lower line", "Lower line − height"],
  ["Falling wedge", "The lines converge and both fall", "Close above the upper line", "Upper line + height"],
  ["Rising channel", "Both lines rise and do not converge", "Close below the lower line, which ends the channel", "None"],
  ["Falling channel", "Both lines fall and do not converge", "Close above the upper line, which ends the channel", "None"],
  ["Sideways range", "Anything else", "Close beyond the nearer edge", "None"],
];

const page = (href: string, label: string) => (
  <Link className="link" href={href}>
    {label}
  </Link>
);

export default function MethodologyPage() {
  return (
    <>
      <PageHeader
        title="Methodology"
        subtitle={`How every number is worked out: ${TERMS.length} concepts in plain words, the formulas, the scoring rules and worked examples.`}
      />
      <div className="ground wrap">
        <div className="row first">
          <Contents groups={CONTENTS} />
          <div className="c9">
            <Part
              id="framework"
              title="How it fits together"
              lede="The app turns free public market data into evidence about Indian stocks, using rules you can read here. It does not tell you what to buy. It shows what the numbers say, how each one was produced, and how far you can trust it."
            >
              <Note>
                Looking for one word? Go to the{" "}
                <a className="link" href="#glossary">
                  glossary
                </a>
                . Worked examples use made up numbers, run through the real rules.
              </Note>
              <Sub>Principles</Sub>
              <Rows
                rows={[
                  [
                    "Open",
                    "Every score is a rule written on this page. On a stock page, press any part of the score to see the facts that moved it.",
                  ],
                  [
                    "Relative where it matters",
                    "Valuation is judged against the stock's own sector, because a fair price for a bank is very different from a fair price for a consumer brand.",
                  ],
                  [
                    "Evidence, not prediction",
                    "Scores sum up evidence. The projection is a range of possible outcomes. Nothing here is an instruction to buy or sell.",
                  ],
                  [
                    "Honest about gaps",
                    "Missing data is left out of a score and never guessed. Pages say so plainly when a source cannot be reached.",
                  ],
                  [
                    "Free, public data",
                    "The NSE, Yahoo Finance, Google News and ET Markets, plus AI models through OpenRouter. No paid market data.",
                  ],
                ]}
              />
              <Sub>From raw data to a page</Sub>
              <Rows
                lift
                rows={[
                  [
                    "1. Raw data",
                    "Prices and volumes, financial statements, analyst estimates, exchange filings, option chains, institutional flows and news headlines",
                  ],
                  [
                    "2. Building blocks",
                    "Technical indicators, financial ratios, chart shapes, sentiment, strength against the Nifty and options positions",
                  ],
                  ["3. Scores", "The seven part stock score, the four screener factors, peer ranks and sector medians"],
                  ["4. Pages", "Today, Markets, Rotation, Screener, the stock pages, Intraday, Portfolio and Watchlist"],
                ]}
              />
              <Sub>Five families of concepts</Sub>
              <Rows
                rows={[
                  [
                    "Valuation",
                    "What you pay: P/E, P/B, PEG, dividend yield, analyst targets and comparison with the sector.",
                  ],
                  [
                    "Quality and growth",
                    "What you get: return on capital, return on equity, margins, cash conversion, free cash flow, yearly growth and estimate revisions.",
                  ],
                  [
                    "Price behaviour",
                    "How the market is voting: moving averages, RSI, MACD, past returns, chart shapes and strength against the Nifty.",
                  ],
                  ["Risk", "What can go wrong: volatility, beta, drawdown, debt, concentration and promoters selling."],
                  [
                    "Market structure",
                    "Who holds what: breadth, India VIX, foreign and domestic flows, open interest, the put-call ratio and pivots.",
                  ],
                ]}
              />
            </Part>

            <Part
              id="pipeline"
              title="Where data comes from"
              where="every page"
              lede="Your browser never asks a market data source directly. Every number is fetched by the app's own server, put into one format, stored for a short time, and only then sent to the page."
            >
              <Sub>Concepts</Sub>
              <Concepts items={CONCEPTS.pipeline} />
              <Sub>How it works</Sub>
              <Rows
                lift
                rows={[
                  [
                    "The route",
                    "Your browser asks the app's server. The server looks in its store first, then asks the NSE, Yahoo Finance, the news feeds or OpenRouter for AI.",
                  ],
                  [
                    "The store",
                    "A value is reused until its time is up. After that the old value is still shown at once while a new one loads behind it.",
                  ],
                  ["Second source, prices", "Indices, movers and market hours use the NSE first. If it refuses, prices come from Yahoo Finance and the hours from the clock."],
                  [
                    "The latest day",
                    "Overnight, Yahoo Finance often sends the last trading day of a daily chart empty. That day is then filled in from its five minute prices. An index day that is missing further back comes from the NSE.",
                  ],
                  [
                    "Second source, company figures",
                    "Yahoo Finance limits how often its company summary can be read. When it refuses, the same figures are worked out from the published statements, the number of shares and the price. Analyst views and holdings are missing until the summary is back.",
                  ],
                  ["Result dates", "The NSE lists the board meetings that companies have announced. Until a date is there, Yahoo's estimate is shown and marked as one."],
                  ["Second source, AI", "Two paid models, then one free model, then the version made by rules alone."],
                ]}
              />
              <Sub>How long each value is reused</Sub>
              <Rows
                rows={[
                  ["20 seconds", "The quote on a stock page"],
                  ["30 seconds", "Lists of quotes, and indices"],
                  ["60 seconds", "Charts, movers, market status, the option chain and commodities"],
                  ["2 minutes", "World markets, institutional flows and unusual moves"],
                  ["5 minutes", "News, and bulk and block deals"],
                  ["10 minutes", "The score, the AI reading, the projection and IPO news"],
                  ["15 minutes", "Sector rotation"],
                  ["30 minutes", "The screener and strongest trends"],
                  ["3 hours", "The last results in words, or 30 minutes in the two weeks after them"],
                  ["6 hours", "Company figures, estimates, beta and result dates"],
                  ["12 hours", "Shareholding and moves after results"],
                  ["24 hours", "Financial statements"],
                ]}
              />
              <p className="hint mt-4">An answer with parts missing is asked for again sooner, after 5 to 60 minutes.</p>
            </Part>

            <Part
              id="indicators"
              title="Technical indicators"
              where="stock pages, scores and strongest trends"
              lede="Worked out from about one year of daily prices. They feed the Momentum and Risk parts of the score, the strongest trends list and the AI models."
            >
              <Sub>Concepts</Sub>
              <Concepts items={CONCEPTS.indicators} />
              <Sub>Formulas</Sub>
              <Rows
                lift
                rows={[
                  ["SMA of n days", "Average of the last n closes, with n = 20, 50 and 200"],
                  ["EMA of n days", "close × k + previous EMA × (1 − k)\nk = 2 ÷ (n + 1)"],
                  [
                    "RSI, 14 days",
                    "100 − 100 ÷ (1 + average gain ÷ average loss)\nThe first average covers 14 days. After that, average = (previous average × 13 + today) ÷ 14. With no losses at all, RSI is 100.",
                  ],
                  ["MACD histogram", "(EMA 12 − EMA 26) − the 9 day EMA of that line. It needs 35 closes."],
                  [
                    "Return",
                    "(close today ÷ close d sessions ago − 1) × 100\n1 month = 21 sessions, 3 months = 63, 6 months = 126",
                  ],
                  ["Volatility", "Standard deviation of daily returns × √252 × 100"],
                  ["Volume ratio", "Average volume of the last 5 days ÷ average volume of the last 20"],
                  ["Support", "Lowest close of the last 60 sessions"],
                  ["Resistance", "Highest close of the last 60 sessions"],
                  ["From the 52 week high", "(close ÷ highest close of the year − 1) × 100"],
                ]}
              />
              <Sub>Signals listed beside the chart</Sub>
              <Rows
                rows={[
                  ["50 and 200 day averages", "Says which of the two is higher now."],
                  ["Bought or sold heavily", "RSI above 70, or below 30."],
                  ["Momentum", "Improving when the MACD histogram is above zero, fading when it is below."],
                  ["Near its high", "Within 3% of the 52 week high."],
                  ["Volume above normal", "Volume ratio above 1.4."],
                  ["News", "Positive or negative when the news reading passes 0.25 either way, on a scale from −1 to 1."],
                ]}
              />
              <Examples items={EXAMPLES.indicators} />
              <Note>
                The 52 week high and low here use closing prices, so they can differ slightly from a high or low reached
                during the day and quoted elsewhere.
              </Note>
            </Part>

            <Part
              id="score"
              title="The score"
              where="every company's stock page"
              lede="Seven parts, each scored from 0 to 100. A part's score is the plain average of whichever of its inputs exist. A part with no usable input is left out of the total instead of being guessed."
            >
              <Sub>The idea</Sub>
              <Concepts items={CONCEPTS.score} />
              <Sub>How much each part counts</Sub>
              <Bars
                label="Weight of each part in the score"
                items={WEIGHTS.map(([name, value]) => ({ key: name, name, value, text: `${value}%` }))}
              />
              <Sub>How the total is built</Sub>
              <Rows
                lift
                rows={[
                  ["Overall", "Σ (part score × weight) ÷ Σ weights of the parts that have data"],
                  [
                    "Risk",
                    "Counts as 100 − risk, so more risk lowers the total. The stock page shows it already turned round, as Safety, so that a longer bar is better in every part.",
                  ],
                  ["Stance", "Constructive at 68 or more, Balanced from 45 to 67, Cautious below 45"],
                  ["Confidence", "High with 6 or 7 parts, medium with 4 or 5, low with fewer. Always low for a stock with under 200 daily prices."],
                  [
                    "Reasons for",
                    "Parts scoring 58 or more, ranked by weight × distance from 50. The first reason of each is shown, up to 4.",
                  ],
                  ["Things to watch", "The warnings of the Risk part, then those of parts below 45, up to 4"],
                ]}
              />
              <Note>
                As a rough guide, read 66 or more in one part as strong, 45 to 65 as middling and below 45 as weak. The
                text beside the score is written by an AI model from price indicators, a few company figures and recent
                headlines. It is put together by rule when no model answers, or when the model names a figure that does not
                match the ones it was given. It never changes the score.
              </Note>

              <Sub>The seven parts</Sub>
              <p className="mb-9 max-w-[68ch] text-second">
                In the rules below, read each line from left to right. The first condition that matches sets the score.
              </p>
              <ScorePart
                name="Valuation"
                weight="15% of the score"
                note="What you pay. P/E and P/B are judged against the median of the stock's own sector, taken from the screener's list. Fixed bands are used only when there is no sector figure."
                concepts={CONCEPTS.valuation}
              >
                <Ladder
                  label="P/E ÷ sector median"
                  steps={[["under 0.7", 86], ["under 0.9", 70], ["under 1.1", 55], ["under 1.4", 40]]}
                  otherwise={26}
                />
                <Ladder
                  label="P/E, no sector figure"
                  steps={[["under 15", 82], ["under 22", 68], ["under 32", 52], ["under 45", 38]]}
                  otherwise={24}
                />
                <Ladder label="PEG" steps={[["under 1", 86], ["under 1.5", 68], ["under 2.5", 50]]} otherwise={32} />
                <Ladder
                  label="P/B ÷ sector median"
                  steps={[["under 0.7", 80], ["under 0.95", 64], ["under 1.3", 50]]}
                  otherwise={34}
                />
                <Ladder label="P/B, no sector figure" steps={[["under 2", 78], ["under 4", 60], ["under 8", 45]]} otherwise={30} />
                <div className="mt-4">
                  <Rows
                    lift
                    rows={[["Average analyst target", "50 + (target ÷ price − 1) × 100 × 1.8, kept between 0 and 100"]]}
                  />
                </div>
              </ScorePart>

              <ScorePart
                name="Growth"
                weight="15% of the score"
                note="How fast the business is getting bigger. The yearly rate over several years is used when there are 3 or more years of statements. Otherwise the latest year on year figure is used."
                concepts={CONCEPTS.growth}
              >
                <Ladder
                  label="Revenue growth a year"
                  steps={[["over 18%", 88], ["over 12%", 74], ["over 7%", 58], ["over 2%", 44]]}
                  otherwise={26}
                />
                <Ladder
                  label="Revenue, year on year only"
                  steps={[["over 18%", 88], ["over 10%", 72], ["over 4%", 56], ["over 0%", 44]]}
                  otherwise={22}
                />
                <Ladder
                  label="Profit growth a year"
                  steps={[["over 20%", 88], ["over 12%", 74], ["over 5%", 58], ["over 0%", 44]]}
                  otherwise={24}
                />
                <Ladder
                  label="Profit, year on year only"
                  steps={[["over 20%", 88], ["over 10%", 72], ["over 0%", 54]]}
                  otherwise={24}
                />
                <Ladder
                  label="Share of years revenue rose"
                  steps={[["every year", 82], ["66% or more", 62], ["50% or more", 46]]}
                  otherwise={30}
                />
              </ScorePart>

              <ScorePart
                name="Quality"
                weight="15% of the score"
                note="How good the business is. Return on capital and cash come first, because they are the hardest to dress up."
                concepts={CONCEPTS.quality}
              >
                <Ladder
                  label="Return on capital employed"
                  steps={[["over 20%", 90], ["over 15%", 76], ["over 12%", 58], ["over 8%", 42]]}
                  otherwise={22}
                />
                <Ladder
                  label="Free cash flow ÷ net profit"
                  steps={[["over 80%", 84], ["over 50%", 66], ["over 0%", 48]]}
                  otherwise={28}
                />
                <Ladder
                  label="Return on equity"
                  steps={[["over 20%", 90], ["over 14%", 74], ["over 8%", 55], ["over 0%", 38]]}
                  otherwise={18}
                />
                <Ladder
                  label="Net margin"
                  steps={[["over 18%", 86], ["over 10%", 70], ["over 4%", 52], ["over 0%", 38]]}
                  otherwise={15}
                />
                <Ladder
                  label="Operating margin"
                  steps={[["over 20%", 84], ["over 12%", 66], ["over 5%", 50]]}
                  otherwise={32}
                />
              </ScorePart>

              <ScorePart
                name="Momentum"
                weight="20% of the score"
                note="How the market is voting. This part counts the most. It is built from the averages, returns and RSI explained under technical indicators."
              >
                <Rows
                  lift
                  rows={[
                    [
                      "Trend",
                      "Price above the 50 day average: 30, otherwise 8\nPrice above the 200 day average: 25, otherwise 8\n50 day average above the 200 day: 30, otherwise 8\nAdd the three and 7 more, which gives 31 to 92. It needs both averages.",
                    ],
                    ["3 month return", "50 + return in % × 2.2, kept between 0 and 100"],
                  ]}
                />
                <div className="mt-4">
                  <Ladder
                    label="RSI, 14 days"
                    steps={[["45 to 65", 75], ["65 to 72", 60], ["above 72", 40], ["35 to 45", 55]]}
                    otherwise={35}
                  />
                </div>
                <Note>A price within 6% of the 52 week high is listed as a reason but adds no points.</Note>
              </ScorePart>

              <ScorePart
                name="Financial strength"
                weight="10% of the score"
                note="Whether the balance sheet could survive a bad year."
                concepts={CONCEPTS.strength}
              >
                <Ladder
                  label="Debt ÷ equity"
                  steps={[["under 0.4", 88], ["under 0.9", 68], ["under 1.8", 46]]}
                  otherwise={24}
                />
                <Ladder label="Cash ÷ total debt" steps={[["over 1", 85], ["over 0.5", 65], ["over 0.2", 48]]} otherwise={32} />
              </ScorePart>

              <ScorePart
                name="Sentiment"
                weight="10% of the score"
                note="What informed people think: analyst ratings, changes to their estimates, and the tone of recent news."
                concepts={CONCEPTS.sentimentPillar}
              >
                <Ladder
                  label="Average analyst rating"
                  steps={[["strong buy", 90], ["buy", 74], ["hold", 50], ["underperform", 30], ["sell", 15]]}
                />
                <div className="mt-4">
                  <Rows
                    lift
                    rows={[
                      [
                        "Estimate revisions",
                        "50 + (raised − cut) ÷ (raised + cut) × 42\nAnalysts who changed this year's earnings estimate in the last 30 days. Equal numbers give 50.",
                      ],
                      ["News read by AI", "50 + sentiment × 38, with sentiment from −1 to 1"],
                      ["News read by keywords", "50 + keyword score × 38, used only when no AI model answers"],
                    ]}
                  />
                </div>
              </ScorePart>

              <ScorePart
                name="Risk"
                weight="15% of the score, turned round"
                note="What can go wrong. The scores below are for risk itself, so a high number means more risk. The stock page shows 100 minus the result, as Safety."
                concepts={CONCEPTS.risk}
              >
                <Ladder
                  label="Volatility over a year"
                  steps={[["under 18%", 25], ["under 28%", 42], ["under 42%", 62]]}
                  otherwise={82}
                />
                <Ladder label="Beta" steps={[["over 1.4", 72], ["over 1.1", 55]]} otherwise={35} />
                <Ladder label="Below the 52 week high" steps={[["over 25%", 70]]} />
                <Ladder label="Debt ÷ equity" steps={[["over 1.8", 75]]} />
                <Note>
                  The last two lines count only when they apply. Institutions holding more than 45% is listed as a warning,
                  without changing the score.
                </Note>
              </ScorePart>
              <Examples items={EXAMPLES.score} />
            </Part>

            <Part
              id="screener"
              title="Screener score"
              where={page("/screener", "Screener")}
              lede="The screener scores about 200 stocks on four factors. Each factor is the average of the figures available, and the overall score is the plain average of the factors that exist. The bands are fixed, because the screener ranks the whole list against itself."
            >
              <Sub>Concepts</Sub>
              <Concepts items={CONCEPTS.screener} />
              <Sub>The four factors</Sub>
              <ScorePart name="Value" weight="A quarter of the score">
                <Ladder
                  label="P/E"
                  steps={[["up to 15", 85], ["up to 22", 68], ["up to 32", 52], ["up to 45", 38]]}
                  otherwise={24}
                />
                <Ladder label="P/B" steps={[["up to 2", 80], ["up to 4", 62], ["up to 8", 45]]} otherwise={30} />
                <Ladder label="PEG" steps={[["up to 1", 85], ["up to 1.5", 68], ["up to 2.5", 50]]} otherwise={32} />
                <Ladder
                  label="Dividend yield"
                  steps={[["3% or more", 75], ["1.5% or more", 60], ["0.5% or more", 52]]}
                  otherwise={45}
                />
              </ScorePart>
              <ScorePart name="Quality" weight="A quarter of the score">
                <Ladder
                  label="Return on equity"
                  steps={[["20% or more", 90], ["14% or more", 74], ["8% or more", 55], ["0% or more", 38]]}
                  otherwise={18}
                />
                <Ladder
                  label="Net margin"
                  steps={[["18% or more", 86], ["10% or more", 70], ["4% or more", 52], ["0% or more", 38]]}
                  otherwise={15}
                />
                <Ladder
                  label="Operating margin"
                  steps={[["20% or more", 84], ["12% or more", 66], ["5% or more", 50]]}
                  otherwise={32}
                />
                <Ladder
                  label="Debt ÷ equity"
                  steps={[["up to 0.4", 88], ["up to 0.9", 68], ["up to 1.8", 46]]}
                  otherwise={24}
                />
              </ScorePart>
              <ScorePart name="Growth" weight="A quarter of the score">
                <Ladder
                  label="Revenue, latest quarter against a year before"
                  steps={[["18% or more", 88], ["10% or more", 72], ["4% or more", 56], ["0% or more", 44]]}
                  otherwise={22}
                />
                <Ladder
                  label="Profit, latest quarter against a year before"
                  steps={[["20% or more", 88], ["10% or more", 72], ["0% or more", 54]]}
                  otherwise={24}
                />
              </ScorePart>
              <ScorePart name="Momentum" weight="A quarter of the score">
                <Rows
                  lift
                  rows={[
                    ["Against the 200 day average", "50 + % above the average × 1.6, kept between 8 and 92"],
                    ["Against the 52 week high", "90 + % from the high × 1.2, kept between 10 and 90. The % is negative below the high."],
                  ]}
                />
              </ScorePart>
              <Sub>Putting them together</Sub>
              <Rows
                lift
                rows={[
                  ["PEG", "P/E ÷ profit growth of the latest quarter in %, only when both are above zero"],
                  ["Overall", "Average of the Value, Quality, Growth and Momentum scores that are available"],
                  ["Map colour", "One blue scale for the overall score, pale at 40 and full at 79. Stocks outside your filters fade."],
                ]}
              />
              <Examples items={EXAMPLES.screener} />
              <Sub>Ready made screens</Sub>
              <Rows
                rows={[
                  ["All stocks", "No filter, sorted by overall score."],
                  [
                    "Quality compounders",
                    "Return on equity of 15% or more, debt up to 0.6 times equity and profit growth of 8% or more in the latest quarter, sorted by quality.",
                  ],
                  ["Value", "P/E up to 20 and P/B up to 3, sorted by value."],
                  ["Growth leaders", "Revenue and profit growth both 12% or more in the latest quarter, sorted by growth."],
                  ["Momentum", "Above the 200 day average and within 12% of the 52 week high, sorted by momentum."],
                  ["Low debt, high return", "Debt up to 0.5 times equity and return on equity of 15% or more, sorted by quality."],
                ]}
              />
              <Note>
                A stock that lacks a figure you filter on is left out, not assumed to pass. Missing values sort to the
                bottom.
              </Note>
            </Part>

            <Part
              id="peers"
              title="Peers"
              where="stock pages, and the Valuation part of the score"
              lede="Peers are the other stocks in the screener's list that Yahoo Finance puts in the same sector. The same medians feed the Valuation part."
            >
              <Sub>Concepts</Sub>
              <Concepts items={CONCEPTS.peers} />
              <Sub>Formulas</Sub>
              <Rows
                lift
                rows={[
                  ["Companies shown", "The 12 largest in the sector by market value, plus the stock itself if it is not one of them"],
                  [
                    "Sector median",
                    "The middle value across every stock of the sector in the list, the stock itself included. Only positive P/E ratios count.",
                  ],
                  [
                    "P/E against the sector",
                    "(stock P/E ÷ sector median P/E − 1) × 100\nA gap under 3% reads as in line with the sector.",
                  ],
                  ["Rank", "1 + the number of companies with a higher figure"],
                ]}
              />
              <Examples items={EXAMPLES.peers} />
            </Part>

            <Part
              id="financials"
              title="Financial statements"
              where="stock pages, and the Quality and Growth parts of the score"
              lede="Yearly consolidated statements for the last four to five fiscal years. The profit, cash and growth figures are worked out from them."
            >
              <Sub>Concepts</Sub>
              <Concepts items={CONCEPTS.financials} />
              <Sub>Formulas</Sub>
              <Rows
                lift
                rows={[
                  ["Capital employed", "Total assets − current liabilities"],
                  ["Return on capital (ROCE)", "Operating profit ÷ capital employed × 100"],
                  ["Operating margin", "Operating profit ÷ revenue × 100"],
                  ["Net margin", "Net profit ÷ revenue × 100"],
                  ["Free cash flow", "The reported figure, or operating cash flow + capex, where capex is negative"],
                  ["Profit turned into cash", "Free cash flow ÷ net profit × 100"],
                  ["Growth a year (CAGR)", "(last value ÷ first value)^(1 ÷ years) − 1, using years above zero only"],
                  ["Year label", "The year the period ends in, so March 2026 is FY26"],
                ]}
              />
              <Examples items={EXAMPLES.financials} />
              <Note>Because loss making years are skipped, growth a year can look better than the full record.</Note>
            </Part>

            <Part
              id="estimates"
              title="Analyst estimates"
              where="stock pages, and the Sentiment part of the score"
              lede="Expected earnings per share for this fiscal year and next, the growth that implies, how many analysts there are, and how many raised or cut their estimate in the last 30 days."
            >
              <Sub>Concepts</Sub>
              <Concepts items={CONCEPTS.estimates} />
              <Sub>Formulas</Sub>
              <Rows
                lift
                rows={[
                  ["Net change", "Raised − cut, for this year's estimate over the last 30 days"],
                  ["Trend", "Rising above zero, falling below zero, flat when equal or when nobody changed"],
                  ["Input to Sentiment", "50 + (raised − cut) ÷ (raised + cut) × 42"],
                ]}
              />
              <Examples items={EXAMPLES.estimates} />
            </Part>

            <Part
              id="ownership"
              title="Shareholding"
              where="stock pages, under Promoters"
              lede="The share held by promoters and by the public each quarter, from NSE filings. It usually covers the last five quarters and does not enter the score."
            >
              <Sub>Concepts</Sub>
              <Concepts items={CONCEPTS.ownership} />
              <Sub>Formulas</Sub>
              <Rows
                lift
                rows={[
                  ["Promoter change", "Latest promoter % − earliest promoter % shown, in percentage points"],
                  ["Trend", "Rising above +0.3 points, falling below −0.3 points, stable in between"],
                ]}
              />
              <Examples items={EXAMPLES.ownership} />
            </Part>

            <Part
              id="patterns"
              title="Chart shapes"
              where="stock pages, beside the chart"
              lede="Shapes are found by geometry, not opinion. Straight lines are fitted through the swing highs and swing lows, and the way they slope gives the shape its name."
            >
              <Sub>Concepts</Sub>
              <Concepts items={CONCEPTS.patterns} />
              <Sub>Steps</Sub>
              <Rows
                lift
                rows={[
                  ["1. Window", "The last 120 daily bars. It needs at least 60."],
                  [
                    "2. Turning points",
                    "A swing high has 5 lower bars on each side. A swing low has 5 higher bars on each side. It needs at least 2 of each.",
                  ],
                  [
                    "3. Lines",
                    "A least-squares line through the swing highs (the upper line) and one through the swing lows (the lower line)",
                  ],
                  ["4. Slope", "Slope ÷ last price × 100, in % a bar. Within ±0.04% counts as flat."],
                  ["5. Converging", "The gap between the lines today is under 70% of the gap at the start"],
                  ["6. Height", "The gap between the lines at the start of the window. It sets the size of the target."],
                  ["7. Confidence", "High with 7 or more turning points, medium with 5 or 6, low with fewer"],
                  ["8. Drawing", "The lines run on for 21 sessions past today, to show where a break would come"],
                  ["9. Already passed", "Once the price has closed beyond the level, the page says so and no longer asks you to watch for it. A close beyond the other line ends the shape."],
                  ["Distance to target", "(target ÷ price − 1) × 100"],
                ]}
              />
              <Sub>The ten shapes, checked in this order</Sub>
              <table className="t">
                <thead>
                  <tr>
                    <th scope="col">Shape</th>
                    <th scope="col" className="tl">
                      How it is recognised
                    </th>
                    <th scope="col" className="tl">
                      What confirms or ends it
                    </th>
                    <th scope="col" className="tl">
                      Target
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {SHAPES.map(([name, seen, trigger, target]) => (
                    <tr key={name} className="align-top [&>td]:border-t [&>td]:border-rule [&>td]:py-3 [&>td]:whitespace-normal">
                      <td className="c-n w-[19%]">
                        <b className="nm">{name}</b>
                      </td>
                      <td className="tl c-x w-[35%] text-second">{seen}</td>
                      <td className="tl c-x w-[27%] text-second">
                        <span className="sr-only min-[821px]:hidden">Trigger: </span>
                        {trigger}
                      </td>
                      <td className="tl c-x text-second">
                        <span className="min-[821px]:hidden">Target: </span>
                        {target}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <Examples items={EXAMPLES.patterns} />
            </Part>

            <Part
              id="scenario"
              title="The next 30 sessions"
              where="stock pages, on the 1M, 3M, 6M and 1Y charts"
              lede="A range of what could happen, not a forecast, and the price can end above or below it. Two paid AI models read the same facts and answer on their own: a year of price indicators, a few company figures, the shape of the chart and up to 18 recent headlines."
            >
              <Sub>Concepts</Sub>
              <Concepts items={CONCEPTS.scenario} />
              <Sub>Formulas</Sub>
              <Rows
                lift
                rows={[
                  [
                    "What each model returns",
                    "Sentiment and technical bias from −1 to 1, a middle, high and low return in % over 45 sessions, and a confidence from 0 to 1",
                  ],
                  [
                    "Combining them",
                    "Sentiment, bias, middle return and confidence are averaged. The high is the highest of the models and the low is the lowest.",
                  ],
                  ["Scaling to 30 sessions", "Return over 45 sessions × 30 ÷ 45"],
                  [
                    "When no AI model answers",
                    "Daily drift = 0.5 × 3 month return ÷ 63 + 0.3 × 1 month return ÷ 21 + 0.2 × 6 month return ÷ 126\nMiddle = drift × 30, kept within ±25%\nBand = yearly volatility × √(30 ÷ 252)\nHigh = middle + band, low = middle − band",
                  ],
                  ["Smallest gap", "The high is at least 0.5% above the middle, and the low at least 0.5% below it"],
                  ["Prices", "Last price × (1 + return)"],
                  ["Lines on the chart", "Straight from today to each price, across weekdays. Holidays are not taken out."],
                ]}
              />
              <Examples items={EXAMPLES.scenario} />
              <Note>
                The two paid models share a budget of 1,000,000 tokens a day, reset at midnight IST. Once it is spent, one
                free model answers instead, and if that fails too the method without AI is used. The stock page shows what
                each model said, so you can see where they disagree.
              </Note>
            </Part>

            <Part
              id="sentiment"
              title="News sentiment"
              where="the Sentiment part of the score, and the signals beside the chart"
              lede="Headlines are read by the AI models when they are available. When they are not, words are counted for the score, as set out below. The news signal beside the chart needs an AI reading."
            >
              <Sub>Concepts</Sub>
              <Concepts items={CONCEPTS.sentiment} />
              <Sub>Counting words</Sub>
              <Rows
                lift
                rows={[
                  [
                    "Each headline",
                    "Count the words from a positive list and a negative list. More positive words make it positive, more negative words make it negative, and a tie is neutral.",
                  ],
                  ["Score", "(positive − negative) ÷ the larger of (positive + negative) and 3, which gives −1 to 1"],
                ]}
              />
              <Examples items={EXAMPLES.sentiment} />
              <Note>
                The floor of 3 stops a single headline from pushing the score to the extreme. Words on the positive list
                include surge, beat, upgrade, order and buyback. The negative list includes plunge, miss, downgrade, probe
                and default.
              </Note>
            </Part>

            <Part
              id="intraday"
              title="Intraday levels and plan"
              where={page("/intraday", "Intraday")}
              lede="Classic pivot levels worked out from one finished session, called the basis session. While the market is open that is the previous session. When it is closed it is the last one, which gives the levels for the next day."
            >
              <Sub>Concepts</Sub>
              <Concepts items={CONCEPTS.intraday} />
              <Sub>Levels</Sub>
              <Rows
                lift
                rows={[
                  ["H, L and C", "High, low and close of the basis session, from its official daily bar"],
                  ["Pivot, P", "(H + L + C) ÷ 3"],
                  ["Middle band (CPR)", "One edge = (H + L) ÷ 2\nOther edge = 2 × P − the first edge\nThe lower of the two is the bottom"],
                  ["Resistance 1, 2 and 3", "2 × P − L\nP + (H − L)\nH + 2 × (P − L)"],
                  ["Support 1, 2 and 3", "2 × P − H\nP − (H − L)\nL − 2 × (H − P)"],
                  ["Opening range", "High and low of the first 15 minutes, which is three five minute bars"],
                  ["20 bar average", "EMA of the last 20 five minute closes of the day"],
                  ["Narrow band", "Width ÷ P below 0.15%, which some traders read as a sign of a day that moves one way"],
                ]}
              />
              <Sub>Which way it leans</Sub>
              <Rows
                rows={[
                  ["Up", "The price is above the pivot, above the top of the middle band and above the 20 bar average."],
                  ["Down", "The price is below the pivot, below the bottom of the middle band and below the 20 bar average."],
                  ["Neither way", "Anything else, such as a price inside the band."],
                ]}
              />
              <Note>
                The 20 bar average needs 20 five minute bars, so it is missing for about the first 100 minutes. Until then
                the rules go by the band alone, and the page says so.
              </Note>
              <Sub>The plan</Sub>
              <Rows
                lift
                rows={[
                  [
                    "Buy",
                    "Entry = the higher of the price and the opening range high\nStop = the highest of the band's bottom, the opening range low and support 1\nTarget 1 = the nearest resistance above the entry\nTarget 2 = the next one up",
                  ],
                  ["Sell", "The mirror image, with the opening range low, the band's top and the support levels"],
                  ["No side yet", "Buy signal: a bar closes above the top of the band, with resistance 1 as the target\nSell signal: a bar closes below the bottom of the band, with support 1 as the target\nThe 20 bar average has to agree"],
                  ["Risk and reward", "Risk = distance from entry to stop, in points\nReward = distance from entry to target 1\nReward to risk = reward ÷ risk"],
                  [
                    "Profit or loss",
                    "Points × lot size. The sizes used are Nifty 65, Bank Nifty 30, Nifty Financial 60, Midcap Select 120 and Sensex 20, which becomes 25 for contracts that expire from January 2027.",
                  ],
                ]}
              />
              <Examples items={EXAMPLES.intraday} />
            </Part>

            <Part
              id="options"
              title="Options and open interest"
              where={page("/intraday", "Intraday")}
              lede="Built from the NSE option chain for the nearest expiry of the Nifty, Bank Nifty, Nifty Financial and Midcap Select. Sensex options trade on the BSE and are not covered."
            >
              <Sub>Concepts</Sub>
              <Concepts items={CONCEPTS.options} />
              <Sub>Formulas</Sub>
              <Rows
                lift
                rows={[
                  ["Put-call ratio", "Total put open interest ÷ total call open interest"],
                  [
                    "How it reads",
                    "1.3 or more: more puts, support below\n0.75 or less: more calls, resistance above\nIn between: balanced",
                  ],
                  ["Resistance", "The strike with the most call open interest, which call writers defend"],
                  ["Support", "The strike with the most put open interest, which put writers defend"],
                  [
                    "Max pain",
                    "For every strike P, add up over all strikes K:\ncall open interest at K × (P − K) where K is below P\nput open interest at K × (K − P) where K is above P\nMax pain is the strike with the lowest total.",
                  ],
                  ["Table", "The 14 strikes closest to the index level"],
                ]}
              />
              <Examples items={EXAMPLES.options} />
            </Part>

            <Part
              id="rotation"
              title="Sector rotation"
              where={page("/rotation", "Rotation")}
              lede="Twelve NSE sector indices measured against the Nifty 50 on six months of daily closes, then placed in one of four groups."
            >
              <Sub>Concepts</Sub>
              <Concepts items={CONCEPTS.rotation} />
              <Sub>Formulas</Sub>
              <Rows
                lift
                rows={[
                  ["Returns", "1 month = the last 21 sessions, 3 months = 63, 6 months = the whole series"],
                  ["Against the Nifty", "Sector return − Nifty 50 return over the same period"],
                  ["Strength", "The 3 month figure against the Nifty, on the horizontal axis"],
                  ["Momentum", "The 1 month figure − a third of the 3 month figure, on the vertical axis. Above zero means the last month beat the average month of the three."],
                  [
                    "Group",
                    "Leading: strength 0 or more, momentum 0 or more\nWeakening: strength 0 or more, momentum below 0\nLagging: strength below 0, momentum below 0\nImproving: strength below 0, momentum 0 or more",
                  ],
                  ["Order", "0.5 × 3 months + 0.3 × 1 month + 0.2 × 6 months, all against the Nifty"],
                ]}
              />
              <Examples items={EXAMPLES.rotation} />
              <Note>
                The twelve sectors: bank, IT, auto, pharma, FMCG, metal, realty, energy, financial services, PSU bank, media
                and infrastructure. A sector needs 64 closes to be placed in a group.
              </Note>
            </Part>

            <Part
              id="market"
              title="The market today"
              where={
                <>
                  {page("/", "Today")} and {page("/markets", "Markets")}
                </>
              }
              lede="The readings that set the scene for every single stock: how broad the move is, how nervous options traders are, and what institutions and world markets are doing."
            >
              <Sub>Concepts</Sub>
              <Concepts items={CONCEPTS.market} />
              <Sub>Formulas</Sub>
              <Rows
                lift
                rows={[
                  ["Stocks that rose", "The NSE's own count of the Nifty 50 stocks that are up, down and unchanged on the day"],
                  ["Best and worst sector", "The sector indices with the highest and lowest change on the day"],
                  [
                    "Map colour",
                    "Depth = (change ÷ 2%)^0.7, up to 1. Colour is full at ±2%, and small moves stay visible.",
                  ],
                  ["Map size", "Each tile's area follows the company's market value"],
                ]}
              />
              <Sub>The sentence on world markets</Sub>
              <Rows
                rows={[
                  ["US shares", "The average move of the S&P 500, Nasdaq and Dow. Above +0.3% is firm, below −0.3% is weak, and the rest is flat. While New York is trading, the sentence says higher or lower and leaves out the futures."],
                  ["US futures", "The average of the S&P and Nasdaq futures. Beyond ±0.2% they point higher or lower."],
                  ["Asia", "The average of the Nikkei and Hang Seng. Beyond ±0.3% it is higher or lower, otherwise mixed."],
                ]}
              />
              <Sub>Unusual moves</Sub>
              <p className="mb-4 max-w-[68ch] text-second">
                A move is flagged as medium when it reaches the figure here, up or down, and as high at 1.8 times that figure.
              </p>
              <Rows
                rows={[
                  [
                    "Share indices",
                    "S&P 500 1.2%, Nasdaq 1.5%, Dow 1.2%, FTSE 1.2%, DAX 1.4%, Nikkei 1.5%, Hang Seng 1.5%",
                  ],
                  ["US futures", "S&P 500 1.0%, Nasdaq 1.2%"],
                  ["Currency and rates", "US dollar in rupees 0.4%, US 10 year yield 2.0%"],
                  ["Commodities and crypto", "Brent crude 2.5%, gold 1.5%, Bitcoin 4.0%"],
                  ["India VIX", "A level of 20 or more is high. Below that, a move of 8% or more is medium."],
                  ["Foreign funds", "Net ₹3,000 cr or more, bought or sold, is medium. ₹6,000 cr or more is high."],
                  [
                    "Foreign against domestic",
                    "Foreign funds sold more than ₹1,000 cr net while domestic funds bought more than ₹1,000 cr net.",
                  ],
                ]}
              />
              <Note>
                The dollar is quoted in rupees. When that figure rises, a dollar costs more, so the rupee has weakened.
              </Note>
              <Examples items={EXAMPLES.market} />
            </Part>

            <Part
              id="portfolio"
              title="Portfolio risk"
              where={page("/portfolio", "Portfolio")}
              lede="Everything is worked out in your browser from your holdings and the latest quotes, except beta, which the server works out from past prices."
            >
              <Sub>Concepts</Sub>
              <Concepts items={CONCEPTS.portfolio} />
              <Sub>Formulas</Sub>
              <Rows
                lift
                rows={[
                  ["Value", "Quantity × last price. If a quote is missing, your cost is used."],
                  ["Total profit", "Value − amount invested, over the holdings that have a price"],
                  ["Today's profit", "Quantity × today's price change"],
                  ["Weight", "Value of the holding ÷ value of the portfolio"],
                  ["Five largest", "Sum of the five largest weights"],
                  ["HHI", "Σ weight²"],
                  ["Acts like this many", "1 ÷ HHI, the number of equal holdings the portfolio behaves like"],
                  ["Sector mix", "Value of the holdings added up by sector"],
                  [
                    "Beta of a stock",
                    "Covariance of stock and Nifty ÷ variance of the Nifty\nDaily returns over 1 year, on dates both have. It needs 60 or more.",
                  ],
                  [
                    "Beta of the portfolio",
                    "Σ weight × beta, re-weighted over the holdings that have a beta. Shown only when they make up 60% or more of the value.",
                  ],
                  ["Concentrated", "The largest holding is over 25%, or the five largest over 70%, or one sector over 40%"],
                ]}
              />
              <Examples items={EXAMPLES.portfolio} />
              <Note>
                Beta is worked out here because the published figure for Indian stocks proved unreliable. Your holdings are
                kept only in your browser.
              </Note>
            </Part>

            <Part
              id="scans"
              title="Strongest trends, and results"
              where={
                <>
                  {page("/", "Today")}, {page("/earnings", "Earnings")} and stock pages
                </>
              }
              lede="A ranking of the Nifty 50 by price trend alone, how each stock has moved after its own results, and how the last results are put into words."
            >
              <Sub>Concepts</Sub>
              <Concepts items={CONCEPTS.scans} />
              <Sub>Trend score</Sub>
              <Rows
                lift
                rows={[
                  [
                    "Averages",
                    "Price against the 50 day average: ±0.20\nPrice against the 200 day average: ±0.15\n50 day average against the 200 day: ±0.15",
                  ],
                  ["3 month return", "Return ÷ 25%, kept between −1 and 1, × 0.25"],
                  ["RSI", "+0.15 below 32, −0.15 above 72"],
                  ["MACD", "+0.10 if the histogram is above zero, otherwise −0.10"],
                  ["Trend score", "The sum, kept between −1 and 1 and shown × 100. The top 6 are listed."],
                ]}
              />
              <Sub>Moves after results</Sub>
              <Rows
                lift
                rows={[
                  ["Dates", "Past board meetings for results, from the NSE. Up to 8 are kept."],
                  ["Move", "(first close after the day of results ÷ last close before it − 1) × 100"],
                  ["Summary", "Times risen, usual move ignoring direction, best and worst. It needs 3 or more results."],
                  ["Earnings against estimates", "The gap reported by Yahoo Finance between actual and expected earnings per share, in %"],
                ]}
              />
              <Sub>The last results in words</Sub>
              <Rows
                lift
                rows={[
                  ["Profit and revenue", "The latest quarter in the group's statements ÷ the same quarter a year before − 1"],
                  [
                    "When the feed skips that quarter",
                    "Same months a year before = last full year + this year so far − last twelve months\nThe quarters before it are then taken off.",
                  ],
                  ["Left out", "Revenue of banks, insurers and other financial companies, which the feed counts in two ways"],
                  [
                    "Headlines",
                    "Google News from the day before the results to 14 days after. Previews are left out, and a broker's view does not count as what management said.",
                  ],
                  [
                    "AI notes",
                    "A free AI model sums up those headlines. A sentence is dropped when a number, name or job title in it does not come from them.",
                  ],
                ]}
              />
              <Examples items={EXAMPLES.scans} />
              <Note>
                Measuring from the close before to the first close after catches the move whether results come out during
                market hours or after the close.
              </Note>
            </Part>

            <Part
              id="watchlist"
              title="Watchlist signals and alerts"
              where={page("/watchlist", "Watchlist")}
              lede="Checked in your browser against each new quote, while the page is open."
            >
              <Sub>Concepts</Sub>
              <Concepts items={CONCEPTS.watchlist} />
              <Sub>Rules</Sub>
              <Rows
                lift
                rows={[
                  ["Big mover", "Up or down 3% or more on the day"],
                  ["Near its high", "Price at 97% of the 52 week high or above"],
                  ["Near its low", "Price at 103% of the 52 week low or below"],
                  ["Alert above", "Reached when the price is at or above your level"],
                  ["Alert below", "Reached when the price is at or below your level"],
                ]}
              />
              <Examples items={EXAMPLES.watchlist} />
            </Part>

            <Part
              id="limits"
              title="Limitations"
              lede="Knowing where the numbers are weak matters as much as knowing how they are built."
            >
              <div className="mt-8">
                <Rows
                  rows={[
                    ["Delays", "Prices can lag the exchange by up to 15 minutes. Good for research, not for fast trading."],
                    [
                      "Data quality",
                      "Free company figures for Indian stocks can be incomplete or old. A missing figure is skipped. When a whole part has none, confidence in the score is lower.",
                    ],
                    ["Coverage", "The screener and the sector medians cover about 200 large and mid sized companies, not the full market."],
                    ["Sectors", "Sectors are broad, so conglomerates and unusual businesses can end up with poor peers."],
                    [
                      "Scoring bands",
                      "The bands are sensible rules of thumb. They were not fitted to or tested on past returns.",
                    ],
                    [
                      "Shapes and projections",
                      "Chart shapes describe what is more likely, and AI models can be wrong or change their answer. Treat both as background.",
                    ],
                    ["Moves after results", "These are plain price changes. They are not adjusted for how the market moved that day."],
                    [
                      "Ownership",
                      "Pledged promoter shares, and the split between foreign and domestic holders, are not in the free data, so they are not scored.",
                    ],
                  ]}
                />
              </div>
            </Part>

            <Part
              id="glossary"
              title="Glossary A to Z"
              lede={`All ${TERMS.length} concepts on this page. Choose one to go to its full explanation.`}
            >
              <Glossary terms={TERMS} />
              <Note>
                Nothing here is investment advice. Data comes from free public sources and can be delayed by up to 15 minutes.
                For a shorter introduction, read the {page("/guide", "Guide")}.
              </Note>
            </Part>
          </div>
        </div>
      </div>
    </>
  );
}

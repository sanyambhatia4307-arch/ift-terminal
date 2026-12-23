import type { Metadata } from "next";
import Link from "next/link";
import { MOVING, PAGES, PARTS, STOCK_PAGE, WORDS, sources } from "@/components/guide/content";
import { Note, Part, Rows, Sub } from "@/components/methodology/blocks";
import { Contents, type ContentsGroup } from "@/components/methodology/Contents";
import { PageHeader } from "@/components/shell/PageHeader";
import { Icon } from "@/components/ui/icon";
import { IPO_DATA_AS_OF } from "@/lib/data/ipos";
import { fmtDate } from "@/lib/format";

export const metadata: Metadata = {
  title: "Guide",
  description: "What each page is for, how to move around, how to read a stock page, and where the data comes from.",
};

const CONTENTS: ContentsGroup[] = [
  {
    items: [
      ["start", "Start here"],
      ["pages", "What each page is for"],
      ["moving", "Moving around"],
      ["stock", "Reading a stock page"],
      ["score", "The score in short"],
      ["words", "Words used"],
      ["data", "Where the data comes from"],
      ["ai", "How AI is used"],
      ["before", "Before you act on it"],
    ],
  },
];

const go = (href: string, label: string) => (
  <Link className="link font-medium text-ink" href={href}>
    {label}
  </Link>
);

const ASK: Array<[string, React.ReactNode]> = [
  ["What is the market doing?", <>Open {go("/", "Today")}. The first lines say it in words, next to three numbers.</>],
  ["Is this company any good?", <>Search for it and read the score, then press each part to see why.</>],
  ["Which stocks are worth a look?", <>Use the {go("/screener", "Screener")} and start from a ready made screen.</>],
  ["Which of these two is better?", <>Put them side by side in {go("/compare", "Compare")}.</>],
  ["How are my own stocks doing?", <>Add them to {go("/portfolio", "Portfolio")}, or follow them in the {go("/watchlist", "Watchlist")}.</>],
];

export default function GuidePage() {
  const rows = sources(fmtDate(IPO_DATA_AS_OF));
  return (
    <>
      <PageHeader title="Guide" subtitle="What each page is for, how to read a stock page, and where the numbers come from." />
      <div className="ground wrap">
        <div className="row first">
          <Contents groups={CONTENTS} />
          <div className="c9">
            <Part
              id="start"
              title="Start here"
              lede="IFT gathers free public data on Indian stocks and explains it in plain words. Begin with the question you have."
            >
              <div className="mt-8">
                <Rows rows={ASK} />
              </div>
            </Part>

            <Part id="pages" title="What each page is for">
              <dl className="mt-6">
                {PAGES.map((p) => (
                  <div
                    key={p.href}
                    className="grid grid-cols-[minmax(150px,220px)_minmax(0,1fr)] gap-x-7 border-t border-rule py-3 max-[821px]:block"
                  >
                    <dt className="max-[821px]:leading-[44px]">{go(p.href, p.name)}</dt>
                    <dd className="max-w-[68ch] text-pretty text-second">{p.text}</dd>
                  </div>
                ))}
              </dl>
            </Part>

            <Part id="moving" title="Moving around">
              <div className="mt-6">
                <Rows rows={MOVING} />
              </div>
            </Part>

            <Part
              id="stock"
              title="Reading a stock page"
              lede="Every company page has the same order, so you can read it from top to bottom or use the row of names under the price to jump."
            >
              <div className="mt-8">
                <Rows rows={STOCK_PAGE} />
              </div>
              <Note>
                An index page has the score, the chart and the news, and shows its companies in place of the accounts. Parts
                with no data are left out.
              </Note>
            </Part>

            <Part
              id="score"
              title="The score in short"
              lede="There is no one word verdict to buy or sell. A company gets a score out of 100 from seven parts, and each part shows the facts that produced it."
            >
              <table className="t mt-8">
                <thead>
                  <tr>
                    <th scope="col">Part</th>
                    <th scope="col">Weight</th>
                    <th scope="col" className="tl">
                      What feeds it
                    </th>
                    <th scope="col" className="tl">
                      How to read it
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {PARTS.map(([name, weight, from, read]) => (
                    <tr key={name} className="align-top [&>td]:border-t [&>td]:border-rule [&>td]:py-3 [&>td]:whitespace-normal">
                      <td className="c-n w-[19%]">
                        <b className="nm">{name}</b>
                      </td>
                      <td className="c-p">{weight}%</td>
                      <td className="tl c-x w-[38%]">{from}</td>
                      <td className="tl c-x w-[34%] text-second">{read}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <Note>
                68 or more is called Constructive, 45 to 67 Balanced and below 45 Cautious. The name always follows from the
                number. When a part has no data, the others make up the score. The screener has its own score, made of four
                factors, so compare it only with other screener scores. Every threshold is in the{" "}
                {go("/methodology#score", "Methodology")}.
              </Note>
            </Part>

            <Part
              id="words"
              title="Words used"
              lede="Open a group for short meanings. The full explanations, with formulas and examples, are in the Methodology."
            >
              <div className="mt-8 border-b border-rule">
                {WORDS.map(([group, words], i) => (
                  <details key={group} open={i === 0} className="group border-t border-rule">
                    <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-4 text-[17px] font-medium hover:underline hover:decoration-[var(--axis)] hover:underline-offset-4 [&::-webkit-details-marker]:hidden">
                      {group}
                      <Icon name="chevron" size={18} className="text-second transition-transform group-open:rotate-180" />
                    </summary>
                    <div className="pb-8">
                      <Rows rows={words} />
                    </div>
                  </details>
                ))}
              </div>
              <Note>Looking for one word? Use the search box in the {go("/methodology#glossary", "glossary")}.</Note>
            </Part>

            <Part
              id="data"
              title="Where the data comes from"
              lede="Your browser never asks the exchange directly. The app's own server fetches each number and keeps it for a short time. While a new value loads, you see the last one. Indices, movers and market hours have a second source for when the first one fails."
            >
              <table className="t mt-8">
                <thead>
                  <tr>
                    <th scope="col">What</th>
                    <th scope="col" className="tl">
                      Source
                    </th>
                    <th scope="col" className="tl">
                      Checked every
                    </th>
                    <th scope="col" className="tl">
                      Good to know
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(([what, source, every, note]) => (
                    <tr key={what} className="align-top [&>td]:border-t [&>td]:border-rule [&>td]:py-2.5 [&>td]:whitespace-normal">
                      <td className="c-n w-[22%]">
                        <b className="nm">{what}</b>
                      </td>
                      <td className="tl c-x w-[27%]">{source}</td>
                      <td className="tl c-c w-[16%]">{every}</td>
                      <td className="tl c-x text-second">{note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <Note>Your watchlist, alerts and holdings are kept only in this browser. Clearing its data removes them.</Note>
            </Part>

            <Part
              id="ai"
              title="How AI is used"
              lede="AI reads and writes, but the rules do the scoring. Everything still works without it."
            >
              <Sub>What it does</Sub>
              <Rows
                rows={[
                  [
                    "Two paid models",
                    "DeepSeek V4 Flash and GPT-4o mini read the news, the prices and a few company figures. They set the news part of Sentiment and the range for the next 30 sessions. One of them also writes the text beside the score.",
                  ],
                  [
                    "One free model",
                    "It sums up the headlines about a company's results. The profit and revenue next to them come from its statements. It also stands in when the paid models cannot answer.",
                  ],
                  [
                    "No model at all",
                    "Headlines are scored by counting words, the range comes from momentum and price swings, and the text is put together by rule. The page says which one you are reading.",
                  ],
                ]}
              />
              <Sub>What it costs</Sub>
              <Rows
                rows={[
                  [
                    "Daily limit",
                    "The paid models share a budget of 1,000,000 tokens a day, which are the small pieces of text they are billed by. It resets at midnight in India.",
                  ],
                  ["When it runs out", "The free model takes over until midnight, so pages keep working."],
                  [
                    "Check it",
                    <>
                      The budget used today is at{" "}
                      <a className="link font-medium text-ink" href="/api/llm-status">
                        /api/llm-status
                      </a>
                      .
                    </>,
                  ],
                ]}
              />
            </Part>

            <Part id="before" title="Before you act on it">
              <div className="mt-6">
                <Rows
                  rows={[
                    [
                      "Not investment advice",
                      "Everything here is for learning. IFT is not registered with SEBI, the market regulator. Check with your broker or adviser first.",
                    ],
                    ["Prices can be late", "Up to 15 minutes behind the exchange. Fine for research, not for fast trading."],
                    [
                      "No trade is an answer",
                      "When the Intraday page has no side, the rules found no clear direction. It gives you the two prices to watch instead.",
                    ],
                    [
                      "Missing figures",
                      "They read n/a and are left out of scores. They are never guessed.",
                    ],
                    ["How it is worked out", <>Every formula and its limits are in the {go("/methodology", "Methodology")}.</>],
                  ]}
                />
              </div>
            </Part>
          </div>
        </div>
      </div>
    </>
  );
}

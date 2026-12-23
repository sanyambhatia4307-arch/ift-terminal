/**
 * Large Indian IPOs. The notes on companies still to list were researched by
 * hand on the date below; live headlines are added when the page loads. A
 * company moves to IPO_LISTED once it trades, and its figures then come from
 * the price feed.
 */

export const IPO_DATA_AS_OF = "2026-06-12";

export interface IpoDossier {
  id: string;
  company: string;
  sector: string;
  status: string;
  expectedTimeline: string;
  valuation: string;
  issueSize: string;
  structure: string;
  expectedListingGain: string;
  gainSentiment: "positive" | "neutral" | "caution";
  metrics: Array<[string, string]>;
  drhpFlags: string[];
  newsQuery: string;
}

export const IPO_PIPELINE: IpoDossier[] = [
  {
    id: "phonepe",
    company: "PhonePe",
    sector: "Fintech, payments",
    status: "Confidential DRHP filed. Paused in March 2026, then pushed to June 2026 or later",
    expectedTimeline: "Second half of 2026, if markets settle",
    valuation: "About $15 billion, targeted at listing",
    issueSize: "$1.2 to 1.5 billion",
    structure: "Fresh issue and OFS (Walmart sells part of its stake)",
    expectedListingGain:
      "No active grey market. Fintech listings priced off private valuations have a weak first day record, Paytm among them.",
    gainSentiment: "caution",
    metrics: [
      ["Largest holder", "Walmart"],
      ["Core market", "UPI payments, first by market share"],
      ["Earns from", "Selling financial services, and ads"],
      ["Last private valuation", "$12 billion (2023)"],
    ],
    drhpFlags: [
      "UPI payments earn no merchant fee by regulation, so income depends on newer, unproven lending and insurance lines.",
      "NPCI's 30% cap on market share remains a standing threat to its first place in UPI.",
      "The IPO has already been paused once because of geopolitical swings, so the date can move again.",
      "Part of the money raised goes to Walmart through the OFS, not into growth.",
      "The $15 billion valuation is only about 25% above the 2023 private round. That thin cushion suggests aggressive pricing.",
    ],
    newsQuery: "PhonePe IPO",
  },
  {
    id: "zepto",
    company: "Zepto",
    sector: "Quick commerce",
    status: "IPO preparation reported",
    expectedTimeline: "2026",
    valuation: "About $5 billion or more in the last private round",
    issueSize: "Not yet announced",
    structure: "Fresh issue and OFS expected. Change of domicile completed",
    expectedListingGain:
      "No active grey market. Quick commerce is the market's favourite theme and also its hungriest for cash, so the first day will follow the mood of the sector.",
    gainSentiment: "caution",
    metrics: [
      ["Model", "10 minute delivery from dark stores"],
      ["Rivals", "Blinkit (Eternal), Instamart (Swiggy)"],
      ["Cash use", "Orders lose money across the industry"],
      ["Figure to watch", "Contribution margin per store"],
    ],
    drhpFlags: [
      "Heavy cash burn across quick commerce, with no proven date for profit.",
      "Listed rivals (Eternal with Blinkit, Swiggy with Instamart) give the market a daily price for the sector, which anchors the valuation.",
      "Dark stores earn less outside the eight largest cities.",
    ],
    newsQuery: "Zepto IPO",
  },
  {
    id: "boat",
    company: "boAt (Imagine Marketing)",
    sector: "Consumer electronics, wearables",
    status: "Updated DRHP filed with SEBI",
    expectedTimeline: "2026, dates not announced",
    valuation: "₹12,000 to 15,000 cr, by media estimates",
    issueSize: "₹1,500 cr (₹500 cr fresh and ₹1,000 cr OFS)",
    structure: "Mostly OFS: two thirds of the issue is existing holders selling",
    expectedListingGain:
      "No active grey market. The brand is widely known, so the first day hinges on sensible pricing. A 2022 attempt was shelved in weak markets.",
    gainSentiment: "neutral",
    metrics: [
      ["Brand", "First in Indian audio wearables by volume"],
      ["Backers", "Warburg Pincus, Qualcomm Ventures"],
      ["Earlier attempt", "2022 IPO withdrawn"],
      ["Products", "Audio, smartwatches, accessories"],
    ],
    drhpFlags: [
      "Two thirds of the issue is OFS, so little fresh money goes into the business.",
      "Growth in Indian wearables has slowed sharply, and smartwatch volumes are falling.",
      "Thin margins, with heavy dependence on supply chains linked to China.",
      "This is a second attempt after the 2022 withdrawal, so it depends on a good market window.",
    ],
    newsQuery: "boAt Imagine Marketing IPO",
  },
];

export interface ListedIpo {
  company: string;
  sector: string;
  symbol: string;
  exchange: "NSE" | "BSE";
}

/** On this list earlier, and trading now. */
export const IPO_LISTED: ListedIpo[] = [
  { company: "Jio Platforms", sector: "Telecom, digital services", symbol: "JPL", exchange: "NSE" },
  // An exchange cannot list on itself, so this one trades on the BSE.
  { company: "National Stock Exchange", sector: "Stock exchange", symbol: "NSE.BO", exchange: "BSE" },
  { company: "SBI Funds Management", sector: "Asset management", symbol: "SBIFUNDS", exchange: "NSE" },
  { company: "Meesho", sector: "E-commerce", symbol: "MEESHO", exchange: "NSE" },
];

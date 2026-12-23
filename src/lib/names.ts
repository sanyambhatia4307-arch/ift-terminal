import { NIFTY50 } from "@/lib/data/nifty50";

/** Everyday names, so labels read the way people say them. */

const SHORT: Record<string, string> = {
  TCS: "TCS", COALINDIA: "Coal India", ADANIGREEN: "Adani Green", AXISBANK: "Axis Bank", KOTAKBANK: "Kotak Bank",
  SBIN: "State Bank", BAJAJFINSV: "Bajaj Finserv", BAJFINANCE: "Bajaj Finance", SHRIRAMFIN: "Shriram", JIOFIN: "Jio Finance", INDUSINDBK: "IndusInd",
  ONGC: "ONGC", "M&M": "Mahindra", MARUTI: "Maruti", EICHERMOT: "Eicher", HEROMOTOCO: "Hero", HINDUNILVR: "HUL",
  NESTLEIND: "Nestle", SUNPHARMA: "Sun Pharma", DRREDDY: "Dr Reddy's", APOLLOHOSP: "Apollo", LT: "L&T",
  BEL: "Bharat Elec.", ULTRACEMCO: "UltraTech", POWERGRID: "Power Grid", BHARTIARTL: "Airtel",
  ADANIPORTS: "Adani Ports", ADANIENT: "Adani Ent.", LICI: "LIC", PNB: "PNB", BANKBARODA: "BoB", BANKINDIA: "BoI", CANBK: "Canara", FEDERALBNK: "Federal",
  UNIONBANK: "Union Bank", CHOLAFIN: "Chola", IOB: "IOB", AUBANK: "AU Bank", IDFCFIRSTB: "IDFC First",
  ICICIGI: "Lombard", ICICIPRULI: "ICICI Life", HDFCLIFE: "HDFC Life", SBILIFE: "SBI Life", IRFC: "IRFC", PFC: "PFC",
  MOTHERSON: "Motherson", SAIL: "SAIL", NATIONALUM: "Nalco", HINDZINC: "Hind. Zinc", HAL: "HAL", INDIGO: "IndiGo",
  LTTS: "L&T Tech", LTM: "LTIMindtree", NAUKRI: "Info Edge", BPCL: "BPCL", TATAPOWER: "Tata Power", DMART: "DMart", COLPAL: "Colgate",
  GODREJCP: "Godrej Consumer", VBL: "Varun", UBL: "United Brew.", DIVISLAB: "Divi's", TORNTPHARM: "Torrent",
  ZYDUSLIFE: "Zydus", AUROPHARMA: "Aurobindo", HAVELLS: "Havells", PHOENIXLTD: "Phoenix", OBEROIRLTY: "Oberoi",
  GODREJPROP: "Godrej", ZEEL: "Zee", SUNTV: "Sun TV", NETWORK18: "Network18", CUB: "City Union",
  MAXHEALTH: "Max Health", ADANIENSOL: "Adani Energy", BAJAJHLDNG: "Bajaj Holdings", CGPOWER: "CG Power", HDFCAMC: "HDFC AMC", HYUNDAI: "Hyundai",
  MAZDOCK: "Mazagon", MUTHOOTFIN: "Muthoot", SOLARINDS: "Solar Ind.", TMCV: "Tata Motors CV", VAML: "Vedanta Alum.", LICHSGFIN: "LIC Housing",
  SBICARD: "SBI Card", CENTRALBK: "Central Bank", MAHABANK: "BoM", PSB: "Punjab & Sind", BANDHANBNK: "Bandhan", OFSS: "Oracle Fin.",
  SONACOMS: "Sona BLW", TIINDIA: "Tube Inv.", AJANTPHARM: "Ajanta", GLAND: "Gland", MANKIND: "Mankind", SAILIFE: "Sai Life", PATANJALI: "Patanjali",
  RADICO: "Radico", UNITDSPR: "United Spirits", GODFRYPHLP: "Godfrey", APLAPOLLO: "APL Apollo", HINDCOPPER: "Hind. Copper", LLOYDSME: "Lloyds Metals",
  AEGISLOG: "Aegis", ATGL: "Adani Gas", BHEL: "BHEL", "GVT&D": "GE Vernova", HINDPETRO: "HPCL", IGL: "Indraprastha", JPPOWER: "JP Power",
  MGL: "Mahanagar", PETRONET: "Petronet", ABREL: "Birla Estates", SUZLON: "Suzlon", OIL: "Oil India", TORNTPOWER: "Torrent Power",
};

/** "Reliance Industries Limited" becomes "Reliance Industries". */
export function tidyName(name: string | undefined, symbol = ""): string {
  if (!name) return symbol;
  const t = name
    .replace(/\s*\((?:the|india)\)\s*/gi, " ")
    .replace(/[\s,.]+l(?:td?|imi?t?e?d?)?\.?$/i, "")
    .replace(/\s+/g, " ")
    .trim();
  return t || symbol;
}

const LISTED = new Map(NIFTY50.map((c) => [c.symbol, c]));

/** Names that the feed cuts short, or writes as a contract month. */
const OWN: Record<string, string> = {
  "NSE.BO": "National Stock Exchange",
  NIFTYBEES: "Nippon India ETF Nifty 50 BeES",
  "GC=F": "Gold futures",
  "SI=F": "Silver futures",
  "PL=F": "Platinum futures",
  "HG=F": "Copper futures",
  "BZ=F": "Brent crude futures",
  "CL=F": "US crude (WTI) futures",
  "NG=F": "Natural gas futures",
  "INR=X": "US dollar in rupees",
};

/** Our own tidy name where we have one, the feed's name for the rest. */
export function companyName(symbol: string, name?: string): string {
  return LISTED.get(symbol)?.name ?? OWN[symbol] ?? tidyName(name, symbol);
}

/** One-company sectors join their nearest neighbour, so every group on the map can carry its name. */
const JOIN: Record<string, string> = {
  Pharma: "Healthcare",
  Defence: "Industry",
  Industrials: "Industry",
  Infrastructure: "Industry",
  Conglomerate: "Industry",
};

export function companySector(symbol: string): string {
  const s = LISTED.get(symbol)?.sector;
  return s ? (JOIN[s] ?? s) : "Other";
}

export function shortName(symbol: string, name?: string): string {
  return (
    SHORT[symbol] ??
    tidyName(name, symbol).replace(
      / (Industries|Technologies|Services|Products|Insurance|Company|Laboratories|Lifesciences|Pharmaceuticals?|Enterprises|Systems|Cements?|India|Developers|Estates Projects|Green Energy|Beverages|Motor|Corporation)$/,
      ""
    )
  );
}

const INDEX: Record<string, string> = {
  "NIFTY 50": "Nifty 50",
  SENSEX: "Sensex",
  "NIFTY BANK": "Nifty Bank",
  "NIFTY NEXT 50": "Nifty Next 50",
  "NIFTY MIDCAP 100": "Midcap 100",
  "NIFTY SMLCAP 100": "Smallcap 100",
  "NIFTY IT": "Nifty IT",
  "NIFTY MIDCAP 150": "Midcap 150",
  "NIFTY SMLCAP 250": "Smallcap 250",
  "NIFTY MID SELECT": "Midcap Select",
  "NIFTY MIDCAP SELECT": "Midcap Select",
  "NIFTY FIN SERVICE": "Nifty Financial Services",
  "NIFTY PSU BANK": "Nifty PSU Bank",
  "NIFTY PVT BANK": "Nifty Private Bank",
  "NIFTY INFRA": "Nifty Infrastructure",
  "NIFTY CONSR DURBL": "Nifty Consumer Durables",
  "NIFTY OIL AND GAS": "Nifty Oil & Gas",
  "NIFTY SERV SECTOR": "Nifty Services",
  "INDIA VIX": "India VIX",
};

const KEEP_CAPS = new Set(["IT", "FMCG", "PSU", "CPSE", "MNC", "PSE", "EV", "REIT"]);

export function indexLabel(symbol: string): string {
  return INDEX[symbol] ?? sectorIndexLabel(symbol, "Nifty ");
}

const SECTOR_INDEX: Record<string, string> = {
  "NIFTY FIN SERVICE": "Financial services",
  "NIFTY PSU BANK": "PSU bank",
  "NIFTY PVT BANK": "Private bank",
  "NIFTY INFRA": "Infrastructure",
  "NIFTY CONSR DURBL": "Consumer durables",
  "NIFTY OIL AND GAS": "Oil and gas",
  "NIFTY SERV SECTOR": "Services",
};

/** "NIFTY PHARMA" becomes "Pharma". */
export function sectorIndexLabel(symbol: string, prefix = ""): string {
  if (SECTOR_INDEX[symbol]) return SECTOR_INDEX[symbol];
  const words = symbol.replace(/^NIFTY\s+/i, "").split(/\s+/);
  const text = words
    .map((w, i) => {
      const up = w.toUpperCase();
      if (KEEP_CAPS.has(up) || /\d/.test(w)) return up;
      return i === 0 ? up.charAt(0) + up.slice(1).toLowerCase() : up.toLowerCase();
    })
    .join(" ");
  return prefix + text;
}

const SECTOR: Record<string, string> = {
  "Financial Services": "Financial services",
  "Basic Materials": "Basic materials",
  "Consumer Cyclical": "Consumer, cyclical",
  "Consumer Defensive": "Consumer, everyday",
  "Communication Services": "Communication",
  "Real Estate": "Real estate",
};

export function sectorLabel(sector: string | undefined): string {
  return sector ? (SECTOR[sector] ?? sector) : "Other";
}

const INDEX_CAPS = new Set([...KEEP_CAPS, "ESG", "USD", "FPI", "SME", "IPO", "TR", "PR", "VIX", "MAATR", "MQVLV"]);
const INDEX_WORDS: Record<string, string> = { AND: "and", YR: "year", "G-SEC": "G-Sec", "EX-BANK": "ex bank", "EQUAL-CAP": "Equal Cap", REITS: "REITs" };

/** Full exchange names in reading case: "NIFTY OIL & GAS" becomes "Nifty Oil & Gas". */
export function indexName(name: string): string {
  return name
    .replace(/\s+INDEX\b/i, "")
    .replace(/CORPORATE GROUP\s+-\s+/i, "")
    .replace(/\s+-\s+/g, " ")
    .split(/\s+/)
    .map((w) => {
      const up = w.toUpperCase();
      const bare = up.replace(/[()]/g, "");
      if (INDEX_WORDS[up]) return INDEX_WORDS[up];
      if (INDEX_CAPS.has(bare) || /^\d/.test(up)) return up;
      return up.replace(/[A-Z]+/g, (t) => t[0] + t.slice(1).toLowerCase());
    })
    .join(" ");
}

const CLIENT_CAPS = new Set("SBI HDFC ICICI UTI DSP LIC LLP HUF PCC LVF IIFL JM BNP UBS HSBC BOFA CLSA NSE BSE USA UAE HRTI AIF NRI VPF EPF PMS".split(" "));
const CLIENT_WORDS: Record<string, string> = { STGY: "Strategy", FND: "Fund", OPENENDED: "Open Ended", OF: "of", AND: "and", THE: "the", AL: "Al", PVT: "Pvt", LTD: "Ltd" };

/** "MODERN DIE CASTING PRIVATE LIMITED" becomes "Modern Die Casting". */
export function clientName(raw: string): string {
  const words = raw
    .replace(/[\s.]+$/, "")
    .replace(/\s+(?:PRIVATE\s+LIMITED|PVT\.?\s+LTD|LIMITED|LTD|PRIVATE|PVT)\.?$/i, "")
    .replace(/\s*-\s*/g, ", ")
    .split(/\s+/)
    .map((w, i) => {
      const bare = w.replace(/[^A-Z0-9]/gi, "").toUpperCase();
      if ((i || bare === "AL") && CLIENT_WORDS[bare]) return w.replace(/[A-Z0-9]+/i, CLIENT_WORDS[bare]);
      if (CLIENT_CAPS.has(bare) || bare.length < 3 || /\d/.test(bare) || !/[AEIOUY]/.test(bare)) return w.toUpperCase();
      return w.toUpperCase().replace(/[A-Z]+/g, (t) => t[0] + t.slice(1).toLowerCase());
    });
  return words.join(" ");
}

/** The average view of the analysts, from Yahoo's keys. */
export const RATINGS: Record<string, string> = {
  strong_buy: "Strong buy",
  buy: "Buy",
  hold: "Hold",
  underperform: "Underperform",
  sell: "Sell",
};

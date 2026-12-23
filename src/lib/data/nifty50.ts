export interface Nifty50Company {
  symbol: string;
  name: string;
  sector: string;
  /** Market value in lakh crore rupees on 23 December 2026. Only sizes the map until live values arrive. */
  cap: number;
}

/**
 * Nifty 50 companies, as the exchange listed them on 24 December 2026. Used when NSE's own list cannot be reached; live NSE data
 * wins whenever it can. Movers are then worked out from Yahoo quotes.
 */
export const NIFTY50: Nifty50Company[] = [
  { symbol: "RELIANCE", name: "Reliance Industries", sector: "Energy", cap: 16.71 },
  { symbol: "HDFCBANK", name: "HDFC Bank", sector: "Financials", cap: 13.35 },
  { symbol: "BHARTIARTL", name: "Bharti Airtel", sector: "Telecom", cap: 12.42 },
  { symbol: "ICICIBANK", name: "ICICI Bank", sector: "Financials", cap: 11.73 },
  { symbol: "SBIN", name: "State Bank of India", sector: "Financials", cap: 10.08 },
  { symbol: "TCS", name: "Tata Consultancy Services", sector: "IT", cap: 9.05 },
  { symbol: "BAJFINANCE", name: "Bajaj Finance", sector: "Financials", cap: 6.89 },
  { symbol: "LT", name: "Larsen & Toubro", sector: "Industrials", cap: 5.90 },
  { symbol: "SUNPHARMA", name: "Sun Pharmaceutical", sector: "Pharma", cap: 5.17 },
  { symbol: "HINDUNILVR", name: "Hindustan Unilever", sector: "FMCG", cap: 5.14 },
  { symbol: "KOTAKBANK", name: "Kotak Mahindra Bank", sector: "Financials", cap: 5.08 },
  { symbol: "INFY", name: "Infosys", sector: "IT", cap: 4.48 },
  { symbol: "AXISBANK", name: "Axis Bank", sector: "Financials", cap: 4.37 },
  { symbol: "TITAN", name: "Titan Company", sector: "Consumer", cap: 4.30 },
  { symbol: "MARUTI", name: "Maruti Suzuki", sector: "Auto", cap: 4.23 },
  { symbol: "M&M", name: "Mahindra & Mahindra", sector: "Auto", cap: 4.21 },
  { symbol: "ADANIPORTS", name: "Adani Ports & SEZ", sector: "Infrastructure", cap: 4.20 },
  { symbol: "HCLTECH", name: "HCL Technologies", sector: "IT", cap: 3.86 },
  { symbol: "ITC", name: "ITC", sector: "FMCG", cap: 3.81 },
  { symbol: "ETERNAL", name: "Eternal", sector: "Consumer", cap: 3.78 },
  { symbol: "ULTRACEMCO", name: "UltraTech Cement", sector: "Materials", cap: 3.51 },
  { symbol: "JSWSTEEL", name: "JSW Steel", sector: "Materials", cap: 3.19 },
  { symbol: "BEL", name: "Bharat Electronics", sector: "Defence", cap: 3.10 },
  { symbol: "NTPC", name: "NTPC", sector: "Utilities", cap: 3.10 },
  { symbol: "ADANIENT", name: "Adani Enterprises", sector: "Conglomerate", cap: 3.06 },
  { symbol: "BAJAJFINSV", name: "Bajaj Finserv", sector: "Financials", cap: 2.92 },
  { symbol: "BAJAJ-AUTO", name: "Bajaj Auto", sector: "Auto", cap: 2.84 },
  { symbol: "ONGC", name: "Oil & Natural Gas Corp", sector: "Energy", cap: 2.74 },
  { symbol: "NESTLEIND", name: "Nestle India", sector: "FMCG", cap: 2.50 },
  { symbol: "POWERGRID", name: "Power Grid Corp", sector: "Utilities", cap: 2.49 },
  { symbol: "ASIANPAINT", name: "Asian Paints", sector: "Consumer", cap: 2.41 },
  { symbol: "COALINDIA", name: "Coal India", sector: "Energy", cap: 2.36 },
  { symbol: "EICHERMOT", name: "Eicher Motors", sector: "Auto", cap: 2.31 },
  { symbol: "GRASIM", name: "Grasim Industries", sector: "Materials", cap: 2.10 },
  { symbol: "INDIGO", name: "InterGlobe Aviation", sector: "Industrials", cap: 2.09 },
  { symbol: "SHRIRAMFIN", name: "Shriram Finance", sector: "Financials", cap: 2.06 },
  { symbol: "HINDALCO", name: "Hindalco Industries", sector: "Materials", cap: 2.04 },
  { symbol: "TATASTEEL", name: "Tata Steel", sector: "Materials", cap: 1.99 },
  { symbol: "BSE", name: "BSE", sector: "Financials", cap: 1.75 },
  { symbol: "SBILIFE", name: "SBI Life Insurance", sector: "Financials", cap: 1.75 },
  { symbol: "TECHM", name: "Tech Mahindra", sector: "IT", cap: 1.73 },
  { symbol: "TRENT", name: "Trent", sector: "Consumer", cap: 1.71 },
  { symbol: "JIOFIN", name: "Jio Financial Services", sector: "Financials", cap: 1.40 },
  { symbol: "APOLLOHOSP", name: "Apollo Hospitals", sector: "Healthcare", cap: 1.36 },
  { symbol: "HDFCLIFE", name: "HDFC Life Insurance", sector: "Financials", cap: 1.28 },
  { symbol: "CIPLA", name: "Cipla", sector: "Pharma", cap: 1.26 },
  { symbol: "TATACONSUM", name: "Tata Consumer Products", sector: "FMCG", cap: 1.15 },
  { symbol: "DRREDDY", name: "Dr Reddy's Laboratories", sector: "Pharma", cap: 1.12 },
  { symbol: "MAXHEALTH", name: "Max Healthcare", sector: "Healthcare", cap: 1.08 },
  { symbol: "TMPV", name: "Tata Motors PV", sector: "Auto", cap: 0.93 },
];

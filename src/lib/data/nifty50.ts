export interface Nifty50Company {
  symbol: string;
  name: string;
  sector: string;
  /** Market value in lakh crore rupees on 22 December 2026. Only sizes the map until live values arrive. */
  cap: number;
}

/**
 * Nifty 50 companies. Used when NSE's own list cannot be reached; live NSE data
 * wins whenever it can. Movers are then worked out from Yahoo quotes.
 */
export const NIFTY50: Nifty50Company[] = [
  { symbol: "RELIANCE", name: "Reliance Industries", sector: "Energy", cap: 16.71 },
  { symbol: "HDFCBANK", name: "HDFC Bank", sector: "Financials", cap: 13.35 },
  { symbol: "TCS", name: "Tata Consultancy Services", sector: "IT", cap: 9.16 },
  { symbol: "BHARTIARTL", name: "Bharti Airtel", sector: "Telecom", cap: 12.42 },
  { symbol: "ICICIBANK", name: "ICICI Bank", sector: "Financials", cap: 11.64 },
  { symbol: "INFY", name: "Infosys", sector: "IT", cap: 4.53 },
  { symbol: "SBIN", name: "State Bank of India", sector: "Financials", cap: 10.03 },
  { symbol: "HINDUNILVR", name: "Hindustan Unilever", sector: "FMCG", cap: 5.06 },
  { symbol: "ITC", name: "ITC", sector: "FMCG", cap: 3.78 },
  { symbol: "LT", name: "Larsen & Toubro", sector: "Industrials", cap: 5.86 },
  { symbol: "BAJFINANCE", name: "Bajaj Finance", sector: "Financials", cap: 6.77 },
  { symbol: "HCLTECH", name: "HCL Technologies", sector: "IT", cap: 3.91 },
  { symbol: "KOTAKBANK", name: "Kotak Mahindra Bank", sector: "Financials", cap: 5.12 },
  { symbol: "AXISBANK", name: "Axis Bank", sector: "Financials", cap: 4.35 },
  { symbol: "MARUTI", name: "Maruti Suzuki", sector: "Auto", cap: 4.28 },
  { symbol: "SUNPHARMA", name: "Sun Pharmaceutical", sector: "Pharma", cap: 5.16 },
  { symbol: "M&M", name: "Mahindra & Mahindra", sector: "Auto", cap: 4.18 },
  { symbol: "ULTRACEMCO", name: "UltraTech Cement", sector: "Materials", cap: 3.48 },
  { symbol: "NTPC", name: "NTPC", sector: "Utilities", cap: 3.08 },
  { symbol: "TITAN", name: "Titan Company", sector: "Consumer", cap: 4.26 },
  { symbol: "POWERGRID", name: "Power Grid Corp", sector: "Utilities", cap: 2.50 },
  { symbol: "TMPV", name: "Tata Motors PV", sector: "Auto", cap: 0.92 },
  { symbol: "TATASTEEL", name: "Tata Steel", sector: "Materials", cap: 1.99 },
  { symbol: "ASIANPAINT", name: "Asian Paints", sector: "Consumer", cap: 2.38 },
  { symbol: "BAJAJFINSV", name: "Bajaj Finserv", sector: "Financials", cap: 2.91 },
  { symbol: "ONGC", name: "Oil & Natural Gas Corp", sector: "Energy", cap: 2.73 },
  { symbol: "ADANIENT", name: "Adani Enterprises", sector: "Conglomerate", cap: 3.07 },
  { symbol: "ADANIPORTS", name: "Adani Ports & SEZ", sector: "Infrastructure", cap: 4.19 },
  { symbol: "COALINDIA", name: "Coal India", sector: "Energy", cap: 2.39 },
  { symbol: "NESTLEIND", name: "Nestle India", sector: "FMCG", cap: 2.53 },
  { symbol: "GRASIM", name: "Grasim Industries", sector: "Materials", cap: 2.08 },
  { symbol: "JSWSTEEL", name: "JSW Steel", sector: "Materials", cap: 3.21 },
  { symbol: "HINDALCO", name: "Hindalco Industries", sector: "Materials", cap: 2.05 },
  { symbol: "DRREDDY", name: "Dr Reddy's Laboratories", sector: "Pharma", cap: 1.10 },
  { symbol: "CIPLA", name: "Cipla", sector: "Pharma", cap: 1.22 },
  { symbol: "TECHM", name: "Tech Mahindra", sector: "IT", cap: 1.78 },
  { symbol: "WIPRO", name: "Wipro", sector: "IT", cap: 1.87 },
  { symbol: "EICHERMOT", name: "Eicher Motors", sector: "Auto", cap: 2.30 },
  { symbol: "INDUSINDBK", name: "IndusInd Bank", sector: "Financials", cap: 0.77 },
  { symbol: "APOLLOHOSP", name: "Apollo Hospitals", sector: "Healthcare", cap: 1.38 },
  { symbol: "BRITANNIA", name: "Britannia Industries", sector: "FMCG", cap: 1.15 },
  { symbol: "TATACONSUM", name: "Tata Consumer Products", sector: "FMCG", cap: 1.12 },
  { symbol: "HEROMOTOCO", name: "Hero MotoCorp", sector: "Auto", cap: 1.06 },
  { symbol: "BAJAJ-AUTO", name: "Bajaj Auto", sector: "Auto", cap: 2.84 },
  { symbol: "SHRIRAMFIN", name: "Shriram Finance", sector: "Financials", cap: 2.04 },
  { symbol: "BEL", name: "Bharat Electronics", sector: "Defence", cap: 3.11 },
  { symbol: "TRENT", name: "Trent", sector: "Consumer", cap: 1.72 },
  { symbol: "JIOFIN", name: "Jio Financial Services", sector: "Financials", cap: 1.38 },
  { symbol: "HDFCLIFE", name: "HDFC Life Insurance", sector: "Financials", cap: 1.28 },
  { symbol: "SBILIFE", name: "SBI Life Insurance", sector: "Financials", cap: 1.75 },
];

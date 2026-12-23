/**
 * NSE index symbols and the ones Yahoo uses for the same index. An index in
 * this list has a price history, so it can have a page of its own.
 */
export const INDEX_YAHOO: Record<string, string> = {
  "NIFTY 50": "^NSEI",
  "NIFTY BANK": "^NSEBANK",
  "NIFTY NEXT 50": "^NSMIDCP",
  "NIFTY 100": "^CNX100",
  "NIFTY 200": "^CNX200",
  "NIFTY 500": "^CRSLDX",
  "NIFTY MIDCAP 100": "NIFTY_MIDCAP_100.NS",
  "NIFTY MIDCAP 150": "NIFTYMIDCAP150.NS",
  "NIFTY MID SELECT": "NIFTY_MID_SELECT.NS",
  "NIFTY MIDCAP SELECT": "NIFTY_MID_SELECT.NS",
  "NIFTY SMLCAP 100": "^CNXSC",
  "NIFTY SMLCAP 250": "NIFTYSMLCAP250.NS",
  "NIFTY FIN SERVICE": "NIFTY_FIN_SERVICE.NS",
  "NIFTY PVT BANK": "NIFTY_PVT_BANK.NS",
  "NIFTY PSU BANK": "^CNXPSUBANK",
  "NIFTY IT": "^CNXIT",
  "NIFTY AUTO": "^CNXAUTO",
  "NIFTY PHARMA": "^CNXPHARMA",
  "NIFTY HEALTHCARE": "NIFTY_HEALTHCARE.NS",
  "NIFTY FMCG": "^CNXFMCG",
  "NIFTY CONSR DURBL": "NIFTY_CONSR_DURBL.NS",
  "NIFTY CONSUMPTION": "^CNXCONSUM",
  "NIFTY METAL": "^CNXMETAL",
  "NIFTY COMMODITIES": "^CNXCMDT",
  "NIFTY OIL AND GAS": "NIFTY_OIL_AND_GAS.NS",
  "NIFTY ENERGY": "^CNXENERGY",
  "NIFTY REALTY": "^CNXREALTY",
  "NIFTY INFRA": "^CNXINFRA",
  "NIFTY MEDIA": "^CNXMEDIA",
  "NIFTY MNC": "^CNXMNC",
  "NIFTY PSE": "^CNXPSE",
  "NIFTY SERV SECTOR": "^CNXSERVICE",
  "INDIA VIX": "^INDIAVIX",
  SENSEX: "^BSESN",
};

/** An index moves in points, which are not money. */
export const isIndex = (symbol: string) => symbol in INDEX_YAHOO || symbol.startsWith("NIFTY ");

import { companyName, indexLabel } from "@/lib/names";

/** The space matters: NIFTYBEES is a fund, NIFTY 50 is an index. */
export const nameOf = (symbol: string, name?: string) =>
  /^(NIFTY |SENSEX$|INDIA VIX$)/.test(symbol) ? indexLabel(symbol) : companyName(symbol, name);

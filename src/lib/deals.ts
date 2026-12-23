import type { LargeDeal } from "@/lib/sources/nse";

/** What one client did in one stock on the day. */
export interface DealPosition {
  key: string;
  symbol: string;
  name: string;
  client: string;
  side: "bought" | "sold" | "both";
  shares: number;
  /** Average price of the side that counts */
  price: number;
  value: number;
  /** Agreed in the block window */
  block: boolean;
}

/**
 * The exchange lists every buy and every sell as its own line, and counts a
 * block deal again in the bulk list, on its own or as part of a larger total.
 * So the larger of the two lists counts for each client, stock and side. Most
 * lines are trading firms that buy and sell the same shares within the day. One line per client and stock, with those
 * firms set apart, shows which shares really found a new owner.
 */
export function dealPositions(deals: LargeDeal[]): { moved: DealPosition[]; sameDay: DealPosition[] } {
  const groups = new Map<string, LargeDeal[]>();
  for (const d of deals) {
    if (d.type === "SHORT" || !d.qty || !d.price) continue;
    const key = `${d.symbol}|${d.clientName}`;
    groups.set(key, [...(groups.get(key) ?? []), d]);
  }

  const moved: DealPosition[] = [];
  const sameDay: DealPosition[] = [];
  for (const [key, list] of groups) {
    const sum = (side: LargeDeal["buySell"], type: LargeDeal["type"]) =>
      list
        .filter((d) => d.buySell === side && d.type === type)
        .reduce((a, d) => ({ qty: a.qty + d.qty, value: a.value + d.qty * d.price }), { qty: 0, value: 0 });
    const total = (side: LargeDeal["buySell"]) => {
      const [block, bulk] = [sum(side, "BLOCK"), sum(side, "BULK")];
      return block.qty > bulk.qty ? block : bulk;
    };
    const buy = total("BUY");
    const sell = total("SELL");
    const big = buy.qty >= sell.qty ? buy : sell;
    const net = Math.abs(buy.qty - sell.qty);
    const flat = net < big.qty * 0.1;
    const shares = flat ? big.qty : net;
    const price = big.value / big.qty;
    const { symbol, name, clientName } = list[0];
    (flat ? sameDay : moved).push({
      key,
      symbol,
      name,
      client: clientName,
      side: flat ? "both" : buy.qty > sell.qty ? "bought" : "sold",
      shares,
      price,
      value: shares * price,
      block: list.some((d) => d.type === "BLOCK"),
    });
  }
  const byValue = (a: DealPosition, b: DealPosition) => b.value - a.value;
  return { moved: moved.sort(byValue), sameDay: sameDay.sort(byValue) };
}

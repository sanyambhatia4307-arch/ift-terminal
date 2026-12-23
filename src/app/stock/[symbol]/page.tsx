import type { Metadata } from "next";
import { StockView } from "@/components/stock/StockView";
import { INDEX_YAHOO } from "@/lib/data/index-symbols";
import { companyName, indexLabel } from "@/lib/names";

type Params = { params: Promise<{ symbol: string }> };

const read = async (params: Params["params"]) => decodeURIComponent((await params).symbol).toUpperCase();

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const symbol = await read(params);
  const name = symbol in INDEX_YAHOO || symbol.startsWith("NIFTY ") ? indexLabel(symbol) : companyName(symbol);
  return { title: name === symbol ? symbol : `${name} (${symbol})` };
}

export default async function StockPage({ params }: Params) {
  const symbol = await read(params);
  return <StockView key={symbol} symbol={symbol} />;
}

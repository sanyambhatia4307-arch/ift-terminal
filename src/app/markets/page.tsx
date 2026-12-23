import type { Metadata } from "next";
import { MarketsView } from "@/components/market/MarketsView";

export const metadata: Metadata = {
  title: "Markets",
  description:
    "The Nifty 50 map, biggest moves, sectors, world markets, fund flows, bulk and block deals, and every index the NSE publishes.",
};

export default function MarketsPage() {
  return <MarketsView />;
}

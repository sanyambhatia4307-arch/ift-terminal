import type { Metadata } from "next";
import { WatchlistView } from "@/components/watchlist/WatchlistView";

export const metadata: Metadata = {
  title: "Watchlist",
  description: "Live prices, day lines and price alerts for the stocks you follow. Saved only in your browser.",
};

export default function WatchlistPage() {
  return <WatchlistView />;
}

import type { Metadata } from "next";
import { ScreenerView } from "@/components/screener/ScreenerView";

export const metadata: Metadata = {
  title: "Screener",
  description: "Filter and rank large NSE stocks by value, quality, growth and momentum, on a map and in a table.",
};

export default function ScreenerPage() {
  return <ScreenerView />;
}

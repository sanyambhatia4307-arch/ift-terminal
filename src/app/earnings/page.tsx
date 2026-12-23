import type { Metadata } from "next";
import { EarningsView } from "@/components/earnings/EarningsView";

export const metadata: Metadata = {
  title: "Earnings",
  description: "When each company in the Nifty 50 next reports its results, day by day, with its last results and how the price reacted.",
};

export default function EarningsPage() {
  return <EarningsView />;
}

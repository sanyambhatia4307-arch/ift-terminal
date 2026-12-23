import type { Metadata } from "next";
import { CommoditiesView } from "@/components/commodities/CommoditiesView";

export const metadata: Metadata = {
  title: "Commodities",
  description: "Gold, silver, crude, copper and the dollar, priced in rupees and in the units used in India.",
};

export default function CommoditiesPage() {
  return <CommoditiesView />;
}

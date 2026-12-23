import type { Metadata } from "next";
import { PortfolioView } from "@/components/portfolio/PortfolioView";

export const metadata: Metadata = {
  title: "Portfolio",
  description: "What your shares are worth now, your profit or loss, and how spread out they are. Saved only in your browser.",
};

export default function PortfolioPage() {
  return <PortfolioView />;
}

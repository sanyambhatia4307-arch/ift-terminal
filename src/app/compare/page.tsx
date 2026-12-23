import type { Metadata } from "next";
import { CompareView } from "@/components/compare/CompareView";
import { PageHeader } from "@/components/shell/PageHeader";

export const metadata: Metadata = {
  title: "Compare",
  description: "Put up to four Indian stocks side by side: a year of prices, the score and the numbers behind them.",
};

export default function ComparePage() {
  return (
    <>
      <PageHeader
        title="Compare"
        subtitle="Up to four stocks side by side: a year of prices, the score and the numbers behind them."
      />
      <CompareView />
    </>
  );
}

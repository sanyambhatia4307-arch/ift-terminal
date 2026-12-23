import type { Metadata } from "next";
import { IntradayView } from "@/components/intraday/IntradayView";

export const metadata: Metadata = {
  title: "Intraday",
  description: "A rule based plan, the day's levels and the option chain for five Indian indices.",
};

export default function IntradayPage() {
  return <IntradayView />;
}

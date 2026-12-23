import type { Metadata } from "next";
import { IposView } from "@/components/ipos/IposView";

export const metadata: Metadata = {
  title: "IPOs",
  description: "Large Indian IPOs one by one: size, valuation, timing, the risks in the draft filing and the latest headlines.",
};

export default function IposPage() {
  return <IposView />;
}

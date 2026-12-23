import type { Metadata } from "next";
import { RotationView } from "@/components/rotation/RotationView";

export const metadata: Metadata = {
  title: "Sector rotation",
  description: "Which NSE sectors are pulling ahead of the Nifty 50 and which are falling behind, over one, three and six months.",
};

export default function RotationPage() {
  return <RotationView />;
}

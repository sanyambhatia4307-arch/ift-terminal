import { handle } from "@/lib/api-route";
import { getBetas } from "@/lib/analysis/risk";

export const dynamic = "force-dynamic";

/** Beta against the Nifty 50 for a list of symbols: `?symbols=A,B,C`. */
export function GET(req: Request) {
  return handle(async () => {
    const symbols = (new URL(req.url).searchParams.get("symbols") ?? "")
      .split(",")
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean)
      .slice(0, 40);
    if (symbols.length === 0) return {};
    return getBetas(symbols);
  });
}

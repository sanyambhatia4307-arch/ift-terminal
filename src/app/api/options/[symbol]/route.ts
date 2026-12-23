import { handle } from "@/lib/api-route";
import { getOptionChain } from "@/lib/market";

export const dynamic = "force-dynamic";

/** The option chain of an index: put-call ratio, max pain and the largest open interest. */
export function GET(_req: Request, { params }: { params: Promise<{ symbol: string }> }) {
  return handle(async () => {
    const { symbol } = await params;
    return getOptionChain(decodeURIComponent(symbol).toUpperCase());
  });
}

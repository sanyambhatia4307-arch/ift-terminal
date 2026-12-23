import { handle } from "@/lib/api-route";
import { buildReactions, type ReactionsResult } from "@/lib/analysis/reactions";
import { cached } from "@/lib/cache";

export const dynamic = "force-dynamic";

export function GET(
  _req: Request,
  { params }: { params: Promise<{ symbol: string }> }
) {
  return handle(async () => {
    const symbol = decodeURIComponent((await params).symbol).toUpperCase();
    // A part that is missing may only be a feed that refused, so it is asked for again within the hour.
    const whole = (r: ReactionsResult) => r.reactions.length > 0 && r.surprises.length > 0;
    return cached(`reactions:${symbol}`, (r) => (whole(r) ? 12 : 1) * 60 * 60 * 1000, () => buildReactions(symbol));
  });
}

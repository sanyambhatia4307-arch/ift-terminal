import { handle } from "@/lib/api-route";
import { getScreener } from "@/lib/screener";

export const dynamic = "force-dynamic";

/** Every stock in the screener. The browser filters and ranks them. */
export function GET() {
  return handle(() => getScreener());
}

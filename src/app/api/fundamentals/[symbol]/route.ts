import { handle } from "@/lib/api-route";
import { getCompany } from "@/lib/analysis/risk";

export const dynamic = "force-dynamic";

export function GET(
  _req: Request,
  { params }: { params: Promise<{ symbol: string }> }
) {
  return handle(async () =>
    getCompany(decodeURIComponent((await params).symbol))
  );
}

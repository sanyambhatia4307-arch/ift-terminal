import { useIndices, useMovers } from "@/hooks/queries";

/** How many of the Nifty 50 rose, fell or stood still. The exchange's own count comes first. */
export function useBreadth() {
  const { data: indices, isLoading: first } = useIndices();
  const { data: movers, isLoading: second } = useMovers();
  const nifty = indices?.headline.find((i) => i.symbol === "NIFTY 50");
  const from = nifty?.advances !== undefined ? nifty : movers;
  const up = from?.advances ?? 0;
  const down = from?.declines ?? 0;
  const same = from?.unchanged ?? 0;
  return { up, down, same, total: up + down + same, loading: !from && (first || second) };
}

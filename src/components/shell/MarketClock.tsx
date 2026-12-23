"use client";

import { useEffect, useState } from "react";
import { useMarketStatus } from "@/hooks/queries";
import { fmtTime } from "@/lib/format";
import { skyPhase } from "@/lib/session";

/** "22-Dec-2026" or "22-Dec-2026 15:30" becomes "22 Dec 2026". */
function sessionDate(raw: string | undefined): string | null {
  const m = raw?.match(/^(\d{1,2})-([A-Za-z]{3})-(\d{4})/);
  return m ? `${Number(m[1])} ${m[2]} ${m[3]}` : null;
}

/** One quiet line: whether the market is open, and the time or date that matters. */
export function MarketClock() {
  const { data } = useMarketStatus();
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(id);
  }, []);

  let text = "";
  if (now !== null && data) {
    if (data.isOpen) text = `Open, ${fmtTime(now)} IST`;
    else if (skyPhase(false, now) === "dawn") text = "Opens at 9:15 IST";
    else {
      const date = sessionDate(data.tradeDate);
      text = date ? `Closed, ${date}` : "Market closed";
    }
  }
  return <span className="status">{text}</span>;
}

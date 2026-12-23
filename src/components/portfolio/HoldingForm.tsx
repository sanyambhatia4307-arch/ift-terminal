"use client";

import { useState } from "react";
import { SymbolPicker } from "@/components/ui/symbol-picker";
import { fmtInr } from "@/lib/format";
import { companyName } from "@/lib/names";
import { usePortfolio } from "@/stores/portfolio";
import { shares } from "./positions";

/** Stock, quantity and price paid. A stock you already own is averaged in. */
export function HoldingForm({ onAdded }: { onAdded: () => void }) {
  const holdings = usePortfolio((s) => s.holdings);
  const add = usePortfolio((s) => s.add);
  const [stock, setStock] = useState<{ symbol: string; name: string } | null>(null);
  const [qtyText, setQty] = useState("");
  const [priceText, setPrice] = useState("");
  const [round, setRound] = useState(0);
  const [done, setDone] = useState("");

  const qty = Number(qtyText);
  const price = Number(priceText);
  const valid = !!stock && qty > 0 && price > 0;
  const owned = stock && holdings.find((h) => h.symbol === stock.symbol);

  let note = done || "If you already own the stock, the new shares are averaged into it. Holdings are saved only in this browser.";
  if (owned) {
    note = `You already hold ${shares(owned.qty)} at ${fmtInr(owned.avgPrice)}.`;
    if (valid) {
      const total = owned.qty + qty;
      note += ` This makes it ${shares(total)} at ${fmtInr((owned.qty * owned.avgPrice + qty * price) / total)}.`;
    }
  }

  return (
    <>
      <form
        className="filters my-0"
        onSubmit={(e) => {
          e.preventDefault();
          if (!stock || !valid) return;
          add({ symbol: stock.symbol, qty, avgPrice: price });
          onAdded();
          setDone(`Added ${shares(qty)} of ${companyName(stock.symbol, stock.name)}.`);
          setStock(null);
          setQty("");
          setPrice("");
          setRound((r) => r + 1);
        }}
      >
        <SymbolPicker
          key={round}
          keep
          label="Stock"
          className="wideq min-[821px]:w-72"
          onPick={(symbol, name) => {
            setStock({ symbol, name });
            setDone("");
          }}
          onClear={() => setStock(null)}
        />
        <label className="field min-[821px]:w-32">
          Quantity
          <input type="number" inputMode="numeric" min="1" step="1" value={qtyText} onChange={(e) => setQty(e.target.value)} />
        </label>
        <label className="field min-[821px]:w-48">
          Average buy price, ₹
          <input type="number" inputMode="decimal" min="0.01" step="any" value={priceText} onChange={(e) => setPrice(e.target.value)} />
        </label>
        <button type="submit" className="btn dark wideq" disabled={!valid}>
          Add holding
        </button>
      </form>
      <p className="hint mt-4" role="status">
        {note}
      </p>
    </>
  );
}

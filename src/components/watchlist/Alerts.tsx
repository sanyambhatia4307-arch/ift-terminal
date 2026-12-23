"use client";

import { Fragment, useState } from "react";
import { FlashValue } from "@/components/ui/flash";
import { NameCell, stockHref } from "@/components/ui/link-row";
import { Section } from "@/components/ui/section";
import type { LiveQuotes } from "@/components/portfolio/live";
import { RemoveCell, RemovedRow, ROW_WITH_X } from "@/components/portfolio/remove";
import { fmt } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useAlerts, type PriceAlert } from "@/stores/alerts";
import { nameOf } from "./name";

export interface AlertState extends PriceAlert {
  name: string;
  last?: number;
  reached: boolean;
}

const passed = (a: Pick<PriceAlert, "direction" | "price">, last: number) =>
  a.direction === "above" ? last >= a.price : last <= a.price;

/** Each alert against the latest price, the reached ones first. */
export function alertStates(alerts: PriceAlert[], live: LiveQuotes): AlertState[] {
  return alerts
    .map((a) => {
      const q = live.of(a.symbol);
      return { ...a, name: nameOf(a.symbol, q?.name), last: q?.last, reached: !!q && passed(a, q.last) };
    })
    .sort((a, b) => Number(b.reached) - Number(a.reached));
}

function AlertForm({ symbols, live }: { symbols: string[]; live: LiveQuotes }) {
  const add = useAlerts((s) => s.add);
  const [picked, setPicked] = useState("");
  const [direction, setDirection] = useState<PriceAlert["direction"]>("above");
  const [text, setText] = useState("");

  // A stock you stopped following is no longer a choice.
  const symbol = symbols.includes(picked) ? picked : "";
  const price = Number(text);
  const last = live.of(symbol)?.last;
  const now = symbol && last !== undefined ? `${nameOf(symbol, live.of(symbol)?.name)} is at ${fmt(last)} now.` : "";
  const already = now && price > 0 && last !== undefined && passed({ direction, price }, last);

  return (
    <form
      className="grid grid-cols-2 gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!symbol || !(price > 0)) return;
        add({ symbol, direction, price });
        setPicked("");
        setText("");
      }}
    >
      <label className="field col-span-2">
        Stock you follow
        <select value={symbol} onChange={(e) => setPicked(e.target.value)}>
          <option value="">Choose a stock</option>
          {symbols.map((s) => (
            <option key={s} value={s}>
              {nameOf(s, live.of(s)?.name)}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        When the price is
        <select value={direction} onChange={(e) => setDirection(e.target.value as PriceAlert["direction"])}>
          <option value="above">at or above</option>
          <option value="below">at or below</option>
        </select>
      </label>
      <label className="field">
        Price
        <input type="number" inputMode="decimal" min="0.01" step="any" value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <p className="cap col-span-2 min-h-5" role="status">
        {now || "Choose a stock to see its price now."}
        {already && " That price is already reached."}
      </p>
      <button type="submit" className="btn dark col-span-2 min-[821px]:justify-self-start" disabled={!symbol || !(price > 0)}>
        Set alert
      </button>
    </form>
  );
}

/** Set a price to watch for, and see which ones have been reached. */
export function Alerts({ symbols, states, live }: { symbols: string[]; states: AlertState[]; live: LiveQuotes }) {
  const add = useAlerts((s) => s.add);
  const remove = useAlerts((s) => s.remove);
  const [removed, setRemoved] = useState<{ alert: PriceAlert; name: string; at: number } | null>(null);
  const undo = () => {
    if (removed) add({ symbol: removed.alert.symbol, direction: removed.alert.direction, price: removed.alert.price });
    setRemoved(null);
  };
  const gone = removed && <RemovedRow span={5} name={removed.name} onUndo={undo} />;

  return (
    <section className="row stop" id="alerts">
      <div className="c5">
        <div className="hd">
          <h2>Price alerts</h2>
        </div>
        <p className="hint mb-6">
          Alerts are checked only while this page is open, each time prices refresh. We cannot notify you when it is closed. If the
          price moves back, the alert goes back to waiting.
        </p>
        {symbols.length > 0 && <AlertForm symbols={symbols} live={live} />}
      </div>
      <div className="c7">
        {states.length === 0 && !removed ? (
          <p className="hint">You have no alerts. Choose a stock and a price, and it will be marked here once the price gets there.</p>
        ) : (
          <div className="scrollx">
            <table className="t">
              <thead>
                <tr>
                  <th scope="col">Stock</th>
                  <th scope="col">Alert</th>
                  <th scope="col">Price now</th>
                  <th scope="col">State</th>
                  <th scope="col">
                    <span className="sr-only">Remove</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {states.map((a, i) => {
                  const rule = `${a.direction === "above" ? "Above" : "Below"} ${fmt(a.price)}`;
                  return (
                    <Fragment key={a.id}>
                      {removed?.at === i && gone}
                      <tr className={ROW_WITH_X}>
                        <NameCell href={stockHref(a.symbol)} name={a.name} phone={rule} />
                        <td>{rule}</td>
                        <td className="c-p">
                          <FlashValue value={a.last}>{a.last === undefined && live.waiting ? "…" : fmt(a.last)}</FlashValue>
                        </td>
                        <td className="c-c">
                          {a.reached ? (
                            <span className={cn("tag", a.direction === "above" ? "up" : "down")}>Reached</span>
                          ) : (
                            <span className="text-second">
                              {a.last !== undefined
                                ? `${fmt(Math.abs(a.price / a.last - 1) * 100, 1)}% away`
                                : live.waiting
                                  ? "Checking…"
                                  : "Price did not load"}
                            </span>
                          )}
                        </td>
                        <RemoveCell
                          label={`Remove the ${a.name} alert, ${rule.toLowerCase()}`}
                          onRemove={() => {
                            remove(a.id);
                            setRemoved({ alert: a, name: `the ${a.name} alert`, at: i });
                          }}
                        />
                      </tr>
                    </Fragment>
                  );
                })}
                {removed && removed.at >= states.length && gone}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}

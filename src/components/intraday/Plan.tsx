import type { IntradayAnalysis } from "@/lib/analysis/intraday-types";
import { fmt, fmtInr } from "@/lib/format";

/** The plan in words, its numbers beside it, and the warning in plain sight. */
export function Plan({ a }: { a: IntradayAnalysis }) {
  const p = a.plan;
  const call =
    p.direction === "LONG" ? `Buy above ${fmt(p.entry)}` : p.direction === "SHORT" ? `Sell below ${fmt(p.entry)}` : "Wait";

  return (
    <div className="row first">
      <section className="c7">
        <h2 className="mb-3 text-[19px]">{a.marketOpen ? "The plan now" : "The plan for the next session"}</h2>
        <p className="call">{call}</p>
        <p className="read">{a.biasReason}</p>
        <p className="hint mt-4">{p.comment}</p>
        <p className="mt-6 max-w-[62ch] border-t border-rule pt-4 text-[17px] leading-normal text-pretty">
          <b className="font-medium">This is a mechanical rule for learning, not investment advice.</b> It runs on free,
          delayed prices and knows nothing about the news or about you. The risk is high: futures, and options you sell,
          can lose more than you put in.
        </p>
      </section>
      <section className="c5" aria-label="Numbers of the plan">
        {p.direction === "WAIT" ? <WaitNumbers a={a} /> : <TradeNumbers a={a} />}
      </section>
    </div>
  );
}

/** No side yet, so both ways out of the middle band are shown. */
function WaitNumbers({ a }: { a: IntradayAnalysis }) {
  const p = a.plan;
  return (
    <>
      <div className="scrollx">
        <table className="t keep">
          <thead>
            <tr>
              <th scope="col">
                <span className="sr-only">Step</span>
              </th>
              <th scope="col">Buy signal</th>
              <th scope="col">Sell signal</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">Bar closes</th>
              <td>above {fmt(p.entry)}</td>
              <td>below {fmt(p.stop)}</td>
            </tr>
            <tr>
              <th scope="row">Target 1</th>
              <td>{fmt(p.target1)}</td>
              <td>{fmt(a.levels.s1)}</td>
            </tr>
            <tr>
              <th scope="row">Target 2</th>
              <td>{fmt(p.target2)}</td>
              <td>{fmt(a.levels.s2)}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <dl className="list mt-4">
        <Item name="Trade with" value={p.instrument} />
        <Item name="At risk on a buy signal" value={`${fmt(p.riskPoints)} points`} />
        <Item name="To gain by target 1" value={`${fmt(p.rewardPoints)} points`} />
        <Item name="Reward to risk" value={p.rrRatio ? `${fmt(p.rrRatio, 1)} to 1` : "n/a"} />
        <Item name="Lot size" value={fmt(p.lotSize, 0)} />
      </dl>
      {p.rrRatio > 5 && (
        <p className="cap mt-3">
          The reward looks large only because the middle band is {fmt(p.riskPoints)} points wide. The price can cross that
          in moments, so it is not a sign of a good trade.
        </p>
      )}
      <LotNote />
    </>
  );
}

function TradeNumbers({ a }: { a: IntradayAnalysis }) {
  const p = a.plan;
  const way = p.direction === "SHORT" ? -1 : 1;
  // On a strong day the price can already be beyond a target.
  const passed = (target: number) => way * (target - p.entry) <= 0;
  const profit = (target: number, value: number) => (passed(target) ? "Already passed" : fmtInr(value, 0));
  const second = p.target2 !== p.target1;
  return (
    <>
      <dl className="list">
        <Item name="Trade with" value={p.instrument} />
        <Item name={way > 0 ? "Buy above" : "Sell below"} value={fmt(p.entry)} />
        <Item name="Stop, where you get out" value={fmt(p.stop)} />
        <Item name="Target 1" value={fmt(p.target1)} />
        <Item name="Target 2" value={second ? fmt(p.target2) : "None left"} />
        <Item name="Points at risk" value={fmt(p.riskPoints)} />
        <Item name="Points to gain by target 1" value={passed(p.target1) ? "None left" : fmt(p.rewardPoints)} />
        <Item name="Reward to risk" value={passed(p.target1) || !p.rrRatio ? "n/a" : `${fmt(p.rrRatio, 1)} to 1`} />
      </dl>
      <h3 className="mt-6 mb-1">One lot of {fmt(p.lotSize, 0)}</h3>
      <dl className="list">
        <Item name="Profit at target 1" value={profit(p.target1, p.profitAtT1PerLot)} />
        {second && <Item name="Profit at target 2" value={profit(p.target2, p.profitAtT2PerLot)} />}
        <Item name="Loss at the stop" value={fmtInr(-p.lossAtStopPerLot, 0)} />
      </dl>
      {passed(p.target1) && (
        <p className="cap mt-3">The price has already gone past target 1, so this plan came too late to follow.</p>
      )}
      <LotNote futures />
    </>
  );
}

function LotNote({ futures = false }: { futures?: boolean }) {
  return (
    <p className="cap mt-3">
      {futures &&
        "Profit and loss are for futures, before costs. An option moves by less. In a fast market you can get out at a worse price than the stop, so the loss can be larger. "}
      The exchanges change lot sizes, so check yours with your broker.
    </p>
  );
}

function Item({ name, value }: { name: string; value: React.ReactNode }) {
  return (
    <div>
      <dt>{name}</dt>
      <dd>{value}</dd>
    </div>
  );
}

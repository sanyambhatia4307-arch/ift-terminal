"use client";

import { Section } from "@/components/ui/section";
import { SkeletonRows } from "@/components/ui/skeleton";
import { usePulse } from "@/hooks/queries";
import { fmt, fmtChange } from "@/lib/format";
import { cn } from "@/lib/utils";

const longDay = (date: string) => date.replace(/-\d{4}$/, "").replace("-", " ");

/** What foreign and domestic funds bought and sold on the last reported day. */
export function MoneyFlows() {
  const { data, isLoading } = usePulse();
  const flows = data?.flows ?? [];
  const rows = [
    { key: "FII", name: "Foreign funds", note: "FII and FPI", flow: flows.find((f) => f.category.startsWith("FII")) },
    { key: "DII", name: "Domestic funds", note: "DII", flow: flows.find((f) => f.category === "DII") },
  ].filter((r) => r.flow);
  const max = Math.max(1, ...rows.map((r) => Math.abs(r.flow!.netValue)));

  return (
    <Section
      title="Fund flows"
      hint={rows.length ? `Shares bought and sold by large funds on ${longDay(rows[0].flow!.date)}, in ₹ crore.` : undefined}
    >
      {isLoading ? (
        <SkeletonRows rows={2} height={62} />
      ) : rows.length === 0 ? (
        <p className="hint">The exchange has not sent the fund figures yet. They come out each evening after trading.</p>
      ) : (
        <table className="t keep roomy">
          <thead>
            <tr>
              <th scope="col">Who</th>
              <th scope="col">Bought</th>
              <th scope="col">Sold</th>
              <th scope="col">Difference</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ key, name, note, flow }) => {
              const net = flow!.netValue;
              return (
                <tr key={key}>
                  <th scope="row">
                    <span className="nm block">{name}</span>
                    <span className="cap block">{note}</span>
                  </th>
                  <td>{fmt(flow!.buyValue, 0)}</td>
                  <td>{fmt(flow!.sellValue, 0)}</td>
                  <td className={cn(net < 0 ? "down" : "up")}>
                    <span className="block font-medium">{fmtChange(net, 0)}</span>
                    <span className="flowbar" aria-hidden>
                      <i style={{ width: `${(Math.abs(net) / max) * 100}%` }} />
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </Section>
  );
}

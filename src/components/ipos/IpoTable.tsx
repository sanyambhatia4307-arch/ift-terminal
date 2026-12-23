"use client";

import { useState } from "react";
import type { Ipo } from "@/app/api/ipos/route";
import { Dossier, VIEW } from "@/components/ipos/Dossier";
import { ExpandRow } from "@/components/ui/expand-row";
import { Section } from "@/components/ui/section";

const CELL = "tl whitespace-normal pr-3";

/** The label a cell needs on a phone, where the column heads are gone. */
const Phone = ({ children }: { children: React.ReactNode }) => (
  <span className="hidden text-second max-[821px]:inline">{children}: </span>
);

/** One row per company. Each opens to its full notes, and several can stay open to compare. */
export function IpoTable({ ipos, checked }: { ipos: Ipo[]; checked: string }) {
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const all = open.size === ipos.length;
  const toggle = (id: string) =>
    setOpen((now) => {
      const next = new Set(now);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  return (
    <Section
      title="Still to list"
      right={
        <button type="button" className="more" onClick={() => setOpen(all ? new Set() : new Set(ipos.map((i) => i.id)))}>
          {all ? "Close all" : "Open all"}
        </button>
      }
      hint="Open a company for its headlines, the full facts and the risks in its draft filing."
    >
      <table className="t min-[821px]:table-fixed [&>tbody>tr.opens>td]:whitespace-normal [&>tbody>tr.opens>td]:py-3.5 [&>tbody>tr.opens>td]:align-top">
        <colgroup>
          <col style={{ width: "21%" }} />
          <col style={{ width: "15%" }} />
          <col style={{ width: "18%" }} />
          <col style={{ width: "18%" }} />
          <col style={{ width: "19%" }} />
          <col style={{ width: "9%" }} />
        </colgroup>
        <thead>
          <tr>
            <th scope="col">Company</th>
            <th scope="col" className="tl">Sector</th>
            <th scope="col" className="tl">Issue size</th>
            <th scope="col" className="tl">Valuation</th>
            <th scope="col" className="tl">Status on {checked}</th>
            <th scope="col" className="tl">First day</th>
          </tr>
        </thead>
        <tbody>
          {ipos.map((ipo) => (
            <ExpandRow
              key={ipo.id}
              name={ipo.company}
              phone={ipo.sector}
              open={open.has(ipo.id)}
              onToggle={() => toggle(ipo.id)}
              span={6}
              cells={
                <>
                  <td className={`${CELL} text-second`}>{ipo.sector}</td>
                  <td className={`${CELL} c-x`}>
                    <Phone>Issue size</Phone>
                    {ipo.issueSize}
                  </td>
                  <td className={`${CELL} c-x`}>
                    <Phone>Valuation</Phone>
                    {ipo.valuation}
                  </td>
                  <td className={`${CELL} c-x`}>
                    <Phone>Status on {checked}</Phone>
                    {ipo.status}
                  </td>
                  <td className="tl c-c font-medium">{VIEW[ipo.gainSentiment]}</td>
                </>
              }
            >
              <Dossier ipo={ipo} checked={checked} />
            </ExpandRow>
          ))}
        </tbody>
      </table>
    </Section>
  );
}

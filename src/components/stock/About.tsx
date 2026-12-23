"use client";

import { useState } from "react";
import { Section } from "@/components/ui/section";
import { useFundamentals } from "@/hooks/queries";
import { sectorLabel } from "@/lib/names";
import { cn } from "@/lib/utils";

export function About({ symbol, className }: { symbol: string; className?: string }) {
  const { data: f } = useFundamentals(symbol);
  const [open, setOpen] = useState(false);
  if (!f?.summary && !f?.industry) return null;
  return (
    <Section title="About the company" className={className}>
      {f.sector && (
        <p className="nm mb-2">
          {sectorLabel(f.sector)}
          {f.industry && f.industry !== f.sector ? `, ${f.industry.toLowerCase()}` : ""}
        </p>
      )}
      {f.summary && (
        <>
          <p className={cn("hint", !open && "line-clamp-6")}>{f.summary}</p>
          <button type="button" className="more mt-2" aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? "Show less" : "Read all"}
          </button>
        </>
      )}
    </Section>
  );
}

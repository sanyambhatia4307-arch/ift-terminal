"use client";

import { useState } from "react";

export interface GlossaryTerm {
  term: string;
  /** First sentence of the full explanation */
  short: string;
  id: string;
}

/** Every concept from A to Z, with one box to narrow the list. */
export function Glossary({ terms }: { terms: GlossaryTerm[] }) {
  const [q, setQ] = useState("");
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const found = terms.filter((t) => {
    const text = `${t.term} ${t.short}`.toLowerCase();
    return words.every((w) => text.includes(w));
  });
  const letters = [...new Set(found.map((t) => t.term[0].toUpperCase()))];

  return (
    <>
      <div className="mt-6 flex flex-wrap items-end gap-x-6 gap-y-2">
        <label className="field w-full max-w-[340px]">
          Find a concept
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="cash, beta, open interest"
            autoComplete="off"
          />
        </label>
        <p className="cap leading-[44px] max-[821px]:leading-normal" role="status">
          {found.length === terms.length ? `${terms.length} concepts` : `${found.length} of ${terms.length} concepts`}
        </p>
      </div>
      {!found.length && (
        <p className="mt-8 max-w-[60ch] text-[17px]">No concept matches that. Try a shorter word, such as margin or trend.</p>
      )}
      <div className="mt-6">
        {letters.map((letter) => (
          <div key={letter} className="grid grid-cols-[44px_minmax(0,1fr)] border-t border-rule py-4 max-[821px]:grid-cols-[30px_minmax(0,1fr)]">
            <h3>{letter}</h3>
            <ul className="grid grid-cols-2 gap-x-10 gap-y-3 max-[1100px]:grid-cols-1">
              {found
                .filter((t) => t.term[0].toUpperCase() === letter)
                .map((t) => (
                  <li key={t.id}>
                    <a href={`#${t.id}`} className="group block min-h-11">
                      <span className="font-medium underline decoration-[var(--axis)] underline-offset-4 group-hover:decoration-current">
                        {t.term}
                      </span>
                      <span className="mt-0.5 block text-[14px] leading-snug text-second">{t.short}</span>
                    </a>
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </div>
    </>
  );
}

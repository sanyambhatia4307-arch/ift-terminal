"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { useSymbolSearch } from "@/hooks/queries";
import { tidyName } from "@/lib/names";
import { cn } from "@/lib/utils";

/** NSE listings end in .NS in the search feed. The app uses the bare symbol. */
const NSE = /\.NS$/;

/**
 * Find a stock by company name or symbol. Picking one calls onPick with the
 * bare symbol. With `keep`, the box goes on showing the choice, which suits a
 * form; give it a new `key` to clear it. Without it, the box empties itself.
 */
export function SymbolPicker({
  label,
  placeholder = "Company or symbol",
  onPick,
  onClear,
  keep = false,
  exclude,
  disabled,
  className,
}: {
  label: string;
  placeholder?: string;
  onPick: (symbol: string, name: string) => void;
  /** Called when a kept choice is edited, so the form can drop it */
  onClear?: () => void;
  keep?: boolean;
  /** Symbols that are already on the page */
  exclude?: string[];
  disabled?: boolean;
  className?: string;
}) {
  const id = useId();
  const [text, setText] = useState("");
  const [picked, setPicked] = useState(false);
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(0);

  // Wait for a short pause in typing before asking.
  const [query, setQuery] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setQuery(picked ? "" : text.trim()), 180);
    return () => clearTimeout(t);
  }, [text, picked]);
  const { data, isFetching } = useSymbolSearch(query);

  const options = useMemo(() => {
    const seen = new Set(exclude ?? []);
    const list: Array<{ symbol: string; name: string }> = [];
    for (const r of query.length >= 2 ? (data ?? []) : []) {
      const symbol = r.symbol.replace(NSE, "");
      if (!NSE.test(r.symbol) || seen.has(symbol)) continue;
      seen.add(symbol);
      list.push({ symbol, name: tidyName(r.name, symbol) });
      if (list.length === 7) break;
    }
    return list;
  }, [data, exclude, query]);
  useEffect(() => setAt(0), [options]);

  const show = open && !picked && query.length >= 2 && (options.length > 0 || !isFetching);

  const pick = (o: { symbol: string; name: string }) => {
    onPick(o.symbol, o.name);
    setText(keep ? (o.name === o.symbol ? o.symbol : `${o.name} (${o.symbol})`) : "");
    setPicked(keep);
    setOpen(false);
  };

  return (
    <div className={cn("field picker", className)}>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        value={text}
        disabled={disabled}
        placeholder={placeholder}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        role="combobox"
        aria-expanded={show}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={show && options[at] ? `${id}-${at}` : undefined}
        onChange={(e) => {
          setText(e.target.value);
          if (picked) onClear?.();
          setPicked(false);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (e.key === "Escape") return setOpen(false);
          if (picked) return;
          if ((e.key === "ArrowDown" || e.key === "ArrowUp") && options.length) {
            e.preventDefault();
            setOpen(true);
            setAt((i) => (i + (e.key === "ArrowDown" ? 1 : options.length - 1)) % options.length);
          } else if (e.key === "Enter") {
            // Enter chooses here; it submits the form only once a stock is chosen.
            e.preventDefault();
            if (show && options[at]) pick(options[at]);
          }
        }}
      />
      {show && (
        <ul id={`${id}-list`} role="listbox" aria-label={label}>
          {options.map((o, i) => (
            <li
              key={o.symbol}
              id={`${id}-${i}`}
              role="option"
              aria-selected={i === at}
              onPointerEnter={() => setAt(i)}
              onPointerDown={(e) => {
                e.preventDefault(); // keep focus in the box
                pick(o);
              }}
            >
              <span className="truncate">{o.name}</span>
              <small>{o.symbol}</small>
            </li>
          ))}
          {!options.length && (
            <li role="option" aria-selected={false} aria-disabled className="!cursor-default !font-normal">
              No NSE stock matches. Check the spelling.
            </li>
          )}
        </ul>
      )}
    </div>
  );
}

"use client";

import { useId } from "react";
import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";

/**
 * A table row that opens a part under it. The name is a real button, and a
 * click anywhere on the row does the same. `cells` are the <td> after the name.
 */
export function ExpandRow({
  name,
  detail,
  phone,
  open,
  onToggle,
  span,
  cells,
  children,
}: {
  name: React.ReactNode;
  detail?: React.ReactNode;
  /** Second line under the name on phones */
  phone?: React.ReactNode;
  open: boolean;
  onToggle: () => void;
  /** Number of columns in the table */
  span: number;
  cells: React.ReactNode;
  /** Shown while open, and only then mounted */
  children: React.ReactNode;
}) {
  const id = useId();
  return (
    <>
      <tr
        className={cn("opens", open && "on")}
        onClick={(e) => {
          if (!(e.target as HTMLElement).closest("a,button,input,select,label")) onToggle();
        }}
      >
        <td className="c-n">
          <button type="button" className="toggle" aria-expanded={open} aria-controls={open ? id : undefined} onClick={onToggle}>
            <span className="nm">{name}</span>
            {detail && <small className="dk">{detail}</small>}
            <Icon name="chevron" size={18} />
          </button>
          {phone && <small className="ph">{phone}</small>}
        </td>
        {cells}
      </tr>
      {open && (
        <tr className="part-row">
          <td colSpan={span} id={id}>
            {children}
          </td>
        </tr>
      )}
    </>
  );
}

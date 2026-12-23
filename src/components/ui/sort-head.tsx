"use client";

import { Tri } from "@/components/ui/icon";

export interface Sort<K extends string> {
  key: K;
  asc: boolean;
}

/** A column heading that sorts its table. */
export function SortHead<K extends string>({
  id,
  sort,
  onSort,
  title,
  className,
  children,
}: {
  id: K;
  sort: Sort<K> | null;
  onSort: (id: K) => void;
  title: string;
  className?: string;
  children: React.ReactNode;
}) {
  const on = sort?.key === id;
  return (
    <th scope="col" className={className} aria-sort={on ? (sort.asc ? "ascending" : "descending") : undefined}>
      <button type="button" title={title} onClick={() => onSort(id)}>
        {children}
        {on && <Tri value={sort.asc ? 1 : -1} />}
      </button>
    </th>
  );
}

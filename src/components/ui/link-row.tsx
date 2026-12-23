"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { startRouteProgress } from "@/components/shell/RouteProgress";

/** A table row that opens a page wherever it is clicked. The name inside stays a real link. */
export function LinkRow({ href, children, ...rest }: { href: string } & React.ComponentProps<"tr">) {
  const router = useRouter();
  return (
    <tr
      data-go=""
      {...rest}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest("a,button,input,select,label")) return;
        if (e.metaKey || e.ctrlKey) {
          window.open(href, "_blank", "noopener");
          return;
        }
        startRouteProgress();
        router.push(href);
      }}
    >
      {children}
    </tr>
  );
}

/** First cell of a list: the name, a quiet detail, and a second line used on phones. */
export function NameCell({
  href,
  name,
  detail,
  phone,
}: {
  href?: string;
  name: string;
  detail?: React.ReactNode;
  phone?: React.ReactNode;
}) {
  return (
    <td className="c-n">
      {href ? (
        <Link className="nm" href={href} prefetch={false}>
          {name}
        </Link>
      ) : (
        <span className="nm">{name}</span>
      )}
      {detail && <small className="dk">{detail}</small>}
      {phone && <small className="ph">{phone}</small>}
    </td>
  );
}

export const stockHref = (symbol: string) => `/stock/${encodeURIComponent(symbol)}`;

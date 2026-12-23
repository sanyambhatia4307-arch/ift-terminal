import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/shell/PageHeader";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <>
      <PageHeader title="Page not found" subtitle="The address may have a typo, or the page has moved." />
      <div className="ground wrap">
        <div className="mt-11 flex flex-wrap gap-3">
          <Link className="btn dark" href="/">
            Go to today&apos;s market
          </Link>
          <Link className="btn" href="/screener">
            Open the screener
          </Link>
        </div>
      </div>
    </>
  );
}

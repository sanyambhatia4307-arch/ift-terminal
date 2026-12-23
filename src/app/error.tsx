"use client";

import Link from "next/link";
import { useEffect } from "react";
import { PageHeader } from "@/components/shell/PageHeader";

/** Shown in place of a page that failed. The menus around it keep working. */
export default function PageError({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => console.error(error), [error]);

  return (
    <>
      <PageHeader title="This page stopped working" subtitle="Something in it failed. Your holdings and lists are safe in this browser." />
      <div className="ground wrap">
        <div className="mt-11 flex flex-wrap gap-3">
          <button type="button" className="btn dark" onClick={reset}>
            Try again
          </button>
          <Link className="btn" href="/">
            Go to today&apos;s market
          </Link>
        </div>
      </div>
    </>
  );
}

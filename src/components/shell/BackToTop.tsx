"use client";

import { ArrowUp } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { scrollRoot } from "@/components/shell/events";
import { cn } from "@/lib/utils";

/** Appears once you are well down a long page; one tap returns to the top. */
export function BackToTop() {
  const pathname = usePathname();
  const [show, setShow] = useState(false);

  useEffect(() => {
    const root = scrollRoot();
    if (!root) return;
    const onScroll = () => setShow(root.scrollTop > 900);
    onScroll();
    root.addEventListener("scroll", onScroll, { passive: true });
    return () => root.removeEventListener("scroll", onScroll);
  }, [pathname]);

  return (
    <button
      onClick={() => scrollRoot()?.scrollTo({ top: 0, behavior: "smooth" })}
      aria-label="Back to top"
      tabIndex={show ? 0 : -1}
      className={cn(
        "fixed right-3 z-30 flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card/95 text-muted-foreground shadow-lg backdrop-blur-md transition-all duration-200 hover:border-primary/50 hover:text-primary",
        "bottom-[calc(4.25rem+env(safe-area-inset-bottom))] md:bottom-4 md:right-4",
        show ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-2 opacity-0"
      )}
    >
      <ArrowUp className="h-4 w-4" />
    </button>
  );
}

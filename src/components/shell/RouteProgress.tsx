"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const START_EVENT = "ift:route-start";

/** Call before a programmatic router.push so the bar shows for it too. */
export function startRouteProgress() {
  window.dispatchEvent(new Event(START_EVENT));
}

/**
 * A thin line along the top edge while the next page loads, so a click always
 * gets an answer at once. It takes the header's text colour: white over the
 * sky, ink once the header is solid.
 */
export function RouteProgress() {
  const pathname = usePathname();
  const [phase, setPhase] = useState<"idle" | "loading" | "done">("idle");
  const first = useRef(true);

  useEffect(() => {
    const start = () => setPhase("loading");
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement | null)?.closest("a");
      if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname) return; // same page or a #hash jump
      start();
    };
    // Before the link itself handles the click, because it cancels the browser's own navigation.
    document.addEventListener("click", onClick, true);
    window.addEventListener(START_EVENT, start);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener(START_EVENT, start);
    };
  }, []);

  // The new route has rendered: finish the bar.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setPhase((p) => (p === "loading" ? "done" : p));
  }, [pathname]);

  useEffect(() => {
    if (phase === "done") {
      const t = setTimeout(() => setPhase("idle"), 450);
      return () => clearTimeout(t);
    }
    if (phase === "loading") {
      const t = setTimeout(() => setPhase("done"), 12000); // never hang
      return () => clearTimeout(t);
    }
  }, [phase]);

  if (phase === "idle") return null;
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[3px]">
      <div
        className="h-full origin-left bg-current"
        style={
          phase === "loading"
            ? { animation: "route-progress 8s cubic-bezier(0.1, 0.6, 0.3, 1) forwards" }
            : { transform: "scaleX(1)", opacity: 0, transition: "opacity 300ms ease 120ms" }
        }
      />
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { scrollMode } from "@/components/shell/events";
import { Icon } from "@/components/ui/icon";

/** Appears well down a long page, as soon as you start to scroll back up. It stays out of the way while reading on. */
export function BackToTop() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < 6) return;
      setShow(y < last && y > 1400);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <button
      type="button"
      className="totop"
      data-off={show ? undefined : ""}
      aria-label="Back to top"
      aria-hidden={!show}
      tabIndex={show ? 0 : -1}
      onClick={() => window.scrollTo({ top: 0, behavior: scrollMode() })}
    >
      <Icon name="arrowUp" size={20} />
    </button>
  );
}

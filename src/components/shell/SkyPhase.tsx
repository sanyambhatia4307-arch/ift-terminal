"use client";

import { useEffect } from "react";
import { useMarketStatus } from "@/hooks/queries";
import { skyPhase } from "@/lib/session";

/** Keeps the sky in step with the session. A trading holiday stays at dusk. */
export function SkyPhase() {
  const { data } = useMarketStatus();
  const isOpen = data?.isOpen;
  useEffect(() => {
    const paint = () => {
      document.documentElement.dataset.sky = skyPhase(isOpen);
    };
    paint();
    const id = setInterval(paint, 60_000);
    return () => clearInterval(id);
  }, [isOpen]);
  return null;
}

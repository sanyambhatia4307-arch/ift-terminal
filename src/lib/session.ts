/** Which part of the trading day it is in India, and the sky that goes with it. */

export type SkyPhase = "dawn" | "day" | "dusk";

const IST_OFFSET_MS = 19_800_000;
const OPEN = 9 * 60 + 15;
const CLOSE = 15 * 60 + 30;
const FIRST_LIGHT = 6 * 60;

export function istNow(now = Date.now()) {
  const d = new Date(now + IST_OFFSET_MS);
  const day = d.getUTCDay();
  return { weekday: day > 0 && day < 6, minutes: d.getUTCHours() * 60 + d.getUTCMinutes() };
}

/** `isOpen` from the exchange wins; until it is known the clock decides. */
export function skyPhase(isOpen: boolean | undefined, now = Date.now()): SkyPhase {
  const { weekday, minutes } = istNow(now);
  if (isOpen === true) return "day";
  if (weekday && minutes >= FIRST_LIGHT && minutes < OPEN) return "dawn";
  if (isOpen === undefined && weekday && minutes >= OPEN && minutes < CLOSE) return "day";
  return "dusk";
}

/** The same rule, inlined into the page so the first paint already has the right sky. */
export const SKY_SCRIPT = `(function(){try{var d=new Date(Date.now()+${IST_OFFSET_MS}),w=d.getUTCDay(),m=d.getUTCHours()*60+d.getUTCMinutes(),k=w>0&&w<6;document.documentElement.dataset.sky=k&&m>=${OPEN}&&m<${CLOSE}?"day":k&&m>=${FIRST_LIGHT}&&m<${OPEN}?"dawn":"dusk"}catch(e){}})()`;

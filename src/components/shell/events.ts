/** Lets any part of the shell (top row, phone dock) open the search box. */
export const OPEN_SEARCH_EVENT = "ift:open-search";

export function openSearch() {
  window.dispatchEvent(new Event(OPEN_SEARCH_EVENT));
}

/** Smooth unless the reader asked for less motion. */
export function scrollMode(): ScrollBehavior {
  return matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
}

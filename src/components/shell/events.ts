/** Lets any part of the shell (mobile tab bar, sidebar) open the command palette. */
export const OPEN_SEARCH_EVENT = "ift:open-search";

export function openSearch() {
  window.dispatchEvent(new Event(OPEN_SEARCH_EVENT));
}

/** The app scrolls inside <main>, not the window. */
export function scrollRoot(): HTMLElement | null {
  return document.querySelector("main");
}

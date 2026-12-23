export interface NavItem {
  href: string;
  label: string;
  /** One line shown in the menus and the search box. */
  hint: string;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

/** Single source of truth for navigation: top row, phone sheet, search and footer. */
export const NAV_GROUPS: NavGroup[] = [
  {
    label: "Overview",
    items: [
      { href: "/", label: "Today", hint: "The whole market on one page" },
      { href: "/markets", label: "Markets", hint: "Indices, movers and block deals" },
      { href: "/rotation", label: "Rotation", hint: "Which sectors are gaining strength" },
    ],
  },
  {
    label: "Research",
    items: [
      { href: "/screener", label: "Screener", hint: "Filter and rank stocks on value, quality, growth and momentum" },
      { href: "/compare", label: "Compare", hint: "Two to four stocks side by side" },
      { href: "/earnings", label: "Earnings", hint: "Result dates and past reactions" },
      { href: "/ipos", label: "IPOs", hint: "The pipeline, valuations and risk flags" },
      { href: "/news", label: "News", hint: "Indian market headlines by topic" },
    ],
  },
  {
    label: "Trading",
    items: [
      { href: "/intraday", label: "Intraday", hint: "Levels, a plan and the option chain for index trades" },
      { href: "/commodities", label: "Commodities", hint: "Gold, silver, crude and metals in rupees" },
    ],
  },
  {
    label: "Yours",
    items: [
      { href: "/portfolio", label: "Portfolio", hint: "Holdings, profit and risk" },
      { href: "/watchlist", label: "Watchlist", hint: "Stocks you follow and price alerts" },
    ],
  },
  {
    label: "Learn",
    items: [
      { href: "/guide", label: "Guide", hint: "How to use the terminal" },
      { href: "/methodology", label: "Methodology", hint: "How every number is worked out" },
    ],
  },
];

export const NAV: NavItem[] = NAV_GROUPS.flatMap((g) => g.items);

const byHref = (href: string) => NAV.find((n) => n.href === href)!;
const group = (label: string) => NAV_GROUPS.find((g) => g.label === label)!.items;

/** The top row on wide screens: three direct links, then three menus. */
export const TOP_LINKS: NavItem[] = ["/", "/markets", "/screener"].map(byHref);
export const TOP_MENUS: Array<{ label: string; groups: NavGroup[] }> = [
  {
    label: "Research",
    groups: [{ label: "", items: [byHref("/rotation"), ...group("Research").filter((i) => i.href !== "/screener")] }],
  },
  { label: "Trading", groups: [{ label: "", items: group("Trading") }] },
  {
    label: "Yours",
    groups: [
      { label: "", items: group("Yours") },
      { label: "Learn", items: group("Learn") },
    ],
  },
];

export function isActive(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

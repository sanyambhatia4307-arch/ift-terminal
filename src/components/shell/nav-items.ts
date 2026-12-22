import {
  BookOpen,
  Briefcase,
  CalendarClock,
  Coins,
  Crosshair,
  GitCompareArrows,
  Globe2,
  LayoutDashboard,
  ListChecks,
  Newspaper,
  Radar,
  Rocket,
  Sigma,
  Telescope,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  /** One line shown in the command palette. */
  hint?: string;
}

/** Single source of truth for navigation, grouped the way an analyst works. */
export const NAV_GROUPS: Array<{ label: string; items: NavItem[] }> = [
  {
    label: "Overview",
    items: [
      { href: "/", label: "Dashboard", icon: LayoutDashboard, hint: "Today's market at a glance" },
      { href: "/markets", label: "Markets", icon: Globe2, hint: "Breadth, heatmap, movers, sectors, deals" },
      { href: "/rotation", label: "Rotation", icon: Radar, hint: "Which sectors lead or lag the NIFTY 50" },
    ],
  },
  {
    label: "Research",
    items: [
      { href: "/screener", label: "Screener", icon: Telescope, hint: "Filter and rank stocks by value, quality, growth, momentum" },
      { href: "/compare", label: "Compare", icon: GitCompareArrows, hint: "Stocks side by side, rebased performance" },
      { href: "/earnings", label: "Earnings", icon: CalendarClock, hint: "Results calendar and past reactions" },
      { href: "/ipos", label: "IPOs", icon: Rocket, hint: "Pipeline, valuations and DRHP risk flags" },
      { href: "/news", label: "News", icon: Newspaper, hint: "Indian market headlines, every 5 min" },
    ],
  },
  {
    label: "Trading",
    items: [
      { href: "/intraday", label: "Intraday", icon: Crosshair, hint: "Pivots, CPR, trade plan and option OI" },
      { href: "/commodities", label: "Commodities", icon: Coins, hint: "Gold, silver, crude and more in rupees" },
    ],
  },
  {
    label: "Yours",
    items: [
      { href: "/portfolio", label: "Portfolio", icon: Briefcase, hint: "Live P&L, concentration and beta" },
      { href: "/watchlist", label: "Watchlist", icon: ListChecks, hint: "Your stocks, signals and price alerts" },
    ],
  },
];

export const GUIDE_ITEM: NavItem = { href: "/guide", label: "Guide", icon: BookOpen, hint: "How the terminal works" };
export const METHOD_ITEM: NavItem = { href: "/methodology", label: "Methodology", icon: Sigma, hint: "Every formula and financial concept explained" };

/** Reference pages shown below the main groups. */
export const REFERENCE_ITEMS: NavItem[] = [GUIDE_ITEM, METHOD_ITEM];

export const NAV: NavItem[] = [...NAV_GROUPS.flatMap((g) => g.items), ...REFERENCE_ITEMS];

export function isActive(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

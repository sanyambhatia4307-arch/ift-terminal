import Link from "next/link";
import { NAV_GROUPS } from "@/components/shell/nav-items";

export function Footer() {
  return (
    <footer className="foot">
      <div className="wrap">
        <div className="cols">
          {NAV_GROUPS.map((g) => (
            <div key={g.label}>
              <h3>{g.label}</h3>
              {g.items.map((i) => (
                <Link key={i.href} href={i.href}>
                  {i.label}
                </Link>
              ))}
            </div>
          ))}
        </div>
        <p>
          Prices can be up to 15 minutes late. For learning, not investment advice. Price charts are drawn with{" "}
          <a href="https://www.tradingview.com/" target="_blank" rel="noopener noreferrer">
            TradingView Lightweight Charts
          </a>
          .
        </p>
      </div>
    </footer>
  );
}

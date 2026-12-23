import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import { Providers } from "@/app/providers";
import { BackToTop } from "@/components/shell/BackToTop";
import { CommandSearch } from "@/components/shell/CommandSearch";
import { Dock } from "@/components/shell/Dock";
import { Footer } from "@/components/shell/Footer";
import { Header } from "@/components/shell/Header";
import { SkyPhase } from "@/components/shell/SkyPhase";
import { SKY_SCRIPT } from "@/lib/session";
import "./globals.css";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo" });

export const metadata: Metadata = {
  title: { default: "IFT, the Indian market on one page", template: "%s | IFT" },
  description:
    "Indian Financial Intelligence Terminal: live indices, movers, a stock screener, research on every company, results, news, a portfolio and a watchlist for Indian equities.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f4f6f8",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={archivo.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SKY_SCRIPT }} />
      </head>
      <body>
        <a className="skip" href="#main">
          Skip to the page
        </a>
        <Providers>
          <SkyPhase />
          <Header />
          <main id="main">{children}</main>
          <Footer />
          <Dock />
          <BackToTop />
          <CommandSearch />
        </Providers>
      </body>
    </html>
  );
}

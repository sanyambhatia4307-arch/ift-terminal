import type { Metadata, Viewport } from "next";
import { Geist, IBM_Plex_Mono, Instrument_Serif } from "next/font/google";
import { Providers } from "@/app/providers";
import { BackToTop } from "@/components/shell/BackToTop";
import { MobileTabBar } from "@/components/shell/MobileTabBar";
import { RouteProgress } from "@/components/shell/RouteProgress";
import { Sidebar } from "@/components/shell/Sidebar";
import { TickerTape } from "@/components/shell/TickerTape";
import { TopBar } from "@/components/shell/TopBar";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });
const serif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument-serif",
});
const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-mono",
});

export const metadata: Metadata = {
  title: "IFT · Indian Financial Intelligence Terminal",
  description:
    "Institutional-grade market intelligence terminal for Indian equities: live indices, movers, research, news and watchlists.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#161719",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geist.variable} ${plexMono.variable} ${serif.variable}`}>
      <body className="font-sans antialiased">
        <Providers>
          <RouteProgress />
          <div className="flex h-dvh flex-col overflow-hidden">
            <TopBar />
            <TickerTape />
            <div className="flex min-h-0 flex-1">
              <Sidebar />
              <main className="min-w-0 flex-1 overflow-y-auto pb-[calc(3.5rem+env(safe-area-inset-bottom))] md:pb-0">
                {children}
              </main>
            </div>
          </div>
          <MobileTabBar />
          <BackToTop />
        </Providers>
      </body>
    </html>
  );
}

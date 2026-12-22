import { ManagementCommentary } from "@/components/earnings/EarningsBrief";
import { AnalysisPanel } from "@/components/stock/AnalysisPanel";
import { Estimates } from "@/components/stock/Estimates";
import { Financials } from "@/components/stock/Financials";
import { KeyStats } from "@/components/stock/KeyStats";
import { PeerComps } from "@/components/stock/PeerComps";
import { PriceChart } from "@/components/stock/PriceChart";
import { SectionNav, type SectionLink } from "@/components/stock/SectionNav";
import { Shareholding } from "@/components/stock/Shareholding";
import { StockHeader } from "@/components/stock/StockHeader";
import { StockNews } from "@/components/stock/StockNews";
import { cn } from "@/lib/utils";

/** Order here is the reading order on phones and in the jump bar. */
const SECTIONS: SectionLink[] = [
  { id: "chart", label: "Chart" },
  { id: "score", label: "Score" },
  { id: "financials", label: "Financials" },
  { id: "estimates", label: "Estimates" },
  { id: "peers", label: "Peers" },
  { id: "shareholding", label: "Shareholding" },
  { id: "fundamentals", label: "Fundamentals" },
  { id: "commentary", label: "Commentary" },
  { id: "news", label: "News" },
];

const ORDER: Record<string, string> = {
  chart: "order-1",
  score: "order-2",
  financials: "order-3",
  estimates: "order-4",
  peers: "order-5",
  shareholding: "order-6",
  fundamentals: "order-7",
  commentary: "order-8",
  news: "order-9",
};

function Section({ id, className, children }: { id: string; className?: string; children: React.ReactNode }) {
  return (
    <section id={id} className={cn("scroll-mt-12 empty:hidden xl:order-none", ORDER[id], className)}>
      {children}
    </section>
  );
}

export default async function StockPage({
  params,
}: {
  params: Promise<{ symbol: string }>;
}) {
  const symbol = decodeURIComponent((await params).symbol).toUpperCase();

  return (
    <div className="space-y-2 p-2">
      <StockHeader symbol={symbol} />
      <SectionNav sections={SECTIONS} />
      {/* Below xl the two columns dissolve (display: contents) so the sections
          can be re-ordered into one reading column. */}
      <div className="grid grid-cols-1 items-stretch gap-2 xl:grid-cols-3">
        <div className="stagger contents xl:col-span-2 xl:flex xl:min-h-0 xl:flex-col xl:gap-2">
          <Section id="chart">
            <PriceChart symbol={symbol} />
          </Section>
          <Section id="financials">
            <Financials symbol={symbol} />
          </Section>
          <Section id="peers">
            <PeerComps symbol={symbol} />
          </Section>
          <Section id="commentary">
            <ManagementCommentary symbol={symbol} />
          </Section>
          <Section id="news" className="flex min-h-[180px] flex-1 flex-col">
            <StockNews symbol={symbol} className="min-h-[180px] flex-1" scrollable />
          </Section>
        </div>
        <div className="stagger contents xl:flex xl:min-h-0 xl:flex-col xl:gap-2">
          <Section id="score">
            <AnalysisPanel symbol={symbol} />
          </Section>
          <Section id="estimates">
            <Estimates symbol={symbol} />
          </Section>
          <Section id="shareholding">
            <Shareholding symbol={symbol} />
          </Section>
          <Section id="fundamentals" className="flex flex-1 flex-col">
            <KeyStats symbol={symbol} className="flex-1" />
          </Section>
        </div>
      </div>
    </div>
  );
}

import { BiggestMoves } from "@/components/market/BiggestMoves";
import { DayBrief } from "@/components/market/DayBrief";
import { HeatMap } from "@/components/market/HeatMap";
import { IndexTable } from "@/components/market/IndexTable";
import { NewsList } from "@/components/market/NewsList";
import { NextResults } from "@/components/market/NextResults";
import { SectorTable } from "@/components/market/SectorTable";
import { TodayHero } from "@/components/market/TodayHero";
import { TrendTable } from "@/components/market/TrendTable";
import { WatchTable } from "@/components/market/WatchTable";
import { WorldMarkets } from "@/components/market/WorldMarkets";

export default function TodayPage() {
  return (
    <>
      <TodayHero />
      <div className="ground wrap">
        <DayBrief />
        <div className="row">
          <div className="c7">
            <WatchTable />
          </div>
          <div className="c5">
            <BiggestMoves />
          </div>
        </div>
        <div className="row">
          <div className="c12">
            <HeatMap />
          </div>
        </div>
        <div className="row">
          <div className="c4">
            <SectorTable />
          </div>
          <div className="c8">
            <IndexTable />
          </div>
        </div>
        <div className="row">
          <div className="c8">
            <TrendTable />
          </div>
          <div className="c4">
            <NextResults />
          </div>
        </div>
        <div className="row">
          <div className="c7">
            <NewsList link />
          </div>
          <div className="c5">
            <WorldMarkets />
          </div>
        </div>
      </div>
    </>
  );
}

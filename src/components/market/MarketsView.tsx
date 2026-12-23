"use client";

import { AllIndices } from "@/components/market/AllIndices";
import { BiggestMoves } from "@/components/market/BiggestMoves";
import { Deals } from "@/components/market/Deals";
import { HeatMap } from "@/components/market/HeatMap";
import { MarketsHeader } from "@/components/market/MarketsHeader";
import { MoneyFlows } from "@/components/market/MoneyFlows";
import { SectorTable } from "@/components/market/SectorTable";
import { Unusual } from "@/components/market/Unusual";
import { WorldMarkets } from "@/components/market/WorldMarkets";
import { JumpBar } from "@/components/stock/JumpBar";

const LINKS = [
  { id: "map", label: "Map" },
  { id: "moves", label: "Moves and sectors" },
  { id: "world", label: "World and funds" },
  { id: "deals", label: "Large deals" },
  { id: "indices", label: "All indices" },
];

export function MarketsView() {
  return (
    <>
      <MarketsHeader />
      <JumpBar links={LINKS} />
      <div className="ground wrap">
        <div id="map" className="stop pt-8">
          <HeatMap />
        </div>
        <div className="row stop" id="moves">
          <div className="c7">
            <BiggestMoves count={8} />
          </div>
          <div className="c5">
            <SectorTable />
          </div>
        </div>
        <div className="row stop" id="world">
          <div className="c5">
            <WorldMarkets all />
          </div>
          <div className="c7 stack">
            <MoneyFlows />
            <Unusual />
          </div>
        </div>
        <div className="row">
          <div className="c12">
            <Deals />
          </div>
        </div>
        <div className="row">
          <div className="c12">
            <AllIndices />
          </div>
        </div>
      </div>
    </>
  );
}

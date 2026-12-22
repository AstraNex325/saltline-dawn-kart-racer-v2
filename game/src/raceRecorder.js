// Race recorder: the fish-market debrief. Lap splits, causeway laps, items,
// stalls and the tide margin are logged as they happen and graded at the
// market arch into the finish report the auctioneer reads out.

import { formatRaceTime } from "./randomSource.js";
import { freshnessGrade, freshnessLabel, catchPriceCoins } from "./freshnessModel.js";
import { tideHeightForLap, DROWNED_THRESHOLD_METRES } from "./tideModel.js";

export function createRaceRecorder(dawn) {
  return {
    dawn,
    lapTimes: [],
    causewayLaps: [],
    highRoadLaps: [],
    itemsUsed: [],
    stalls: 0,
    pitStops: 0,
    drifts: 0,
    bestLapSeconds: null,
  };
}

export function recordLap(recorder, lap, lapSeconds, route) {
  recorder.lapTimes.push(lapSeconds);
  if (route === "causeway") recorder.causewayLaps.push(lap);
  else recorder.highRoadLaps.push(lap);
  if (recorder.bestLapSeconds === null || lapSeconds < recorder.bestLapSeconds) {
    recorder.bestLapSeconds = lapSeconds;
  }
}

export function recordItemUse(recorder, itemName) {
  recorder.itemsUsed.push(itemName);
}

export function recordStall(recorder) {
  recorder.stalls += 1;
}

// How much tide was left when you crossed: metres below the drowned line on
// the final lap, read as the margin you beat the flood by.
export function tideMarginMetres(dawn, finishLapFraction) {
  const height = tideHeightForLap(dawn, 3) + finishLapFraction * 0.4;
  return Math.max(0, DROWNED_THRESHOLD_METRES - height + 0.55);
}

export function debriefReport(recorder, { place, freshness, totalSeconds }) {
  const grade = freshnessGrade(freshness);
  const coins = catchPriceCoins(place, freshness);
  const lines = [
    "Finished P" + place + " of 8 in " + formatRaceTime(totalSeconds),
    "Best lap " + formatRaceTime(recorder.bestLapSeconds ?? totalSeconds),
    "Splits " + recorder.lapTimes.map((time) => formatRaceTime(time)).join(" · "),
    "Catch freshness " + Math.round(freshness) + " — grade " + grade + " (" + freshnessLabel(freshness) + ")",
    "Auction price " + coins + " coins",
    "Causeway laps " + (recorder.causewayLaps.join(", ") || "none") +
      " · high road laps " + (recorder.highRoadLaps.join(", ") || "none"),
    "Items used " + (recorder.itemsUsed.join(", ") || "none") +
      " · stalls " + recorder.stalls + " · pit stops " + recorder.pitStops,
  ];
  return { place, grade, coins, totalSeconds, lines };
}

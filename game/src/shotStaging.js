// Shot staging: deterministic scenes for the four submission screenshots,
// reached with ?shot=1..4&seed=7. Each shot proves one thing — the grid and
// tide table, the priced awash-causeway choice, the season log with refits,
// and the finish debrief. Staging only sets real game state; the renderer
// draws it exactly as it draws live play.

import { itemById } from "./itemCatalog.js";
import { recordDawnResult } from "./seasonLog.js";
import { recordLap, recordItemUse, debriefReport } from "./raceRecorder.js";
import { pointAt } from "./trackGeometry.js";

export function parseShotQuery(search) {
  const params = new URLSearchParams(search);
  const shot = Number(params.get("shot"));
  const seed = Number(params.get("seed") ?? 7);
  return { shot: [1, 2, 3, 4].includes(shot) ? shot : null, seed: Number.isFinite(seed) ? seed : 7 };
}

function placeKart(race, index, s, lateral, speed = 0) {
  const kart = race.karts[index];
  kart.s = s;
  kart.lateral = lateral;
  kart.speed = speed;
  kart.totalProgress = s + (kart.lap - 1) * race.track.length;
  return kart;
}

function refreshStandings(race) {
  race.standingsOrder = [...race.karts].sort((a, b) => b.totalProgress - a.totalProgress);
  race.playerPlace = race.standingsOrder.indexOf(race.player) + 1;
}

export function stageShot(race, shot) {
  if (shot === 1) stageGridDawn(race);
  if (shot === 2) stageAwashCauseway(race);
  if (shot === 3) stageSeasonRefit(race);
  if (shot === 4) stageFinishDebrief(race);
  refreshStandings(race);
  return race;
}

// Shot 1 — cover: eight fish carts on the grid under the market arch,
// countdown running, tide gauge dry, stalls and lighthouse in frame.
function stageGridDawn(race) {
  race.screen = "grid";
  race.countdown = 3;
  race.dawn = 1;
  race.raceSeconds = 0;
  race.updateTide();
  const arch = pointAt(race.track, -160, 0);
  race.camera = { x: arch.x - 30, y: arch.y + 170, scale: 0.66 };
}

// Shot 2 — lap two on the awash causeway: spray flying, the priced choice
// card open, gull flock in the item slot, freshness already paid down.
function stageAwashCauseway(race) {
  race.screen = "racing";
  race.dawn = 1;
  race.raceSeconds = 19.6;
  const sector = race.track.causewaySector;
  const playerS = sector.startS + sector.length * 0.42;
  race.player.lap = 2;
  placeKart(race, 0, playerS, -0.55, 302);
  race.player.spray = 1;
  race.player.route = "causeway";
  race.player.inSector = true;
  const rivalOffsets = [
    [260, 0.5], [120, -0.4], [-150, 0.55], [-320, -0.6],
    [-520, 0.3], [-720, -0.35], [-980, 0.6],
  ];
  rivalOffsets.forEach(([offset, lateral], index) => {
    const kart = race.karts[index + 1];
    kart.lap = 2;
    placeKart(race, index + 1, playerS + offset, lateral, 315);
    if (offset === 120) kart.slowSeconds = 2.4; // gulls already mobbing Priya
    kart.spray = lateral < -0.12 ? 0.85 : 0;
  });
  race.catchState.freshness = 74;
  race.wear.tireWear = 34;
  race.wear.engineHeat = 58;
  race.itemHeld = itemById("gullFlock");
  race.choiceCardVisible = true;
  race.message = "AWASH CAUSEWAY — stall risk 16%";
  race.messageSeconds = 3;
  race.updateTide();
  race.updatePricing();
  const focus = pointAt(race.track, playerS, -0.2);
  race.camera = { x: focus.x, y: focus.y - 60, scale: 0.62 };
}

// Shot 3 — the season log at dawn four: three dawns banked, standings,
// four refit cards with the icebox fitted, lap-three drowned forecast.
function stageSeasonRefit(race) {
  race.screen = "season";
  const dawnResults = [
    ["Mara Venn", "You", "Priya Salt", "Finn Okafor", "Bess Cartwright", "Rosa Lindqvist", "Jonah Gull", "Old Tam"],
    ["You", "Priya Salt", "Mara Venn", "Jonah Gull", "Finn Okafor", "Bess Cartwright", "Old Tam", "Rosa Lindqvist"],
    ["Priya Salt", "Finn Okafor", "You", "Mara Venn", "Rosa Lindqvist", "Bess Cartwright", "Jonah Gull", "Old Tam"],
  ];
  const earnings = [168, 224, 186];
  dawnResults.forEach((results, index) => {
    recordDawnResult(race.season, results, { freshness: 81 - index * 4, coinsEarned: earnings[index] });
  });
  race.season.coins = 214;
  race.dawn = race.season.dawn;
  race.refits.iceboxLining = true;
  race.updateTide();
  race.camera = { x: 0, y: 0, scale: 0.3 };
}

// Shot 4 — crossing the market arch first: debrief report with splits,
// freshness grade S, coins, causeway laps, rivals behind, tide drowned.
function stageFinishDebrief(race) {
  race.screen = "debrief";
  race.dawn = 1;
  race.raceSeconds = 38.94;
  race.player.lap = 3;
  placeKart(race, 0, 210, -0.18, 240);
  race.player.totalProgress = race.track.length * 3 + 210;
  const rivalOffsets = [-260, -430, -610, -820, -1050, -1300, -1580];
  rivalOffsets.forEach((offset, index) => {
    const kart = race.karts[index + 1];
    kart.lap = 3;
    placeKart(race, index + 1, 210 + offset, index % 2 ? 0.45 : -0.4, 300);
    kart.totalProgress = race.track.length * 3 + 210 + offset;
  });
  race.catchState.freshness = 87;
  race.wear.tireWear = 46;
  race.wear.engineHeat = 64;
  recordLap(race.recorder, 1, 12.41, "causeway");
  recordLap(race.recorder, 2, 12.87, "causeway");
  recordLap(race.recorder, 3, 13.66, "highRoad");
  recordItemUse(race.recorder, "Sail Gust");
  recordItemUse(race.recorder, "Ice Crate");
  race.debrief = debriefReport(race.recorder, {
    place: 1, freshness: 87, totalSeconds: 38.94,
  });
  race.updateTide();
  const focus = pointAt(race.track, 40, 0);
  race.camera = { x: focus.x - 290, y: focus.y + 130, scale: 0.56 };
}

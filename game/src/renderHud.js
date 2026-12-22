// HUD and screens: lap counter, position tower, tide gauge, catch gauges,
// the priced causeway choice card, season log with refits, and the finish
// debrief. Every panel is big-type and readable shrunk to a contact sheet.

import { VIEW_WIDTH, VIEW_HEIGHT } from "./renderHarbour.js";
import { formatRaceTime } from "./randomSource.js";
import { pointAt } from "./trackGeometry.js";
import { REFIT_CATALOG } from "./refitCatalog.js";
import { seasonLogLines, sortedStandings } from "./seasonLog.js";
import { forecastDawn } from "./tideModel.js";
import { freshnessGrade } from "./freshnessModel.js";

const PANEL = "rgba(13,38,58,0.88)";
const PANEL_EDGE = "rgba(255,210,63,0.9)";

function panel(ctx, x, y, width, height, radius = 14) {
  ctx.fillStyle = PANEL;
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fill();
  ctx.stroke();
}

function text(ctx, value, x, y, size, colour = "#ffffff", align = "left", weight = 800) {
  ctx.fillStyle = colour;
  ctx.font = weight + " " + size + "px system-ui, sans-serif";
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(value, x, y);
}

function gaugeBar(ctx, x, y, width, fraction, colour, label, valueText) {
  text(ctx, label, x, y, 17, "#cfe8f5");
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  ctx.beginPath(); ctx.roundRect(x, y + 12, width, 15, 7); ctx.fill();
  ctx.fillStyle = colour;
  const filled = Math.max(0, Math.min(1, fraction)) * width;
  if (filled > 4) {
    ctx.beginPath(); ctx.roundRect(x, y + 12, filled, 15, 7); ctx.fill();
  }
  text(ctx, valueText, x + width + 10, y + 19, 17, "#ffffff");
}

export function drawLapAndClock(ctx, race) {
  panel(ctx, 18, 16, 332, 96);
  text(ctx, "LAP " + Math.min(3, race.player.lap) + "/3", 38, 48, 44, "#ffd23f", "left", 900);
  text(ctx, "DAWN " + race.dawn + "/7 · " + formatRaceTime(race.raceSeconds), 38, 90, 21, "#cfe8f5");
  text(ctx, "P" + race.playerPlace + " of 8", 332, 48, 28, "#ffffff", "right", 900);
}

export function drawPositionTower(ctx, race) {
  const rows = race.standingsOrder;
  panel(ctx, VIEW_WIDTH - 252, 16, 234, 34 + rows.length * 30);
  text(ctx, "FISH MARKET GP", VIEW_WIDTH - 232, 40, 18, "#ffd23f", "left", 900);
  rows.forEach((kart, index) => {
    const y = 72 + index * 30;
    ctx.fillStyle = kart.colour;
    ctx.beginPath(); ctx.roundRect(VIEW_WIDTH - 234, y - 11, 22, 22, 6); ctx.fill();
    text(ctx, (index + 1) + "  " + kart.name, VIEW_WIDTH - 202, y, 19,
      kart.isPlayer ? "#ffd23f" : "#ffffff", "left", kart.isPlayer ? 900 : 700);
  });
}

export function drawTideGauge(ctx, race) {
  const x = 18, y = 238, height = 226;
  panel(ctx, x, y - 44, 152, height + 108);
  text(ctx, "TIDE", x + 76, y - 20, 21, "#ffd23f", "center", 900);
  // Gauge tube: 0m at the bottom, 3.4m at the top.
  const tubeX = x + 26, tubeY = y, tubeWidth = 34;
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  ctx.beginPath(); ctx.roundRect(tubeX, tubeY, tubeWidth, height, 10); ctx.fill();
  const fraction = Math.max(0, Math.min(1, race.tideHeight / 3.4));
  ctx.fillStyle = race.tideState.colour;
  ctx.beginPath();
  ctx.roundRect(tubeX, tubeY + height * (1 - fraction), tubeWidth, height * fraction, 10);
  ctx.fill();
  // Threshold ticks: awash 1.0m, drowned 2.35m.
  for (const [metres, label] of [[1.0, "AWASH"], [2.35, "DROWNED"]]) {
    const tickY = tubeY + height * (1 - metres / 3.4);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(tubeX - 6, tickY); ctx.lineTo(tubeX + tubeWidth + 6, tickY); ctx.stroke();
    text(ctx, label, tubeX + tubeWidth + 12, tickY, 13, "#cfe8f5");
  }
  text(ctx, race.tideHeight.toFixed(1) + "m", x + 76, y + height + 24, 26, "#ffffff", "center", 900);
  text(ctx, race.tideState.label, x + 76, y + height + 52, 19, race.tideState.colour, "center", 900);
}

export function drawCatchGauges(ctx, race) {
  panel(ctx, 18, VIEW_HEIGHT - 168, 348, 150);
  const freshness = race.catchState.freshness;
  gaugeBar(ctx, 38, VIEW_HEIGHT - 142, 230, freshness / 100,
    freshness >= 70 ? "#2e9e5b" : freshness >= 50 ? "#f2a541" : "#e63946",
    "CATCH FRESHNESS", Math.round(freshness) + " " + freshnessGrade(freshness));
  gaugeBar(ctx, 38, VIEW_HEIGHT - 96, 230, 1 - race.wear.tireWear / 100,
    race.wear.tireWear >= 70 ? "#e63946" : "#7fd4e8",
    "TIRES", Math.round(100 - race.wear.tireWear) + "%");
  gaugeBar(ctx, 38, VIEW_HEIGHT - 50, 230, race.wear.engineHeat / 100,
    race.wear.engineHeat >= 80 ? "#e63946" : "#f2a541",
    "ENGINE HEAT", Math.round(race.wear.engineHeat) + "%");
}

export function drawItemSlotAndSpeed(ctx, race) {
  panel(ctx, VIEW_WIDTH - 252, VIEW_HEIGHT - 168, 234, 150);
  text(ctx, "ITEM  [SPACE]", VIEW_WIDTH - 232, VIEW_HEIGHT - 142, 17, "#cfe8f5");
  if (race.itemHeld) {
    ctx.fillStyle = race.itemHeld.colour;
    ctx.beginPath(); ctx.roundRect(VIEW_WIDTH - 232, VIEW_HEIGHT - 128, 194, 52, 10); ctx.fill();
    text(ctx, race.itemHeld.name.toUpperCase(), VIEW_WIDTH - 135, VIEW_HEIGHT - 102, 25,
      race.itemHeld.id === "gullFlock" ? "#173f5f" : "#173f5f", "center", 900);
  } else {
    ctx.strokeStyle = "rgba(255,255,255,0.4)";
    ctx.lineWidth = 2.5;
    ctx.setLineDash([8, 7]);
    ctx.beginPath(); ctx.roundRect(VIEW_WIDTH - 232, VIEW_HEIGHT - 128, 194, 52, 10); ctx.stroke();
    ctx.setLineDash([]);
    text(ctx, "hit a ? crate", VIEW_WIDTH - 135, VIEW_HEIGHT - 102, 19, "#9fc6d8", "center");
  }
  const kmh = Math.round(race.player.speed * 0.32);
  text(ctx, kmh + " km/h", VIEW_WIDTH - 135, VIEW_HEIGHT - 44, 30, "#ffd23f", "center", 900);
}

export function drawMinimap(ctx, race) {
  const width = 300, height = 196;
  const x = VIEW_WIDTH / 2 - width / 2, y = 14;
  panel(ctx, x, y, width, height);
  const scaleX = (width - 36) / 2150;
  const scaleY = (height - 34) / 1500;
  const toMap = (worldX, worldY) => [x + width / 2 + worldX * scaleX, y + height / 2 + worldY * scaleY];
  // Causeway sector in tide colour, rest of the loop pale.
  for (let s = 0; s < race.track.length; s += 60) {
    const p = pointAt(race.track, s, 0);
    const [mx, my] = toMap(p.x, p.y);
    const inSector = s >= race.track.causewaySector.startS && s <= race.track.causewaySector.endS;
    ctx.fillStyle = inSector ? race.tideState.colour : "rgba(255,255,255,0.75)";
    ctx.beginPath(); ctx.arc(mx, my, inSector ? 4.6 : 3.4, 0, Math.PI * 2); ctx.fill();
  }
  for (const kart of race.karts) {
    const p = pointAt(race.track, kart.s, kart.lateral);
    const [mx, my] = toMap(p.x, p.y);
    ctx.fillStyle = kart.colour;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = kart.isPlayer ? 2.6 : 1.4;
    ctx.beginPath(); ctx.arc(mx, my, kart.isPlayer ? 7 : 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  text(ctx, "SALT MARSH QUAY", x + width / 2, y + height - 14, 14, "#9fc6d8", "center", 800);
}

export function drawCausewayChoiceCard(ctx, race) {
  if (!race.choiceCardVisible || !race.pricing) return;
  const pricing = race.pricing;
  const width = 760, height = 158;
  const x = VIEW_WIDTH / 2 - width / 2, y = VIEW_HEIGHT - height - 182;
  panel(ctx, x, y, width, height, 18);
  text(ctx, "THE FORK — LAP " + Math.min(3, race.player.lap) + " TIDE " +
    race.tideHeight.toFixed(1) + "m · CAUSEWAY " + race.tideState.label,
    VIEW_WIDTH / 2, y + 30, 24, "#ffd23f", "center", 900);
  // Left option: causeway, priced. Right option: high road, safe.
  const optionWidth = (width - 54) / 2;
  ctx.fillStyle = pricing.causewayOpen ? "rgba(46,158,91,0.3)" : "rgba(192,57,43,0.35)";
  ctx.beginPath(); ctx.roundRect(x + 18, y + 52, optionWidth, 88, 12); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  ctx.beginPath(); ctx.roundRect(x + 36 + optionWidth, y + 52, optionWidth, 88, 12); ctx.fill();
  text(ctx, "◀ MUDFLAT CAUSEWAY  " + pricing.causewaySeconds.toFixed(1) + "s",
    x + 18 + optionWidth / 2, y + 76, 23, "#ffffff", "center", 900);
  text(ctx, pricing.causewayOpen
    ? "saves " + pricing.savedSeconds.toFixed(1) + "s · grip −" + pricing.gripLossPct +
      "% · fresh −" + pricing.freshnessCost + " · stall " + pricing.stallPct + "%"
    : "DROWNED SHUT — deep water, do not enter",
    x + 18 + optionWidth / 2, y + 112, 16, "#ffe9a8", "center");
  text(ctx, "HIGH QUAY ROAD ▶  " + pricing.highRoadSeconds.toFixed(1) + "s",
    x + 36 + optionWidth * 1.5, y + 76, 23, "#ffffff", "center", 900);
  text(ctx, "long and safe · catch stays fresh · no stall",
    x + 36 + optionWidth * 1.5, y + 112, 16, "#cfe8f5", "center");
}

export function drawGridBanner(ctx, race) {
  panel(ctx, 350, 22, 700, 164, 20);
  text(ctx, "SALTLINE DAWN", 700, 72, 54, "#ffd23f", "center", 900);
  text(ctx, "7 dawns · 8 fish carts · 3 laps over Saltmarsh Quay",
    700, 116, 21, "#ffffff", "center");
  text(ctx, "beat the tide before it drowns the causeway", 700, 142, 19, "#ffe9a8", "center");
  text(ctx, "4 harbour items · 4 refits · freshness-priced catch · dawn " + race.dawn + " tide +" +
    ((race.dawn - 1) * 37) + " min", 700, 166, 16, "#9fc6d8", "center");
  if (race.countdown > 0) {
    const label = race.countdown > 3.4 ? "READY" : String(Math.ceil(race.countdown));
    ctx.fillStyle = "rgba(13,38,58,0.82)";
    ctx.beginPath(); ctx.arc(VIEW_WIDTH / 2, 400, 86, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PANEL_EDGE;
    ctx.lineWidth = 4;
    ctx.stroke();
    text(ctx, label, VIEW_WIDTH / 2, 402, label.length > 1 ? 44 : 84, "#ffd23f", "center", 900);
  }
}

export function drawSeasonScreen(ctx, race) {
  ctx.fillStyle = "rgba(10,30,48,0.55)";
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  panel(ctx, 56, 40, VIEW_WIDTH - 112, VIEW_HEIGHT - 80, 22);
  text(ctx, "SEVEN DAWNS — SEASON LOG", VIEW_WIDTH / 2, 92, 42, "#ffd23f", "center", 900);
  text(ctx, "the tide arrives 37 minutes later every dawn · coins " + race.season.coins +
    (race.season.champion ? " · champion: " + race.season.champion : ""),
    VIEW_WIDTH / 2, 132, 21, "#cfe8f5", "center");
  const lines = seasonLogLines(race.season);
  lines.forEach((line, index) => {
    const isNext = index + 1 === race.season.dawn && !race.season.champion;
    text(ctx, line, 96, 176 + index * 34, 20, isNext ? "#ffd23f" : "#ffffff", "left", isNext ? 900 : 700);
  });
  // Standings column on the right.
  text(ctx, "STANDINGS", 920, 176, 21, "#ffd23f", "left", 900);
  sortedStandings(race.season).forEach((row, index) => {
    text(ctx, (index + 1) + ". " + row.name + "  " + row.points + " pts",
      920, 208 + index * 30, 19, row.name === "You" ? "#ffd23f" : "#ffffff");
  });
  // Refit cards along the bottom.
  text(ctx, "BETWEEN-DAWN REFITS — press 1–4 to fit", 96, 442, 21, "#ffd23f", "left", 900);
  REFIT_CATALOG.forEach((refit, index) => {
    const cardWidth = 272;
    const x = 84 + index * (cardWidth + 14);
    const fitted = race.refits[refit.id];
    ctx.fillStyle = fitted ? "rgba(46,158,91,0.4)" : "rgba(255,255,255,0.1)";
    ctx.strokeStyle = fitted ? "#2e9e5b" : "rgba(255,255,255,0.35)";
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(x, 468, cardWidth, 168, 14); ctx.fill(); ctx.stroke();
    text(ctx, "[" + refit.keyHint + "] " + refit.name, x + 16, 496, 21, "#ffffff", "left", 900);
    wrapText(ctx, refit.description, x + 16, 528, cardWidth - 32, 19, 24, "#cfe8f5");
    text(ctx, fitted ? "FITTED ✓" : refit.priceCoins + " coins",
      x + 16, 612, 22, fitted ? "#7be495" : "#ffd23f", "left", 900);
  });
  const nextDawn = Math.min(7, race.season.dawn);
  text(ctx, "Next: dawn " + nextDawn + " — " + forecastDawn(nextDawn).summary,
    VIEW_WIDTH / 2, 672, 20, "#ffe9a8", "center");
  text(ctx, race.season.champion ? "ENTER — new season" : "ENTER — race dawn " + nextDawn,
    VIEW_WIDTH / 2, 712, 24, "#ffffff", "center", 900);
}

export function drawDebriefPanel(ctx, race) {
  if (!race.debrief) return;
  const width = 640, height = 430;
  const x = 176, y = 128;
  panel(ctx, x, y, width, height, 22);
  text(ctx, race.debrief.place === 1 ? "🏆 FIRST TO THE AUCTION!" : "FINISH — P" + race.debrief.place + " OF 8",
    x + width / 2, y + 52, 40, "#ffd23f", "center", 900);
  text(ctx, "market arch debrief · dawn " + race.dawn, x + width / 2, y + 94, 20, "#9fc6d8", "center");
  race.debrief.lines.forEach((line, index) => {
    text(ctx, line, x + 44, y + 140 + index * 36, 22, "#ffffff");
  });
  text(ctx, "ENTER — season log & refits", x + width / 2, y + height - 34, 23, "#ffd23f", "center", 900);
}

export function drawMessageToast(ctx, race) {
  if (!race.message || race.messageSeconds <= 0) return;
  ctx.font = "900 30px system-ui, sans-serif";
  const width = ctx.measureText(race.message).width + 56;
  panel(ctx, VIEW_WIDTH / 2 - width / 2, 226, width, 56, 28);
  text(ctx, race.message, VIEW_WIDTH / 2, 255, 30, "#ffffff", "center", 900);
}

export function drawControlsHint(ctx, race) {
  text(ctx, "↑ drive · ←→ steer · SHIFT drift-boost · SPACE item · pit lane by the arch repairs · M mute",
    VIEW_WIDTH / 2, VIEW_HEIGHT - 14, 16, "rgba(255,255,255,0.85)", "center", 700);
}

function wrapText(ctx, value, x, y, maxWidth, size, lineHeight, colour) {
  ctx.font = "700 " + size + "px system-ui, sans-serif";
  const words = value.split(" ");
  let line = "";
  let cursorY = y;
  for (const word of words) {
    const trial = line ? line + " " + word : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      text(ctx, line, x, cursorY, size, colour);
      line = word;
      cursorY += lineHeight;
    } else {
      line = trial;
    }
  }
  if (line) text(ctx, line, x, cursorY, size, colour);
}

export function drawRaceHud(ctx, race) {
  drawLapAndClock(ctx, race);
  if (race.screen !== "grid") drawPositionTower(ctx, race);
  if (race.screen === "racing") drawMinimap(ctx, race);
  drawTideGauge(ctx, race);
  drawCatchGauges(ctx, race);
  drawItemSlotAndSpeed(ctx, race);
  drawCausewayChoiceCard(ctx, race);
  drawMessageToast(ctx, race);
}

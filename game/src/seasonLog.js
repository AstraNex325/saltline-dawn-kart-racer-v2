// Season log: seven dawns of the fish-market championship. The tide arrives
// 37 minutes later each dawn, standings accumulate, and the log screen shows
// every dawn's tide offset, your result and the next forecast.

import { DAWNS_IN_SEASON, dawnTideOffsetMinutes, forecastDawn } from "./tideModel.js";
import { RIVAL_DRIVERS, PLAYER_NAME } from "./rivalDrivers.js";

export const POINTS_BY_PLACE = [10, 8, 6, 5, 4, 3, 2, 1];

export function pointsForPlace(place) {
  return POINTS_BY_PLACE[Math.max(0, Math.min(POINTS_BY_PLACE.length - 1, place - 1))];
}

export function createSeason() {
  const standings = [{ name: PLAYER_NAME, points: 0, wins: 0 }];
  for (const rival of RIVAL_DRIVERS) standings.push({ name: rival.name, points: 0, wins: 0 });
  return { dawn: 1, coins: 60, entries: [], standings, champion: null };
}

// results: array of names in finishing order, first place first.
export function recordDawnResult(season, results, detail = {}) {
  const dawn = season.dawn;
  results.forEach((name, index) => {
    const row = season.standings.find((entry) => entry.name === name);
    if (!row) return;
    row.points += pointsForPlace(index + 1);
    if (index === 0) row.wins += 1;
  });
  const playerPlace = results.indexOf(PLAYER_NAME) + 1;
  const entry = {
    dawn,
    tideOffsetMinutes: dawnTideOffsetMinutes(dawn),
    playerPlace,
    winner: results[0],
    freshness: detail.freshness ?? null,
    coinsEarned: detail.coinsEarned ?? 0,
    forecast: forecastDawn(dawn).summary,
  };
  season.entries.push(entry);
  season.coins += entry.coinsEarned;
  if (dawn >= DAWNS_IN_SEASON) {
    season.champion = sortedStandings(season)[0].name;
  } else {
    season.dawn = dawn + 1;
  }
  return entry;
}

export function sortedStandings(season) {
  return [...season.standings].sort((a, b) => b.points - a.points || b.wins - a.wins);
}

export function seasonLogLines(season) {
  const lines = [];
  for (let dawn = 1; dawn <= DAWNS_IN_SEASON; dawn++) {
    const entry = season.entries.find((item) => item.dawn === dawn);
    const offset = dawnTideOffsetMinutes(dawn);
    if (entry) {
      lines.push("Dawn " + dawn + " · tide +" + offset + " min · you P" + entry.playerPlace +
        " · won by " + entry.winner + " · +" + entry.coinsEarned + " coins");
    } else {
      const forecast = forecastDawn(dawn).laps
        .map((entry) => "L" + entry.lap + " " + entry.state.label).join(" · ");
      const next = dawn === season.dawn && !season.champion ? " · next race" : "";
      lines.push("Dawn " + dawn + " · tide +" + offset + " min" + next + " · " + forecast);
    }
  }
  return lines;
}

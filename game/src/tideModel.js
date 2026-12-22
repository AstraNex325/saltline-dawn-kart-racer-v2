// Tide model for Saltmarsh Quay: the harbour tide rises through every race
// and arrives 37 minutes later each dawn of the seven-dawn season, so the
// mudflat causeway shortcut is dry early, awash mid-race and drowned shut
// before the auction bell. Every number the HUD prints comes from here.

export const DAWNS_IN_SEASON = 7;
export const LAPS_PER_RACE = 3;
export const TIDE_DELAY_MINUTES_PER_DAWN = 37;
export const TIDE_RISE_METRES_PER_LAP = 1.25;
export const TIDE_BASE_METRES_DAWN_ONE = 0.4;
export const TIDE_BASE_RISE_PER_DAWN = 0.18;
export const AWASH_THRESHOLD_METRES = 1.0;
export const DROWNED_THRESHOLD_METRES = 2.35;

export const TIDE_STATES = {
  dry: { id: "dry", label: "DRY", colour: "#2e9e5b", causewayOpen: true },
  awash: { id: "awash", label: "AWASH", colour: "#e08a1e", causewayOpen: true },
  drowned: { id: "drowned", label: "DROWNED", colour: "#c0392b", causewayOpen: false },
};

export function dawnTideOffsetMinutes(dawn) {
  return (dawn - 1) * TIDE_DELAY_MINUTES_PER_DAWN;
}

export function tideHeightForLap(dawn, lap) {
  const base = TIDE_BASE_METRES_DAWN_ONE + (dawn - 1) * TIDE_BASE_RISE_PER_DAWN;
  return base + (lap - 1) * TIDE_RISE_METRES_PER_LAP;
}

export function tideStateAtHeight(heightMetres) {
  if (heightMetres >= DROWNED_THRESHOLD_METRES) return TIDE_STATES.drowned;
  if (heightMetres >= AWASH_THRESHOLD_METRES) return TIDE_STATES.awash;
  return TIDE_STATES.dry;
}

export function causewayStateForLap(dawn, lap) {
  return tideStateAtHeight(tideHeightForLap(dawn, lap));
}

// Continuous height while racing: the tide keeps rising inside a lap, so the
// gauge needle moves and a late lap-three arrival finds deeper water.
export function tideHeightDuringRace(dawn, lap, lapFraction) {
  return tideHeightForLap(dawn, lap) + lapFraction * TIDE_RISE_METRES_PER_LAP * 0.3;
}

export function forecastDawn(dawn) {
  const laps = [];
  for (let lap = 1; lap <= LAPS_PER_RACE; lap++) {
    const height = tideHeightForLap(dawn, lap);
    laps.push({ lap, heightMetres: height, state: tideStateAtHeight(height) });
  }
  return {
    dawn,
    offsetMinutes: dawnTideOffsetMinutes(dawn),
    laps,
    summary: laps.map((entry) =>
      "Lap " + entry.lap + " " + entry.heightMetres.toFixed(2) + "m " + entry.state.label
    ).join(" · "),
  };
}

export function seasonTideTable() {
  const table = [];
  for (let dawn = 1; dawn <= DAWNS_IN_SEASON; dawn++) table.push(forecastDawn(dawn));
  return table;
}

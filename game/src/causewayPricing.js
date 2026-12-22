// Causeway pricing: the priced choice at the heart of every lap. The inner
// mudflat causeway is the short way across the south harbour; the outer high
// quay road is long and safe. This module prices both routes in seconds and
// states the grip, freshness and stall cost of the shortcut for each tide
// state, with refits applied, so the choice card never bluffs.

export const CAUSEWAY_ROUTE = "causeway";
export const HIGH_ROAD_ROUTE = "highRoad";

// Progress multipliers inside the causeway sector: the causeway cuts the
// corner across the mudflat, so a kart on it covers the sector faster.
export const CAUSEWAY_PROGRESS_FACTOR = { dry: 1.32, awash: 1.17, drowned: 0.55 };
export const HIGH_ROAD_PROGRESS_FACTOR = 1.0;

export const CAUSEWAY_COSTS = {
  dry: { gripLossPct: 12, freshnessCost: 2, stallPct: 0 },
  awash: { gripLossPct: 55, freshnessCost: 12, stallPct: 16 },
  drowned: { gripLossPct: 85, freshnessCost: 30, stallPct: 60 },
};

export function routeProgressFactor(route, tideStateId, refits = {}) {
  if (route !== CAUSEWAY_ROUTE) return HIGH_ROAD_PROGRESS_FACTOR;
  let factor = CAUSEWAY_PROGRESS_FACTOR[tideStateId] ?? 1;
  if (tideStateId === "awash" && refits.mudTires) factor += 0.05;
  return factor;
}

export function causewayCosts(tideStateId, refits = {}) {
  const base = CAUSEWAY_COSTS[tideStateId] ?? CAUSEWAY_COSTS.dry;
  const costs = { ...base };
  if (refits.mudTires) costs.gripLossPct = Math.max(0, costs.gripLossPct - 25);
  if (refits.raisedSnorkel) costs.stallPct = Math.max(0, Math.round(costs.stallPct * 0.35));
  if (refits.iceboxLining) costs.freshnessCost = Math.max(0, Math.round(costs.freshnessCost * 0.5));
  return costs;
}

// Price both routes over the sector at a reference speed. Returns the exact
// numbers the choice card prints.
export function priceCausewayChoice({ sectorLength, referenceSpeed, tideStateId, refits = {} }) {
  const highRoadSeconds = sectorLength / (referenceSpeed * HIGH_ROAD_PROGRESS_FACTOR);
  const factor = routeProgressFactor(CAUSEWAY_ROUTE, tideStateId, refits);
  const causewaySeconds = sectorLength / (referenceSpeed * factor);
  const costs = causewayCosts(tideStateId, refits);
  return {
    tideStateId,
    causewaySeconds,
    highRoadSeconds,
    savedSeconds: highRoadSeconds - causewaySeconds,
    gripLossPct: costs.gripLossPct,
    freshnessCost: costs.freshnessCost,
    stallPct: costs.stallPct,
    causewayOpen: tideStateId !== "drowned",
    verdict: tideStateId === "drowned"
      ? "Causeway drowned shut — take the high quay road"
      : tideStateId === "awash"
        ? "Awash: save time, pay in grip, freshness and stall risk"
        : "Dry mudflat: the shortcut is nearly free this lap",
  };
}

export function routeForLateral(lateral) {
  // Negative lateral is the inner mudflat lane, positive the high quay road.
  return lateral < -0.12 ? CAUSEWAY_ROUTE : HIGH_ROAD_ROUTE;
}

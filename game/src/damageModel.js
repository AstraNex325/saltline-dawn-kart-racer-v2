// Damage model: tire wear and engine heat, repaired in the market-arch pit
// lane. Drifting and the mudflat chew tires; boosting and wading the awash
// causeway cook the engine. Both feed back into grip and top speed.

export const WEAR_MAX = 100;
export const HEAT_MAX = 100;
export const PIT_REPAIR_PER_SECOND = 26;
export const PIT_SPEED_CAP = 150;

export function createWearState() {
  return { tireWear: 0, engineHeat: 0, pitStops: 0, overheats: 0 };
}

export function wearTick(wear, { seconds, drifting, onCauseway, tideStateId }) {
  let rate = 0.25;
  if (drifting) rate += 2.6;
  if (onCauseway && tideStateId === "dry") rate += 0.9;
  if (onCauseway && tideStateId === "awash") rate += 1.4;
  wear.tireWear = Math.min(WEAR_MAX, wear.tireWear + rate * seconds);
  return wear.tireWear;
}

export function heatTick(wear, { seconds, boosting, onCauseway, tideStateId, stalled }) {
  let rate = -3.2; // harbour air cools a cruising engine
  if (boosting) rate += 13;
  if (onCauseway && tideStateId === "awash") rate += 6;
  if (stalled) rate += 9;
  const before = wear.engineHeat;
  wear.engineHeat = Math.max(0, Math.min(HEAT_MAX, wear.engineHeat + rate * seconds));
  if (before < HEAT_MAX && wear.engineHeat >= HEAT_MAX) wear.overheats += 1;
  return wear.engineHeat;
}

export function gripFromWear(wear, refits = {}) {
  const worn = 1 - (wear.tireWear / WEAR_MAX) * 0.38;
  return refits.mudTires ? Math.min(1, worn + 0.08) : worn;
}

export function speedCapFromHeat(wear) {
  if (wear.engineHeat >= HEAT_MAX) return 0.62;
  if (wear.engineHeat >= 80) return 0.85;
  return 1;
}

export function pitRepairTick(wear, seconds) {
  wear.tireWear = Math.max(0, wear.tireWear - PIT_REPAIR_PER_SECOND * seconds);
  wear.engineHeat = Math.max(0, wear.engineHeat - PIT_REPAIR_PER_SECOND * 1.4 * seconds);
  return wear.tireWear === 0 && wear.engineHeat === 0;
}

export function wearWarnings(wear) {
  const warnings = [];
  if (wear.tireWear >= 70) warnings.push("tires bald — pit at the market arch");
  if (wear.engineHeat >= 80) warnings.push("engine cooking — ease off or pit");
  return warnings;
}

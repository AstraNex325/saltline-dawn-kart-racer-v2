// Freshness model: each fish cart carries the morning catch to the auction.
// Freshness drains with time, seawater over the crates drains it faster, an
// ice crate buys it back, and the finish price is graded on what is left.

export const FRESHNESS_MAX = 100;
export const FRESHNESS_DECAY_PER_SECOND = 0.8;
export const SEAWATER_SPLASH_PER_SECOND = 7;
export const ICE_CRATE_FRESHNESS = 18;

export function createCatch() {
  return { freshness: FRESHNESS_MAX, seawaterHits: 0, iceUsed: 0 };
}

export function decayFreshness(catchState, seconds, refits = {}) {
  const rate = FRESHNESS_DECAY_PER_SECOND * (refits.iceboxLining ? 0.55 : 1);
  catchState.freshness = Math.max(0, catchState.freshness - rate * seconds);
  return catchState.freshness;
}

export function splashSeawater(catchState, seconds, refits = {}) {
  const rate = SEAWATER_SPLASH_PER_SECOND * (refits.iceboxLining ? 0.5 : 1);
  catchState.freshness = Math.max(0, catchState.freshness - rate * seconds);
  catchState.seawaterHits += seconds;
  return catchState.freshness;
}

export function applyIceCrate(catchState) {
  catchState.freshness = Math.min(FRESHNESS_MAX, catchState.freshness + ICE_CRATE_FRESHNESS);
  catchState.iceUsed += 1;
  return catchState.freshness;
}

export function freshnessGrade(freshness) {
  if (freshness >= 85) return "S";
  if (freshness >= 70) return "A";
  if (freshness >= 50) return "B";
  return "C";
}

export const PLACE_COINS = [120, 95, 80, 68, 58, 50, 44, 38];

export function catchPriceCoins(place, freshness) {
  const placeCoins = PLACE_COINS[Math.max(0, Math.min(PLACE_COINS.length - 1, place - 1))];
  return Math.round(placeCoins + freshness * 1.2);
}

export function freshnessLabel(freshness) {
  if (freshness >= 85) return "auction-fresh";
  if (freshness >= 70) return "market-good";
  if (freshness >= 50) return "smelling tired";
  return "cat food";
}

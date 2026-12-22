// Deterministic random source: every race, item roll and screenshot staging
// draws from a seeded generator so a seed always replays the same dawn.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seededRange(rng, low, high) {
  return low + rng() * (high - low);
}

export function seededPick(rng, list) {
  return list[Math.min(list.length - 1, Math.floor(rng() * list.length))];
}

export function clampNumber(value, low, high) {
  return Math.max(low, Math.min(high, value));
}

export function formatRaceTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "--:--.--";
  const minutes = Math.floor(seconds / 60);
  const rest = seconds - minutes * 60;
  return minutes + ":" + rest.toFixed(2).padStart(5, "0");
}

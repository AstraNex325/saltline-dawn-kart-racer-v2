// Refit catalog: four between-dawn refits bought with auction coins. Each
// one answers a named pressure of the tide race, and the season screen prices
// them against the next dawn's forecast.

export const REFIT_CATALOG = [
  {
    id: "raisedSnorkel",
    name: "Raised Snorkel",
    priceCoins: 120,
    keyHint: "1",
    description: "Engine breathes above the wash: stall risk cut to a third",
    answers: "awash causeway stalls",
  },
  {
    id: "iceboxLining",
    name: "Icebox Lining",
    priceCoins: 100,
    keyHint: "2",
    description: "Cork-lined crates: freshness drains at half rate, splash too",
    answers: "catch freshness",
  },
  {
    id: "mudTires",
    name: "Mud Tires",
    priceCoins: 110,
    keyHint: "3",
    description: "Paddle treads: awash grip loss cut by 25 points, faster wash",
    answers: "causeway grip",
  },
  {
    id: "lightenedCrates",
    name: "Lightened Crates",
    priceCoins: 130,
    keyHint: "4",
    description: "Willow crates and a trimmed cart: sharper acceleration",
    answers: "grid starts and restarts",
  },
];

export function refitById(id) {
  return REFIT_CATALOG.find((refit) => refit.id === id) ?? null;
}

export function createRefitState() {
  return { raisedSnorkel: false, iceboxLining: false, mudTires: false, lightenedCrates: false };
}

export function fittedRefitCount(refits) {
  return REFIT_CATALOG.filter((refit) => refits[refit.id]).length;
}

export function buyRefit(wallet, refits, refitId) {
  const refit = refitById(refitId);
  if (!refit) return { ok: false, reason: "unknown refit" };
  if (refits[refitId]) return { ok: false, reason: "already fitted" };
  if (wallet.coins < refit.priceCoins) return { ok: false, reason: "not enough coins" };
  wallet.coins -= refit.priceCoins;
  refits[refitId] = true;
  return { ok: true, refit, coinsLeft: wallet.coins };
}

export function accelerationFactor(refits = {}) {
  return refits.lightenedCrates ? 1.22 : 1;
}

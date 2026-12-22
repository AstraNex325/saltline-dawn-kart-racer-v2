// Harbour item catalog: four pickups from the crate rows on the quay, rolled
// with comeback weighting so the back of the field draws the race-changers.

export const HARBOUR_ITEMS = [
  {
    id: "gullFlock",
    name: "Gull Flock",
    shortLabel: "GULLS",
    colour: "#ffffff",
    accent: "#f2a541",
    description: "Send the harbour gulls at the rival ahead: slowed 35% for 3s",
    durationSeconds: 3,
    slowFactor: 0.65,
  },
  {
    id: "iceCrate",
    name: "Ice Crate",
    shortLabel: "ICE",
    colour: "#bfe8ff",
    accent: "#2b7bbb",
    description: "Freshness +18 and engine heat dumped on the catch",
    durationSeconds: 0,
    freshnessGain: 18,
  },
  {
    id: "sailGust",
    name: "Sail Gust",
    shortLabel: "SAIL",
    colour: "#ffe9a8",
    accent: "#d97b16",
    description: "A harbour gust fills the cart sail: boost for 2.2s",
    durationSeconds: 2.2,
    boostFactor: 1.45,
  },
  {
    id: "anchorDrop",
    name: "Anchor Drop",
    shortLabel: "ANCHOR",
    colour: "#5b6b7a",
    accent: "#ffd23f",
    description: "Drop a harbour anchor behind you: the next rival spins once",
    durationSeconds: 0,
    spinSeconds: 1.1,
  },
];

export function itemById(id) {
  return HARBOUR_ITEMS.find((item) => item.id === id) ?? null;
}

// Comeback weighting: leaders mostly draw ice and sail, the tail draws
// gulls and anchors. place is 1..8.
export function itemWeightsForPlace(place) {
  const tail = (place - 1) / 7; // 0 at the front, 1 at the back
  return {
    gullFlock: 0.6 + tail * 2.4,
    iceCrate: 2.2 - tail * 1.2,
    sailGust: 2.0 - tail * 0.4,
    anchorDrop: 0.5 + tail * 2.0,
  };
}

export function rollHarbourItem(place, rng) {
  const weights = itemWeightsForPlace(place);
  const total = HARBOUR_ITEMS.reduce((sum, item) => sum + weights[item.id], 0);
  let roll = rng() * total;
  for (const item of HARBOUR_ITEMS) {
    roll -= weights[item.id];
    if (roll <= 0) return item;
  }
  return HARBOUR_ITEMS[HARBOUR_ITEMS.length - 1];
}

// Item crate rows: seven rows around the quay, three lanes each.
export const ITEM_BOX_ROWS = 7;
export const ITEM_BOX_LANES = [-0.55, 0, 0.55];

export function itemBoxLayout(trackLength) {
  const boxes = [];
  for (let row = 0; row < ITEM_BOX_ROWS; row++) {
    const s = ((row + 0.5) / ITEM_BOX_ROWS) * trackLength;
    for (const lane of ITEM_BOX_LANES) boxes.push({ row, s, lateral: lane, taken: false, respawnAt: 0 });
  }
  return boxes;
}

// Rival drivers: seven named fish-cart racers with their own pace, lane
// habits and appetite for the flooding causeway. Rubber-banding is capped
// so a clean race still wins.

export const PLAYER_NAME = "You";
export const PLAYER_COLOUR = "#e63946";

export const RIVAL_DRIVERS = [
  { name: "Mara Venn", colour: "#1d7a8c", pace: 1.008, causewayAppetite: 0.85, laneStyle: "inside", blurb: "runs the mudflat on instinct" },
  { name: "Old Tam", colour: "#7a4a21", pace: 0.986, causewayAppetite: 0.25, laneStyle: "outside", blurb: "high road, every lap, since 1962" },
  { name: "Priya Salt", colour: "#8e44ad", pace: 1.001, causewayAppetite: 0.65, laneStyle: "weaver", blurb: "prices the tide to the second" },
  { name: "Jonah Gull", colour: "#f2a541", pace: 0.994, causewayAppetite: 0.95, laneStyle: "inside", blurb: "would race through a flood for fun" },
  { name: "Bess Cartwright", colour: "#2e9e5b", pace: 0.998, causewayAppetite: 0.5, laneStyle: "steady", blurb: "never stalls, never hurries" },
  { name: "Finn Okafor", colour: "#2456c8", pace: 1.004, causewayAppetite: 0.7, laneStyle: "weaver", blurb: "drift artist of the east bend" },
  { name: "Rosa Lindqvist", colour: "#d94f7a", pace: 0.992, causewayAppetite: 0.4, laneStyle: "steady", blurb: "ice on the catch, ice in the veins" },
];

export const RUBBER_BAND_CAP = 0.045;

// gapToPlayer in world units of total progress; positive means rival ahead.
export function rubberBandFactor(gapToPlayer) {
  const pull = -gapToPlayer / 2600;
  return 1 + Math.max(-RUBBER_BAND_CAP, Math.min(RUBBER_BAND_CAP, pull));
}

export function chooseRivalRoute(rival, tideStateId, rng) {
  if (tideStateId === "drowned") return "highRoad";
  const appetite = tideStateId === "awash" ? rival.causewayAppetite * 0.8 : rival.causewayAppetite;
  return rng() < appetite ? "causeway" : "highRoad";
}

export function rivalLaneTarget(rival, raceSeconds, route) {
  const base = route === "causeway" ? -0.55 : 0.45;
  if (rival.laneStyle === "weaver") return base + Math.sin(raceSeconds * 0.9 + rival.name.length) * 0.22;
  if (rival.laneStyle === "inside") return base - 0.12;
  if (rival.laneStyle === "outside") return Math.min(0.8, base + 0.3);
  return base;
}

export function fullField() {
  return [
    { name: PLAYER_NAME, colour: PLAYER_COLOUR, isPlayer: true },
    ...RIVAL_DRIVERS.map((rival) => ({ ...rival, isPlayer: false })),
  ];
}

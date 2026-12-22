// Kart physics in arc-length coordinates: speed along the quay, lateral
// across it. Drift charges a boost, the causeway prices itself through the
// progress factor, awash water can stall the engine, and hits spin a kart
// exactly once before it gathers itself.

import { clampNumber } from "./randomSource.js";
import { routeForLateral, routeProgressFactor, causewayCosts } from "./causewayPricing.js";
import { gripFromWear, speedCapFromHeat, PIT_SPEED_CAP } from "./damageModel.js";
import { accelerationFactor } from "./refitCatalog.js";

export const KART_TOP_SPEED = 392;
export const KART_ACCELERATION = 238;
export const KART_BRAKE = 420;
export const DRIFT_BOOST_SECONDS = 1.15;

export function createKartState(name, colour, isPlayer) {
  return {
    name, colour, isPlayer,
    s: 0, lateral: 0, speed: 0, steerVisual: 0,
    lap: 1, totalProgress: 0, finished: false, finishSeconds: null,
    driftCharge: 0, drifting: false, boostSeconds: 0,
    stallSeconds: 0, spinSeconds: 0, slowSeconds: 0, slowFactor: 1,
    route: "highRoad", inSector: false, spray: 0,
  };
}

export function effectiveTopSpeed(kart, wear, refits = {}) {
  let top = KART_TOP_SPEED * speedCapFromHeat(wear);
  if (kart.boostSeconds > 0) top *= 1.42;
  if (Math.abs(kart.lateral) > 1.02) top *= 0.55; // mud and harbour edge
  return top;
}

// env: { track, tideStateId, inSector, inPit, refits, wear, rng }
export function stepPlayerKart(kart, input, env, dt) {
  const events = [];
  kart.route = env.inSector ? routeForLateral(kart.lateral) : "highRoad";
  kart.inSector = env.inSector;
  const costs = causewayCosts(env.tideStateId, env.refits);
  const onCauseway = env.inSector && kart.route === "causeway";
  const grip = gripFromWear(env.wear, env.refits) *
    (onCauseway ? 1 - costs.gripLossPct / 130 : 1);

  if (kart.stallSeconds > 0) {
    kart.stallSeconds = Math.max(0, kart.stallSeconds - dt);
    kart.speed = Math.max(0, kart.speed - 300 * dt);
  } else if (kart.spinSeconds > 0) {
    kart.spinSeconds = Math.max(0, kart.spinSeconds - dt);
    kart.speed = Math.max(0, kart.speed - 260 * dt);
  } else {
    const top = effectiveTopSpeed(kart, env.wear, env.refits);
    if (input.accelerate) {
      kart.speed += KART_ACCELERATION * accelerationFactor(env.refits) * dt *
        (1 - Math.max(0, kart.speed) / (top * 1.25));
    } else {
      kart.speed -= 62 * dt;
    }
    if (input.brake) kart.speed -= KART_BRAKE * dt;
    kart.speed = clampNumber(kart.speed, 0, top);
    if (env.inPit) kart.speed = Math.min(kart.speed, PIT_SPEED_CAP);
  }

  // Steering moves the kart across the quay; drift trades grip for charge.
  const steerRate = 1.55 * grip * clampNumber(kart.speed / 240, 0, 1.15);
  kart.drifting = Boolean(input.drift && input.steer !== 0 && kart.speed > 170);
  if (kart.drifting) {
    kart.driftCharge = Math.min(1, kart.driftCharge + dt / 0.85);
    kart.lateral += input.steer * steerRate * 1.28 * dt;
    kart.speed -= 26 * dt;
  } else {
    if (kart.driftCharge >= 0.45) {
      kart.boostSeconds = Math.max(kart.boostSeconds, DRIFT_BOOST_SECONDS * kart.driftCharge);
      events.push("driftBoost");
    }
    kart.driftCharge = 0;
    kart.lateral += input.steer * steerRate * dt;
  }
  kart.steerVisual += ((input.steer * 0.42 + (kart.drifting ? input.steer * 0.3 : 0)) - kart.steerVisual) * Math.min(1, dt * 9);

  // Drowned causeway shoves the kart back to the high road through deep water.
  if (onCauseway && env.tideStateId === "drowned") {
    kart.lateral += dt * 0.85;
    kart.speed = Math.min(kart.speed, 150);
    kart.spray = 1;
  } else {
    kart.spray = onCauseway && env.tideStateId === "awash" ? clampNumber(kart.speed / 320, 0, 1) : 0;
  }
  kart.lateral = clampNumber(kart.lateral, -1.28, 1.28);

  // Stall hazard while wading the awash causeway, priced by the choice card.
  if (onCauseway && env.tideStateId === "awash" && kart.stallSeconds <= 0 && kart.speed > 90) {
    const sectorSeconds = 4.2;
    const perSecond = 1 - Math.pow(1 - costs.stallPct / 100, 1 / sectorSeconds);
    if (env.rng() < perSecond * dt) {
      kart.stallSeconds = 1.25;
      events.push("stall");
    }
  }

  if (kart.boostSeconds > 0) kart.boostSeconds = Math.max(0, kart.boostSeconds - dt);
  const factor = env.inSector ? routeProgressFactor(kart.route, env.tideStateId, env.refits) : 1;
  const advance = kart.speed * factor * dt;
  kart.s += advance;
  kart.totalProgress += advance;
  return events;
}

export function stepAiKart(kart, rival, env, dt) {
  kart.route = env.inSector ? routeForLateral(kart.lateral) : "highRoad";
  kart.inSector = env.inSector;
  let pace = KART_TOP_SPEED * rival.pace * env.rubberBand;
  if (kart.slowSeconds > 0) {
    kart.slowSeconds = Math.max(0, kart.slowSeconds - dt);
    pace *= kart.slowFactor;
  }
  if (kart.spinSeconds > 0) {
    kart.spinSeconds = Math.max(0, kart.spinSeconds - dt);
    pace *= 0.18;
  }
  if (kart.boostSeconds > 0) {
    kart.boostSeconds = Math.max(0, kart.boostSeconds - dt);
    pace *= 1.3;
  }
  const onCauseway = env.inSector && kart.route === "causeway";
  if (onCauseway && env.tideStateId === "awash") pace *= 0.94;
  if (onCauseway && env.tideStateId === "drowned") {
    kart.lateral += dt * 0.8;
    pace *= 0.5;
  }
  kart.speed += (pace - kart.speed) * Math.min(1, dt * 0.85);
  const laneRate = 0.85 * dt;
  kart.lateral += clampNumber(env.laneTarget - kart.lateral, -laneRate, laneRate);
  kart.lateral = clampNumber(kart.lateral, -1.05, 1.05);
  kart.steerVisual = clampNumber((env.laneTarget - kart.lateral) * 0.5, -0.4, 0.4);
  kart.spray = onCauseway && env.tideStateId === "awash" ? 0.8 : 0;
  const factor = env.inSector ? routeProgressFactor(kart.route, env.tideStateId, {}) : 1;
  const advance = kart.speed * factor * dt;
  kart.s += advance;
  kart.totalProgress += advance;
}

export function spinKartOnce(kart, seconds) {
  if (kart.spinSeconds > 0) return false;
  kart.spinSeconds = seconds;
  return true;
}

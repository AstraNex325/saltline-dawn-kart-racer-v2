// SALTLINE DAWN — main entry. Eight fish carts race three laps of Saltmarsh
// Quay to the fish-market auction while the tide drowns the mudflat causeway
// shortcut lap by lap. This module owns the race state machine and wires the
// tide, pricing, freshness, damage, item, refit, rival, season and recorder
// systems together; rendering and input live in their own files.

import { mulberry32, clampNumber } from "./randomSource.js";
import { tideHeightDuringRace, tideStateAtHeight, causewayStateForLap } from "./tideModel.js";
import { priceCausewayChoice, routeForLateral } from "./causewayPricing.js";
import { createCatch, decayFreshness, splashSeawater, applyIceCrate } from "./freshnessModel.js";
import { createWearState, wearTick, heatTick, pitRepairTick } from "./damageModel.js";
import { itemBoxLayout, rollHarbourItem } from "./itemCatalog.js";
import { createRefitState, buyRefit, REFIT_CATALOG } from "./refitCatalog.js";
import { RIVAL_DRIVERS, PLAYER_NAME, PLAYER_COLOUR, rubberBandFactor, chooseRivalRoute, rivalLaneTarget } from "./rivalDrivers.js";
import { createSeason, recordDawnResult } from "./seasonLog.js";
import { createRaceRecorder, recordLap, recordItemUse, recordStall, debriefReport } from "./raceRecorder.js";
import { buildQuayTrack, wrapS, inCausewaySector, distanceToCausewaySector, inPitZone, gridSlot, pointAt } from "./trackGeometry.js";
import { createKartState, stepPlayerKart, stepAiKart, spinKartOnce } from "./kartPhysics.js";
import { createInputState, attachInput, consumePresses } from "./inputControls.js";
import { createHarbourAudio } from "./harbourAudio.js";
import { drawHarbourWorld, VIEW_WIDTH, VIEW_HEIGHT } from "./renderHarbour.js";
import { drawRaceHud, drawGridBanner, drawSeasonScreen, drawDebriefPanel, drawControlsHint } from "./renderHud.js";
import { parseShotQuery, stageShot } from "./shotStaging.js";

const PRICING_REFERENCE_SPEED = 340;
const SEASON_STORAGE_KEY = "saltline-dawn-season-v2";

export function createRace(seed = 7) {
  const track = buildQuayTrack();
  const race = {
    track,
    rng: mulberry32(seed),
    screen: "grid",
    dawn: 1,
    countdown: 3.6,
    raceSeconds: 0,
    season: createSeason(),
    refits: createRefitState(),
    catchState: createCatch(),
    wear: createWearState(),
    recorder: createRaceRecorder(1),
    boxes: itemBoxLayout(track.length),
    hazards: [],
    particles: [],
    itemHeld: null,
    message: "",
    messageSeconds: 0,
    choiceCardVisible: false,
    pricing: null,
    tideHeight: 0.4,
    tideState: causewayStateForLap(1, 1),
    camera: { x: 0, y: -500, scale: 0.52 },
    debrief: null,
    banked: false,
    lapRoute: "highRoad",
    lapStartSeconds: 0,
    rivalRouteChoice: new Map(),
  };
  race.karts = [createKartState(PLAYER_NAME, PLAYER_COLOUR, true)];
  for (const rival of RIVAL_DRIVERS) race.karts.push(createKartState(rival.name, rival.colour, false));
  race.player = race.karts[0];
  race.standingsOrder = [...race.karts];
  race.playerPlace = 1;

  race.updateTide = () => {
    const lap = clampNumber(race.player.lap, 1, 3);
    const lapFraction = clampNumber((race.player.totalProgress - (lap - 1) * track.length) / track.length, 0, 1);
    race.tideHeight = tideHeightDuringRace(race.dawn, lap, lapFraction);
    race.tideState = tideStateAtHeight(race.tideHeight);
  };
  race.updatePricing = () => {
    race.pricing = priceCausewayChoice({
      sectorLength: track.causewaySector.length,
      referenceSpeed: PRICING_REFERENCE_SPEED,
      tideStateId: causewayStateForLap(race.dawn, clampNumber(race.player.lap, 1, 3)).id,
      refits: race.refits,
    });
  };
  resetGrid(race);
  return race;
}

export function resetGrid(race) {
  race.karts.forEach((kart, index) => {
    const slot = gridSlot(race.track, index);
    kart.s = slot.s;
    kart.lateral = slot.lateral;
    kart.speed = 0;
    kart.lap = 1;
    kart.totalProgress = slot.s; // grid sits just behind the arch, s < 0
    kart.finished = false;
    kart.finishSeconds = null;
    kart.boostSeconds = 0;
    kart.stallSeconds = 0;
    kart.spinSeconds = 0;
    kart.slowSeconds = 0;
    kart.spray = 0;
  });
  race.catchState = createCatch();
  race.wear = createWearState();
  race.recorder = createRaceRecorder(race.dawn);
  race.boxes = itemBoxLayout(race.track.length);
  race.hazards = [];
  race.particles = [];
  race.itemHeld = null;
  race.raceSeconds = 0;
  race.countdown = 3.6;
  race.debrief = null;
  race.banked = false;
  race.lapRoute = "highRoad";
  race.lapStartSeconds = 0;
  race.rivalRouteChoice = new Map();
  race.updateTide();
  race.updatePricing();
  updateStandings(race);
}

function updateStandings(race) {
  race.standingsOrder = [...race.karts].sort((a, b) => b.totalProgress - a.totalProgress);
  race.playerPlace = race.standingsOrder.indexOf(race.player) + 1;
}

function showMessage(race, message, seconds = 2.4) {
  race.message = message;
  race.messageSeconds = seconds;
}

function spawnParticles(race, x, y, colour, count, spread = 130) {
  for (let i = 0; i < count; i++) {
    race.particles.push({
      x, y,
      vx: (race.rng() - 0.5) * spread,
      vy: (race.rng() - 0.5) * spread - 40,
      radius: 3 + race.rng() * 6,
      colour,
      life: 0.7 + race.rng() * 0.6,
    });
  }
}

export function useHeldItem(race, audio) {
  const item = race.itemHeld;
  if (!item || race.screen !== "racing") return null;
  race.itemHeld = null;
  recordItemUse(race.recorder, item.name);
  const player = race.player;
  if (item.id === "gullFlock") {
    const ahead = race.standingsOrder[race.playerPlace - 2];
    if (ahead) {
      ahead.slowSeconds = item.durationSeconds;
      ahead.slowFactor = item.slowFactor;
      showMessage(race, "GULLS ON " + ahead.name.toUpperCase() + "!");
    } else {
      showMessage(race, "GULLS CIRCLE — YOU LEAD!");
    }
    audio?.gullCry();
  } else if (item.id === "iceCrate") {
    applyIceCrate(race.catchState);
    race.wear.engineHeat = Math.max(0, race.wear.engineHeat - 30);
    showMessage(race, "ICE ON THE CATCH +18");
    audio?.itemPickup();
  } else if (item.id === "sailGust") {
    player.boostSeconds = Math.max(player.boostSeconds, item.durationSeconds);
    showMessage(race, "SAIL GUST — FULL CANVAS!");
    audio?.driftBoost();
  } else if (item.id === "anchorDrop") {
    race.hazards.push({
      s: wrapS(race.track, player.s - 90),
      lateral: player.lateral,
      expiresAt: race.raceSeconds + 26,
      owner: player.name,
    });
    showMessage(race, "ANCHOR AWAY!");
    audio?.splashStall();
  }
  return item;
}

function checkItemPickups(race, audio) {
  if (race.itemHeld) return;
  const player = race.player;
  for (const box of race.boxes) {
    if (box.taken) continue;
    let delta = Math.abs(wrapS(race.track, player.s) - box.s);
    delta = Math.min(delta, race.track.length - delta);
    if (delta < 42 && Math.abs(player.lateral - box.lateral) < 0.34) {
      box.taken = true;
      box.respawnAt = race.raceSeconds + 9;
      race.itemHeld = rollHarbourItem(race.playerPlace, race.rng);
      showMessage(race, race.itemHeld.name.toUpperCase() + " — SPACE TO USE");
      audio?.itemPickup();
      const p = pointAt(race.track, box.s, box.lateral);
      spawnParticles(race, p.x, p.y, "#ffd23f", 14);
      break;
    }
  }
}

function checkHazards(race) {
  race.hazards = race.hazards.filter((hazard) => hazard.expiresAt > race.raceSeconds);
  for (const hazard of race.hazards) {
    for (const kart of race.karts) {
      if (kart.name === hazard.owner || kart.spinSeconds > 0) continue;
      let delta = Math.abs(wrapS(race.track, kart.s) - hazard.s);
      delta = Math.min(delta, race.track.length - delta);
      if (delta < 40 && Math.abs(kart.lateral - hazard.lateral) < 0.32) {
        if (spinKartOnce(kart, 1.1)) {
          hazard.expiresAt = 0;
          if (!kart.isPlayer) showMessage(race, kart.name.toUpperCase() + " HIT THE ANCHOR!");
        }
      }
    }
  }
}

function finishRace(race, audio) {
  race.screen = "debrief";
  updateStandings(race);
  race.debrief = debriefReport(race.recorder, {
    place: race.playerPlace,
    freshness: race.catchState.freshness,
    totalSeconds: race.raceSeconds,
  });
  audio?.auctionBell();
  const p = pointAt(race.track, race.player.s, race.player.lateral);
  spawnParticles(race, p.x, p.y - 40, "#ffd23f", 42, 320);
  spawnParticles(race, p.x, p.y - 40, "#e63946", 30, 300);
  spawnParticles(race, p.x, p.y - 40, "#2e9e5b", 30, 300);
}

export function stepRace(race, input, dt, audio = null) {
  if (race.messageSeconds > 0) race.messageSeconds -= dt;
  for (const particle of race.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 190 * dt;
    particle.life -= dt;
  }
  race.particles = race.particles.filter((particle) => particle.life > 0);

  if (race.screen === "grid") {
    const before = Math.ceil(race.countdown);
    race.countdown -= dt;
    const after = Math.ceil(race.countdown);
    if (after !== before && after >= 0) audio?.countdownBeep(after === 0);
    if (race.countdown <= 0) {
      race.screen = "racing";
      showMessage(race, "GO — BEAT THE TIDE!", 1.8);
    }
    return;
  }
  if (race.screen !== "racing") return;

  race.raceSeconds += dt;
  const player = race.player;
  const lapBefore = player.lap;
  const playerInSector = inCausewaySector(race.track, player.s);
  const playerInPit = inPitZone(race.track, player.s, player.lateral);
  race.updateTide();
  race.updatePricing();
  const events = stepPlayerKart(player, input, {
    track: race.track,
    tideStateId: race.tideState.id,
    inSector: playerInSector,
    inPit: playerInPit,
    refits: race.refits,
    wear: race.wear,
    rng: race.rng,
  }, dt);
  if (events.includes("stall")) {
    recordStall(race.recorder);
    showMessage(race, "ENGINE DROWNED — STALLED!");
    audio?.splashStall();
  }
  if (events.includes("driftBoost")) audio?.driftBoost();
  if (playerInSector) race.lapRoute = routeForLateral(player.lateral);

  // Catch, wear and pit systems tick with the player.
  decayFreshness(race.catchState, dt, race.refits);
  const onCauseway = playerInSector && player.route === "causeway";
  if (onCauseway && race.tideState.id === "awash") splashSeawater(race.catchState, dt, race.refits);
  if (onCauseway && race.tideState.id === "drowned") splashSeawater(race.catchState, dt * 2.2, race.refits);
  wearTick(race.wear, { seconds: dt, drifting: player.drifting, onCauseway, tideStateId: race.tideState.id });
  heatTick(race.wear, {
    seconds: dt, boosting: player.boostSeconds > 0, onCauseway,
    tideStateId: race.tideState.id, stalled: player.stallSeconds > 0,
  });
  if (playerInPit && (race.wear.tireWear > 1 || race.wear.engineHeat > 1)) {
    pitRepairTick(race.wear, dt);
    if (race.messageSeconds <= 0) showMessage(race, "PIT CREW AT WORK…", 0.6);
  }
  if (player.spray > 0.25 && race.rng() < 0.75) {
    const p = pointAt(race.track, player.s, player.lateral);
    spawnParticles(race, p.x, p.y, "rgba(255,255,255,0.9)", 3, 190);
  }

  // Rivals: route choice per lap, lane habits, capped rubber-banding.
  RIVAL_DRIVERS.forEach((rival, index) => {
    const kart = race.karts[index + 1];
    if (kart.finished) return;
    const inSector = inCausewaySector(race.track, kart.s);
    const choiceKey = rival.name + ":" + kart.lap;
    if (!race.rivalRouteChoice.has(choiceKey) && distanceToCausewaySector(race.track, kart.s) < 700) {
      race.rivalRouteChoice.set(choiceKey,
        chooseRivalRoute(rival, causewayStateForLap(race.dawn, kart.lap).id, race.rng));
    }
    const route = race.rivalRouteChoice.get(choiceKey) ?? "highRoad";
    const laneTarget = inSector || distanceToCausewaySector(race.track, kart.s) < 700
      ? rivalLaneTarget(rival, race.raceSeconds, route)
      : rivalLaneTarget(rival, race.raceSeconds, kart.lateral < 0 ? "causeway" : "highRoad") * 0.7;
    stepAiKart(kart, rival, {
      tideStateId: causewayStateForLap(race.dawn, clampNumber(kart.lap, 1, 3)).id,
      inSector,
      laneTarget,
      rubberBand: rubberBandFactor(kart.totalProgress - player.totalProgress),
    }, dt);
    if (race.rng() < dt * 0.012 && kart.boostSeconds <= 0) kart.boostSeconds = 1.4;
    const aiLap = Math.floor(kart.totalProgress / race.track.length) + 1;
    if (aiLap > kart.lap) kart.lap = aiLap;
    if (kart.totalProgress >= race.track.length * 3 && !kart.finished) {
      kart.finished = true;
      kart.finishSeconds = race.raceSeconds;
    }
  });

  checkItemPickups(race, audio);
  checkHazards(race);
  for (const box of race.boxes) {
    if (box.taken && race.raceSeconds >= box.respawnAt) box.taken = false;
  }
  updateStandings(race);

  // Lap and finish bookkeeping for the player.
  const playerLapNow = Math.floor(player.totalProgress / race.track.length) + 1;
  if (playerLapNow > lapBefore && lapBefore <= 3) {
    recordLap(race.recorder, lapBefore, race.raceSeconds - race.lapStartSeconds, race.lapRoute);
    race.lapStartSeconds = race.raceSeconds;
    race.lapRoute = "highRoad";
    if (lapBefore < 3) {
      const nextState = causewayStateForLap(race.dawn, lapBefore + 1);
      showMessage(race, "LAP " + (lapBefore + 1) + " — CAUSEWAY " + nextState.label + "!", 2.6);
      audio?.auctionBell();
    }
  }
  player.lap = clampNumber(playerLapNow, 1, 3);
  race.choiceCardVisible =
    playerInSector || distanceToCausewaySector(race.track, player.s) < 620;

  if (player.totalProgress >= race.track.length * 3) {
    finishRace(race, audio);
  }
  audio?.setEngineSpeed(clampNumber(player.speed / 420, 0, 1));
}

function bankResultAndShowSeason(race) {
  if (!race.banked && race.debrief) {
    updateStandings(race);
    const results = race.standingsOrder.map((kart) => kart.name);
    recordDawnResult(race.season, results, {
      freshness: Math.round(race.catchState.freshness),
      coinsEarned: race.debrief.coins,
    });
    race.banked = true;
    saveSeason(race);
  }
  race.screen = "season";
  race.dawn = race.season.dawn;
  race.camera = { x: 0, y: 0, scale: 0.3 };
}

function startNextDawn(race) {
  if (race.season.champion) {
    race.season = createSeason();
    race.refits = createRefitState();
  }
  race.dawn = race.season.dawn;
  race.screen = "grid";
  resetGrid(race);
  saveSeason(race);
}

function saveSeason(race) {
  try {
    localStorage.setItem(SEASON_STORAGE_KEY, JSON.stringify({
      season: race.season, refits: race.refits,
    }));
  } catch { /* storage unavailable: the season simply lives in memory */ }
}

function loadSeason(race) {
  try {
    const raw = localStorage.getItem(SEASON_STORAGE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (saved.season && saved.refits) {
      race.season = saved.season;
      race.refits = saved.refits;
      race.dawn = race.season.dawn;
    }
  } catch { /* corrupted save: start a fresh season */ }
}

function followCamera(race, dt) {
  if (race.screen === "season") {
    race.camera = { x: 0, y: 0, scale: 0.3 };
    return;
  }
  const focus = pointAt(race.track, race.player.s + 130, race.player.lateral * 0.4);
  const targetScale = race.screen === "grid" ? 0.52 : race.screen === "debrief" ? 0.56 : 0.66;
  const ease = Math.min(1, dt * 3.2);
  race.camera.x += (focus.x - race.camera.x) * ease;
  race.camera.y += (focus.y - race.camera.y) * ease;
  race.camera.scale += (targetScale - race.camera.scale) * ease;
}

export function bootGame(canvas) {
  const ctx = canvas.getContext("2d");
  const { shot, seed } = parseShotQuery(window.location.search);
  const race = createRace(seed);
  const input = createInputState();
  const audio = createHarbourAudio();
  attachInput(canvas, input);
  if (shot) {
    stageShot(race, shot);
  } else {
    loadSeason(race);
    race.dawn = race.season.dawn;
    race.screen = "grid";
    resetGrid(race);
    const arch = pointAt(race.track, -160, 0);
    race.camera = { x: arch.x + 60, y: arch.y + 130, scale: 0.52 };
  }

  let lastTimestamp = performance.now();
  let elapsed = 0;
  function frame(timestamp) {
    const dt = Math.min(0.05, (timestamp - lastTimestamp) / 1000);
    lastTimestamp = timestamp;
    elapsed += dt;
    const presses = consumePresses(input);
    if (presses.mute) showMessage(race, audio.toggleMute() ? "SOUND OFF" : "SOUND ON", 1.2);
    if (presses.item) useHeldItem(race, audio);
    if (presses.pit && race.screen === "racing") {
      showMessage(race, "PIT LANE: outer edge by the market arch", 2.2);
    }
    if (presses.advance && race.screen === "debrief") bankResultAndShowSeason(race);
    else if (presses.advance && race.screen === "season") startNextDawn(race);
    if (presses.refit && race.screen === "season") {
      const refit = REFIT_CATALOG[presses.refit - 1];
      const result = buyRefit(race.season, race.refits, refit.id);
      showMessage(race, result.ok ? refit.name.toUpperCase() + " FITTED" : result.reason.toUpperCase(), 1.8);
      if (result.ok) { audio.refitClank(); saveSeason(race); }
    }
    if (!shot) {
      stepRace(race, input, dt, audio);
      followCamera(race, dt);
    }
    drawHarbourWorld(ctx, race, shot ? 12.5 : elapsed);
    if (race.screen === "season") {
      drawSeasonScreen(ctx, race);
    } else if (race.screen === "grid") {
      drawRaceHud(ctx, race);
      drawGridBanner(ctx, race);
    } else if (race.screen === "debrief") {
      drawRaceHud(ctx, race);
      drawDebriefPanel(ctx, race);
    } else {
      drawRaceHud(ctx, race);
    }
    drawControlsHint(ctx, race);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // Headless smoke bridge: lets local tests drive the real state machine.
  window.saltlineDawn = {
    race,
    input,
    advance(seconds, held = {}) {
      const steps = Math.round(seconds * 60);
      for (let i = 0; i < steps; i++) {
        stepRace(race, { accelerate: true, brake: false, steer: 0, drift: false, ...held }, 1 / 60, null);
      }
      return race.screen;
    },
    pressAdvance() {
      if (race.screen === "debrief") bankResultAndShowSeason(race);
      else if (race.screen === "season") startNextDawn(race);
      return race.screen;
    },
  };
  return race;
}

if (typeof document !== "undefined") {
  const canvas = document.getElementById("game");
  if (canvas) bootGame(canvas);
}

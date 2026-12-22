// Harbour rendering: the whole Saltmarsh Quay scene on one canvas — dawn
// water, the stone quay loop, the flooding mudflat causeway, market arch and
// stalls, lighthouse, fishing boats, item crates and eight fish carts.
// Bright and readable at contact-sheet size is the brief.

import { pointAt, sampleAtS, wrapS } from "./trackGeometry.js";

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 800;

function ribbonPath(ctx, track, latA, latB, sStart = 0, sEnd = null) {
  const end = sEnd === null ? track.length : sEnd;
  const steps = Math.max(8, Math.floor((end - sStart) / 26));
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const p = pointAt(track, sStart + ((end - sStart) * i) / steps, latA);
    if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
  }
  for (let i = steps; i >= 0; i--) {
    const p = pointAt(track, sStart + ((end - sStart) * i) / steps, latB);
    ctx.lineTo(p.x, p.y);
  }
  ctx.closePath();
}

function edgeLine(ctx, track, lateral, sStart = 0, sEnd = null) {
  const end = sEnd === null ? track.length : sEnd;
  const steps = Math.max(8, Math.floor((end - sStart) / 26));
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const p = pointAt(track, sStart + ((end - sStart) * i) / steps, lateral);
    if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
  }
}

export function drawWaterBasin(ctx, race, timeSeconds) {
  const gradient = ctx.createLinearGradient(0, -1100, 0, 1100);
  gradient.addColorStop(0, "#7fd4e8");
  gradient.addColorStop(0.55, "#3fa7c4");
  gradient.addColorStop(1, "#22779c");
  ctx.fillStyle = gradient;
  ctx.fillRect(-1750, -1250, 3500, 2500);
  // Dawn sun glitter path on the water, east side.
  ctx.fillStyle = "rgba(255,214,120,0.35)";
  ctx.beginPath();
  ctx.ellipse(980, -420, 520, 190, -0.5, 0, Math.PI * 2);
  ctx.fill();
  // Wave arcs scattered deterministically.
  ctx.strokeStyle = "rgba(255,255,255,0.5)";
  ctx.lineWidth = 3;
  for (let i = 0; i < 90; i++) {
    const x = -1500 + ((i * 379) % 3000);
    const y = -1050 + ((i * 613) % 2100);
    const wobble = Math.sin(timeSeconds * 1.4 + i) * 6;
    ctx.beginPath();
    ctx.arc(x + wobble, y, 16 + (i % 4) * 7, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  }
}

export function drawQuayRibbon(ctx, race) {
  const track = race.track;
  // Land shoulder outside the loop: pale harbour stone with grass fringe.
  ribbonPath(ctx, track, -1.32, 3.1);
  ctx.fillStyle = "#e8dcc0";
  ctx.fill();
  ribbonPath(ctx, track, 1.55, 3.1);
  ctx.fillStyle = "#9ec97f";
  ctx.fill();
  // Inner mudflat apron between causeway lane and basin water.
  ribbonPath(ctx, track, -1.32, -0.98);
  ctx.fillStyle = "#d9bd8a";
  ctx.fill();
  // The quay road surface.
  ribbonPath(ctx, track, -1, 1);
  ctx.fillStyle = "#8d99a6";
  ctx.fill();
  // Stone slab joints across the road.
  ctx.strokeStyle = "rgba(255,255,255,0.16)";
  ctx.lineWidth = 3;
  for (let s = 0; s < track.length; s += 150) {
    const a = pointAt(track, s, -1);
    const b = pointAt(track, s, 1);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  // Red-white kerbs both edges.
  for (const lateral of [-1.02, 1.02]) {
    for (let s = 0; s < track.length; s += 92) {
      ctx.strokeStyle = Math.floor(s / 92) % 2 ? "#e63946" : "#ffffff";
      ctx.lineWidth = 9;
      edgeLine(ctx, track, lateral, s, Math.min(track.length, s + 92));
      ctx.stroke();
    }
  }
  // Centre dashes.
  ctx.strokeStyle = "rgba(255,240,180,0.85)";
  ctx.lineWidth = 5;
  ctx.setLineDash([34, 30]);
  edgeLine(ctx, track, 0);
  ctx.stroke();
  ctx.setLineDash([]);
}

export function drawCausewayStrip(ctx, race, timeSeconds) {
  const track = race.track;
  const { startS, endS } = track.causewaySector;
  // Mudflat causeway surface: wet tan mud with darker wheel ruts.
  ribbonPath(ctx, track, -1.06, -0.1, startS, endS);
  ctx.fillStyle = "#c9a86a";
  ctx.fill();
  ctx.strokeStyle = "rgba(120,86,40,0.55)";
  ctx.lineWidth = 7;
  for (const lateral of [-0.78, -0.38]) {
    edgeLine(ctx, track, lateral, startS, endS);
    ctx.stroke();
  }
  // High quay road through the sector reads as pale stone, clearly safer.
  ribbonPath(ctx, track, -0.1, 1, startS, endS);
  ctx.fillStyle = "#a7b4c0";
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 5;
  ctx.setLineDash([26, 20]);
  edgeLine(ctx, track, -0.1, startS, endS);
  ctx.stroke();
  ctx.setLineDash([]);
  // Tide water over the causeway by state: dry none, awash sheet, drowned deep.
  const stateId = race.tideState.id;
  if (stateId !== "dry") {
    ribbonPath(ctx, track, -1.1, -0.08, startS, endS);
    ctx.fillStyle = stateId === "awash" ? "rgba(46,140,180,0.48)" : "rgba(24,96,140,0.82)";
    ctx.fill();
    // Foam lines creeping across the mud.
    ctx.strokeStyle = "rgba(255,255,255,0.75)";
    ctx.lineWidth = 4;
    for (let i = 0; i < 9; i++) {
      const s = startS + ((endS - startS) * (i + 0.5)) / 9 + Math.sin(timeSeconds * 2 + i * 2.1) * 14;
      const a = pointAt(track, s, -1.02);
      const b = pointAt(track, s, -0.14);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
  }
  // Sector signposts at the fork.
  drawSignpost(ctx, track, startS - 30, 1.5, "HIGH QUAY ROAD", "#173f5f");
  drawSignpost(ctx, track, startS - 30, -1.55, "MUDFLAT CAUSEWAY", "#7a4a21");
}

function drawSignpost(ctx, track, s, lateral, text, colour) {
  const p = pointAt(track, s, lateral);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.fillStyle = "#6b4a2a";
  ctx.fillRect(-4, -6, 8, 44);
  ctx.fillStyle = "#fff7e0";
  ctx.strokeStyle = colour;
  ctx.lineWidth = 3;
  const width = Math.max(168, text.length * 15 + 26);
  ctx.beginPath();
  ctx.roundRect(-width / 2, -46, width, 42, 8);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = colour;
  ctx.font = "800 22px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 0, -24);
  ctx.restore();
}

export function drawStartLineAndPit(ctx, race) {
  const track = race.track;
  // Chequered start line under the market arch.
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 8; col++) {
      const lateral = -0.875 + col * 0.25;
      const a = pointAt(track, row * 26, lateral - 0.125);
      const b = pointAt(track, row * 26, lateral + 0.125);
      const c = pointAt(track, row * 26 + 26, lateral + 0.125);
      const d = pointAt(track, row * 26 + 26, lateral - 0.125);
      ctx.fillStyle = (row + col) % 2 ? "#22252a" : "#ffffff";
      ctx.beginPath();
      ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y);
      ctx.closePath(); ctx.fill();
    }
  }
  // Pit lane along the outer edge by the arch.
  ribbonPath(ctx, track, 0.64, 1, track.length - 240, track.length + 320);
  ctx.fillStyle = "rgba(46,158,91,0.5)";
  ctx.fill();
  const pitLabel = pointAt(track, 60, 0.82);
  ctx.save();
  ctx.translate(pitLabel.x, pitLabel.y);
  ctx.rotate(pitLabel.angle);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 34px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("PIT", 0, 0);
  ctx.restore();
}

export function drawMarketArch(ctx, race, timeSeconds) {
  const track = race.track;
  const left = pointAt(track, 26, -1.35);
  const right = pointAt(track, 26, 1.35);
  const mid = pointAt(track, 26, 0);
  ctx.save();
  for (const post of [left, right]) {
    ctx.fillStyle = "#8a5a33";
    ctx.fillRect(post.x - 13, post.y - 13, 26, 26);
    ctx.fillStyle = "#e63946";
    ctx.beginPath(); ctx.arc(post.x, post.y, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(post.x, post.y, 9, 0, Math.PI * 2); ctx.fill();
  }
  // Banner beam across the track with the race name.
  ctx.translate(mid.x, mid.y);
  ctx.rotate(mid.angle);
  ctx.fillStyle = "#173f5f";
  ctx.beginPath();
  ctx.roundRect(-30, -150, 60, 300, 12);
  ctx.fill();
  ctx.strokeStyle = "#ffd23f";
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.save();
  ctx.rotate(Math.PI / 2);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 30px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("SALTLINE DAWN", 0, 2);
  ctx.restore();
  // Bunting flags fluttering off the beam.
  const flagColours = ["#e63946", "#ffd23f", "#2e9e5b", "#2456c8", "#f2a541"];
  for (let i = 0; i < 10; i++) {
    const y = -140 + i * 30;
    const flutter = Math.sin(timeSeconds * 5 + i * 1.3) * 5;
    ctx.fillStyle = flagColours[i % flagColours.length];
    ctx.beginPath();
    ctx.moveTo(30, y);
    ctx.lineTo(66 + flutter, y + 13);
    ctx.lineTo(30, y + 26);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

export function drawMarketStalls(ctx, race) {
  const track = race.track;
  const awningColours = ["#e63946", "#f2a541", "#2e9e5b", "#2456c8", "#d94f7a", "#1d7a8c"];
  for (let i = 0; i < 9; i++) {
    const s = -620 + i * 165;
    const p = pointAt(track, wrapS(track, s), 2.05);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.fillRect(-52, -30, 116, 74);
    ctx.fillStyle = "#fff4dd";
    ctx.fillRect(-58, -38, 116, 76);
    // Striped awning.
    for (let stripe = 0; stripe < 6; stripe++) {
      ctx.fillStyle = stripe % 2 ? "#ffffff" : awningColours[i % awningColours.length];
      ctx.fillRect(-58 + stripe * 19.4, -38, 19.4, 30);
    }
    // Fish crates on the counter.
    ctx.fillStyle = "#b07a45";
    ctx.fillRect(-48, 2, 42, 28);
    ctx.fillRect(2, 2, 42, 28);
    ctx.fillStyle = "#9fd8ef";
    for (let fish = 0; fish < 4; fish++) {
      ctx.beginPath();
      ctx.ellipse(-38 + fish * 24, 12 + (fish % 2) * 9, 10, 4.5, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

export function drawLighthouse(ctx, race, timeSeconds) {
  const x = -1240, y = -60;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "rgba(0,0,0,0.2)";
  ctx.beginPath(); ctx.ellipse(10, 66, 78, 24, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#8d99a6";
  ctx.beginPath(); ctx.ellipse(0, 58, 84, 30, 0, 0, Math.PI * 2); ctx.fill();
  for (let band = 0; band < 5; band++) {
    ctx.fillStyle = band % 2 ? "#ffffff" : "#e63946";
    const width = 56 - band * 6;
    ctx.fillRect(-width / 2, 52 - band * 34, width, 34);
  }
  ctx.fillStyle = "#173f5f";
  ctx.fillRect(-24, -142, 48, 26);
  ctx.fillStyle = "#ffd23f";
  ctx.beginPath(); ctx.arc(0, -129, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#173f5f";
  ctx.beginPath();
  ctx.moveTo(-30, -142); ctx.lineTo(0, -176); ctx.lineTo(30, -142);
  ctx.closePath(); ctx.fill();
  // Rotating dawn beam.
  const beamAngle = timeSeconds * 0.5;
  ctx.fillStyle = "rgba(255,220,120,0.22)";
  ctx.beginPath();
  ctx.moveTo(0, -129);
  ctx.lineTo(Math.cos(beamAngle) * 560, -129 + Math.sin(beamAngle) * 560 - 70);
  ctx.lineTo(Math.cos(beamAngle) * 560, -129 + Math.sin(beamAngle) * 560 + 70);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

export function drawFishingBoats(ctx, race, timeSeconds) {
  const boats = [
    { x: -260, y: -180, angle: 0.4, colour: "#e63946" },
    { x: 240, y: -90, angle: -0.7, colour: "#2456c8" },
    { x: -60, y: 170, angle: 1.9, colour: "#2e9e5b" },
    { x: 430, y: 180, angle: 2.6, colour: "#f2a541" },
    { x: -480, y: 120, angle: -2.2, colour: "#8e44ad" },
  ];
  for (const [index, boat] of boats.entries()) {
    ctx.save();
    ctx.translate(boat.x, boat.y + Math.sin(timeSeconds * 1.3 + index * 2) * 5);
    ctx.rotate(boat.angle + Math.sin(timeSeconds * 0.8 + index) * 0.05);
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.beginPath(); ctx.ellipse(6, 12, 74, 24, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = boat.colour;
    ctx.beginPath();
    ctx.moveTo(-72, 0); ctx.lineTo(-40, -24); ctx.lineTo(48, -24);
    ctx.lineTo(78, 0); ctx.lineTo(48, 24); ctx.lineTo(-40, 24);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-34, -16, 66, 32);
    ctx.strokeStyle = "#6b4a2a";
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(4, -68); ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.beginPath();
    ctx.moveTo(8, -64); ctx.lineTo(8, -8); ctx.lineTo(44, -8);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = boat.colour;
    ctx.beginPath();
    ctx.moveTo(0, -64); ctx.lineTo(0, -20); ctx.lineTo(-32, -20);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

export function drawItemCrates(ctx, race, timeSeconds) {
  for (const box of race.boxes) {
    if (box.taken) continue;
    const p = pointAt(race.track, box.s, box.lateral);
    const bob = Math.sin(timeSeconds * 3.2 + box.row * 1.7 + box.lateral * 4) * 4;
    ctx.save();
    ctx.translate(p.x, p.y + bob);
    ctx.rotate(p.angle);
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    ctx.beginPath(); ctx.ellipse(3, 16 - bob, 26, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffd23f";
    ctx.strokeStyle = "#b97e10";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-24, -24, 48, 48, 9);
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "rgba(122,74,33,0.35)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-24, 0); ctx.lineTo(24, 0);
    ctx.moveTo(0, -24); ctx.lineTo(0, 24);
    ctx.stroke();
    ctx.fillStyle = "#173f5f";
    ctx.font = "900 34px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("?", 0, 2);
    ctx.restore();
  }
  // Dropped anchors waiting on the quay.
  for (const hazard of race.hazards) {
    const p = pointAt(race.track, hazard.s, hazard.lateral);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.strokeStyle = "#33414e";
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, -24); ctx.lineTo(0, 20);
    ctx.moveTo(-16, -12); ctx.lineTo(16, -12);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 6, 20, Math.PI * 0.1, Math.PI * 0.9);
    ctx.stroke();
    ctx.fillStyle = "#ffd23f";
    ctx.beginPath(); ctx.arc(0, -28, 7, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

export function drawFishCart(ctx, race, kart, timeSeconds) {
  const p = pointAt(race.track, kart.s, kart.lateral);
  ctx.save();
  ctx.translate(p.x, p.y);
  // Spray fan behind a kart wading the awash causeway.
  if (kart.spray > 0) {
    ctx.save();
    ctx.rotate(p.angle);
    ctx.fillStyle = "rgba(255,255,255,0.42)";
    for (let i = 0; i < 7; i++) {
      const spread = (i - 3) * 0.22;
      const reach = 22 + kart.spray * 26 + Math.sin(timeSeconds * 17 + i * 2.4) * 9;
      ctx.beginPath();
      ctx.ellipse(-34 - reach / 2, Math.sin(spread) * reach * 0.55, reach / 2, 7, spread, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.rotate(p.angle + kart.steerVisual + (kart.spinSeconds > 0 ? Math.sin(timeSeconds * 22) * 0.9 : 0));
  // Shadow and wheels.
  ctx.fillStyle = "rgba(0,0,0,0.28)";
  ctx.beginPath(); ctx.ellipse(4, 8, 38, 22, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#22252a";
  for (const [wx, wy] of [[24, -19], [24, 19], [-24, -19], [-24, 19]]) {
    ctx.beginPath(); ctx.roundRect(wx - 10, wy - 6, 20, 12, 5); ctx.fill();
  }
  // Cart body in driver colour with a white nose stripe.
  ctx.fillStyle = kart.colour;
  ctx.beginPath(); ctx.roundRect(-36, -20, 74, 40, 13); ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.35)";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.roundRect(18, -20, 20, 40, 10); ctx.fill();
  // Fish crate on the back, silver catch glinting.
  ctx.fillStyle = "#b07a45";
  ctx.beginPath(); ctx.roundRect(-34, -16, 30, 32, 4); ctx.fill();
  ctx.strokeStyle = "#7a4a21";
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = "#cfeefb";
  for (let fish = 0; fish < 3; fish++) {
    ctx.beginPath();
    ctx.ellipse(-26 + fish * 8, -7 + fish * 7, 9, 3.6, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Driver helmet and scarf.
  ctx.fillStyle = kart.colour;
  ctx.beginPath(); ctx.arc(4, 0, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(4, 0, 13, -0.7, 0.7); ctx.fill();
  ctx.fillStyle = "#ffd23f";
  ctx.beginPath();
  ctx.moveTo(-8, 0);
  ctx.lineTo(-26 - Math.sin(timeSeconds * 9 + kart.s * 0.01) * 5, -6);
  ctx.lineTo(-24, 5);
  ctx.closePath(); ctx.fill();
  // Boost sail unfurled.
  if (kart.boostSeconds > 0) {
    ctx.fillStyle = "rgba(255,233,168,0.95)";
    ctx.strokeStyle = "#d97b16";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-2, 0); ctx.lineTo(-44, -30); ctx.lineTo(-40, 4);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
  // Name plate above rival carts, arrow above the player.
  ctx.save();
  ctx.translate(p.x, p.y - 46);
  if (kart.isPlayer) {
    ctx.fillStyle = "#e63946";
    ctx.beginPath();
    ctx.moveTo(0, 12); ctx.lineTo(-11, -6); ctx.lineTo(11, -6);
    ctx.closePath(); ctx.fill();
    ctx.font = "900 19px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "rgba(20,40,60,0.85)";
    ctx.lineWidth = 4;
    ctx.strokeText("YOU", 0, -14);
    ctx.fillText("YOU", 0, -14);
  } else {
    ctx.font = "800 16px system-ui, sans-serif";
    ctx.textAlign = "center";
    const width = ctx.measureText(kart.name).width + 16;
    ctx.fillStyle = "rgba(16,42,64,0.78)";
    ctx.beginPath(); ctx.roundRect(-width / 2, -15, width, 24, 8); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.textBaseline = "middle";
    ctx.fillText(kart.name, 0, -2);
  }
  ctx.restore();
  // Gull flock mobbing a slowed rival.
  if (kart.slowSeconds > 0) {
    ctx.save();
    ctx.translate(p.x, p.y - 66);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    for (let i = 0; i < 5; i++) {
      const gx = Math.cos(timeSeconds * 6 + i * 1.26) * 34;
      const gy = Math.sin(timeSeconds * 6 + i * 1.26) * 12;
      const flap = Math.sin(timeSeconds * 16 + i * 2) * 7;
      ctx.beginPath();
      ctx.moveTo(gx - 13, gy + flap);
      ctx.quadraticCurveTo(gx, gy - 7, gx + 13, gy + flap);
      ctx.stroke();
    }
    ctx.restore();
  }
}

export function drawSprayParticles(ctx, race) {
  for (const particle of race.particles) {
    ctx.fillStyle = particle.colour;
    ctx.globalAlpha = Math.max(0, particle.life);
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawHarbourWorld(ctx, race, timeSeconds) {
  const camera = race.camera;
  ctx.save();
  ctx.translate(VIEW_WIDTH / 2, VIEW_HEIGHT / 2);
  ctx.scale(camera.scale, camera.scale);
  ctx.translate(-camera.x, -camera.y);
  drawWaterBasin(ctx, race, timeSeconds);
  drawFishingBoats(ctx, race, timeSeconds);
  drawQuayRibbon(ctx, race);
  drawCausewayStrip(ctx, race, timeSeconds);
  drawStartLineAndPit(ctx, race);
  drawMarketStalls(ctx, race);
  drawLighthouse(ctx, race, timeSeconds);
  drawItemCrates(ctx, race, timeSeconds);
  const sorted = [...race.karts].sort((a, b) =>
    pointAt(race.track, a.s, a.lateral).y - pointAt(race.track, b.s, b.lateral).y);
  for (const kart of sorted) drawFishCart(ctx, race, kart, timeSeconds);
  drawSprayParticles(ctx, race);
  drawMarketArch(ctx, race, timeSeconds);
  ctx.restore();
  // Dawn sky glow along the top of the frame.
  const sky = ctx.createLinearGradient(0, 0, 0, 150);
  sky.addColorStop(0, "rgba(255,183,120,0.4)");
  sky.addColorStop(1, "rgba(255,183,120,0)");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_WIDTH, 150);
}

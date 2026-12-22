// Track geometry: the Saltmarsh Quay loop as a closed spline. Karts race in
// arc-length coordinates (s along the quay, lateral across it); the inner
// lane of the south sector is the mudflat causeway, the outer lane the high
// quay road. Rendering and physics share these exact samples.

export const TRACK_HALF_WIDTH = 96;
export const CAUSEWAY_SECTOR_START_FRACTION = 0.455;
export const CAUSEWAY_SECTOR_END_FRACTION = 0.675;
export const PIT_ZONE_FRACTION = 0.012;

// Control points clockwise from the market arch on the north quay. The south
// edge (points 6-9) runs along the mudflat where the causeway cuts inside.
export const QUAY_CONTROL_POINTS = [
  [0, -640], [450, -620], [760, -470], [950, -220], [965, 95],
  [800, 385], [500, 560], [170, 625], [-165, 560], [-475, 632],
  [-775, 442], [-952, 132], [-922, -232], [-722, -482], [-422, -612],
];

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return [
    0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

export function buildQuayTrack(samplesPerSpan = 28) {
  const points = QUAY_CONTROL_POINTS;
  const samples = [];
  for (let i = 0; i < points.length; i++) {
    const p0 = points[(i - 1 + points.length) % points.length];
    const p1 = points[i];
    const p2 = points[(i + 1) % points.length];
    const p3 = points[(i + 2) % points.length];
    for (let j = 0; j < samplesPerSpan; j++) {
      samples.push(catmullRom(p0, p1, p2, p3, j / samplesPerSpan));
    }
  }
  const cumulative = [0];
  for (let i = 1; i <= samples.length; i++) {
    const a = samples[i - 1];
    const b = samples[i % samples.length];
    cumulative.push(cumulative[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const length = cumulative[cumulative.length - 1];
  return {
    samples,
    cumulative,
    length,
    halfWidth: TRACK_HALF_WIDTH,
    causewaySector: {
      startS: CAUSEWAY_SECTOR_START_FRACTION * length,
      endS: CAUSEWAY_SECTOR_END_FRACTION * length,
      length: (CAUSEWAY_SECTOR_END_FRACTION - CAUSEWAY_SECTOR_START_FRACTION) * length,
    },
    pitZone: { startS: 0, endS: PIT_ZONE_FRACTION * length * 6 },
  };
}

export function wrapS(track, s) {
  return ((s % track.length) + track.length) % track.length;
}

export function sampleAtS(track, s) {
  const wrapped = wrapS(track, s);
  const cum = track.cumulative;
  let lo = 0, hi = cum.length - 1;
  while (lo < hi - 1) {
    const mid = (lo + hi) >> 1;
    if (cum[mid] <= wrapped) lo = mid; else hi = mid;
  }
  const segLength = Math.max(0.0001, cum[lo + 1] - cum[lo]);
  const t = (wrapped - cum[lo]) / segLength;
  const a = track.samples[lo % track.samples.length];
  const b = track.samples[(lo + 1) % track.samples.length];
  const x = a[0] + (b[0] - a[0]) * t;
  const y = a[1] + (b[1] - a[1]) * t;
  let tx = b[0] - a[0], ty = b[1] - a[1];
  const norm = Math.hypot(tx, ty) || 1;
  tx /= norm; ty /= norm;
  // Outward normal for the clockwise loop: positive lateral is the high
  // quay road, negative lateral the inner mudflat causeway.
  return { x, y, tangentX: tx, tangentY: ty, normalX: ty, normalY: -tx, angle: Math.atan2(ty, tx) };
}

export function pointAt(track, s, lateral) {
  const sample = sampleAtS(track, s);
  const offset = lateral * track.halfWidth;
  return {
    x: sample.x + sample.normalX * offset,
    y: sample.y + sample.normalY * offset,
    angle: sample.angle,
    tangentX: sample.tangentX,
    tangentY: sample.tangentY,
    normalX: sample.normalX,
    normalY: sample.normalY,
  };
}

export function inCausewaySector(track, s) {
  const wrapped = wrapS(track, s);
  return wrapped >= track.causewaySector.startS && wrapped <= track.causewaySector.endS;
}

export function distanceToCausewaySector(track, s) {
  const wrapped = wrapS(track, s);
  if (inCausewaySector(track, wrapped)) return 0;
  if (wrapped < track.causewaySector.startS) return track.causewaySector.startS - wrapped;
  return track.length - wrapped + track.causewaySector.startS;
}

export function inPitZone(track, s, lateral) {
  const wrapped = wrapS(track, s);
  const nearArch = wrapped < track.pitZone.endS || wrapped > track.length - 130;
  return nearArch && lateral > 0.62;
}

// Starting grid: two columns behind the market arch, pole on the inside.
export function gridSlot(track, index) {
  const row = Math.floor(index / 2);
  const column = index % 2;
  return {
    // Raw arc position behind the arch (negative); pointAt wraps it for
    // rendering, and total progress counts from here so lap maths is exact.
    s: -76 - row * 108,
    lateral: column === 0 ? -0.42 : 0.42,
  };
}

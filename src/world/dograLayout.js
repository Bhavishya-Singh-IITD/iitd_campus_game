// Where the way up to Dogra Hall goes (owner, 11 Dec, with a screenshot and photos):
// - stairs up the library's back (north) face, near its north-east corner, onto its roof;
// - from the library roof an open bridge across to Dogra Hall's west wall (the front
//   block's west face), ending on a landing in front of an upper door with "DOGRA HALL"
//   over it;
// - a spiral staircase ("rotating stairs") from the ground up to the same landing, built
//   against the front block's wall with no gap;
// - through the door, straight into the hall: the top landing at the back of the seats.
// Pure geometry, no three.js: overrides.js uses it for the maps and for cutting the hall
// out of the front block; dograRoute.js and dograInside.js build the 3D from it.
// Sizes are a game layout read off the owner's photos, not the real plan (TODO owner).
//
// Wall frame: t = metres along the wall from Dogra Hall's north-west corner towards its
// south-west corner, w = metres out from the wall (+ = west, outside; - = inside the hall).
// Data axes: x = east (m), z = south (m).

export const LEVEL = 7; // m: library roof, bridge, landing, the door and the hall's top landing
export const LIBRARY_ID = 'way/272259457'; // Central Library (OSM, 7 m high)
export const WALL = { from: [-78.26, 3.4], to: [-55.7, 59.52] }; // Dogra Hall's west edge (OSM way/1097568674)

export const GATE = { t: 18.5, half: 1.6, top: 10.2 }; // upper door: centre, half width, top (m)
export const LANDING = { t0: 14.4, t1: 22.65, depth: 4.6 }; // deck in front of the door
export const BRIDGE = { half: 1.8 }; // half width; it runs straight out from the door
export const SPIRAL = { r: 3.2, wall: 0.22, column: 0.85, gap: 0.05, turns: 1.75 };
// Hall inside the front block (t, and depth d = -w into the hall). top = its ceiling.
export const HALL = { t0: 1.2, t1: 59.8, d0: 0.5, d1: 35.2, top: 10.8 };
// Library stairs, along its north face from the north-east corner (l, m: along, out).
export const STAIRS = { start: 1.2, width: 3.0, rise: 0.175, tread: 0.3, steps: 20, mid: 1.6, top: 2.2 };

const len = Math.hypot(WALL.to[0] - WALL.from[0], WALL.to[1] - WALL.from[1]);
export const U = [(WALL.to[0] - WALL.from[0]) / len, (WALL.to[1] - WALL.from[1]) / len]; // along (south)
export const N = [-U[1], U[0]]; // out of the wall (west); same as overrides.js frameOf's "s"
export const wallPoint = (t, w) => [WALL.from[0] + t * U[0] + w * N[0], WALL.from[1] + t * U[1] + w * N[1]];
export const wallLocal = ([x, z]) => {
  const dx = x - WALL.from[0], dz = z - WALL.from[1];
  return [dx * U[0] + dz * U[1], dx * N[0] + dz * N[1]];
};
const r2 = (p) => [Math.round(p[0] * 100) / 100, Math.round(p[1] * 100) / 100];

function insideRing(ring, x, z) {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i], [xj, zj] = ring[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}

// ---------- Library stairs ----------
// Height of the stair surface at l (m along the north face from the corner).
export function stairHeight(l) {
  const { start, rise, tread, steps, mid } = STAIRS;
  const run = steps * tread, flight = steps * rise;
  const l1 = start + run, l2 = l1 + mid, l3 = l2 + run;
  if (l < start) return 0;
  if (l < l1) return rise * Math.min(steps, Math.floor((l - start) / tread) + 1);
  if (l < l2) return flight;
  if (l < l3) return flight + rise * Math.min(steps, Math.floor((l - l2) / tread) + 1);
  return 2 * flight;
}
export const stairEnds = () => {
  const { start, steps, tread, mid, top } = STAIRS;
  const l1 = start + steps * tread, l2 = l1 + mid, l3 = l2 + steps * tread;
  return { l0: start, l1, l2, l3, l4: l3 + top };
};

// ---------- Spiral ----------
// The ramp winds from the entrance (facing west, towards the library) to the exit on the
// landing's side (facing north). psi = angle walked from the entrance (radians); the
// direction at psi is cos(-psi)·N + sin(-psi)·(-U).
export const SPIRAL_EXIT = Math.PI * 3.5; // psi where the exit faces north (1.75 turns)
export const SPIRAL_TOP = SPIRAL_EXIT - 0.45; // the ramp reaches LEVEL here, then a flat top
export const spiralHeight = (psi) => LEVEL * Math.min(1, Math.max(0, psi / SPIRAL_TOP));

export function routeLayout(library) {
  const ring = library.polygon;
  // Library corners: north-east (most north-east point) and the next one west along the north face
  const ne = ring.reduce((m, p) => (p[0] - p[1] > m[0] - m[1] ? p : m));
  const i = ring.indexOf(ne);
  const a = ring[(i + 1) % ring.length], b = ring[(i - 1 + ring.length) % ring.length];
  const nw = a[0] < b[0] ? a : b; // the neighbour to the west: the north face (the other one runs south)
  const vl = Math.hypot(nw[0] - ne[0], nw[1] - ne[1]);
  const v = [(nw[0] - ne[0]) / vl, (nw[1] - ne[1]) / vl];
  let m = [v[1], -v[0]];
  if (insideRing(ring, ne[0] + v[0] * 5 + m[0] * 0.5, ne[1] + v[1] * 5 + m[1] * 0.5)) m = [-m[0], -m[1]];
  const stairPoint = (l, mm) => [ne[0] + v[0] * l + m[0] * mm, ne[1] + v[1] * l + m[1] * mm];

  // Bridge: from the landing straight out (along N) to the library's east face
  const p0 = wallPoint(GATE.t, LANDING.depth);
  let wEnd = null;
  for (let k = 0; k < ring.length; k++) {
    const A = ring[k], B = ring[(k + 1) % ring.length];
    const ex = B[0] - A[0], ez = B[1] - A[1];
    const den = N[0] * ez - N[1] * ex;
    if (Math.abs(den) < 1e-9) continue;
    const qx = A[0] - p0[0], qz = A[1] - p0[1];
    const s = (qx * ez - qz * ex) / den; // along N from p0
    const u = (qx * N[1] - qz * N[0]) / den; // along the edge
    if (s > 0 && u >= 0 && u <= 1 && (wEnd == null || s < wEnd)) wEnd = s;
  }
  const bridgeEnd = wEnd == null ? 22 + LANDING.depth : LANDING.depth + wEnd;

  // Spiral: touching the landing's south end and the wall
  const sc = { t: LANDING.t1 + SPIRAL.r, w: SPIRAL.r + SPIRAL.gap };
  const spiralDir = (psi) => {
    const c = Math.cos(-psi), s = Math.sin(-psi);
    return [c * N[0] - s * U[0], c * N[1] - s * U[1]];
  };
  const centre = wallPoint(sc.t, sc.w);
  const entrance = (() => {
    const d = spiralDir(0.4);
    return r2([centre[0] + d[0] * (SPIRAL.r + 0.8), centre[1] + d[1] * (SPIRAL.r + 0.8)]);
  })();

  return { ne, nw, v, m, stairPoint, bridgeEnd, spiralCentre: centre, spiralLocal: sc, spiralDir, entrance };
}

// Map shapes and names (overrides.js puts them in data.walkways).
export function walkwayShapes(lay) {
  const { l0, l4 } = stairEnds();
  const S = lay.stairPoint;
  const rect = (t0, t1, w0, w1) => [wallPoint(t0, w0), wallPoint(t1, w0), wallPoint(t1, w1), wallPoint(t0, w1)].map(r2);
  const circle = Array.from({ length: 28 }, (_, k) => {
    const a = (k / 28) * Math.PI * 2;
    return r2([lay.spiralCentre[0] + SPIRAL.r * Math.cos(a), lay.spiralCentre[1] + SPIRAL.r * Math.sin(a)]);
  });
  const mid = (poly) => [poly.reduce((s, p) => s + p[0], 0) / poly.length, poly.reduce((s, p) => s + p[1], 0) / poly.length];
  const stairs = [S(l0, 0), S(l4, 0), S(l4, STAIRS.width), S(l0, STAIRS.width)].map(r2);
  const landing = rect(LANDING.t0, LANDING.t1, 0, LANDING.depth);
  return [
    { id: 'custom/library-stairs', kind: 'stairs', name: 'Library Stairs', polygon: stairs, label: mid(stairs), labelHeight: 4.5 },
    { id: 'custom/library-bridge', kind: 'bridge', name: null, polygon: rect(GATE.t - BRIDGE.half, GATE.t + BRIDGE.half, LANDING.depth, lay.bridgeEnd) },
    { id: 'custom/dogra-landing', kind: 'landing', name: 'Dogra Hall Entrance', polygon: landing, label: mid(landing), labelHeight: GATE.top + 2.6 },
    { id: 'custom/spiral-stairs', kind: 'spiral', name: 'Spiral Stairs', polygon: circle, label: lay.spiralCentre, labelHeight: LEVEL + 2.6 },
  ];
}

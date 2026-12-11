// Where the way up to Dogra Hall and the library's parts go. First built on 11 Dec night
// from the owner's sketch and photos; changed on 11 Dec afternoon from two annotated
// screenshots ("Library_fix"):
// - Central Library has three floors (ground, first, second). The bridge from Dogra Hall
//   comes in on its first floor (LEVEL) through a door in the east face, into the library's
//   reading room (libraryInside.js).
// - The library's own stairs: on the north side of the bridge, along the library's east
//   face, from the ground up to the bridge's end, with a bend half way: two flights with a
//   landing between them, the lower flight turned away from the library.
// - An open bridge from the library's door across to Dogra Hall's west wall (the front
//   block's west face), ending on a landing in front of an upper door with "DOGRA HALL"
//   over it.
// - The ramp tower ("Spiral Stairs" on the maps) up to that landing, now on the north side
//   of the bridge (the other side from before): a ramp winding round a long central wall,
//   a rounded rectangle in plan (owner: "rounded rectangular, not circle type"; the photos
//   show long straight runs with round ends, along the building's wall).
// - Three small kiosks against the library's north face, where its stairs stood before:
//   AMUL, Nescafe and Shiru Cafe (owner's screenshot).
// - Through the Dogra door, straight into the hall: the top landing at the back of the seats.
// Pure geometry, no three.js: overrides.js uses it for the maps, the kiosks and for cutting
// the rooms out of the buildings; dograRoute.js, library.js, libraryInside.js and
// dograInside.js build the 3D from it.
// Sizes are a game layout read off the owner's photos, not the real plan (TODO owner).
//
// Wall frame: t = metres along the wall from Dogra Hall's north-west corner towards its
// south-west corner, w = metres out from the wall (+ = west, outside; - = inside the hall).
// Library frame: a = metres along the library's east face from its north-east corner
// (south), s = metres in from that face (west). Data axes: x = east (m), z = south (m).

export const LEVEL = 7; // m: the library's first floor, the bridge, the landing, the door, the hall's top landing
export const LIBRARY_ID = 'way/272259457'; // Central Library (OSM)
export const WALL = { from: [-78.26, 3.4], to: [-55.7, 59.52] }; // Dogra Hall's west edge (OSM way/1097568674)

export const GATE = { t: 18.5, half: 1.6, top: 10.2 }; // upper door: centre, half width, top (m)
export const LANDING = { t0: 14.4, t1: 22.65, depth: 4.6 }; // deck in front of the door
export const BRIDGE = { half: 1.8 }; // half width; it runs straight out from the door
// Hall inside the front block (t, and depth d = -w into the hall). top = its ceiling.
export const HALL = { t0: 1.2, t1: 59.8, d0: 0.5, d1: 35.2, top: 10.8 };

const len = Math.hypot(WALL.to[0] - WALL.from[0], WALL.to[1] - WALL.from[1]);
export const U = [(WALL.to[0] - WALL.from[0]) / len, (WALL.to[1] - WALL.from[1]) / len]; // along (south)
export const N = [-U[1], U[0]]; // out of the wall (west); same as overrides.js frameOf's "s"
export const wallPoint = (t, w) => [WALL.from[0] + t * U[0] + w * N[0], WALL.from[1] + t * U[1] + w * N[1]];
export const wallLocal = ([x, z]) => {
  const dx = x - WALL.from[0], dz = z - WALL.from[1];
  return [dx * U[0] + dz * U[1], dx * N[0] + dz * N[1]];
};
const r2 = (p) => [Math.round(p[0] * 100) / 100, Math.round(p[1] * 100) / 100];

// ---------- Central Library ----------
// OSM's outline is a 46.0 m x 45.0 m rectangle. Three floors: the ground floor up to the
// first floor at LEVEL (the bridge's height), the first floor, the second floor, a parapet.
// TODO (owner to verify): the floor heights are a game choice that keeps the bridge at 7 m.
export const LIBRARY = {
  from: [-102.98, 13.05], // north-east corner (OSM way/272259457)
  to: [-87.39, 56.36], // south-east corner
  length: 46.03, // a: the east face
  depth: 44.97, // s: the north face
  first: LEVEL, // first floor
  second: 10.6, // second floor
  roof: 14.2, // top of the second floor (the parapet goes on to `top`)
  top: 15.2, // the building's height, parapet included
  wall: 0.35, // outer walls: the first floor's room starts this far in
  ceiling: 10.25, // the first floor's ceiling (the second floor's slab is above it)
};
const LU = [(LIBRARY.to[0] - LIBRARY.from[0]) / LIBRARY.length, (LIBRARY.to[1] - LIBRARY.from[1]) / LIBRARY.length]; // along a (south)
const LS = [-LU[1], LU[0]]; // along s (west, into the library); same as overrides.js frameOf's "s"
export const LIB_AXES = { U: LU, S: LS };
export const libPoint = (a, s) => [LIBRARY.from[0] + a * LU[0] + s * LS[0], LIBRARY.from[1] + a * LU[1] + s * LS[1]];
export const libLocal = ([x, z]) => {
  const dx = x - LIBRARY.from[0], dz = z - LIBRARY.from[1];
  return [dx * LU[0] + dz * LU[1], dx * LS[0] + dz * LS[1]];
};

// A line of the wall frame (fixed t, any w) in the library frame: where it is at s = -o
// (o = metres out from the library's east face). Returns { a, w }.
function crossAt(t, o) {
  const p0 = libLocal(wallPoint(t, 0)), p1 = libLocal(wallPoint(t, 1));
  const w = (-o - p0[1]) / (p1[1] - p0[1]);
  return { a: p0[0] + (p1[0] - p0[0]) * w, w };
}
// The bridge ends at the library's east face: metres out from Dogra's wall there.
export const BRIDGE_END = crossAt(GATE.t, 0).w;
// The library's first-floor door, where the bridge meets its east face (a: centre).
export const LIB_DOOR = { a: crossAt(GATE.t, 0).a, half: 1.55, top: LEVEL + 2.9 };
export const bridgeEdgeA = (side, o) => crossAt(GATE.t + side * BRIDGE.half, o).a; // side -1 = north edge
export const bridgeEdgeW = (side, o) => crossAt(GATE.t + side * BRIDGE.half, o).w;
// The seminar room on the first floor (owner's photo), in the south-west corner: a and s
// ranges in the library frame. Its place is a game choice (TODO owner).
export const LIB_SEMINAR = { a: [31.0, LIBRARY.length - LIBRARY.wall], s: [29.5, LIBRARY.depth - LIBRARY.wall] };

// ---------- Library stairs ----------
// In the library frame, o = metres out from its east face (east). The top landing sits
// beside the bridge's end on its north side; the upper flight runs north along the face
// down to the bend landing; the lower flight leaves that landing turned `bend` away from
// the library and comes down to the ground. Solid underneath (pink sandstone).
export const LIB_STAIRS = { width: 3.0, gap: 0.05, rise: 0.175, tread: 0.3, steps: 20, top: 2.4, bendLen: 3.0, bend: (35 * Math.PI) / 180 };

export function libStairs() {
  const { width: W, gap, rise, tread, steps, top, bendLen, bend } = LIB_STAIRS;
  const run = steps * tread, mid = steps * rise;
  const o0 = gap, o1 = gap + W;
  const aN0 = bridgeEdgeA(-1, o0), aN1 = bridgeEdgeA(-1, o1); // the bridge's north edge
  const aT = Math.min(aN0, aN1) - top; // top landing's north end = the upper flight's top
  const a1 = aT - run; // the upper flight's foot (north end) = the bend landing's south edge
  const d = [-Math.cos(bend), Math.sin(bend)]; // down the lower flight (north, away from the face)
  const e = [Math.sin(bend), Math.cos(bend)]; // across it, towards its outer side
  const Q1 = [a1 - bendLen, o0], Q2 = [Q1[0] + W * e[0], Q1[1] + W * e[1]]; // its top edge (inner, outer)
  const B1 = [Q1[0] + run * d[0], Q1[1] + run * d[1]], B2 = [Q2[0] + run * d[0], Q2[1] + run * d[1]]; // its foot
  const topPoly = [[aN0, o0], [aN1, o1], [aT, o1], [aT, o0]];
  const upperPoly = [[aT, o0], [aT, o1], [a1, o1], [a1, o0]];
  const bendPoly = [[a1, o0], [a1, o1], Q2, Q1];
  const lowerPoly = [Q1, Q2, B2, B1];
  const upperAt = (a) => mid + rise * Math.min(steps, Math.max(1, Math.floor((a - a1) / tread) + 1));
  const lowerAt = (a, o) => {
    const v = (a - Q1[0]) * d[0] + (o - Q1[1]) * d[1]; // 0 at the top edge, run at the foot
    return rise * Math.min(steps, Math.max(1, Math.floor((run - v) / tread) + 1));
  };
  // o -> s (library frame) and world points
  const P = ([a, o]) => libPoint(a, -o);
  return {
    W, gap, run, mid, o0, o1, aN0, aN1, aT, a1, d, e, Q1, Q2, B1, B2,
    topPoly, upperPoly, bendPoly, lowerPoly, upperAt, lowerAt, P,
    outline: [[aN0, o0], [aN1, o1], [a1, o1], Q2, B2, B1, Q1],
  };
}

// ---------- Ramp tower ("Spiral Stairs") ----------
// A ramp winding round a long central wall (the core: 2a x 2b), between the core and an
// outer wall that follows it at `width` + `wall`: a rounded rectangle in plan, long side
// along Dogra's wall, touching it and the landing's north end. The ramp starts at the south
// end of the outer side (the side facing the library, open there), runs north, round the
// north end, south along the inner side (by Dogra's wall), round the south end, and once
// more; at the top it goes straight on from the inner side onto a flat top over the south
// end, which opens onto the landing.
// s = metres along the ramp's middle line from its foot; one loop = RAMP_LOOP.
export const RAMP = { a: 3.2, b: 0.3, width: 2.0, wall: 0.22, gap: 0.05, flat: 1.6, entry: 1.6 };
export const RAMP_OUT = RAMP.width + RAMP.wall; // core edge -> outer face of the wall
export const RAMP_C = { t: LANDING.t0 - RAMP.a - RAMP_OUT, w: RAMP.gap + RAMP.b + RAMP_OUT }; // core centre
const RC = RAMP.width / 2; // the middle line, out from the core
const QUARTER = (Math.PI / 2) * RC;
// Pieces of one loop: outer side (north), corner, north end, corner, inner side (south),
// corner, south end, corner. Corner centres are the core's corners.
const PIECE_LEN = [2 * RAMP.a, QUARTER, 2 * RAMP.b, QUARTER, 2 * RAMP.a, QUARTER, 2 * RAMP.b, QUARTER];
const PIECE_START = PIECE_LEN.reduce((acc, l, i) => (acc.push(i ? acc[i - 1] + PIECE_LEN[i - 1] : 0), acc), []);
export const RAMP_LOOP = PIECE_LEN.reduce((t, l) => t + l, 0);
export const RAMP_END = RAMP_LOOP + PIECE_START[5]; // the inner side's south end, one loop up
export const RAMP_TOP = RAMP_END - RAMP.flat; // the ramp reaches LEVEL here, then runs flat
export const rampHeight = (s) => LEVEL * Math.min(1, Math.max(0, s / RAMP_TOP));
export const rampPieceStart = (i) => PIECE_START[i];
export const rampPieceLen = (i) => PIECE_LEN[i];

// Point at s (any loop) and r (out from the core), in the wall frame [t, w], and the
// direction out from the core there [dt, dw].
export function rampPoint(s, r) {
  const { a: A, b: B } = RAMP;
  const { t: tc, w: wc } = RAMP_C;
  let q = ((s % RAMP_LOOP) + RAMP_LOOP) % RAMP_LOOP;
  let i = 0;
  while (i < 7 && q >= PIECE_START[i + 1]) i++;
  const u = q - PIECE_START[i];
  const f = u / PIECE_LEN[i];
  const phi = f * (Math.PI / 2);
  let c, dir;
  switch (i) {
    case 0: return { p: [tc + A - u, wc + B + r], n: [0, 1] };
    case 1: c = [tc - A, wc + B]; dir = [-Math.sin(phi), Math.cos(phi)]; break;
    case 2: return { p: [tc - A - r, wc + B - u], n: [-1, 0] };
    case 3: c = [tc - A, wc - B]; dir = [-Math.cos(phi), -Math.sin(phi)]; break;
    case 4: return { p: [tc - A + u, wc - B - r], n: [0, -1] };
    case 5: c = [tc + A, wc - B]; dir = [Math.sin(phi), -Math.cos(phi)]; break;
    case 6: return { p: [tc + A + r, wc - B + u], n: [1, 0] };
    default: c = [tc + A, wc + B]; dir = [Math.cos(phi), Math.sin(phi)];
  }
  return { p: [c[0] + r * dir[0], c[1] + r * dir[1]], n: dir };
}

// Wall-frame point -> { s (first loop), r, piece } or null inside the core.
export function rampLocate(t, w) {
  const { a: A, b: B } = RAMP;
  const dt = t - RAMP_C.t, dw = w - RAMP_C.w;
  const at = (i, u) => PIECE_START[i] + u;
  const corner = (i, phi, r) => ({ s: at(i, Math.min(Math.PI / 2, Math.max(0, phi)) * RC), r, piece: i });
  if (Math.abs(dt) <= A && dw > B) return { s: at(0, A - dt), r: dw - B, piece: 0 };
  if (Math.abs(dt) <= A && dw < -B) return { s: at(4, dt + A), r: -B - dw, piece: 4 };
  if (Math.abs(dw) <= B && dt < -A) return { s: at(2, B - dw), r: -A - dt, piece: 2 };
  if (Math.abs(dw) <= B && dt > A) return { s: at(6, dw + B), r: dt - A, piece: 6 };
  if (Math.abs(dt) <= A && Math.abs(dw) <= B) return null;
  if (dt < -A && dw > B) { const v = [dt + A, dw - B]; return corner(1, Math.atan2(-v[0], v[1]), Math.hypot(...v)); }
  if (dt < -A && dw < -B) { const v = [dt + A, dw + B]; return corner(3, Math.atan2(-v[1], -v[0]), Math.hypot(...v)); }
  if (dt > A && dw < -B) { const v = [dt - A, dw + B]; return corner(5, Math.atan2(v[0], -v[1]), Math.hypot(...v)); }
  const v = [dt - A, dw - B];
  return corner(7, Math.atan2(v[1], v[0]), Math.hypot(...v));
}

// Floor height in the tower for a player whose feet are at y: the turn of the ramp nearest
// to y, or the flat top over the south end; in the corner outside the wall under the flat
// top (by Dogra's wall), the ground or the top.
export function rampFloor(t, w, y) {
  const loc = rampLocate(t, w);
  if (!loc) return y;
  const cands = [];
  if (loc.r <= RAMP.width + 0.02) {
    // (a point on the line between the last corner and the foot may come back as s = one loop)
    const s0 = loc.s > RAMP_LOOP - 0.01 ? loc.s - RAMP_LOOP : loc.s;
    for (let s = s0; s <= RAMP_END + 1e-6; s += RAMP_LOOP) cands.push(rampHeight(s));
  } else cands.push(0);
  if (loc.piece >= 5) cands.push(LEVEL);
  if (!cands.length) cands.push(LEVEL);
  return cands.reduce((m, h) => (Math.abs(h - y) < Math.abs(m - y) ? h : m));
}

// Outline of the tower at r out from the core ([t, w] points), corners in `n` steps.
export function rampOutline(r, n = 8) {
  const pts = [];
  for (let i = 0; i < 8; i++) {
    const steps = i % 2 ? n : 1;
    for (let k = 0; k < steps; k++) pts.push(rampPoint(PIECE_START[i] + (PIECE_LEN[i] * k) / steps, r).p);
  }
  return pts;
}

// ---------- Kiosks against the library's north face ----------
// s = metres along the north face from the north-east corner, depth out from the face.
// Owner's screenshot: AMUL, then Nescafe, then Shiru, where the library's stairs were.
// TODO (owner to verify): their sizes and exact places.
export const KIOSK = { depth: 3.6, height: 3.4 };
export const KIOSKS = [
  { id: 'custom/kiosk-amul', name: 'AMUL', board: 'AMUL', s: [1.5, 8.5], colors: { bg: '#f4f1e8', fg: '#1d4f9c', border: '#1d4f9c' } },
  { id: 'custom/kiosk-nescafe', name: 'Nescafe', board: 'NESCAFE', s: [14.5, 20.5], colors: { bg: '#9c1f1f', fg: '#ffffff', border: '#f2d6a2' } },
  { id: 'custom/kiosk-shiru', name: 'Shiru Cafe, IIT Delhi', board: 'SHIRU CAFE', s: [32, 41], colors: { bg: '#1e4d5c', fg: '#ffffff', border: '#e7c66a' } },
];
export const kioskPolygon = (k) => [libPoint(0, k.s[0]), libPoint(0, k.s[1]), libPoint(-KIOSK.depth, k.s[1]), libPoint(-KIOSK.depth, k.s[0])].map(r2);

// ---------- Layout and map shapes ----------
export function routeLayout() {
  const stairs = libStairs();
  // The footpath from Dogra's wall now starts at the ramp tower's entrance (outer side)
  const e = rampPoint(RAMP.entry / 2, RAMP_OUT + 1.0).p;
  return { bridgeEnd: BRIDGE_END, stairs, entrance: r2(wallPoint(e[0], e[1])) };
}

// Map shapes and names (overrides.js puts them in data.walkways).
export function walkwayShapes(lay) {
  const rect = (t0, t1, w0, w1) => [wallPoint(t0, w0), wallPoint(t1, w0), wallPoint(t1, w1), wallPoint(t0, w1)].map(r2);
  const mid = (poly) => [poly.reduce((s, p) => s + p[0], 0) / poly.length, poly.reduce((s, p) => s + p[1], 0) / poly.length];
  const st = lay.stairs;
  const stairs = st.outline.map((p) => r2(st.P(p)));
  const upper = st.upperPoly.map(st.P);
  const tower = rampOutline(RAMP_OUT, 6).map(([t, w]) => r2(wallPoint(t, w)));
  const landing = rect(LANDING.t0, LANDING.t1, 0, LANDING.depth);
  return [
    { id: 'custom/library-stairs', kind: 'stairs', name: 'Library Stairs', polygon: stairs, label: mid(upper), labelHeight: 8.5 },
    { id: 'custom/library-bridge', kind: 'bridge', name: null, polygon: rect(GATE.t - BRIDGE.half, GATE.t + BRIDGE.half, LANDING.depth, lay.bridgeEnd) },
    { id: 'custom/dogra-landing', kind: 'landing', name: 'Dogra Hall Entrance', polygon: landing, label: mid(landing), labelHeight: GATE.top + 2.6 },
    { id: 'custom/spiral-stairs', kind: 'spiral', name: 'Spiral Stairs', polygon: tower, label: wallPoint(RAMP_C.t, RAMP_C.w), labelHeight: LEVEL + 2.8 },
  ];
}

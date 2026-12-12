// Zanskar House (OSM relation/5275220 "Zanskar Hostel"), from the owner's photo
// `zanskar-hostel-hauz-khas-delhi-hostels-8kzbbhib18.avif` (12 Dec 2026). Pure geometry (no
// three.js), shared by overrides.js (outline, courtyards, map shapes), zanskar.js (3D) and the
// jump stand.
//
// What the photo shows: red brick with many pale bricks mixed in, a cream concrete band at the
// head of every row of windows, square windows in pairs in grey concrete surrounds with a small
// dark slot over each; four storeys. The camera stands in a paved forecourt looking into an
// inside corner: the two wings come towards it on both sides; between them, facing the camera,
// two narrow brick piers and, set back between them, a lower stair block whose windows sit half
// a floor off the wings' (the bays of the wings next to the piers have their windows at the
// same half levels: stairs). In front of the stair block a porch: two round grey columns under
// a brick box with a cream beam, the navy board "ज़ांस्कर छात्रावास / Zanskar House / IIT Delhi"
// on it, a red LED sign over the dark glass door, four stone steps; one-storey brick blocks
// either side of the porch; a ramp with a steel railing along the right wing; grass beds with a
// green and white kerb and terracotta pots; two lamp posts; a big creeper over the porch and a
// tall one up the left wing; round exhaust grilles; on the right wing's roof, a steel frame
// over the water tanks.
//
// Which corner: OSM's outline is an L of two wings at right angles (each round a courtyard,
// both courtyards in OSM), so it has one inside corner, facing north-north-west; the service
// road from M. Visvesvaraya Marg (OSM way/423820937, way/576331984, way/576331985) ends right
// in front of it. The entrance is built there (TODO owner: the photo does not say which side).
// Seen from the forecourt, the left wing is the east wing (round the east courtyard) and the
// right wing the one along Main Road.
//
// Frame: origin at the L's outer corner by Main Road and Boys Hostel Road (OSM's corner
// (-599.62, -148.62)); u = metres along the east wing (north-north-east), v = metres along the
// Main Road wing (west-north-west). OSM's outline is a clean L in this frame (errors under
// 2 cm). The corner block between the porch and the wings is worked out along the chamfer:
// t = metres along it from its east end (R1), o = metres out from it (into the forecourt).
//
// Guesses (TODO owner): which corner the entrance is in; 4 storeys (counted on the photo; OSM
// says 10 m); the piers', stair block's and porch's sizes; the one-storey blocks; the ramp's
// side; a low dining hall in the middle of the corner block (OSM: solid); everything on the
// back and in the courtyards (no photo); the forecourt's size.
//
// Data axes: x = east (m), z = south (m).

const SQ = Math.SQRT1_2;

export const ZK = {
  id: 'relation/5275220',
  name: 'Zanskar Hostel',
  hi: 'ज़ांस्कर छात्रावास', // as on the board in the photo
  en: 'Zanskar House',
  sub: 'IIT Delhi',
  O: [-599.62, -148.62],
  U: [0.450181, -0.892937],
  V: [-0.892937, -0.450181],
  plinth: 0.6, // porch and ground floor (four 0.15 m steps)
  ground: 3.5, // ground floor, floor to floor
  floor: 3.2,
  floors: 4, // ground + 3 (photo)
  parapet: 0.9,
  roofIn: 0.75, // flat roofs lie this far below the parapet top
  room: 3.3, // one room: windows come in pairs, two rooms a copy of the texture
  // the L: the east wing u 0..80.81 x v 0..36.91, the Main Road wing u 0..33.66 x v 0..80.71
  L: [[80.81, 0], [0, 0], [0, 80.71], [33.66, 80.71], [33.66, 36.91], [80.81, 36.91]],
  inner: [33.66, 36.91], // the inside corner
  courts: [
    { u0: 7.58, u1: 21.39, v0: 39.32, v1: 74.78 }, // Main Road wing
    { u0: 38.03, u1: 72.59, v0: 7.76, v1: 26.3 }, // east wing
  ],
  hall: { u0: 7.58, u1: 21.39, v0: 7.76, v1: 26.3 }, // low dining hall inside the corner block (guess)
  chamfer: 6.22, // the piers and the stair block fill the inside corner this far along each wing
  pier: 2.2, // width of each pier along the chamfer
  recess: 1.5, // the stair block's face stands this far behind the piers'
  linkDepth: 9, // the stair block goes this far back from its face (into the corner)
  porch: { half: 3.0, front: 3.0, steps: 4, rise: 0.15, tread: 0.35, stepHalf: 3.8 },
  low: { front: 1.8 }, // one-storey blocks either side of the porch: their face, out from the chamfer
  ramp: { width: 1.5, len: 7.2 },
  stairBay: 3.6, // stair bays (windows at half levels)
};

export const level = (k) => ZK.plinth + (k <= 0 ? 0 : ZK.ground + (k - 1) * ZK.floor);
export const TOP = level(ZK.floors) + ZK.parapet; // 14.6 m
export const LINK_TOP = level(3) + 1.1; // 11.6 m
export const LOW_TOP = 4.4;
export const HALL_TOP = 7.2;
export const HEIGHT = { tall: TOP, pier: TOP, link: LINK_TOP, low: LOW_TOP, hall: HALL_TOP };
export const LD = ZK.chamfer / SQ; // chamfer length, 8.8 m
export const TMID = LD / 2;

// ---------- Frames ----------
export function toWorld(u, v) {
  return [ZK.O[0] + u * ZK.U[0] + v * ZK.V[0], ZK.O[1] + u * ZK.U[1] + v * ZK.V[1]];
}
export function dirWorld(du, dv) {
  return [du * ZK.U[0] + dv * ZK.V[0], du * ZK.U[1] + dv * ZK.V[1]];
}
export function toLocal(x, z) {
  const dx = x - ZK.O[0], dz = z - ZK.O[1];
  return [dx * ZK.U[0] + dz * ZK.U[1], dx * ZK.V[0] + dz * ZK.V[1]];
}
export const ringWorld = (ring) => ring.map(([u, v]) => toWorld(u, v));
export const rectRing = (r) => [[r.u0, r.v0], [r.u1, r.v0], [r.u1, r.v1], [r.u0, r.v1]];

// Chamfer frame: t along it from R1 (on the east wing's inner face) to R2 (on the Main Road
// wing's), o out into the forecourt.
const R1 = [ZK.inner[0] + ZK.chamfer, ZK.inner[1]];
export function TO(t, o) {
  return [R1[0] + (-t + o) * SQ, R1[1] + (t + o) * SQ];
}
export const T_DIR = [-SQ, SQ]; // (u, v) direction of +t
export const O_DIR = [SQ, SQ]; // (u, v) direction of +o

export function pointIn(ring, x, y) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

// ---------- The blocks ----------
// Every part of the building as a polygon in (u, v) with a height; parts touch along shared
// lines, never overlap. tall: the L (notched where the stair block goes in) with the courtyards
// and the hall as holes; pier: the two piers; link: the stair block; low: the one-storey blocks;
// hall: the dining hall.
export function blocks() {
  const p = ZK.pier, r = ZK.recess, back = -(ZK.recess + ZK.linkDepth), f = ZK.low.front;
  const pl = TMID - ZK.porch.half, pr = TMID + ZK.porch.half;
  const X1 = TO(p, -p), X2 = TO(LD - p, -p);
  const [A, B, C, D, , F] = ZK.L;
  const tall = { key: 'tall', kind: 'tall', ring: [A, B, C, D, X2, TO(LD - p, back), TO(p, back), X1, F], holes: [...ZK.courts.map(rectRing), rectRing(ZK.hall)] };
  return [
    tall,
    { key: 'hall', kind: 'hall', ring: rectRing(ZK.hall), holes: [] },
    { key: 'link', kind: 'link', ring: [TO(p, -r), TO(LD - p, -r), TO(LD - p, back), TO(p, back)], holes: [] },
    { key: 'pierA', kind: 'pier', ring: [TO(0, 0), TO(p, 0), X1], holes: [] },
    { key: 'pierB', kind: 'pier', ring: [TO(LD, 0), X2, TO(LD - p, 0)], holes: [] },
    { key: 'lowA', kind: 'low', ring: [TO(-f, f), TO(pl, f), TO(pl, 0), TO(0, 0)], holes: [] },
    { key: 'lowB', kind: 'low', ring: [TO(pr, f), TO(LD + f, f), TO(LD, 0), TO(pr, 0)], holes: [] },
  ].map((b) => ({ ...b, h: HEIGHT[b.kind] }));
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];

function edgesOfBlock(b) {
  const solidAt = (u, v) => pointIn(b.ring, u, v) && !b.holes.some((h) => pointIn(h, u, v));
  const out = [];
  [b.ring, ...b.holes].forEach((ring, ri) => {
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], c = ring[(i + 1) % ring.length];
      const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
      if (len < 1e-3) continue;
      const d = [(c[0] - a[0]) / len, (c[1] - a[1]) / len];
      let n = [d[1], -d[0]];
      const m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
      if (solidAt(m[0] + n[0] * 0.02, m[1] + n[1] * 0.02)) n = [-n[0], -n[1]];
      out.push({ block: b, a, c, d, n, len, hole: ri > 0 ? ri - 1 : -1 });
    }
  });
  return out;
}

// Wall runs: every stretch of block edge that stands above what is next to it. { a, b (u, v),
// n (outward, u v), y0, y1, kind, facing ('out', 'court' or 'step'), len }.
export function wallRuns(B = blocks()) {
  const edges = B.flatMap(edgesOfBlock);
  const runs = [];
  for (const e of edges) {
    const cuts = [];
    for (const g of edges) {
      if (g.block === e.block || dot(g.n, e.n) > -0.999) continue;
      if (Math.abs(dot(sub(g.a, e.a), e.n)) > 0.01) continue;
      const s1 = dot(sub(g.a, e.a), e.d), s2 = dot(sub(g.c, e.a), e.d);
      const lo = Math.max(0, Math.min(s1, s2)), hi = Math.min(e.len, Math.max(s1, s2));
      if (hi - lo > 0.01) cuts.push({ lo, hi, h: g.block.h });
    }
    const S = [...new Set([0, e.len, ...cuts.flatMap((c) => [c.lo, c.hi])])].sort((x, y) => x - y);
    for (let i = 0; i + 1 < S.length; i++) {
      const s0 = S[i], s1 = S[i + 1];
      if (s1 - s0 < 0.01) continue;
      const mid = (s0 + s1) / 2;
      const hN = Math.max(0, ...cuts.filter((c) => c.lo <= mid && c.hi >= mid).map((c) => c.h));
      if (hN >= e.block.h - 1e-6) continue;
      const facing = hN > 0 ? 'step' : e.hole >= 0 ? 'court' : 'out';
      const a = [e.a[0] + e.d[0] * s0, e.a[1] + e.d[1] * s0], b = [e.a[0] + e.d[0] * s1, e.a[1] + e.d[1] * s1];
      runs.push({ a, b, n: e.n, d: e.d, y0: hN, y1: e.block.h, kind: e.block.kind, key: e.block.key, facing, len: s1 - s0 });
    }
  }
  return splitStairs(runs);
}

// Stair bays (windows at half levels; a run's `stair` is its bay's two ends): next to each pier on the wings' inner faces (photo), and
// one on each other face of the wings (guess).
export function stairSegments() {
  const w = ZK.stairBay, [iu, iv] = ZK.inner, c = ZK.chamfer;
  return [
    [[iu + c, iv], [iu + c + w, iv]],
    [[iu, iv + c], [iu, iv + c + w]],
    [[80.81, 18.45 - w / 2], [80.81, 18.45 + w / 2]],
    [[16.83 - w / 2, 80.71], [16.83 + w / 2, 80.71]],
    [[0, 37 - w / 2], [0, 37 + w / 2]],
    [[37 - w / 2, 0], [37 + w / 2, 0]],
  ];
}

function splitStairs(runs) {
  const segs = stairSegments();
  const out = [];
  for (const r of runs) {
    if (r.kind !== 'tall' || r.facing === 'court') { out.push(r); continue; }
    let pieces = [{ s0: 0, s1: r.len, stair: null }];
    for (const [p, q] of segs) {
      if (Math.abs(dot(sub(p, r.a), r.n)) > 0.01 || Math.abs(dot(sub(q, r.a), r.n)) > 0.01) continue;
      const s1 = dot(sub(p, r.a), r.d), s2 = dot(sub(q, r.a), r.d);
      const lo = Math.max(0, Math.min(s1, s2)), hi = Math.min(r.len, Math.max(s1, s2));
      if (hi - lo < 0.3) continue;
      pieces = pieces.flatMap((pc) => {
        if (pc.stair || hi <= pc.s0 || lo >= pc.s1) return [pc];
        return [
          { s0: pc.s0, s1: Math.max(pc.s0, lo), stair: null },
          { s0: Math.max(pc.s0, lo), s1: Math.min(pc.s1, hi), stair: [p, q] },
          { s0: Math.min(pc.s1, hi), s1: pc.s1, stair: null },
        ].filter((x) => x.s1 - x.s0 > 0.01);
      });
    }
    for (const pc of pieces) {
      const a = [r.a[0] + r.d[0] * pc.s0, r.a[1] + r.d[1] * pc.s0], b = [r.a[0] + r.d[0] * pc.s1, r.a[1] + r.d[1] * pc.s1];
      out.push({ ...r, a, b, len: pc.s1 - pc.s0, stair: pc.stair });
    }
  }
  return out;
}

// Rectangles for collision (the L without its courtyards; the hall is solid too).
export function collisionRects() {
  const us = [0, 7.58, 21.39, 33.66, 38.03, 72.59, 80.81], vs = [0, 7.76, 26.3, 36.91, 39.32, 74.78, 80.71];
  const out = [];
  for (let j = 0; j + 1 < vs.length; j++) {
    let run = null;
    for (let i = 0; i + 1 < us.length; i++) {
      const u = (us[i] + us[i + 1]) / 2, v = (vs[j] + vs[j + 1]) / 2;
      const ok = pointIn(ZK.L, u, v) && !ZK.courts.some((c) => u > c.u0 && u < c.u1 && v > c.v0 && v < c.v1);
      if (ok && run) run.u1 = us[i + 1];
      else {
        if (run) out.push(run);
        run = ok ? { u0: us[i], u1: us[i + 1], v0: vs[j], v1: vs[j + 1] } : null;
      }
    }
    if (run) out.push(run);
  }
  return out;
}

// ---------- Outline for the data (world): the L, the piers, the one-storey blocks and the
// porch's roof; the courtyards as holes ----------
export function zanskarShape() {
  const f = ZK.low.front, pl = TMID - ZK.porch.half, pr = TMID + ZK.porch.half, pf = ZK.porch.front;
  const [A, B, C, D, , F] = ZK.L;
  const ring = [A, B, C, D, TO(LD + f, f), TO(pr, f), TO(pr, pf), TO(pl, pf), TO(pl, f), TO(-f, f), F];
  const r2 = (p) => [Math.round(p[0] * 100) / 100, Math.round(p[1] * 100) / 100];
  return { polygon: ringWorld(ring).map(r2), holes: ZK.courts.map((c) => ringWorld(rectRing(c)).map(r2)) };
}

// ---------- In front: porch, steps, landing, ramp, beds, forecourt ----------
export function porchRing() {
  const pl = TMID - ZK.porch.half, pr = TMID + ZK.porch.half;
  return [TO(pl, -ZK.recess), TO(pr, -ZK.recess), TO(pr, ZK.porch.front), TO(pl, ZK.porch.front)];
}
// Steps down from the porch: i = 0 is the top step below the porch floor.
export function stepRings() {
  const P = ZK.porch, out = [];
  for (let i = 0; i < P.steps - 1; i++) {
    const o0 = P.front + i * P.tread, o1 = P.front + (i + 1) * P.tread;
    out.push({ y: ZK.plinth - (i + 1) * P.rise, ring: [TO(TMID - P.stepHalf, o0), TO(TMID + P.stepHalf, o0), TO(TMID + P.stepHalf, o1), TO(TMID - P.stepHalf, o1)] });
  }
  return out;
}
// The landing from the porch along the right one-storey block to the top of the ramp, and the
// ramp down along the Main Road wing (+v), against its wall.
export function landingRing() {
  const f = ZK.low.front, pr = TMID + ZK.porch.half;
  const top = TO(LD + f, f); // where the right block meets the wing
  return [TO(pr, f), top, [top[0] + ZK.ramp.width, top[1]], TO(pr, ZK.porch.front)];
}
export function rampInfo() {
  const f = ZK.low.front;
  const top = TO(LD + f, f);
  const u0 = top[0], u1 = top[0] + ZK.ramp.width, v0 = top[1], v1 = top[1] + ZK.ramp.len;
  return { u0, u1, v0, v1, ring: [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], yAt: (v) => ZK.plinth * Math.min(1, Math.max(0, 1 - (v - v0) / (v1 - v0))) };
}
// Grass beds with a kerb: along the ramp (right), in front of the left block and along the east
// wing (left).
export function bedRings() {
  const R = rampInfo(), f = ZK.low.front;
  const right = [[R.u1 + 0.2, R.v0 + 0.4], [R.u1 + 2.4, R.v0 + 0.4], [R.u1 + 2.4, R.v1 + 4.2], [R.u1 + 0.2, R.v1 + 4.2]];
  const pl = TMID - ZK.porch.half - 0.1;
  const P3 = TO(pl, 3.3);
  const tFace = (39.0 - R1[1]) / SQ - 3.3; // where o = 3.3 reaches v = 39.0
  const left = [TO(-f, f), TO(pl, f), P3, TO(tFace, 3.3), [56, 39.0], [56, ZK.inner[1]]];
  return { right, left };
}
export function forecourtRing() {
  const f = ZK.low.front, pl = TMID - ZK.porch.half, pr = TMID + ZK.porch.half;
  return [TO(-f, f), [60, 36.91], [60, 51.0], [54, 53.3], [48.2, 58.4], [43, 65], [33.66, 65], TO(LD + f, f), TO(pr, f), TO(pl, f)];
}

// Courtyards: a paved walk round the edge, a lawn inside (no photo: guess).
const WALK = 2.0;
export function courtLayout(c) {
  const r = (u0, u1, v0, v1) => rectRing({ u0, u1, v0, v1 });
  return {
    paved: [
      r(c.u0, c.u1, c.v0, c.v0 + WALK), r(c.u0, c.u1, c.v1 - WALK, c.v1),
      r(c.u0, c.u0 + WALK, c.v0 + WALK, c.v1 - WALK), r(c.u1 - WALK, c.u1, c.v0 + WALK, c.v1 - WALK),
    ],
    lawn: r(c.u0 + WALK, c.u1 - WALK, c.v0 + WALK, c.v1 - WALK),
  };
}

// Shapes for the minimap and the full map, in world metres.
export function zanskarMapShapes() {
  const W = ringWorld;
  const out = [{ type: 'paved', polygon: W(forecourtRing()) }];
  out.push({ type: 'paved', polygon: W(porchRing()) });
  for (const s of stepRings()) out.push({ type: 'paved', polygon: W(s.ring) });
  out.push({ type: 'paved', polygon: W(landingRing()) });
  out.push({ type: 'paved', polygon: W(rampInfo().ring) });
  const beds = bedRings();
  out.push({ type: 'grass', polygon: W(beds.right) }, { type: 'grass', polygon: W(beds.left) });
  for (const c of ZK.courts) {
    const L = courtLayout(c);
    for (const p of L.paved) out.push({ type: 'paved', polygon: W(p) });
    out.push({ type: 'grass', polygon: W(L.lawn) });
  }
  return out;
}

// Jump stand: in the forecourt on the corner's middle line, looking at the porch (like the photo).
export function zanskarSpots() {
  return { main: { stand: toWorld(...TO(TMID, 16)), look: toWorld(...TO(TMID, ZK.porch.front)) } };
}

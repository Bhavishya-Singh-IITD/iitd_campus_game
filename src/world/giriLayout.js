// Dronagiri and Saptagiri hostels, from the owner's photos (12 Dec 2026): `images (40).jpeg`
// (Dronagiri) and `images (38).jpeg` (Saptagiri). Pure geometry (no three.js), shared by
// overrides.js (outlines, courtyards, map shapes) and giri.js (3D).
//
// OSM: each hostel is a "construction" multipolygon with two courtyards (Dronagiri
// relation/17287546, Saptagiri relation/17287547: about 68 m x 39 m, wings 5-9 m deep), plus a
// rough way round its whole site that carries the name (way/1527964005 "Dronagiri House",
// way/1527964006 "Saptagiri House"). The rough ways are dropped and the names go to the
// relations. The outlines below are OSM's, straightened in each hostel's frame (OSM's
// building:levels says 7; both photos show eight storeys, ground + 7).
//
// Frame of a hostel: s = metres along its entrance face from the left end (seen from outside),
// d = metres in from that face (negative = outside). Dronagiri's entrance face is its west face,
// on the service road way/1187549179 (the owner, 12 Dec, from a screenshot at (-529.8, -173.6)
// looking east: "Dronagiri ki entrance idhar se hai"); Saptagiri's is its west face too (towards
// Boys Hostel Road, the long face with the shallow recess in the middle: a guess).
//
// What is tall and what is low (TODO owner: guesses from the two photos):
// - Everything is eight storeys of brick in a cream concrete grid, except:
// - Dronagiri: the middle of the west wing, two storeys, with a glass lobby that goes through to
//   the west courtyard, between two cream towers (photo 40 is the view from inside that court,
//   looking west: tall wings either side, the low glass block at the end, sky above it);
// - Saptagiri: the two blocks in the entrance-face recess, either side of the middle wing, two
//   storeys, each with a glass lobby through to its courtyard; the middle wing, two storeys, its
//   side on the south courtyard a curved colonnade with grass terraces in front of it (photo 38);
// - cream stair cores, a little taller: beside the low blocks and on the back faces.
//
// Data axes: x = east (m), z = south (m).

export const GIRI = {
  plinth: 0.3,
  ground: 3.9, // ground floor, floor to floor
  floor: 3.2, // upper floors
  floors: 8, // ground + 7 (photos)
  parapet: 1.0,
  roofIn: 0.8, // flat roofs lie this far below the parapet top
  lowFloors: 2,
  lowParapet: 1.2,
  coreUp: 2.2, // the cream stair cores rise this far above the parapet
  bay: 3.3, // one room on the brick faces
  frame: 0.22, // how far the cream bands and pilasters stand out
  lobby: { width: 7, door: 2.4, floor: 0.15 },
};
export const level = (k) => GIRI.plinth + (k <= 0 ? 0 : GIRI.ground + (k - 1) * GIRI.floor);
export const TOP = level(GIRI.floors) + GIRI.parapet; // 27.6 m
export const CORE_TOP = TOP + GIRI.coreUp; // 29.8 m
export const LOW_TOP = level(GIRI.lowFloors) + GIRI.lowParapet; // 8.6 m
export const HEIGHT = { tall: TOP, core: CORE_TOP, low: LOW_TOP, lobby: LOW_TOP, mid: LOW_TOP, lens: LOW_TOP };
export const BUILT = ['tall', 'core', 'low', 'lobby', 'mid'];

const rect = (s0, s1, d0, d1) => ({ s0, s1, d0, d1 });

export const PLANS = {
  dronagiri: {
    key: 'dronagiri',
    id: 'relation/17287546',
    site: 'way/1527964005',
    name: 'Dronagiri House',
    en: 'DRONAGIRI',
    hi: 'द्रोणागिरि', // TODO owner: Hindi spelling (not in the photo)
    // frame: world = O + s * R + d * N; s runs south along the west face, d east
    O: [-498.0214, -209.2343],
    R: [0.228351, 0.973579],
    N: [0.973579, -0.228351],
    outer: [
      [8.7, 0], [39.2, 0], [39.2, 16], [36.3, 16], [36.3, 51.8], [39.2, 51.8], [39.2, 57.4], [35, 57.4], [35, 59.4],
      [39.2, 59.4], [39.2, 67.6], [3.6, 67.6], [3.6, 48.5], [5.6, 48.5], [5.6, 45.4], [2.5, 45.4], [2.5, 34.7],
      [5.3, 34.7], [5.3, 31.9], [3, 31.9], [3, 11.8], [0, 11.8], [0, 3.8], [8.7, 3.8],
    ],
    courts: [rect(11.8, 31.4, 9.2, 31.5), rect(11.2, 31.4, 37.2, 59.5)],
    low: [rect(8.7, 31.4, 0, 9.2)],
    cores: [rect(0, 8.7, 3.8, 11.8), rect(31.4, 39.2, 0, 9.2), rect(28.8, 36.3, 31.5, 37.2), rect(31.4, 39.2, 51.8, 57.4), rect(2.5, 9.7, 34.7, 45.4)],
    lobbies: [{ low: 0, s: 21.6, board: true }],
    photoCourt: 0, // the courtyard of photo 40 (looking west at the low block from inside)
  },
  saptagiri: {
    key: 'saptagiri',
    id: 'relation/17287547',
    site: 'way/1527964006',
    name: 'Saptagiri House',
    en: 'SAPTAGIRI',
    hi: 'सप्तगिरि', // TODO owner: Hindi spelling (not in the photo)
    O: [-554.15, -268.12],
    R: [0.224436, 0.974488],
    N: [0.974488, -0.224436],
    outer: [
      [0, 1.4], [8.3, 1.4], [8.3, 4.7], [9.3, 4.7], [9.3, 0], [16, 0], [16, 4.5], [16.8, 4.5], [16.8, 3.4],
      [51.8, 3.4], [51.8, 0], [58.1, 0], [58.1, 4.8], [59.2, 4.8], [59.2, 0.6], [67.3, 0.6], [67.3, 31.1],
      [64, 31.1], [64, 39.8], [55.8, 39.8], [55.8, 37.4], [36.6, 37.4], [36.6, 35], [33.3, 35], [33.3, 37.4],
      [22, 37.4], [22, 35.3], [19.6, 35.3], [19.6, 37.7], [0, 37.7],
    ],
    courts: [rect(9.2, 30.2, 9.3, 27.9), rect(35.9, 58.3, 8.7, 28.9)],
    low: [rect(16.8, 30.2, 3.4, 9.3), rect(35.9, 51.8, 3.4, 8.7)],
    mid: rect(30.2, 35.9, 8.7, 28.9), // the middle wing: low, curved colonnade on the south court
    curve: { court: 1, sag: 3.5, colonnade: 2.5, terraces: 4, step: 0.3, depth: 1.1, walk: 1.8 },
    cores: [rect(9.3, 16.8, 0, 9.3), rect(30.2, 35.9, 3.4, 8.7), rect(51.8, 58.1, 0, 8.7), rect(22, 33.3, 29.5, 37.4)],
    lobbies: [{ low: 0, s: 23.5 }, { low: 1, s: 47.9, board: true }],
    photoCourt: 1, // the courtyard of photo 38 (curved colonnade, terraces)
    standOut: 15,
  },
};

// ---------- Frames ----------
export function toWorld(P, s, d) {
  return [P.O[0] + s * P.R[0] + d * P.N[0], P.O[1] + s * P.R[1] + d * P.N[1]];
}
export function dirWorld(P, ns, nd) {
  return [ns * P.R[0] + nd * P.N[0], ns * P.R[1] + nd * P.N[1]];
}
export function toLocal(P, x, z) {
  const dx = x - P.O[0], dz = z - P.O[1];
  // R and N are orthonormal
  return [dx * P.R[0] + dz * P.R[1], dx * P.N[0] + dz * P.N[1]];
}
export const ringWorld = (P, ring) => ring.map(([s, d]) => toWorld(P, s, d));
export const rectRing = (r) => [[r.s0, r.d0], [r.s1, r.d0], [r.s1, r.d1], [r.s0, r.d1]];
const inRect = (r, s, d) => s > r.s0 && s < r.s1 && d > r.d0 && d < r.d1;

export function pointIn(ring, x, y) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

// ---------- Saptagiri's curve ----------
// The middle wing's side on the south court is an arc, concave towards the court: its ends
// stand `sag` m out into the court at the court's front and back edges, its middle on the
// court's edge. Columns stand on the arc, the glazed wall `colonnade` m behind it; grass
// terraces step down from the colonnade into the court, clear of `walk` m wide paths along
// the court's front and back sides.
export function curveOf(P) {
  if (!P.curve) return null;
  const k = P.curve, c = P.courts[k.court];
  const half = (c.d1 - c.d0) / 2;
  const r = (half * half + k.sag * k.sag) / (2 * k.sag);
  const C = [c.s0 + r, (c.d0 + c.d1) / 2];
  const sAt = (rad, d) => C[0] - Math.sqrt(Math.max(0, rad * rad - (d - C[1]) ** 2));
  const arc = (rad, dA, dB, n = 24) => Array.from({ length: n + 1 }, (_, i) => {
    const d = dA + ((dB - dA) * i) / n;
    return [sAt(rad, d), d];
  });
  const rg = r + k.colonnade;
  const lens = [[c.s0, c.d0], ...arc(r, c.d0, c.d1), [c.s0, c.d1]];
  const courtRing = [...arc(r, c.d1, c.d0), [c.s1, c.d0], [c.s1, c.d1]]; // the court without the lens
  const colonnade = [...arc(r, c.d0, c.d1), ...arc(rg, c.d1, c.d0)]; // floor under the columns
  const mid = P.mid;
  const block = [[mid.s0, c.d0], ...arc(rg, c.d0, c.d1), [mid.s0, c.d1]]; // solid part (collision)
  const dA = c.d0 + k.walk, dB = c.d1 - k.walk;
  const terraces = Array.from({ length: k.terraces }, (_, i) => {
    const r1 = r - i * k.depth, r0 = r - (i + 1) * k.depth;
    return { y: (k.terraces - i) * k.step, r0, r1, ring: [...arc(r1, dA, dB, 16), ...arc(r0, dB, dA, 16)] };
  });
  const platform = k.terraces * k.step + 0.15;
  return { court: c, r, rg, C, sAt, arc, lens, courtRing, colonnade, block, terraces, platform, dA, dB, lensRect: rect(c.s0, c.s0 + k.sag, c.d0, c.d1) };
}

// ---------- The plan as a grid of cells ----------
// Every s and d where something starts or ends cuts the plan into cells; each cell is outside,
// a courtyard, or a part of the building: tall, core, low, lobby, mid (Saptagiri's low middle
// wing) or lens (courtyard cells under Saptagiri's curve, built by the curve's own code).
export function giriGrid(P) {
  const S = new Set(), D = new Set();
  const add = (r) => { S.add(r.s0); S.add(r.s1); D.add(r.d0); D.add(r.d1); };
  for (const [s, d] of P.outer) { S.add(s); D.add(d); }
  [...P.courts, ...P.low, ...P.cores, ...(P.mid ? [P.mid] : [])].forEach(add);
  const lobbyRects = P.lobbies.map((lb) => {
    const lo = P.low[lb.low], w = GIRI.lobby.width / 2;
    return rect(lb.s - w, lb.s + w, lo.d0, lo.d1);
  });
  lobbyRects.forEach(add);
  const cv = curveOf(P);
  if (cv) add(cv.lensRect);
  const ss = [...S].sort((a, b) => a - b), ds = [...D].sort((a, b) => a - b);
  const kind = (s, d) => {
    if (!pointIn(P.outer, s, d)) return 'out';
    const ci = P.courts.findIndex((c) => inRect(c, s, d));
    if (ci >= 0) return cv && inRect(cv.lensRect, s, d) ? 'lens' : 'court';
    if (lobbyRects.some((r) => inRect(r, s, d))) return 'lobby';
    if (P.low.some((r) => inRect(r, s, d))) return 'low';
    if (P.mid && inRect(P.mid, s, d)) return 'mid';
    if (P.cores.some((r) => inRect(r, s, d))) return 'core';
    return 'tall';
  };
  const cells = [];
  for (let i = 0; i + 1 < ss.length; i++) {
    for (let j = 0; j + 1 < ds.length; j++) {
      const s0 = ss[i], s1 = ss[i + 1], d0 = ds[j], d1 = ds[j + 1];
      cells.push({ i, j, s0, s1, d0, d1, kind: kind((s0 + s1) / 2, (d0 + d1) / 2) });
    }
  }
  const at = (i, j) => (i < 0 || j < 0 || i >= ss.length - 1 || j >= ds.length - 1 ? null : cells[i * (ds.length - 1) + j]);
  return { ss, ds, cells, at, lobbyRects, curve: cv };
}

// Rectangles of one kind of cell, merged along s in each row of cells (for roofs and colliders).
export function mergedRects(G, kinds) {
  const out = [];
  for (let j = 0; j + 1 < G.ds.length; j++) {
    let run = null;
    for (let i = 0; i + 1 < G.ss.length; i++) {
      const c = G.at(i, j);
      if (kinds.includes(c.kind) && run && run.kind === c.kind) run.s1 = c.s1;
      else {
        if (run) out.push(run);
        run = kinds.includes(c.kind) ? { kind: c.kind, s0: c.s0, s1: c.s1, d0: c.d0, d1: c.d1 } : null;
      }
    }
    if (run) out.push(run);
  }
  return out;
}

// ---------- Walls ----------
// One run per straight stretch of wall with the same kind, heights and side: { axis ('s' =
// constant s, normal along s; 'd' = constant d), c (that constant), t0..t1 (range along the
// other coordinate), n (+1 / -1: the outward normal along the axis), y0, y1, kind, facing
// ('out', 'court' or 'step': above a lower part of the building) }.
export function giriWalls(P, G = giriGrid(P)) {
  const raw = [];
  const hOf = (c) => (!c || c.kind === 'out' || c.kind === 'court' ? 0 : HEIGHT[c.kind]);
  for (const c of G.cells) {
    if (!BUILT.includes(c.kind)) continue;
    const h = HEIGHT[c.kind];
    const sides = [
      { nb: G.at(c.i - 1, c.j), axis: 's', cc: c.s0, n: -1, t0: c.d0, t1: c.d1 },
      { nb: G.at(c.i + 1, c.j), axis: 's', cc: c.s1, n: 1, t0: c.d0, t1: c.d1 },
      { nb: G.at(c.i, c.j - 1), axis: 'd', cc: c.d0, n: -1, t0: c.s0, t1: c.s1 },
      { nb: G.at(c.i, c.j + 1), axis: 'd', cc: c.d1, n: 1, t0: c.s0, t1: c.s1 },
    ];
    for (const sd of sides) {
      const hn = hOf(sd.nb);
      if (hn >= h - 1e-6) continue;
      const facing = !sd.nb || sd.nb.kind === 'out' ? 'out' : sd.nb.kind === 'court' ? 'court' : 'step';
      raw.push({ axis: sd.axis, c: sd.cc, t0: sd.t0, t1: sd.t1, n: sd.n, y0: hn, y1: h, kind: c.kind, facing });
    }
  }
  // merge touching runs on the same line with the same everything
  raw.sort((a, b) => (a.axis < b.axis ? -1 : a.axis > b.axis ? 1 : a.c - b.c || a.n - b.n || a.t0 - b.t0));
  const out = [];
  for (const w of raw) {
    const last = out[out.length - 1];
    if (last && last.axis === w.axis && Math.abs(last.c - w.c) < 1e-6 && last.n === w.n && last.kind === w.kind &&
      last.facing === w.facing && Math.abs(last.y0 - w.y0) < 1e-6 && Math.abs(last.y1 - w.y1) < 1e-6 && Math.abs(last.t1 - w.t0) < 1e-6) {
      last.t1 = w.t1;
    } else out.push({ ...w });
  }
  for (const w of out) w.len = w.t1 - w.t0;
  return out;
}

// End points of a run in the frame, ordered left to right as seen from its outward side.
export function runEnds(w) {
  const A = w.axis === 's' ? [w.c, w.t0] : [w.t0, w.c];
  const B = w.axis === 's' ? [w.c, w.t1] : [w.t1, w.c];
  // local normal
  const n = w.axis === 's' ? [w.n, 0] : [0, w.n];
  return { A, B, n };
}

// ---------- Outline for the data (world) ----------
export function giriShape(key) {
  const P = PLANS[key];
  const cv = curveOf(P);
  const r2 = (p) => [Math.round(p[0] * 100) / 100, Math.round(p[1] * 100) / 100];
  const polygon = ringWorld(P, P.outer).map(r2);
  const holes = P.courts.map((c, i) => (cv && i === P.curve.court ? cv.courtRing : rectRing(c))).map((h) => ringWorld(P, h).map(r2));
  return { polygon, holes };
}

// ---------- Courtyards, forecourts, planters (shared by the maps and giri.js) ----------
// Lawn courts: a paved path round the edge and one from the lobby door straight across,
// lawns either side of it. Saptagiri's curve court: paved, with the terraces.
const WALK = 2.0, PATH = 2.4;
export function courtLayout(P, ci) {
  const c = P.courts[ci];
  const cv = curveOf(P);
  if (cv && ci === P.curve.court) return { kind: 'terraces', paved: [cv.courtRing], lawns: [], terraces: cv.terraces };
  const lb = P.lobbies.find((l) => {
    const lo = P.low[l.low];
    return l.s > c.s0 && l.s < c.s1 && Math.abs(lo.d1 - c.d0) < 0.01;
  });
  const ps = lb ? lb.s : (c.s0 + c.s1) / 2;
  const L = rect(c.s0 + WALK, ps - PATH / 2, c.d0 + WALK, c.d1 - WALK);
  const Rr = rect(ps + PATH / 2, c.s1 - WALK, c.d0 + WALK, c.d1 - WALK);
  const paved = [
    rectRing(rect(c.s0, c.s1, c.d0, c.d0 + WALK)),
    rectRing(rect(c.s0, c.s1, c.d1 - WALK, c.d1)),
    rectRing(rect(c.s0, c.s0 + WALK, c.d0 + WALK, c.d1 - WALK)),
    rectRing(rect(c.s1 - WALK, c.s1, c.d0 + WALK, c.d1 - WALK)),
    rectRing(rect(ps - PATH / 2, ps + PATH / 2, c.d0 + WALK, c.d1 - WALK)),
  ];
  return { kind: 'lawn', paved, lawns: [L, Rr].filter((r) => r.s1 - r.s0 > 1.5).map(rectRing), path: ps, lobby: lb };
}

// Brick planters either side of each lobby door, on both faces (photo 40: in front of the low
// block), 0.55 m tall. Returns local rings.
export const PLANTER = { h: 0.55, depth: 1.5, gap: 1.2, len: 4.8 };
export function planters(P) {
  const out = [];
  for (const lb of P.lobbies) {
    const lo = P.low[lb.low];
    const half = GIRI.lobby.door / 2 + PLANTER.gap;
    for (const side of [-1, 1]) {
      const a = lb.s + side * half, b = lb.s + side * (half + PLANTER.len);
      const s0 = Math.max(Math.min(a, b), lo.s0 + 0.4), s1 = Math.min(Math.max(a, b), lo.s1 - 0.4);
      if (s1 - s0 < 1.6) continue;
      out.push({ face: 'front', ring: rectRing(rect(s0, s1, lo.d0 - 0.6 - PLANTER.depth, lo.d0 - 0.6)) });
      const curveCourt = P.curve && P.courts[P.curve.court];
      if (!(curveCourt && s0 >= curveCourt.s0 && s1 <= curveCourt.s1 && Math.abs(lo.d1 - curveCourt.d0) < 0.01)) {
        out.push({ face: 'court', ring: rectRing(rect(s0, s1, lo.d1 + 0.6, lo.d1 + 0.6 + PLANTER.depth)) });
      }
    }
  }
  return out;
}

// Paved forecourt along the entrance-face recess, out to `FORE` m.
export const FORE = 5;
export function forecourt(P) {
  const lo0 = P.low[0], lo1 = P.low[P.low.length - 1];
  const d = lo0.d0;
  return rectRing(rect(lo0.s0, lo1.s1, -FORE, d));
}

// Shapes for the minimap and the full map, in world metres.
export function giriMapShapes(key) {
  const P = PLANS[key];
  const W = (ring) => ringWorld(P, ring);
  const out = [{ type: 'paved', polygon: W(forecourt(P)) }];
  P.courts.forEach((c, ci) => {
    const L = courtLayout(P, ci);
    if (L.kind === 'terraces') {
      out.push({ type: 'paved', polygon: W(L.paved[0]) });
      for (const t of L.terraces) out.push({ type: 'grass', polygon: W(t.ring) });
    } else {
      for (const p of L.paved) out.push({ type: 'paved', polygon: W(p) });
      for (const l of L.lawns) out.push({ type: 'grass', polygon: W(l) });
    }
  });
  for (const pl of planters(P)) {
    // court planters lie on the court's paved edge
    out.push({ type: 'planter', polygon: W(pl.ring) });
  }
  return out;
}

// Jump-list spots: in front of the main lobby, and in the photo's courtyard.
export function giriSpots(key) {
  const P = PLANS[key];
  const lb = P.lobbies.find((l) => l.board);
  const lo = P.low[lb.low];
  const out = P.standOut || 24; // Saptagiri: Zanskar's outline starts across Boys Hostel Road
  const main = { stand: toWorld(P, lb.s - 2.5, lo.d0 - out), look: toWorld(P, lb.s - 2.5, lo.d0) };
  const c = P.courts[P.photoCourt];
  let court;
  if (P.curve) {
    // Photo 38: from the court's far corner by the front block, looking along the colonnade
    court = { stand: toWorld(P, c.s1 - 9, c.d0 + 6.5), look: toWorld(P, c.s0 + 2, c.d1 - 4) };
  } else {
    // Photo 40: from the far side of the court, looking back at the low block and its glass lobby
    const lb2 = P.lobbies.find((l) => P.low[l.low].d1 === c.d0 && l.s > c.s0 && l.s < c.s1) || lb;
    court = { stand: toWorld(P, lb2.s - 1.5, c.d1 - 9.5), look: toWorld(P, lb2.s - 1.5, c.d0) };
  }
  return { main, court };
}
